import { useState, type ReactNode, useEffect, useRef } from 'react'
import { Icon } from '../Icons'
import { titles, projects, games, ids, type App, type Open } from '../catalog'
export type Menus = Record<string, Record<string, () => void>>
export function Menu({ items }: { items: Menus }) {
  const [active, pick] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) pick('')
    }
    window.addEventListener('pointerdown', outside)
    return () => window.removeEventListener('pointerdown', outside)
  }, [])
  return (
    <div ref={ref} className="menubar">
      {Object.keys(items).map((s) => (
        <div key={s}>
          <button onClick={() => pick(active === s ? '' : s)} onPointerEnter={() => active && pick(s)}>
            {s}
          </button>
          {active === s && (
            <div>
              {Object.entries(items[s]).map(([label, run]) => (
                <button
                  key={label}
                  onClick={() => {
                    pick('')
                    run()
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
export function Explorer({
  id,
  open,
  children,
  items = [],
  extra,
  tools,
  actions = {},
  status,
}: {
  id: App
  open: Open
  children?: ReactNode
  items?: App[]
  extra?: ReactNode
  tools?: ReactNode
  actions?: Menus
  status?: string
}) {
  const [details, view] = useState(false),
    [history, set] = useState([id]),
    [index, go] = useState(0)
  const current = history[index]
  function visit(next: App) {
    if (next !== current) {
      set([...history.slice(0, index + 1), next])
      go(index + 1)
    }
  }
  const home = () => visit('computer')
  const toggle = () => view(!details)
  const contents =
    current === id
      ? items
      : current === 'games'
        ? games
        : current === 'projects'
          ? ids
          : (['projects', 'resume', 'games', 'pictures', 'bin', 'certs'] as App[])
  const menus: Menus = {
    File: { 'My Computer': home, ...actions.File },
    Edit: {
      'Select all': () => {
        const r = document.createRange()
        const section = document.querySelector('.app-' + id + ' .folder')!
        r.selectNodeContents(section)
        window.getSelection()?.removeAllRanges()
        window.getSelection()?.addRange(r)
      },
      ...actions.Edit,
    },
    View: { Tiles: () => view(false), Details: () => view(true), ...actions.View },
    Help: { 'About Aniket XP': () => open('welcome'), ...actions.Help },
  }
  return (
    <div className={'suite ' + (details ? 'details' : 'tiles')}>
      <Menu items={menus} />
      <div className="toolbar">
        <button disabled={!index} onClick={() => go(index - 1)}>
          <i>←</i> Back
        </button>
        <button disabled={index >= history.length - 1} onClick={() => go(index + 1)}>
          <i>→</i> Forward
        </button>
        <button onClick={home}>
          <Icon id="projects" size={23} /> Up
        </button>
        {current === id && tools}
        <button onClick={toggle}>
          <Icon id="notepad" /> Views ▾
        </button>
      </div>
      <div className="addressbar">
        Address{' '}
        <span>
          <Icon id={current} />　{titles[current]}
        </span>
        <button onClick={() => open(current)}>Go ➜</button>
      </div>
      <div className="explorer">
        <aside>
          <strong>{current === 'bin' ? 'Recycle Bin' : 'File and Folder'} Tasks</strong>
          <section>
            {current === id && extra}
            <button onClick={toggle}>Change view</button>
            <button onClick={() => open('contact')}>Contact Aniket</button>
          </section>
          <strong>Other Places</strong>
          <section>
            {(['computer', 'projects', 'games', 'resume'] as App[]).map((k) => (
              <button
                key={k}
                onClick={() => (['computer', 'projects', 'games'].includes(k) ? visit(k) : open(k))}
              >
                <Icon id={k} />
                {titles[k]}
              </button>
            ))}
          </section>
          <strong>Details</strong>
          <section>
            {titles[current]}
            <br />
            {contents.length ? contents.length + ' objects' : status}
          </section>
        </aside>
        <div className="folder">
          {current === id && children}
          {!!contents.length && (
            <div className="fileset">
              {contents.map((k, i) => (
                <button key={k} onClick={() => open(k)}>
                  <Icon id={k} size={details ? 21 : 43} />
                  <span>
                    <b>{titles[k]}</b>
                    <small>
                      {projects[k as keyof typeof projects]?.[0] ||
                        (games.includes(k as (typeof games)[number])
                          ? [
                              'Clear the field',
                              'Klondike',
                              'Gravity arcade',
                              'Collect apples',
                              'Sort mail',
                              'Flip discs',
                              'Type the news',
                              'Route a packet',
                              'Repair replicas',
                              'Patch the rack',
                            ][i]
                          : 'System folder')}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="statusbar">
        {(current === id && status) || contents.length + ' object(s)'}　 |　 {titles[current]}
      </div>
    </div>
  )
}
