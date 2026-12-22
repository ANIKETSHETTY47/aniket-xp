import * as T from 'three'
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { voxels } from './sprites'
import { titles, type App } from './catalog'
export const shortcuts: App[] = [
  'computer',
  'about',
  'projects',
  'resume',
  'contact',
  'games',
  'music',
  'paint',
  'terminal',
  'bin',
]
export const times = ['Day', 'Sunset', 'Night']
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const skyShader = `
varying vec3 dir;
uniform vec3 zenith,horizon,disc;
uniform float night;
void main(){
 vec3 n=normalize(dir);
 float a=length(n-disc);
 vec3 c=mix(horizon,zenith,smoothstep(-.09,.39,n.y));
 vec2 p=n.xy*290.;
 float star=step(.994,fract(sin(dot(floor(p),vec2(23.3,83.8)))*3429.43));
 c+=night*star*(1.-smoothstep(.0,.32,length(fract(p)-.5)));
 c+=mix(vec3(1.,.79,.4),vec3(.58,.8,1.),night)*(.46*exp(-a*15.)+1.5*(1.-smoothstep(.034,.036,a)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
function hill(x: number, z: number) {
  const slope = Math.min(1630, -z)
  return (
    -321 +
    0.196 * slope +
    46 * Math.sin(x * 0.0036 - z * 0.0008) +
    29 * Math.cos(0.004 * z + 0.002 * x) -
    0.12 * Math.max(0, -z - 1630)
  )
}
export function world() {
  const host = document.querySelector('#land')!
  const gl = new T.WebGLRenderer({ antialias: true }),
    css = new CSS3DRenderer(),
    scene = new T.Scene(),
    dom = new T.Scene()
  host.append(gl.domElement, css.domElement)
  css.domElement.id = 'css3d'
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(42, 1, 1, 15000)
  camera.position.z = 1000
  const sun = new T.DirectionalLight('#fff8e4', 2.24),
    ambient = new T.HemisphereLight('#f4fbff', '#c6dba2', 1.72)
  sun.position.set(-570, 1050, 660)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -1050,
    right: 1050,
    top: 1050,
    bottom: -1050,
    near: 1,
    far: 3400,
  })
  sun.shadow.radius = 3.5
  sun.shadow.normalBias = 0.7
  sun.shadow.bias = -0.0002
  scene.add(sun, ambient)
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color('#0956ca') },
      horizon: { value: new T.Color('#a2defc') },
      disc: { value: new T.Vector3(0.29, 0.203, -1).normalize() },
      night: { value: 0 },
    },
    vertexShader: `varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: skyShader,
  })
  scene.add(new T.Mesh(new T.SphereGeometry(10500, 48, 32), sky))
  let seed = 341
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cloudMat = new T.MeshBasicMaterial({ color: '#fff' })
  cloudMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float sunward;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
  vec3 transformed=position;
  float turb=sin(14.*position.y+5.*position.z)*sin(11.*position.x-5.*position.y);
  transformed*=1.+.037*turb+.019*cos(position.z*28.+position.x*13.);
  sunward=smoothstep(-1.,.68,normal.y-.27*normal.x+.12*turb);`,
      )
    shader.fragmentShader =
      'varying float sunward;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 diffuseColor.rgb*=mix(vec3(.58,.68,.85),vec3(1.13,1.13,1.15),sunward);`,
      )
  }
  const cloudGeo = new T.IcosahedronGeometry(1, 5)
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const group = new T.Group()
    group.scale.set(1.04 + rand() * 0.65, 0.95 + rand() * 0.99, 1)
    for (let n = 0; n < 36; n++) {
      const puff = new T.Mesh(cloudGeo, cloudMat),
        x = rand() * 2 - 1,
        r = (1 - Math.abs(x) * 0.68) * (66 + rand() * 151)
      puff.scale.set(r * 1.15, r * 0.91, r)
      puff.position.set(x * 421, r * (0.47 + rand() * 0.63) - 56, rand() * 123)
      group.add(puff)
    }
    group.position.set(
      ((i % 6) - 2.8) * 1380 + rand() * 610,
      85 + Math.floor(i / 6) * 858 + rand() * 360,
      -2500 - rand() * 3500,
    )
    scene.add(group)
    return group
  })
  const ground = new T.PlaneGeometry(7400, 5600, 160, 146)
  ground.rotateX(-Math.PI / 2)
  ground.translate(0, 0, -2110)
  const pos = ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, hill(pos.getX(i), pos.getZ(i)))
  ground.computeVertexNormals()
  const lawn = new T.Mesh(ground, new T.MeshLambertMaterial({ color: '#205d0a' }))
  lawn.receiveShadow = true
  scene.add(lawn)
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1.3, 0, 0, 1.3, 0, 0, -0.72, 8, 0, 0.81, 8, 0, 0, 17, 0], 3),
  )
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
  blade.computeVertexNormals()
  blade.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      [0.09, 0.12, 0.05, 0.09, 0.12, 0.05, 0.5, 0.66, 0.28, 0.5, 0.66, 0.28, 1.24, 1.3, 0.79],
      3,
    ),
  )
  const turf = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const wind = { value: 0 }
  turf.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed=position;
 vec3 root=instanceMatrix[3].xyz;
 transformed.x+=.018*position.y*position.y*sin(wind*1.8+root.x*.018+root.z*.021);`,
        )
  }
  const grass = new T.InstancedMesh(blade, turf, 260000),
    dummy = new T.Object3D(),
    color = new T.Color()
  grass.receiveShadow = true
  grass.frustumCulled = false
  for (let i = 0; i < grass.count; i++) {
    let z = 246 - Math.pow(rand(), 1.16) * 2080,
      x = (rand() - 0.5) * (894 + (285 - z) * 1.15)
    dummy.position.set(x, hill(x, z) - 1.4, z)
    dummy.scale.set(1 + rand() * 0.75, 0.67 + rand() * 0.9, 1)
    dummy.rotation.y = rand() * 1.8 - 0.9
    dummy.updateMatrix()
    grass.setMatrixAt(i, dummy.matrix)
    grass.setColorAt(
      i,
      color.setHSL(
        0.219 + rand() * 0.073,
        0.73,
        0.147 + rand() * 0.193 + Math.sin(x * 0.011 + z * 0.009) * 0.026 + Math.sin(z * 0.031) * 0.016,
      ),
    )
  }
  scene.add(grass)
  scene.fog = new T.FogExp2('#c2e8ff', 0.000095)
  function relight(i: number) {
    sky.uniforms.zenith.value.set(['#0750c1', '#472776', '#020620'][i])
    sky.uniforms.horizon.value.set(['#85cdf6', '#ff9754', '#305587'][i])
    sky.uniforms.night.value = i === 2 ? 1 : 0
    sky.uniforms.disc.value.set(0.31, [0.205, 0.07, 0.23][i], -1).normalize()
    sun.color.set(['#fff9e6', '#ff9b50', '#779fff'][i])
    sun.intensity = [3.12, 2.4, 1.12][i]
    sun.position.y = [1050, 418, 886][i]
    ambient.color.set(['#f8fbff', '#ffbfad', '#7992f4'][i])
    ambient.intensity = [0.75, 0.82, 0.59][i]
    cloudMat.color.set(['#fff', '#ffb18e', '#536193'][i])
    scene.fog!.color.copy(sky.uniforms.horizon.value)
  }
  relight(0)
  const cube = new RoundedBoxGeometry(0.998, 0.998, 1, 1, 0.095),
    plastic = new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.08 })
  plastic.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
 totalEmissiveRadiance+=diffuseColor.rgb*.24;`,
    )
  }
  const icons = shortcuts.map((id, i) => {
    const data = voxels(id),
      mesh = new T.InstancedMesh(cube, plastic, data.length)
    data.forEach(({ x, y, d, color }, n) => {
      dummy.position.set(x - 7.5, 7.5 - y, d / 2)
      dummy.scale.set(1, 1, d)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(n, dummy.matrix)
      mesh.setColorAt(n, new T.Color(color))
    })
    mesh.castShadow = true
    scene.add(mesh)
    const el = document.createElement('button')
    el.className = 'shortcut'
    el.dataset.id = id
    el.innerHTML = '<span>' + titles[id] + '</span>'
    const face = new CSS3DObject(el)
    dom.add(face)
    const o = { id, i, mesh, el, face, hover: false, lift: 0, hop: -1000, x: 0, y: 0 }
    el.onpointerenter = () => (o.hover = true)
    el.onpointerleave = () => (o.hover = false)
    return o
  })
  const point = new T.Vector2(),
    lean = new T.Vector2()
  window.addEventListener('pointermove', (e) =>
    point.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5),
  )
  document.documentElement.onpointerleave = () => point.set(0, 0)
  function resize() {
    let w = innerWidth,
      h = innerHeight
    gl.setSize(w, h)
    gl.setPixelRatio(Math.min(1.5, devicePixelRatio))
    css.setSize(w, h)
    camera.aspect = w / h
    camera.fov = (2 * Math.atan(h / 2000) * 180) / Math.PI
    camera.updateProjectionMatrix()
    // Compose a loose frame around the skyline, leaving the centre open.
    const seats = [
      [0.12, 0.147],
      [0.155, 0.712],
      [0.267, 0.399],
      [0.675, 0.127],
      [0.867, 0.407],
      [0.873, 0.164],
      [0.33, 0.142],
      [0.095, 0.424],
      [0.695, 0.68],
      [0.887, 0.813],
    ]
    icons.forEach((o) => {
      o.x = Math.round(w * seats[o.i][0])
      o.y = Math.round(h * seats[o.i][1])
    })
  }
  resize()
  addEventListener('resize', resize)
  const stage = {
    scene,
    dom,
    icons,
    camera,
    relight,
    working: false,
    paused: false,
    tick: (_: number) => {},
    arrange() {
      icons.forEach((o, i) => (o.hop = performance.now() + i * 72))
    },
  }
  function frame(now: number) {
    requestAnimationFrame(frame)
    if (stage.paused || document.hidden) return
    const t = reduced ? 0 : now * 0.001
    wind.value = t
    if (stage.working || reduced) lean.multiplyScalar(0.82)
    else lean.lerp(point, 0.065)
    if (lean.lengthSq() < 0.00001) lean.set(0, 0)
    camera.position.set(lean.x * 105, -lean.y * 83, 1000)
    camera.lookAt(0, 0, 0)
    for (const c of clouds) {
      c.position.x += reduced ? 0 : 0.14
      if (c.position.x > 4000) c.position.x = -4000
    }
    for (const o of icons) {
      o.lift += ((o.hover ? 1 : 0) - o.lift) * 0.19
      const jump = Math.sin(Math.PI * T.MathUtils.clamp((now - o.hop) / 460, 0, 1))
      const big = ['projects', 'resume', 'about', 'bin', 'computer'].includes(o.id)
      const z = [-110, 68, 35, -86, -47, 0, 51, -35, 36, 74][o.i],
        k = 1 - z / 1000
      const s = (1 + o.lift * 0.13) * k * (big ? 5.85 : 4.71)
      o.mesh.position.set(
        (o.x - innerWidth / 2) * k,
        (innerHeight / 2 - o.y + 12 + o.lift * 18 + 3 * Math.sin(t * 1.7 + o.i) + jump * 42) * k,
        z,
      )
      o.mesh.rotation.set(
        -0.075,
        (o.x < innerWidth / 2 ? -0.08 : 0.08) + Math.sin(t + o.i) * 0.048 + o.lift * 0.22,
        0.045 * jump,
      )
      o.mesh.scale.setScalar(s)
      o.face.position.set((o.x - innerWidth / 2) * k, (innerHeight / 2 - o.y) * k, z)
      o.face.scale.setScalar(k)
    }
    stage.tick(now)
    gl.render(scene, camera)
    css.render(dom, camera)
  }
  requestAnimationFrame(frame)
  return stage
}
export type Stage = ReturnType<typeof world>
