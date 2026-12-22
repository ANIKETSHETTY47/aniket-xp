import * as T from 'three'
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js'
import { type App, titles } from './catalog'
import { reduced, type Stage } from './world'
type Rect = { x: number; y: number; w: number; h: number }
const clamp = T.MathUtils.clamp
function slabGeometry(w: number, h: number) {
  const shape = new T.Shape(),
    x = w / 2 + 3,
    y = h / 2 + 3,
    r = 7
  shape.moveTo(-x + r, y)
  shape.lineTo(x - r, y)
  shape.quadraticCurveTo(x, y, x, y - r)
  shape.lineTo(x, -y)
  shape.lineTo(-x, -y)
  shape.lineTo(-x, y - r)
  shape.quadraticCurveTo(-x, y, -x + r, y)
  return new T.ExtrudeGeometry(shape, {
    depth: 12,
    bevelSize: 3,
    bevelThickness: 4,
    bevelSegments: 3,
    curveSegments: 5,
  }).translate(0, 0, -18)
}
export function manager(stage: Stage) {
  const windows: ReturnType<typeof build>[] = []
  let notify = () => {}
  function build(id: App) {
    const face = new CSS3DObject(document.createElement('section'))
    const slab = new T.Mesh(
      slabGeometry(1, 1),
      new T.MeshPhongMaterial({ color: '#085ddf', shininess: 62, specular: '#779bff' }),
    )
    slab.castShadow = true
    stage.dom.add(face)
    stage.scene.add(slab)
    const el = face.element
    el.className = 'window app-' + id
    el.setAttribute('aria-label', titles[id])
    el.setAttribute('role', 'dialog')
    const [w, h] = (
      {
        run: [439, 212],
        display: [454, 447],
        pinball: [472, 671],
        mines: [416, 515],
        solitaire: [718, 615],
        music: [503, 413],
        resume: [807, 686],
        paint: [824, 610],
        terminal: [642, 390],
        contact: [670, 451],
        memo: [570, 332],
        about: [568, 421],
      } as Partial<Record<App, number[]>>
    )[id] || [750, 557]
    const offset: number = (windows.length % 4) * 19
    const a = {
      id,
      el,
      slab,
      face,
      born: performance.now(),
      min: false,
      old: null as Rect | null,
      rect: {
        w,
        h,
        x: Math.round((innerWidth - w) / 2) + offset,
        y: Math.round((innerHeight - h - 42) / 2) + offset,
      },
      size: '',
    }
    el.addEventListener('pointerdown', (e) => {
      focus(id)
      const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-edge],.caption')
      if (!hit || a.old || (e.target as HTMLElement).closest('button')) return
      const edge = hit.dataset.edge || '',
        start = { ...a.rect }
      hit.setPointerCapture(e.pointerId)
      hit.onpointermove = (ev) => {
        const dx = ev.clientX - e.clientX,
          dy = ev.clientY - e.clientY
        let { x, y, w, h } = start
        if (!edge) {
          x += dx
          y += dy
        }
        if (edge.includes('e')) w += dx
        if (edge.includes('s')) h += dy
        if (edge.includes('w')) {
          x = clamp(x + dx, 6, start.x + w - 338)
          w += start.x - x
        }
        if (edge.includes('n')) {
          y = clamp(y + dy, 6, start.y + h - 188)
          h += start.y - y
        }
        a.rect = { x, y, w, h }
        fit(a)
      }
      hit.onlostpointercapture = () => (hit.onpointermove = null)
    })
    return a
  }
  function fit(a: ReturnType<typeof build>) {
    let r = a.rect
    if (a.old) r = a.rect = { x: 5, y: 5, w: innerWidth - 10, h: innerHeight - 49 }
    r.w = clamp(r.w, 338, innerWidth - 12)
    r.h = clamp(r.h, 188, innerHeight - 51)
    r.x = clamp(r.x, 6, innerWidth - r.w - 6)
    r.y = clamp(r.y, 6, innerHeight - r.h - 45)
    Object.assign(a.el.style, { width: r.w + 'px', height: r.h + 'px' })
  }
  function active() {
    return [...windows].reverse().find((w) => !w.min)?.id
  }
  function update() {
    stage.working = !!active()
    windows.forEach((a, i) => {
      a.slab.visible = a.face.visible = !a.min
      a.el.classList.toggle('inactive', a.id !== active())
      a.el.style.zIndex = String(10 + i)
    })
    notify()
  }
  function focus(id: App) {
    const i = windows.findIndex((a) => a.id === id)
    if (i < 0 || (i === windows.length - 1 && !windows[i].min)) return
    const [a] = windows.splice(i, 1)
    a.min = false
    windows.push(a)
    update()
  }
  function open(id: App) {
    if (windows.some((a) => a.id === id)) {
      focus(id)
      return
    }
    const a = build(id)
    fit(a)
    windows.push(a)
    update()
  }
  function close(id: App) {
    const i = windows.findIndex((a) => a.id === id)
    if (i < 0) return
    const [a] = windows.splice(i, 1)
    stage.dom.remove(a.face)
    stage.scene.remove(a.slab)
    a.slab.geometry.dispose()
    a.slab.material.dispose()
    update()
  }
  function max(id: App) {
    const a = windows.find((a) => a.id === id)!
    if (a.old) {
      a.rect = a.old
      a.old = null
    } else a.old = { ...a.rect }
    fit(a)
    update()
  }
  function min(id: App) {
    windows.find((a) => a.id === id)!.min = true
    update()
  }
  addEventListener('resize', () => windows.forEach(fit))
  stage.tick = (now) =>
    windows.forEach((a, i) => {
      if (a.min) return
      const { x, y, w, h } = a.rect,
        tag = w + 'x' + h
      if (tag !== a.size) {
        a.slab.geometry.dispose()
        a.slab.geometry = slabGeometry(w, h)
        a.size = tag
      }
      const q = reduced ? 0 : Math.pow(1 - clamp((now - a.born) / 330, 0, 1), 3)
      const from = stage.icons.find((o) => o.id === a.id)
      const z = 170 + i * 9,
        k = 1 - z / 1000,
        s = (1 - q * 0.89) * k
      a.face.position.set(
        ((x + w / 2) * (1 - q) + (from?.x ?? 70) * q - innerWidth / 2) * k,
        (innerHeight / 2 - (y + h / 2) * (1 - q) - (from?.y ?? innerHeight - 48) * q) * k,
        z,
      )
      a.face.rotation.set(-0.3 * q, 0.55 * q, 0)
      a.face.scale.setScalar(s)
      a.slab.position.copy(a.face.position)
      a.slab.quaternion.copy(a.face.quaternion)
      a.slab.scale.setScalar(s)
    })
  let last = '',
    lastAt = 0
  for (const o of stage.icons) {
    o.el.onclick = (e) => {
      for (const item of stage.icons) item.el.classList.toggle('selected', item === o)
      if (!e.detail || e.detail === 2 || (last === o.id && performance.now() - lastAt < 420)) {
        open(o.id)
        last = ''
        return
      }
      last = o.id
      lastAt = performance.now()
    }
  }
  return {
    open,
    focus,
    active,
    windows,
    close,
    min,
    max,
    subscribe(fn: () => void) {
      notify = fn
    },
  }
}
export type WM = ReturnType<typeof manager>
