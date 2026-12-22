import { useRef, useState, type PointerEvent } from 'react'
import { type Open, type Place, read, save, github } from './catalog'
export function Paint() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [color, set] = useState('#153575')
  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      ctx = c.getContext('2d')!,
      r = c.getBoundingClientRect()
    if (e.type === 'pointerdown') {
      c.setPointerCapture(e.pointerId)
      ctx.beginPath()
    }
    if (!c.hasPointerCapture(e.pointerId)) return
    ctx.lineWidth = 6
    ctx.strokeStyle = color
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.lineTo(((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height)
    ctx.stroke()
  }
  return (
    <>
      <div className="row">
        <label>
          Ink <input type="color" value={color} onChange={(e) => set(e.target.value)} />
        </label>
        <button onClick={() => canvas.current!.getContext('2d')!.clearRect(0, 0, 800, 550)}>
          Clear
        </button>
        <button
          onClick={() => {
            const a = document.createElement('a')
            a.download = 'drawing.png'
            a.href = canvas.current!.toDataURL()
            a.click()
          }}
        >
          Save PNG
        </button>
      </div>
      <canvas
        className="paint"
        ref={canvas}
        width="800"
        height="550"
        onPointerDown={draw}
        onPointerMove={draw}
        onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
      />
    </>
  )
}
export function Notes() {
  const [note, set] = useState(() => read('note') ?? 'Before changing anything, check DNS.\n\n')
  return (
    <>
      <p>Personal scratchpad · saved in this browser</p>
      <textarea
        value={note}
        aria-label="Notepad"
        onChange={(e) => {
          set(e.target.value)
          save('note', e.target.value)
        }}
      />
    </>
  )
}
export function Terminal({
  open,
  move,
  secret,
}: {
  open: Open
  move: (p: Place) => void
  secret: () => void
}) {
  const [logs, log] = useState(['Aniket XP [Version 4.7]', 'Type help for available commands.']),
    [value, set] = useState('')
  const commands: Record<string, () => void> = {
    experience: () => open('computer'),
    projects: () => open('projects'),
    certs: () => open('certs'),
    education: () => open('computer'),
    resume: () => open('resume'),
    contact: () => open('contact'),
    github: () => window.open(github, '_blank', 'noopener'),
    mumbai: () => move('india'),
    ireland: () => move('eire'),
    scranton: secret,
  }
  const prompt = 'C:\\Users\\Aniket> '
  const field = useRef<HTMLInputElement>(null)
  return (
    <form
      className="cmd"
      onClick={() => field.current?.focus()}
      onSubmit={(e) => {
        e.preventDefault()
        const c = value.toLowerCase().trim()
        const handler = Object.hasOwn(commands, c) ? commands[c] : undefined
        const msg =
          c === 'help'
            ? 'whoami   ' +
              Object.keys(commands)
                .filter((k) => k !== 'scranton')
                .join('   ') +
              '   cls'
            : c === 'whoami'
              ? 'Aniket Shetty, cloud infrastructure engineer in Newbridge, Ireland.'
              : handler
                ? 'OK'
                : 'Unknown command. Type help.'
        log(c === 'cls' ? [] : [...logs.slice(-65), prompt + value, msg])
        set('')
        handler?.()
        requestAnimationFrame(() => field.current?.scrollIntoView({ block: 'nearest' }))
      }}
    >
      {logs.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
      <label>
        {prompt}
        <input
          ref={field}
          autoFocus
          spellCheck="false"
          autoComplete="off"
          aria-label="Command"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </form>
  )
}
