import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AudioLines, Compass, Globe2, HelpCircle, Sparkles, VolumeX, X } from 'lucide-react'
import { Camera } from './Camera'
import { Clock, type Shared } from './Apps'
import { type App, places } from './catalog'
import frames from './path.json'
type Action =
  App | 'light' | 'desk' | 'view' | 'jelly' | 'toy' | 'bot' | 'plant' | 'bear' | 'mug' | 'bulbs'
type Spot = [number, number, number, number, Action, string, number?]
const spots: Spot[] = [
  [640, 417, 215, 173, 'desk', 'Use computer', -0.31],
  [803, 438, 90, 163, 'desk', 'Power on', -0.3],
  [1080, 157, 349, 280, 'view', 'Switch view', 0.4],
  [1210, 350, 125, 94, 'view', 'Switch view', 0.4],
  [249, 175, 127, 178, 'paper', 'Dunder Mifflin', 0.44],
  [402, 161, 142, 182, 'mumbai', 'Mumbai, India', 0.44],
  [597, 158, 120, 158, 'ireland', 'Ireland', 0.44],
  [704, 103, 60, 55, 'card0', 'Mumbai local', 0.44],
  [771, 137, 62, 55, 'card1', 'Ha’penny Bridge', 0.44],
  [777, 227, 51, 54, 'card2', 'Kubernetes', 0.44],
  [708, 206, 62, 52, 'card3', 'Private DNS', 0.44],
  [356, 330, 49, 45, 'card4', 'Evidence A', 0.44],
  [480, 395, 93, 123, 'light', 'Desk lamp', -0.29],
  [472, 485, 50, 67, 'light', 'Desk lamp', -0.22],
  [105, 410, 178, 115, 'music', 'Boombox', -0.16],
  [245, 414, 93, 113, 'globe', 'My journey'],
  [537, 471, 33, 45, 'resume', 'My résumé', -0.38],
  [935, 517, 132, 68, 'azure', 'Azure network lab', -0.44],
  [646, 545, 230, 43, 'terminal', 'Command Prompt', -0.6],
  [810, 550, 74, 60, 'paint', 'Paint', -0.6],
  [350, 550, 140, 48, 'gpu', 'Research notebook', -0.59],
  [468, 552, 74, 41, 'files', 'Project disks', -0.6],
  [373, 502, 84, 55, 'jelly', 'Stapler in jelly', -0.3],
  [519, 500, 51, 51, 'clock', 'World clock', -0.38],
  [885, 400, 63, 41, 'toy', 'Toy car', 0.19],
  [793, 323, 57, 58, 'bot', 'Robot'],
  [1092, 356, 114, 118, 'plant', 'Window plant', 0.3],
  [1020, 459, 94, 129, 'bear', 'Teddy bear', -0.27],
  [1090, 496, 67, 81, 'mug', 'Coffee mug', -0.43],
  [404, 433, 84, 67, 'computer', 'Reference books'],
  [744, 390, 36, 39, 'azure', 'Check DNS first', -0.35],
  [575, 493, 38, 34, 'kube', 'Rollback?', -0.34],
  [955, 378, 54, 64, 'certs', 'Graduation', 0.17],
  [320, 685, 158, 180, 'bag', 'Backpack', -0.7],
  [871, 684, 181, 137, 'gateway', 'Runbook archive', -0.72],
  [272, 291, 106, 38, 'bulbs', 'Fairy lights', 0.32],
  [630, 297, 138, 35, 'bulbs', 'Fairy lights', 0.32],
]
const messages = {
  toy: 'Mumbai traffic. Estimated arrival tomorrow.',
  bot: 'All systems ready. Try “help” in Command Prompt.',
  plant: 'Uptime depends on water.',
  bear: 'My most patient code reviewer.',
  mug: 'World’s Best Boss. Self-certified.',
  jelly: 'Identity confirmed. Dwight’s stapler.',
}
export const secrets = [...Object.keys(messages), 'inventory', 'bin', 'scranton', 'bulbs']
type Props = Shared & {
  initialLight: boolean
  returning: boolean
  preview: ReactNode
  count: number
  enter: (lit: boolean) => void
  toast: (s: string) => void
}
function screenStyle(i: number): CSSProperties {
  const [tl, tr, br, bl] =
    i === 0
      ? [
          [0.43192, 0.43129],
          [0.56808, 0.43129],
          [0.56654, 0.59146],
          [0.43346, 0.59146],
        ]
      : frames[i] || frames[0]
  const w = tr[0] - tl[0],
    margin = ((bl[0] - tl[0]) / w) * 100
  return {
    left: tl[0] * 100 + '%',
    top: tl[1] * 100 + '%',
    width: w * 100 + '%',
    height: (br[1] - tr[1]) * 100 + '%',
    clipPath: 'polygon(0 0,100% 0,' + (100 - margin) + '% 100%,' + margin + '% 100%)',
  }
}
export function Room({
  returning,
  initialLight,
  preview,
  open,
  move,
  place,
  audio,
  count,
  enter,
  toast,
  find,
}: Props) {
  const [lit, lamp] = useState(initialLight),
    [hints, hint] = useState(false),
    [guide, help] = useState(false),
    [glow, lights] = useState(false)
  const [back, reverse] = useState(returning && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [boot, power] = useState(false)
  const [locked, lock] = useState(back),
    [zoom, set] = useState(back),
    [frame, step] = useState(back ? frames.length - 1 : 0),
    [pop, bounce] = useState(false)
  const name = place + (lit ? 'On' : 'Off')
  const [still, show] = useState(name)
  const scene = useRef<HTMLDivElement>(null),
    view = useRef<HTMLDivElement>(null),
    film = useRef<HTMLVideoElement>(null)
  const latest = useRef(enter)
  latest.current = enter
  useEffect(() => {
    let active = true
    const img = new Image()
    img.onload = () => {
      if (active) show(name)
    }
    img.src = '/' + name + '.webp'
    return () => {
      active = false
    }
  }, [name])
  useEffect(() => {
    const el = view.current!
    const center = () => (el.scrollLeft = Math.max(0, (scene.current!.clientWidth - el.clientWidth) / 2))
    center()
    window.addEventListener('resize', center)
    return () => window.removeEventListener('resize', center)
  }, [])
  useEffect(() => {
    if (!zoom) return
    const v = film.current!
    let done = false
    const toFrame = (n: number) => {
      const j = Math.min(frames.length - 1, n)
      return back ? frames.length - 1 - j : j
    }
    const end = () => {
      if (done) return
      done = true
      if (back) {
        step(0)
        set(false)
        lock(false)
        reverse(false)
      } else latest.current(lit)
    }
    let id = 0
    function loop() {
      step(toFrame(Math.floor(v.currentTime * 24)))
      id = requestAnimationFrame(loop)
    }
    if (v.requestVideoFrameCallback) {
      function sync(_: number, meta: VideoFrameCallbackMetadata) {
        step(toFrame(Math.round(meta.mediaTime * 24)))
        id = v.requestVideoFrameCallback(sync)
      }
      id = v.requestVideoFrameCallback(sync)
    } else loop()
    const t = setTimeout(end, 4000)
    v.addEventListener('ended', end)
    if (back) v.playbackRate = 1.36
    v.play().catch(end)
    return () => {
      done = true
      if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(id)
      else cancelAnimationFrame(id)
      clearTimeout(t)
      v.removeEventListener('ended', end)
    }
  }, [zoom])
  function run(a: Action, isPower = false) {
    help(false)
    if (zoom || locked) return
    if (a === 'view') {
      move(place === 'india' ? 'eire' : 'india')
      return
    }
    if (a === 'light') {
      lamp(!lit)
      return
    }
    if (a === 'desk') {
      audio.chime()
      power(isPower)
      const closeup = new Image()
      closeup.src = '/crt' + still + '.webp'
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || still !== name) {
        enter(lit)
        return
      }
      const el = view.current!
      el.scrollLeft = Math.max(0, (scene.current!.clientWidth - el.clientWidth) / 2)
      lock(true)
      return
    }
    if (a === 'bulbs') {
      find(a)
      lights(!glow)
      return
    }
    if (a in messages) {
      find(a)
      toast(messages[a as keyof typeof messages])
      if (a === 'jelly') {
        bounce(true)
        setTimeout(() => bounce(false), 750)
      }
      return
    }
    open(a as App)
  }
  useEffect(() => {
    if (!locked || zoom) return
    const t = setTimeout(() => set(true), 235)
    return () => clearTimeout(t)
  }, [locked, zoom])
  const location = (
    <button
      aria-label={'Change location from ' + places[place]}
      className="glass place"
      onClick={() => run('view')}
    >
      <Globe2 />
      {places[place]} <b>·</b> <Clock place={place} />
    </button>
  )
  return (
    <main
      className={
        'room ' + (zoom ? 'zoom ' : '') + (hints ? 'hints ' : '') + (glow ? 'party ' : '') + place
      }
    >
      <div className="viewport" ref={view}>
        <div className={'scene' + (!lit ? ' unlit' : '')} ref={scene}>
          <img
            key={still}
            draggable="false"
            alt="Aniket’s home lab with a CRT computer, travel posters, a little network switch and a view out of the window."
            className="room-image"
            fetchPriority="high"
            src={'/' + still + '.webp'}
          />
          {zoom && (
            <video
              playsInline
              muted
              ref={film}
              className="movie"
              poster={'/' + (back ? 'crt' : '') + still + '.webp'}
              src={'/' + (back ? 'back' : '') + still + '.mp4'}
            />
          )}
          {!zoom && (
            <>
              <Camera locked={locked} texture={still} place={place} />
              <div className="sun" />
              <div className="bulbs" />
              {pop && <div className="wobble" style={{ backgroundImage: 'url(/' + still + '.webp)' }} />}
            </>
          )}
          <div className="crt" style={screenStyle(frame)}>
            <div className="mini" inert aria-hidden="true">
              {preview}
            </div>
            {boot && frame < 31 && (
              <div className="boot">
                <div className="signature">
                  <img src="/xp.svg" alt="" />
                  Aniket<sup>xp</sup>
                </div>
                <i />
              </div>
            )}
          </div>
          {!zoom &&
            spots.map(([x, y, w, h, action, label, depth], i) => (
              <button
                key={i}
                data-depth={depth}
                style={{
                  left: (x - w / 2) / 12.8 + '%',
                  top: (y - h / 2) / 8 + '%',
                  width: w / 12.8 + '%',
                  height: h / 8 + '%',
                }}
                className="hit"
                aria-label={label}
                onClick={() => run(action, label === 'Power on')}
              >
                <span className="marker" />
                <span className="hint" style={{ left: x < 110 ? '86%' : x > 1130 ? '12%' : '50%' }}>
                  {label}
                </span>
              </button>
            ))}
        </div>
      </div>
      {!zoom && (
        <>
          <header className="room-bar">
            <div />
            <div className="row">
              {location}
              <button className="glass circle" aria-label="Sound settings" onClick={() => open('music')}>
                {audio.on ? <AudioLines /> : <VolumeX />}
              </button>
              <button className="quick" onClick={() => open('quick')}>
                <span>In a hurry? </span>Résumé + projects
              </button>
            </div>
          </header>
          <footer className="room-foot">
            <button aria-pressed={hints} className="glass" onClick={() => hint(!hints)}>
              <Compass />
              {hints ? 'Hide hotspots' : 'Explore room'}
            </button>
            <button className="entry" aria-label="Enter desktop" onClick={() => run('desk')}>
              <span className="mouse-help">Click the computer to start</span>
              <span className="touch-help">Swipe to explore · Tap the computer</span>
            </button>
            <div className="row">
              <button className="glass" aria-label="Discoveries" onClick={() => help(!guide)}>
                <Sparkles color="#ffd36f" />
                {count} / {secrets.length}
              </button>
              <button
                aria-label="Room guide"
                className="glass circle guide"
                onClick={() => help(!guide)}
              >
                <HelpCircle />
              </button>
            </div>
          </footer>
          {guide && (
            <aside className="guidebox">
              <button aria-label="Close guide" onClick={() => help(false)}>
                <X />
              </button>
              <strong>Welcome to my room</strong>
              <p>I’m Aniket Shetty, a cloud infrastructure engineer in Ireland.</p>
              <p>
                Click the monitor to use my computer. Try the window, lamp and network switch. On a
                phone, swipe sideways to explore.
              </p>
              <p>
                Find {secrets.length} secrets, from the desk toys to a hidden theme. Try the Recycle Bin
                for a clue.
              </p>
              <div className="row">
                <button onClick={() => open('projects')}>Projects</button>
                <button onClick={() => open('resume')}>Résumé</button>
                <button onClick={() => open('bag')}>Backpack</button>
              </div>
            </aside>
          )}
        </>
      )}
    </main>
  )
}
