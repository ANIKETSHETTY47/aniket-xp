import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useBoombox } from './Audio'
import {
  email,
  github,
  ids,
  projects,
  linkedin,
  art,
  stories,
  places,
  timeAt,
  titles,
  read,
  save,
  paths,
  type App,
  type Place,
} from './catalog'
import { optics } from './optics'
import './room.css'
const VIRTUAL_W = 1024
const jokes: Record<string, string> = {
  jelly: 'Evidence A. A stapler preserved in amber jelly.',
  bear: 'My most patient code reviewer.',
  toy: 'Mumbai traffic. Estimated arrival tomorrow.',
  plant: 'Uptime depends on water.',
  mug: 'World’s Best Boss. Self-certified.',
  bot: 'All systems ready. Try “help” in Command Prompt.',
  lights: 'Party mode • 8 seconds',
}
type View = Awaited<ReturnType<typeof optics>>
function Studio() {
  const [place, setPlace] = useState<Place>(read('place') === 'india' ? 'india' : 'eire'),
    [now, clock] = useState(new Date()),
    [lane, drawer] = useState(location.pathname === '/quick'),
    [poster, show] = useState<keyof typeof stories>(),
    [toast, say] = useState(''),
    [phase, setPhase] = useState('loading'),
    [lamp, shine] = useState(true),
    [wide, widen] = useState(false),
    [failure, fail] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null),
    tip = useRef<HTMLDivElement>(null),
    preview = useRef<HTMLImageElement>(null),
    video = useRef<HTMLVideoElement>(null),
    frame = useRef<HTMLIFrameElement>(null),
    view = useRef<View>(undefined),
    timer = useRef(0),
    drag = useRef({ x: 0, pan: 0, moved: false }),
    pan = useRef(0)
  const audio = useBoombox(place)
  const direct = Object.entries(paths).find(([, p]) => p === location.pathname)?.[0]
  const send = (action: string, value = '') =>
    frame.current?.contentWindow?.postMessage({ action, value }, location.origin)
  function message(text: string) {
    say(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 2900)
  }
  function change(city: Place) {
    setPlace(city)
    save('place', city)
    send('place', city)
    view.current?.change(city)
    message(city === 'eire' ? 'Ireland • Golden hour' : 'Mumbai • Monsoon dusk')
  }
  function align(w: number, h: number) {
    const f = frame.current!
    Object.assign(f.style, {
      width: VIRTUAL_W + 'px',
      height: Math.round((VIRTUAL_W * h) / w) + 'px',
      transform: 'translate(-50%,-50%) scale(' + w / VIRTUAL_W + ')',
    })
  }
  async function film(back = false) {
    if (!view.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const v = video.current!,
      img = preview.current!,
      path = view.current.film
    let running = true
    function register(mediaTime: number) {
      if (!running) return
      const i = Math.min(path.length - 1, Math.round(mediaTime * 24))
      const [x, y, w, h, lip] = path[back ? path.length - i - 1 : i]
      const cut = (100 * lip) / w
      Object.assign(img.style, {
        left: x * 100 + '%',
        top: y * 100 + '%',
        width: w * 100 + '%',
        height: h * 100 + '%',
        clipPath: 'polygon(0 0,100% 0,' + (100 - cut) + '% 100%,' + cut + '% 100%)',
      })
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, frame) => register(frame.mediaTime))
      else requestAnimationFrame(() => register(v.currentTime))
    }
    v.src = '/' + (back ? 'back' : '') + place + (lamp ? 'On' : 'Off') + '.mp4'
    await new Promise<void>((resolve) => {
      const finish = () => {
        running = false
        img.hidden = true
        clearTimeout(limit)
        v.onended = v.onerror = v.onplaying = null
        resolve()
      }
      const limit = setTimeout(finish, 4200)
      v.onended = v.onerror = finish
      v.onplaying = () => {
        v.style.visibility = 'visible'
        register(0)
        img.hidden = false
      }
      v.play().catch(finish)
    })
  }
  async function enter(key = 'desk', fast = false) {
    drawer(false)
    show(undefined)
    setPhase('moving')
    say('')
    tip.current!.hidden = true
    const f = frame.current!
    const app = Object.hasOwn(titles, key) ? key : ''
    view.current?.pointer()
    if (!fast) await film()
    pan.current = 0
    canvas.current!.style.marginLeft = '0px'
    if (view.current) view.current.setFocus(1)
    else {
      const w = Math.min(innerWidth * 0.98, innerHeight * 1.22)
      align(w, w * 0.755)
    }
    video.current!.style.visibility = 'hidden'
    if (!f.hasAttribute('src')) {
      f.src = '/crt/desktop.html' + (app || fast ? '?fast&app=' + app : '')
    } else {
      send('enter', key)
      setPhase('inside')
    }
  }
  async function leave() {
    setPhase('moving')
    send('sleep')
    widen(false)
    view.current?.widen(0.0001)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      await new Promise((r) => setTimeout(r, 315))
    await film(true)
    video.current!.style.visibility = 'hidden'
    view.current?.pointer()
    view.current?.setFocus(0)
    setPhase('room')
  }
  function hit(key: string) {
    tip.current!.hidden = true
    if (key === 'view') change(place === 'eire' ? 'india' : 'eire')
    else if (key === 'lamp') shine(view.current!.lamp())
    else if (key === 'radio') {
      audio.toggle()
      message(audio.on ? 'Radio off' : 'Boombox • ' + places[place])
    } else if (key in jokes) {
      message(jokes[key])
      if (key === 'lights') view.current?.party()
      if (key === 'bot') view.current?.wake()
    } else if (art.includes(key as keyof typeof stories)) show(key as keyof typeof stories)
    else enter(key)
  }
  useEffect(() => {
    const t = setInterval(() => clock(new Date()), 5000)
    function ready() {
      setPhase('room')
      if (view.current && (location.pathname === '/desktop' || (direct && direct !== 'quick')))
        enter(direct, true)
    }
    optics(canvas.current!, place)
      .then((api) => {
        view.current = api
        api.align = align
        ready()
      })
      .catch((e) => {
        console.warn('Room fallback', e)
        fail(true)
        drawer(true)
        ready()
      })
    function event(e: MessageEvent) {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return
      const { action, value } = e.data || {}
      if (action === 'ready') {
        setPhase('inside')
        send('place', read('place') || 'eire')
      }
      if (action === 'party') view.current?.party()
      if (action === 'place' && (value === 'eire' || value === 'india')) change(value)
    }
    addEventListener('message', event)
    return () => {
      clearInterval(t)
      removeEventListener('message', event)
    }
  }, [])
  useEffect(() => {
    Object.assign(window, { xpAudio: audio })
    send('audio')
  })
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        show(undefined)
        drawer(false)
        if (phase === 'inside') leave()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  return (
    <main
      data-wide={wide}
      data-fallback={failure}
      className={phase}
      style={{ backgroundImage: 'url(/' + place + '-projA' + (lamp ? '' : '_off') + '.webp)' }}
    >
      <canvas
        id="room"
        ref={canvas}
        aria-label="Aniket’s studio"
        onPointerLeave={() => {
          tip.current!.hidden = true
          view.current?.pointer()
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, pan: pan.current, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (phase !== 'room' || !view.current) return
          const v = view.current,
            t = tip.current!,
            { clientX: x, clientY: y } = e
          if (e.currentTarget.hasPointerCapture(e.pointerId) && Math.abs(x - drag.current.x) > 6) {
            const max = Math.max(0, (canvas.current!.clientWidth - innerWidth) / 2)
            drag.current.moved = true
            pan.current = Math.max(-max, Math.min(max, drag.current.pan + x - drag.current.x))
            canvas.current!.style.marginLeft = pan.current + 'px'
            t.hidden = true
            return
          }
          v.pointer((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
          const h = v.pick(x, y)
          t.hidden = !h
          e.currentTarget.style.cursor = h ? 'pointer' : 'default'
          if (h) {
            t.textContent = h.label
            t.style.left = Math.max(6, Math.min(innerWidth - t.offsetWidth - 7, x + 14)) + 'px'
            t.style.top = Math.min(innerHeight - 48, y + 19) + 'px'
          }
        }}
        onPointerUp={(e) => {
          if (phase !== 'room' || drag.current.moved) return
          const h = view.current?.pick(e.clientX, e.clientY)
          if (h) hit(h.key)
        }}
      />
      <div className="film">
        <video muted playsInline ref={video} />
        <img ref={preview} src="/desktop.png" alt="" hidden />
      </div>
      <iframe ref={frame} title="Aniket XP" allow="autoplay" tabIndex={phase === 'inside' ? 0 : -1} />
      <div id="tip" ref={tip} hidden />
      {phase === 'loading' && <div className="loadingLabel">Warming up the CRT…</div>}
      {phase === 'room' && (
        <>
          <nav>
            <button onClick={() => drawer(!lane)}>In a hurry?　↗</button>
            <button onClick={() => hit('view')}>
              {places[place]}　{timeAt(place, now)}
            </button>
          </nav>
          <footer>
            <button onClick={() => (failure ? drawer(true) : enter())}>
              {failure ? 'Portfolio links' : 'Use computer　↵'}
            </button>
            <button onClick={() => hit('radio')}>{audio.on ? 'Ⅱ' : '▶'}　Radio</button>
          </footer>
        </>
      )}
      {phase === 'inside' && (
        <nav>
          <button onClick={leave}>← Room</button>
          <button
            onClick={() => {
              view.current?.widen(wide ? 1 : 0.0001)
              widen(!wide)
            }}
          >
            {wide ? 'Zoom in' : 'See desk'}
          </button>
        </nav>
      )}
      {lane && phase === 'room' && (
        <aside id="lane">
          <button className="close" onClick={() => drawer(false)}>
            ×
          </button>
          <h2>Aniket Shetty</h2>
          <p>
            Cloud infrastructure engineer
            <br />
            Newbridge, Ireland
          </p>
          {failure
            ? ids.map((id) => (
                <a key={id} href={github + '/' + projects[id][0]}>
                  {titles[id]} ↗
                </a>
              ))
            : (['projects', 'resume', 'about', 'certs', 'contact', 'games', 'music'] as App[]).map((id) => (
                <button key={id} onClick={() => enter(id, true)}>
                  {titles[id]}　→
                </button>
              ))}
          <a download href="/Aniket-Shetty.pdf">
            Download résumé ↓
          </a>
          <a href={'mailto:' + email}>{email}</a>
          <a href={linkedin}>LinkedIn ↗</a>
          {failure && <small>Open this site in a WebGL 2 browser for the interactive room.</small>}
        </aside>
      )}
      {poster && (
        <div id="lb" onClick={() => show(undefined)}>
          <button className="close">×</button>
          <img src={'/' + poster + '.webp'} alt={titles[poster]} />
          <div>
            <h2>{titles[poster]}</h2>
            {stories[poster]}
          </div>
        </div>
      )}
      {toast && phase === 'room' && <div role="status">{toast}</div>}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Studio />)
