import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import type { Place } from './catalog'
type Camera = { pos: number[]; quat: number[]; fov: number }
type Meta = {
  film: number[][]
  camA: Camera
  camB: Camera
  screen: { w: number; h: number; pos: number[] }
  hotBoxes: { key: string; label: string; pos: number[]; size: number[] }[]
  bulbs: number[][]
}
const xyz = ([x, y, z]: number[]) => new T.Vector3(x, z, -y)
const vert = `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function lens(c: Camera) {
  const cam = new T.PerspectiveCamera(c.fov, 1.6, 0.1, 15)
  cam.position.copy(xyz(c.pos))
  cam.quaternion
    .set(c.quat[1], c.quat[2], c.quat[3], c.quat[0])
    .premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2))
  cam.updateMatrixWorld()
  return cam
}
const load = async (url: string) => {
  const t = await new T.TextureLoader().loadAsync(url)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const photos = new Map<Place, Promise<T.Texture[]>>()
function views(city: Place) {
  if (!photos.has(city))
    photos.set(
      city,
      Promise.all(
        ['projA', 'projA_off', 'projB', 'projB_off'].map((n) => load('/' + city + '-' + n + '.webp')),
      ),
    )
  return photos.get(city)!
}
export async function optics(canvas: HTMLCanvasElement, city: Place) {
  const context = canvas.getContext('webgl2', { antialias: true })
  if (!context) throw new Error('WebGL 2 unavailable')
  const gl = new T.WebGLRenderer({ canvas, context, antialias: true })
  const decoder = new DRACOLoader().setDecoderPath('/draco/')
  const [meta, gltf, bakes, preview]: [
    Meta,
    Awaited<ReturnType<GLTFLoader['loadAsync']>>,
    T.Texture[],
    T.Texture,
  ] = await Promise.all([
    fetch('/room.json').then((r) => r.json()),
    new GLTFLoader().setDRACOLoader(decoder).loadAsync('/room.glb'),
    views(city),
    load('/desktop.png'),
  ])
  decoder.dispose()
  const scene = new T.Scene(),
    a = lens(meta.camA),
    b = lens(meta.camB),
    camera = a.clone()
  scene.add(gltf.scene)
  const room = scene.getObjectByName('Room') as T.Mesh,
    glass = scene.getObjectByName('Screen') as T.Mesh
  const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
  function depth(cam: T.Camera) {
    const buffer = new T.WebGLRenderTarget(2048, 1280)
    buffer.depthTexture = new T.DepthTexture(2048, 1280)
    scene.overrideMaterial = depthMat
    gl.setRenderTarget(buffer)
    gl.render(scene, cam)
    gl.setRenderTarget(null)
    scene.overrideMaterial = null
    return { value: buffer.depthTexture }
  }
  const uTime = { value: 0 },
    uLamp = { value: 1 },
    uLip = { value: 0 },
    uClose = { value: 0 },
    uRain = { value: city === 'india' ? 1 : 0 },
    uParty = { value: 0 },
    uPower = { value: 0 }
  const sources = bakes.map((value) => ({ value }))
  const matrix = (cam: T.Camera) => ({
    value: new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  })
  const roomMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      uTime,
      uLamp,
      uLip,
      uClose,
      uRain,
      projA: sources[0],
      projA_off: sources[1],
      projB: sources[2],
      projB_off: sources[3],
      da: depth(a),
      db: depth(b),
      ma: matrix(a),
      mb: matrix(b),
    },
    vertexShader: `uniform mat4 ma,mb;varying vec4 A,B;varying vec3 wp;
 void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;A=ma*p;B=mb*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform sampler2D projA,projA_off,projB,projB_off,da,db;
 uniform float uLamp,uLip,uClose,uRain,uTime;varying vec4 A,B;varying vec3 wp;
 float distanceAt(sampler2D d,vec2 p){return 1.5/(15.-14.9*texture2D(d,p).r);}
 float samplePoint(sampler2D d,vec4 q,out vec2 p){
 p=q.xy/q.w*.5+.5;
 if(any(greaterThan(abs(p-.5),vec2(.5))))return 0.;
 float delta=q.w-distanceAt(d,p);
 if(delta<.018)return 1.;
 float best=abs(delta);
 vec2 center=p;
 for(int i=1;i<=5;i++){
 vec2 r=vec2(.001,.0016)*float(i*i);
 for(int j=0;j<4;j++){
 vec2 probe=center+(j==0?r*vec2(1,0):j==1?r*vec2(-1,0):j==2?r*vec2(0,1):r*vec2(0,-1));
 float e=abs(distanceAt(d,probe)-q.w);if(e<best){best=e;p=probe;}
 }}
 return .18;
 }
 void main(){
 vec2 x,y;float wa=samplePoint(da,A,x);float wb=samplePoint(db,B,y);
 vec3 c=mix(texture2D(projA_off,x).rgb,texture2D(projA,x).rgb,uLamp);
 vec3 d=mix(texture2D(projB_off,y).rgb,texture2D(projB,y).rgb,uLamp);
 float f=wb<.1?0.:wa<.1?1.:wb>wa+.3?1.:wa>wb+.3?0.:uClose;
 c=mix(c,d,f);
 vec2 bezel=abs(wp.xy-vec2(0.,1.172))-vec2(.288,.2175);
 c*=1.-.26*uLip*(1.-smoothstep(.0,.051,length(max(bezel,0.))))*step(.28,wp.z);
 if(wp.z< -1.&&uRain>.0){vec2 drops=wp.xy*vec2(65.,3.);drops.x+=drops.y*.37;float streak=fract(drops.y+uTime*2.7+sin(floor(drops.x)*33.));c+=.07*step(.955,fract(drops.x))*smoothstep(.74,1.,streak);}
 gl_FragColor=vec4(c,1.);}`,
  })
  room.material = roomMat
  const saver = document.createElement('canvas')
  saver.width = 1024
  saver.height = 773
  const g = saver.getContext('2d')!,
    sleep = new T.CanvasTexture(saver)
  sleep.colorSpace = T.SRGBColorSpace
  function drawSaver(t: number) {
    const bounce = (n: number, s: number) => s - Math.abs((n % (2 * s)) - s)
    g.fillStyle = '#020312'
    g.fillRect(0, 0, 1024, 773)
    g.fillStyle = 'hsl(' + (Math.floor(t * 13) % 360) + ' 90% 72%)'
    g.font = 'bold 77px Trebuchet MS, sans-serif'
    g.fillText('Aniket xp', bounce(t * 97, 646), 76 + bounce(t * 71, 662))
    sleep.needsUpdate = true
  }
  const crtMat = new T.ShaderMaterial({
    uniforms: { uPower, image: { value: preview } },
    vertexShader: vert,
    fragmentShader: `varying vec2 v;uniform sampler2D image;uniform float uPower;
 void main(){vec2 p=vec2(v.x,1.-v.y)*2.-1.;float r2=dot(p,p);vec2 uv=.5+.485*p*(1.+.03*r2);
 vec3 c=texture2D(image,uv).rgb*vec3(.95,1.05,1.11);
 c*=.93+.07*sin(uv.y*1180.);
 c*=1.-.19*r2;
 float width=smoothstep(.0,.38,uPower),h=.004+smoothstep(.33,1.,uPower);
 float mask=(1.-smoothstep(width,width+.02,abs(p.x)))*(1.-smoothstep(h,h+.01,abs(p.y)));
 gl_FragColor=vec4(.005+mask*mix(vec3(1.7),c,smoothstep(.35,.91,uPower)),1.);}`,
  })
  glass.material = crtMat
  const ray = new T.Raycaster(),
    hotBoxes = meta.hotBoxes.map((h) => {
      const m = new T.Mesh(new T.BoxGeometry(h.size[0], h.size[2], h.size[1]), depthMat)
      m.position.copy(xyz(h.pos))
      m.userData = h
      m.updateMatrixWorld()
      return m
    })
  function pick(x: number, y: number) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      camera,
    )
    return ray.intersectObjects(hotBoxes, false)[0]?.object.userData
  }
  const source = new T.Vector3(1.54, 1.98, -0.31),
    end = new T.Vector3(-0.44, 0.68, 1.04),
    axis = end.clone().sub(source)
  const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
  // Integrate light scattering along the view ray inside a tapered volume.
  const beamMat = new T.ShaderMaterial({
    transparent: true,
    side: T.FrontSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uRain,
      uClose,
      origin: { value: source },
      axis: { value: axis.clone().normalize() },
      extent: { value: axis.length() },
    },
    vertexShader: `varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 wp;uniform float uRain,uClose,extent;uniform vec3 origin,axis;
 void main(){
 vec3 ray=normalize(wp-cameraPosition);float scatter=0.;
 for(int i=0;i<16;++i){
 vec3 d=wp-origin+ray*(float(i)*.115);
 float t=dot(axis,d)/extent;
 float radius=.3+.58*clamp(t,0.,1.);
 float radial=length(d-axis*(t*extent))/radius;
 scatter+=(1.-smoothstep(.0,1.,radial))*smoothstep(.0,.13,t)*(1.-smoothstep(.23,1.,t));
 }
 gl_FragColor=vec4(1.,.61,.24,.011*scatter*(1.-uRain)*(1.-uClose));}`,
  })
  const cone = new T.Mesh(new T.CylinderGeometry(0.89, 0.31, axis.length(), 48), beamMat)
  cone.position.copy(source).lerp(end, 0.5)
  cone.quaternion.copy(rotation)
  scene.add(cone)
  const pts = new T.BufferGeometry(),
    dust = []
  for (let i = 0; i < 740; i++) {
    const t = Math.random(),
      r = Math.sqrt(Math.random()) * (0.28 + 0.57 * t),
      a = Math.random() * 6.283
    dust.push(
      ...new T.Vector3(Math.cos(a) * r, t * axis.length(), Math.sin(a) * r)
        .applyQuaternion(rotation)
        .add(source)
        .toArray(),
    )
  }
  pts.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const dustMat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { uTime, uRain },
    vertexShader: `uniform float uTime;void main(){vec3 p=position;p.y+=.05*sin(uTime*.4+p.x*28.);p.x+=.04*cos(p.y*40.+uTime*.24);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=min(5.,6./gl_Position.w);}`,
    fragmentShader: `uniform float uRain;void main(){gl_FragColor=vec4(1.,.84,.48,(.49-.38*uRain)*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`,
  })
  scene.add(new T.Points(pts, dustMat))
  const lamps = new T.BufferGeometry().setFromPoints(meta.bulbs.map(xyz))
  const glowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime, uParty },
    vertexShader: `uniform float uTime,uParty;varying vec3 tint;void main(){float a=position.x*11.+uTime*(1.9+5.*uParty);tint=mix(vec3(1.,.52,.14),.6+.6*cos(vec3(0.,2.,4.)+a),uParty)*(.7+.3*sin(a));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(215.+90.*uParty)/gl_Position.w;}`,
    fragmentShader: `varying vec3 tint;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,pow(max(0.,1.-r*2.),5.));}`,
  })
  scene.add(new T.Points(lamps, glowMat))
  const fx = new EffectComposer(gl)
  fx.addPass(new RenderPass(scene, camera))
  fx.addPass(new UnrealBloomPass(new T.Vector2(768, 480), 0.17, 0.37, 0.86))
  fx.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime },
      vertexShader: vert,
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;vec2 p=v-.5;float noise=fract(sin(dot(v,vec2(1913.4,1096.3))+floor(uTime*9.))*8756.);gl_FragColor=vec4(c*(1.-.51*dot(p,p)+.039*(noise-.5)),1.);}`,
    }),
  )
  fx.addPass(new OutputPass())
  const aim = new T.Vector2(),
    lean = new T.Vector2(),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let last = performance.now(),
    power = last,
    lit = true,
    party = 0,
    mode = city,
    lastFrame = 0,
    focus = 0,
    zoom = 0
  function resize() {
    lastFrame = 0
    let width = Math.min(2400, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)))
    gl.setSize(width, Math.round(width / 1.6), false)
    fx.setSize(width, Math.round(width / 1.6))
  }
  function pointer(x = 0, y = 0) {
    aim.set(x, y)
    last = performance.now()
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  function frame(now: number) {
    requestAnimationFrame(frame)
    if (document.hidden || now - lastFrame < (focus && zoom === focus ? 500 : 16)) return
    const elapsed = Math.min(85, now - lastFrame)
    lastFrame = now
    uTime.value = reduced ? 0 : now / 1000
    uParty.value = +(now < party)
    uPower.value = reduced ? 1 : Math.min(1, (now - power) / 780)
    uLamp.value += (Number(lit) - uLamp.value) * (1 - Math.exp(-elapsed / 92))
    const idle = !focus && now - last > 45000
    if (idle) drawSaver(reduced ? 1 : now / 1000)
    crtMat.uniforms.image.value = idle ? sleep : preview
    lean.lerp(aim, 0.072)
    if (focus) {
      camera.copy(b)
      zoom += reduced ? focus - zoom : (focus - zoom) * (1 - Math.exp(-elapsed / 65))
      if (Math.abs(zoom - focus) < 0.001) zoom = focus
      const height = Math.min(innerHeight * 0.86, (innerWidth * 0.956 * meta.screen.h) / meta.screen.w)
      const width = (height * meta.screen.w) / meta.screen.h
      const distance = b.position.distanceTo(xyz(meta.screen.pos))
      const k = meta.screen.h / (2 * distance * Math.tan((b.fov * Math.PI) / 360))
      const fraction = T.MathUtils.lerp(k, height / canvas.clientHeight, zoom)
      camera.fov = (2 * Math.atan(meta.screen.h / (2 * distance * fraction)) * 180) / Math.PI
      camera.updateProjectionMatrix()
      const h = canvas.clientHeight * fraction
      api.align((h * width) / height, h)
    } else {
      camera.copy(a)
      if (!reduced) {
        camera.position.x += lean.x * 0.096
        camera.position.y += lean.y * 0.057
        camera.lookAt(lean.x * 0.049, 1.15 + lean.y * 0.031, 0)
      }
    }
    uClose.value = focus ? 1 : 0
    uLip.value = uClose.value
    fx.render()
  }
  const api = {
    film: meta.film,
    pointer,
    pick,
    align: (_w: number, _h: number) => {},
    setFocus(n: number) {
      // Picking can happen between the end of the film and the next RAF.
      // Reset the projector immediately, including its world matrix.
      if (!n) {
        camera.copy(a)
        camera.updateMatrixWorld()
        lean.set(0, 0)
      }
      lastFrame = 0
      focus = n
      zoom = 0
      last = performance.now()
    },
    widen(n: number) {
      focus = n
    },
    party() {
      party = performance.now() + 8000
    },
    lamp() {
      lit = !lit
      return lit
    },
    wake() {
      last = performance.now()
      power = last
    },
    async change(c: Place) {
      mode = c
      const imgs = await views(c)
      if (mode !== c) return
      imgs.forEach((v, i) => (sources[i].value = v))
      uRain.value = +(c === 'india')
    },
  }
  requestAnimationFrame(frame)
  return api
}
