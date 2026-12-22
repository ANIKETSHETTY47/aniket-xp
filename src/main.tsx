import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Minus, Square, X, Volume2, VolumeX, ArrowLeft, Power, Copy } from 'lucide-react'
import { type App, type Place, read, save, titles, paths, places, startApps } from './catalog'
import { Apps, type Shared, Clock } from './Apps'
import { Icon } from './Icons'
import { Room, secrets } from './Room'
import { useBoombox } from './Audio'
import './style.css'

function route() {
  const path = location.pathname.replace(/\/$/, '')
  const app = (Object.keys(paths) as App[]).find((k) => paths[k] === path)
  return { desktop: path === '/desktop', stack: app ? [app] : ([] as App[]) }
}
type WindowProps = Shared & {
  id: App
  close: () => void
  hidden: boolean
  focus: () => void
  minimize: () => void
  layer: number
  active: boolean
}
function Program({ id, close, hidden, focus, minimize, layer, active, ...shared }: WindowProps) {
  const [full, max] = useState(false),
    [pos, move] = useState<{ left: number; top: number }>()
  const grab = useRef<[number, number]>([0, 0]),
    win = useRef<HTMLDivElement>(null)
  function clamp(left: number, top: number) {
    move({
      left: Math.max(
        0,
        Math.min(left, win.current!.parentElement!.clientWidth - win.current!.offsetWidth),
      ),
      top: Math.max(
        0,
        Math.min(top, win.current!.parentElement!.clientHeight - 42 - win.current!.offsetHeight),
      ),
    })
  }
  useEffect(() => {
    const fit = () => {
      if (pos && !full && win.current?.offsetWidth) clamp(pos.left, pos.top)
    }
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [pos, full])
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId) && !full)
      clamp(e.clientX - grab.current[0], e.clientY - grab.current[1])
  }
  return (
    <div
      ref={win}
      role="dialog"
      aria-label={titles[id]}
      hidden={hidden}
      className={'program app-' + id + (full ? ' max' : '') + (active ? '' : ' inactive')}
      style={{ zIndex: layer, ...(pos && !full ? { ...pos, transform: 'none' } : {}) }}
      onPointerDownCapture={focus}
      onFocusCapture={focus}
    >
      <div
        className="titlebar"
        onDoubleClick={() => max(!full)}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          const r = win.current!.getBoundingClientRect(),
            parent = win.current!.parentElement!.getBoundingClientRect()
          grab.current = [e.clientX - r.left + parent.left, e.clientY - r.top + parent.top]
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={drag}
      >
        <Icon id={id} />
        <b>{titles[id]}</b>
        <button aria-label="Minimize" onClick={minimize}>
          <Minus />
        </button>
        <button
          className="maximize"
          aria-label={full ? 'Restore' : 'Maximize'}
          onClick={() => max(!full)}
        >
          {full ? <Copy /> : <Square />}
        </button>
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <div className="body">
        <Apps id={id} {...shared} />
      </div>
    </div>
  )
}
function Desktop({
  home,
  scranton,
  miniature = false,
  ...shared
}: Shared & { home: () => void; scranton: boolean; miniature?: boolean }) {
  const [list, order] = useState<App[]>(['welcome']),
    [mini, hide] = useState<App[]>([]),
    [menu, toggle] = useState(false)
  const active = list.filter((k) => !mini.includes(k)).at(-1)
  function raise(id: App) {
    order((ls) => (ls.at(-1) === id ? ls : [...ls.filter((x) => x !== id), id]))
    hide((m) => (m.includes(id) ? m.filter((k) => k !== id) : m))
    toggle(false)
  }
  function close(id: App) {
    order((ls) => ls.filter((k) => k !== id))
    hide((m) => m.filter((k) => k !== id))
  }
  useEffect(() => {
    if (miniature) return
    const esc = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        raise('terminal')
        return
      }
      if (e.key === 'Escape') {
        if (menu) toggle(false)
        else if (active) close(active)
        else home()
      }
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })
  const shortcut = (k: App) => (
    <button onClick={() => raise(k)} key={k}>
      <Icon id={k} />
      {titles[k]}
    </button>
  )
  return (
    <main
      className={'desktop ' + (scranton ? 'scranton' : shared.place)}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest('.start, .menu')) toggle(false)
      }}
    >
      <nav className="shortcuts">
        {(
          [
            'computer',
            'about',
            'projects',
            'resume',
            'terminal',
            'music',
            'games',
            'contact',
            'bin',
          ] as App[]
        ).map(shortcut)}
      </nav>

      {list.map((id, i) => (
        <Program
          {...shared}
          key={id}
          open={raise}
          id={id}
          layer={i + 3}
          active={active === id}
          hidden={mini.includes(id)}
          close={() => close(id)}
          focus={() => {
            if (active !== id) raise(id)
          }}
          minimize={() => hide((m) => [...m, id])}
        />
      ))}
      {menu && (
        <section className="menu">
          <header>
            <Icon id="about" /> Aniket Shetty
          </header>
          <div>{startApps.map(shortcut)}</div>
          <footer>
            <button onClick={home}>
              <Power /> Return to room
            </button>
          </footer>
        </section>
      )}
      <div className="taskbar">
        <button className="start" onClick={() => toggle(!menu)} aria-expanded={menu}>
          <img alt="" src="/xp.svg" />
          start
        </button>
        <div className="tasks">
          {list.map((k) => (
            <button
              key={k}
              aria-pressed={active === k}
              onClick={() => (active === k ? hide((m) => [...m, k]) : raise(k))}
            >
              <Icon id={k} />
              <span>{titles[k]}</span>
            </button>
          ))}
        </div>
        <div className="tray">
          <button onClick={() => raise('music')} aria-label="Sound settings">
            {shared.audio.on ? <Volume2 /> : <VolumeX />}
          </button>
          <button onClick={() => raise('clock')}>
            <Clock place={shared.place} />
          </button>
        </div>
      </div>
    </main>
  )
}
function Modal({ id, back, close, ...shared }: Shared & { id: App; back: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={titles[id]}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <header>
          <Icon id={id} />
          <b>{titles[id]}</b>
          <button onClick={close} aria-label={back ? 'Back' : 'Close'}>
            {back ? <ArrowLeft /> : <X />}
          </button>
        </header>
        <div className="content">
          <Apps {...shared} id={id} />
        </div>
      </div>
    </dialog>
  )
}
function Station({
  home,
  scranton,
  lit,
  ...shared
}: Shared & { home: () => void; scranton: boolean; lit: boolean }) {
  const [full, set] = useState(matchMedia('(max-width: 760px), (max-height: 510px)').matches)
  return (
    <div className={'station ' + (full ? 'fullscreen' : '')}>
      <div
        className="shell"
        style={{ backgroundImage: 'url(/crt' + shared.place + (lit ? 'On' : 'Off') + '.webp)' }}
      >
        <div className="glass-panel">
          <Desktop home={home} scranton={scranton} {...shared} />
        </div>
      </div>
      <button className="back glass" onClick={home}>
        <ArrowLeft /> Back to room
      </button>
      <button className="expand glass" onClick={() => set(!full)}>
        {full ? 'Show monitor' : 'Full screen'}
      </button>
    </div>
  )
}
function Site() {
  const [page, set] = useState(route),
    [city, change] = useState<Place>(read('place') === 'india' ? 'india' : 'eire')
  const [found, discover] = useState(() => secrets.filter((s) => read('found')?.split(',').includes(s)))
  const [lit, lamp] = useState(true),
    [returning, reverse] = useState(false)
  const [scranton, theme] = useState(false),
    [message, notify] = useState('')
  const timer = useRef<number>(0)
  const audio = useBoombox(city)
  function toast(s: string) {
    notify(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 3100)
  }
  function find(s: string) {
    if (found.includes(s)) return
    const f = [...found, s]
    discover(f)
    save('found', f.join(','))
    if (f.length === secrets.length)
      setTimeout(() => toast('All secrets found. Assistant to the Regional Manager unlocked!'), 450)
  }
  function nav(desktop: boolean, stack: App[] = [], push = true) {
    const next = { desktop, stack }
    const link = desktop ? '/desktop' : paths[stack.at(-1)!] || '/'
    if (push) history.pushState(next, '', link)
    else history.replaceState(next, '', link)
    set(next)
  }
  useEffect(() => {
    const pop = () => {
      reverse(false)
      set(history.state?.stack ? history.state : route())
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  const current = page.stack.at(-1)
  useEffect(() => {
    document.title =
      (current ? titles[current] + ' · ' : '') +
      'Aniket XP · Aniket Shetty, Cloud Infrastructure Engineer'
  }, [current])
  const shared: Shared = {
    audio,
    place: city,
    find,
    open: (id) => {
      const n = page.stack.indexOf(id)
      nav(false, n < 0 ? [...page.stack, id] : page.stack.slice(0, n + 1))
    },
    move: (p) => {
      change(p)
      save('place', p)
      if (!page.desktop && current) nav(false)
      toast(places[p] + (p === 'india' ? ' · Monsoon' : ' · Golden hour'))
    },
    secret: () => {
      find('scranton')
      theme((s) => !s)
      toast('Scranton theme ' + (scranton ? 'off' : 'on'))
    },
  }
  return (
    <>
      {page.desktop ? (
        <Station
          lit={lit}
          {...shared}
          home={() => {
            reverse(true)
            nav(false)
          }}
          scranton={scranton}
        />
      ) : (
        <Room
          {...shared}
          initialLight={lit}
          returning={returning}
          preview={<Desktop {...shared} home={() => {}} scranton={scranton} miniature />}
          enter={(lit) => {
            reverse(false)
            notify('')
            lamp(lit)
            nav(true)
          }}
          count={found.length}
          toast={toast}
        />
      )}
      {current && (
        <Modal
          {...shared}
          key={current}
          id={current}
          back={page.stack.length > 1}
          close={() => nav(false, page.stack.slice(0, -1), false)}
        />
      )}
      <div className={'toast ' + (message ? 'show' : '')} role="status">
        {message}
      </div>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Site />)
