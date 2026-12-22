import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Menu } from './kit'
const tools = ['Pencil', 'Brush', 'Eraser', 'Fill', 'Pick Colour', 'Line', 'Rectangle', 'Ellipse']
const colors =
  '000000 808080 800000 808000 008000 008080 000080 800080 808040 004040 0080ff 004080 4000ff 804000 ffffff c0c0c0 ff0000 ffff00 00ff00 00ffff 0000ff ff00ff ffff80 00ff80 80ffff 8080ff ff0080 ff8040'
    .split(' ')
    .map((s) => '#' + s)
const W = 680,
  H = 410
function fill(image: ImageData, x: number, y: number, color: string) {
  const buf = new Uint32Array(image.data.buffer)
  const v = parseInt(color.slice(1), 16)
  const replacement = (0xff000000 | ((v & 255) << 16) | (v & 65280) | (v >> 16)) >>> 0
  const original = buf[y * W + x]
  if (original === replacement) return
  const stack = [y * W + x]
  while (stack.length) {
    const i = stack.pop()!
    if (i < 0 || i >= buf.length || buf[i] !== original) continue
    buf[i] = replacement
    stack.push(i - W, i + W)
    if (i % W) stack.push(i - 1)
    if (i % W !== W - 1) stack.push(i + 1)
  }
}
export function Paint() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [tool, choose] = useState(0),
    [size, set] = useState(3),
    [fg, primary] = useState('#000000'),
    [bg, secondary] = useState('#ffffff'),
    [mode, change] = useState(0),
    [zoom, scale] = useState(1),
    [info, tell] = useState('')
  const undo = useRef<ImageData[]>([]),
    redo = useRef<ImageData[]>([]),
    start = useRef([0, 0]),
    right = useRef(false)
  const ctx = () => canvas.current!.getContext('2d', { willReadFrequently: true })!
  const snapshot = () => ctx().getImageData(0, 0, W, H)
  function remember() {
    undo.current.push(snapshot())
    if (undo.current.length > 28) undo.current.shift()
    redo.current = []
  }
  function step(back = true) {
    const from = back ? undo : redo,
      to = back ? redo : undo
    const im = from.current.pop()
    if (im) {
      to.current.push(snapshot())
      ctx().putImageData(im, 0, 0)
    }
  }
  function clear() {
    ctx().fillStyle = bg
    ctx().fillRect(0, 0, W, H)
  }
  useEffect(() => {
    clear()
  }, [])
  function invert() {
    remember()
    let im = snapshot()
    for (let i = 0; i < im.data.length; i++) if (i % 4 !== 3) im.data[i] = 255 - im.data[i]
    ctx().putImageData(im, 0, 0)
  }
  function save() {
    const a = document.createElement('a')
    a.download = 'Untitled.png'
    a.href = canvas.current!.toDataURL()
    a.click()
  }
  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const c = ctx(),
      el = e.currentTarget,
      r = el.getBoundingClientRect()
    let x = Math.max(0, Math.min(W - 1, Math.floor(((e.clientX - r.left) * W) / r.width))),
      y = Math.max(0, Math.min(H - 1, Math.floor(((e.clientY - r.top) * H) / r.height)))
    const down = e.type === 'pointerdown'
    if (down) {
      right.current = e.button === 2
      start.current = [x, y]
      if (tool === 4) {
        const rgb = c.getImageData(x, y, 1, 1).data
        ;(right.current ? secondary : primary)(
          '#' +
            Array.from(rgb.slice(0, 3))
              .map((v) => v.toString(16).padStart(2, '0'))
              .join(''),
        )
        choose(0)
        return
      }
      remember()
      if (tool === 3) {
        let im = snapshot()
        fill(im, x, y, right.current ? bg : fg)
        c.putImageData(im, 0, 0)
        return
      }
      el.setPointerCapture(e.pointerId)
    } else if (!el.hasPointerCapture(e.pointerId)) return
    const [a, b] = start.current,
      ink = right.current ? bg : fg,
      alt = right.current ? fg : bg
    c.strokeStyle = tool === 2 ? alt : ink
    c.fillStyle = mode === 2 ? ink : alt
    c.lineWidth = tool === 0 ? 1 : tool === 2 ? size * 3 : size
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (tool >= 5) c.putImageData(undo.current.at(-1)!, 0, 0)
    if (e.shiftKey && tool >= 5) {
      let length = Math.max(Math.abs(x - a), Math.abs(y - b))
      if (tool === 5) {
        const angle = (Math.round((Math.atan2(y - b, x - a) * 4) / Math.PI) * Math.PI) / 4
        x = a + Math.cos(angle) * length
        y = b + Math.sin(angle) * length
      } else {
        x = a + Math.sign(x - a || 1) * length
        y = b + Math.sign(y - b || 1) * length
      }
    }
    c.beginPath()
    if (tool === 6) c.rect(a, b, x - a, y - b)
    else if (tool === 7)
      c.ellipse((a + x) / 2, (b + y) / 2, Math.abs(a - x) / 2, Math.abs(b - y) / 2, 0, 0, Math.PI * 2)
    else {
      c.moveTo(a, b)
      c.lineTo(x + 0.001, y + 0.001)
    }
    if (tool > 5 && mode) c.fill()
    if (tool < 6 || mode !== 2) c.stroke()
    if (tool < 3) start.current = [x, y]
    if (e.type === 'pointerup') el.releasePointerCapture(e.pointerId)
  }
  return (
    <div
      className="paintApp"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.metaKey || e.ctrlKey) {
          if (e.key === 'z') step(!e.shiftKey)
          if (e.key === 'y') step(false)
        }
      }}
    >
      <Menu
        items={{
          File: {
            New: () => {
              remember()
              clear()
            },
            'Save as PNG': save,
          },
          Edit: { Undo: () => step(), Redo: () => step(false) },
          View: { 'Normal Size': () => scale(1), 'Large Size': () => scale(2) },
          Image: {
            'Invert Colours': invert,
            'Clear Image': () => {
              remember()
              clear()
            },
          },
          Help: {
            'Paint Help': () =>
              tell(
                'Right-click for the secondary colour. Hold Shift to constrain lines, circles and squares.',
              ),
          },
        }}
      />
      <main>
        <aside>
          {tools.map((label, i) => (
            <button
              key={i}
              title={label}
              aria-label={label}
              aria-pressed={i === tool}
              onClick={() => choose(i)}
            >
              {['✎', '🖌︎', '▰', '◩', '⚗', '╱', '▭', '◯'][i]}
            </button>
          ))}
          <section>
            {[1, 3, 6, 10].map((s) => (
              <button key={s} aria-label={'Size ' + s} aria-pressed={size === s} onClick={() => set(s)}>
                <i style={{ height: s }} />
              </button>
            ))}
          </section>
          {tool >= 6 &&
            ['Outline', 'Both', 'Solid'].map((m, i) => (
              <button key={m} aria-pressed={mode === i} onClick={() => change(i)}>
                {m}
              </button>
            ))}
        </aside>
        <section>
          <canvas
            ref={canvas}
            width={W}
            height={H}
            style={{ width: W * zoom, height: H * zoom }}
            onPointerDown={draw}
            onPointerMove={draw}
            onPointerUp={draw}
          />
        </section>
      </main>
      <div className="palette">
        <div>
          <i style={{ background: bg }} />
          <i style={{ background: fg }} />
        </div>
        {colors.map((col) => (
          <button
            key={col}
            aria-label={col}
            style={{ background: col }}
            onClick={() => primary(col)}
            onContextMenu={(e) => {
              e.preventDefault()
              secondary(col)
            }}
          />
        ))}
      </div>
      <div className="statusbar">
        {info || tools[tool] + '　 |　 680 × 410 px　 |　 Shift constrains shapes'}
      </div>
    </div>
  )
}
