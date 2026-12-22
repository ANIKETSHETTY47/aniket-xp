import { useState } from 'react'
import { Explorer } from './kit'
import { Icon } from '../Icons'
import { type Open } from '../catalog'
const files = [
  [
    'Assistant_to_the_Regional_Manager.txt',
    'The Office · Scranton\n\nOne missing stapler. Last seen near a bowl of jelly.\n\nTry scranton in Run...',
  ],
  ['final_final_v7.txt', 'This is definitely the last revision. See final_final_v8.txt for changes.'],
  ['dns_was_fine.log', '08:01   It cannot be DNS.\n08:02   It was DNS.'],
  ['obsolete-backup.bak', 'An empty backup is very fast to restore.'],
]
export function Recycle({ open, readFile }: { open: Open; readFile: (s: string) => void }) {
  const [list, set] = useState(files),
    [sel, pick] = useState(0),
    [confirm, ask] = useState(''),
    [menu, context] = useState<number[] | null>(null)
  const file = list[sel]
  const show = () => file && readFile(file[0] + '\n\n' + file[1])
  const empty = () => list.length && ask('Empty Recycle Bin')
  const remove = () => file && ask('Delete')
  const restore = () => file && ask('Restore')
  const actions = { 'Open in Notepad': show, Restore: restore, Delete: remove }
  return (
    <Explorer
      id="bin"
      open={open}
      status={list.length + ' object(s)'}
      tools={
        <button disabled={!list.length} onClick={empty}>
          <Icon id="bin" /> Empty Recycle Bin
        </button>
      }
      extra={
        <>
          <button onClick={empty}>Empty Recycle Bin</button>
          <button onClick={restore}>Restore this item</button>
        </>
      }
      actions={{
        File: { ...actions, 'Empty Recycle Bin': empty },
        Edit: {
          'Reset sample files': () => {
            set(files)
            pick(0)
          },
        },
      }}
    >
      <div className="recycled" onClick={() => context(null)}>
        <div className="cols">
          Name <span>Original Location</span>
          <span>Size</span>
        </div>
        {list.map(([name, text], i) => (
          <button
            key={name}
            aria-pressed={i === sel}
            onClick={() => pick(i)}
            onDoubleClick={() => readFile(text)}
            onContextMenu={(e) => {
              e.preventDefault()
              pick(i)
              const r = e.currentTarget.closest('.body')!.getBoundingClientRect()
              context([
                Math.min(r.width - 187, e.clientX - r.left),
                Math.min(r.height - 132, e.clientY - r.top),
              ])
            }}
          >
            <Icon id="notepad" size={38} />
            {name}
            <span>My Documents</span>
            <span>{new Blob([text]).size} bytes</span>
          </button>
        ))}
        {!list.length && <p>The Recycle Bin is empty.</p>}
        {menu && (
          <div className="fileMenu" style={{ left: menu[0], top: menu[1] }}>
            {Object.entries(actions).map(([label, f]) => (
              <button key={label} onClick={f}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {confirm && (
        <div className="dialog">
          <strong>{confirm}</strong>
          <p>
            {confirm === 'Empty Recycle Bin' ? 'Delete all sample files?' : confirm + ' ' + file[0] + '?'}
          </p>
          <button
            onClick={() => {
              set(confirm === 'Empty Recycle Bin' ? [] : list.filter((f) => f !== file))
              pick(0)
              ask('')
              if (confirm === 'Restore') show()
            }}
          >
            Yes
          </button>{' '}
          <button onClick={() => ask('')}>No</button>
        </div>
      )}
    </Explorer>
  )
}
