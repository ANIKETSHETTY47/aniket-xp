import { useRef, useState } from 'react'
import { type Open, type Place, read, save, github } from './catalog'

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
