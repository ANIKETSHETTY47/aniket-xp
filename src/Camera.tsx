import { useEffect, useRef } from 'react'
import type { PerspectiveCamera, Vector3 } from 'three'
import { type Place } from './catalog'
// All coordinates below match the Z-up Blender cameras in studio/room.py.
const glass = [
  [-0.288, -0.333, 1.3895],
  [0.288, -0.333, 1.3895],
  [0.288, -0.333, 0.9545],
  [-0.288, -0.333, 0.9545],
]
let mesh: Promise<ArrayBuffer> | undefined
export function Camera({ texture, place, locked }: { texture: string; place: Place; locked: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const freeze = useRef(false)
  freeze.current = locked
  useEffect(() => {
    const canvas = ref.current!,
      parent = canvas.parentElement!
    const face = parent.querySelector<HTMLElement>('.crt')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    let live = true,
      cleanup = () => {}
    const pointer = [0, 0]
    function move(e: PointerEvent) {
      if (e.pointerType !== 'touch') {
        pointer[0] = (e.clientX / innerWidth) * 2 - 1
        pointer[1] = 1 - (e.clientY / innerHeight) * 2
      }
    }
    function reset() {
      pointer[0] = pointer[1] = 0
    }
    const signal = new AbortController()
    window.addEventListener('pointermove', move, { signal: signal.signal })
    document.documentElement.addEventListener('pointerleave', reset, { signal: signal.signal })
    async function load() {
      const T = await import('three')
      if (!live) return
      const ctx = canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (!ctx) return
      mesh ??= fetch('/room.bin').then((r) => r.arrayBuffer())
      const [data, photo] = await Promise.all([
        mesh,
        new T.TextureLoader().loadAsync('/' + texture + '.webp'),
      ])
      if (!live) {
        photo.dispose()
        return
      }
      const renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true })
      const resize = () =>
        renderer.setSize(
          Math.min(2560, Math.round(parent.clientWidth * Math.min(devicePixelRatio, 1.5))),
          Math.min(1600, Math.round(parent.clientHeight * Math.min(devicePixelRatio, 1.5))),
          false,
        )
      resize()
      const observer = new ResizeObserver(resize)
      observer.observe(parent)
      const scene = new T.Scene()
      const camera = new T.PerspectiveCamera(
        T.MathUtils.radToDeg(2 * Math.atan(36 / 26.2 / 3.2)),
        1.6,
        0.15,
        12,
      )
      const home = new T.Vector3(0, -3.4, 1.715),
        aim = new T.Vector3(0, 0, 1.15)
      camera.position.copy(home)
      camera.up.set(0, 0, 1)
      camera.lookAt(aim)
      camera.updateMatrixWorld()
      const projector = new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      )
      const geometry = new T.BufferGeometry(),
        n = new Uint32Array(data, 0, 1)[0]
      geometry.setAttribute(
        'position',
        new T.BufferAttribute(
          Float32Array.from(new Int16Array(data, 4, n), (v) => v / 5000),
          3,
        ),
      )
      geometry.setIndex(new T.BufferAttribute(new Uint32Array(data.slice(4 + n * 2)), 1))
      // The reference camera cannot see behind the furniture. Cache its depth once
      // and extend background texels into these gaps as the viewer leans.
      const depth = new T.WebGLRenderTarget(1920, 1200)
      depth.depthTexture = new T.DepthTexture(1920, 1200)
      const zmat = new T.MeshBasicMaterial({ side: T.DoubleSide })
      const zmesh = new T.Mesh(geometry, zmat)
      renderer.setRenderTarget(depth)
      renderer.render(zmesh, camera)
      renderer.setRenderTarget(null)
      zmat.dispose()
      const mat = new T.ShaderMaterial({
        uniforms: {
          zbuf: { value: depth.depthTexture },
          eye: { value: new T.Vector2() },
          projector: { value: projector },
          photo: { value: photo },
          time: { value: 0 },
          monsoon: { value: place === 'india' ? 1 : 0 },
        },
        side: T.DoubleSide,
        vertexShader: `
       uniform mat4 projector;
       varying vec4 bake;
       void main(){
         bake=projector*vec4(position,1.);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
        fragmentShader: `
       uniform sampler2D photo;
       uniform sampler2D zbuf;
       uniform vec2 eye;
       float distanceAt(vec2 uv){
         float z=texture2D(zbuf,uv).r;
         return 1.8/(12.-z*11.85);
       }
       uniform float time;
       uniform float monsoon;
       varying vec4 bake;
       float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
       void main(){
         vec2 uv=bake.xy/bake.w*.5+.5;
         float nearest=distanceAt(uv);
         if(bake.w-nearest>.056){
           vec2 travel=eye*vec2(.728,1.165)*(1./nearest-1./bake.w);
           vec2 ray=normalize(travel+vec2(.000001))*.0016;
           for(int i=1;i<=5;i++){
             vec2 probe=uv+ray+travel*float(i)*.30;
             if(distanceAt(probe)>bake.w-.052||i==5){uv=probe;break;}
           }
         }
         vec3 col=texture2D(photo,uv).rgb;
         // Thin moving cloud light and rain streaks only beyond the sash.
         if(uv.x>.70 && uv.y>.5 && bake.w>4.45){
            vec2 q=vec2(uv.x-.087*uv.y,uv.y);
            float stripe=noise(vec2(floor(q.x*1150.),0.));
            float drop=fract(uv.y*4.+time*(2.5+stripe)+stripe*87.);
            col+=monsoon*step(.91,stripe)*smoothstep(.955,1.,drop)*.26;
            col+=.009*sin(uv.x*27.+time*.22);
         }
         col+=(noise(gl_FragCoord.xy)-.5)*.021;
         gl_FragColor=vec4(col,1.);
       }`,
      })
      const room = new T.Mesh(geometry, mat)
      scene.add(room)
      const dustGeo = new T.BufferGeometry(),
        pts = new Float32Array(138 * 3)
      for (let i = 0; i < pts.length; i += 3) {
        pts[i] = Math.random() * 3.2 - 1.42
        pts[i + 1] = Math.random() * 1.22 - 1.16
        pts[i + 2] = 0.87 + Math.random() * 1.42
      }
      dustGeo.setAttribute('position', new T.BufferAttribute(pts, 3))
      const dust = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 } },
        vertexShader: `uniform float time;varying float amount;void main(){vec3 p=position;p.x+=.062*sin(p.z*16.+time*.32);p.z+=.078*sin(14.*p.x+time*.32);amount=.12+.34*max(0.,sin(p.z*4.+time+p.y*9.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=3.0+1.6*cos(p.x*18.);}`,
        fragmentShader: `varying float amount;void main(){gl_FragColor=vec4(1.,.86,.59,amount*(1.-smoothstep(.02,.5,length(gl_PointCoord-.5))));}`,
      })
      scene.add(new T.Points(dustGeo, dust))
      const corners = glass.map((x) => new T.Vector3(...x))
      const spots = Array.from(parent.querySelectorAll<HTMLElement>('.hit')).map((el) => {
        const x = parseFloat(el.style.left) + parseFloat(el.style.width) / 2,
          y = parseFloat(el.style.top) + parseFloat(el.style.height) / 2
        const ray = new T.Vector3(x * 0.02 - 1, 1 - y * 0.02, 0.5).unproject(camera).sub(home)
        const z = +(el.dataset.depth || 0)
        return { el, x, y, pos: ray.multiplyScalar((z - home.y) / ray.y).add(home) }
      })
      const v = new T.Vector3()
      function project(p: Vector3, camera: PerspectiveCamera) {
        v.copy(p).project(camera)
        return [(v.x + 1) * 50, (1 - v.y) * 50]
      }
      let last = 0,
        x = 0,
        y = 0
      function render(now: number) {
        if (document.hidden || now - last < 14 || document.querySelector('dialog[open]')) return
        const k = 1 - Math.exp(-Math.min((now - last) / 1000, 0.065) * (freeze.current ? 22 : 5.7))
        last = now
        const t = now * 0.001
        x += ((freeze.current ? 0 : pointer[0] * 0.059 + 0.012 * Math.sin(t * 0.43)) - x) * k
        y += ((freeze.current ? 0 : pointer[1] * 0.038 + 0.008 * Math.cos(t * 0.32)) - y) * k
        camera.position.copy(home)
        camera.position.x += x
        camera.position.z += y
        camera.lookAt(x * 0.725, 0, 1.15 + y * 0.65)
        camera.updateMatrixWorld()
        mat.uniforms.eye.value.set(x, y)
        mat.uniforms.time.value = t
        dust.uniforms.time.value = t
        renderer.render(scene, camera)
        const [tl, tr, br, bl] = corners.map((p) => project(p, camera))
        const left = Math.min(tl[0], bl[0]),
          right = Math.max(tr[0], br[0]),
          top = Math.min(tl[1], tr[1]),
          bottom = Math.max(bl[1], br[1])
        const width = parent.clientWidth,
          height = parent.clientHeight
        Object.assign(face.style, {
          left: left + '%',
          top: top + '%',
          width: right - left + '%',
          height: bottom - top + '%',
          clipPath:
            'polygon(' +
            [tl, tr, br, bl]
              .map(
                ([u, w]) =>
                  ((u - left) * 100) / (right - left) + '% ' + ((w - top) * 100) / (bottom - top) + '%',
              )
              .join(',') +
            ')',
        })
        for (const a of spots) {
          const [u, w] = project(a.pos, camera)
          a.el.style.transform =
            'translate(' +
            Math.round((u - a.x) * 0.01 * width) +
            'px,' +
            Math.round((w - a.y) * 0.01 * height) +
            'px)'
        }
      }
      renderer.setAnimationLoop(render)
      cleanup = () => {
        observer.disconnect()
        renderer.setAnimationLoop(null)
        photo.dispose()
        depth.dispose()
        mat.dispose()
        geometry.dispose()
        dust.dispose()
        dustGeo.dispose()
        renderer.dispose()
      }
    }
    load().catch((e) => console.warn('Using still room', e))
    return () => {
      live = false
      signal.abort()
      cleanup()
    }
  }, [texture, place])
  return <canvas aria-hidden ref={ref} className="fx" />
}
