import { useEffect, useReducer, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Apps } from './Apps'
import { Icon } from './Icons'
import { useBoombox } from './Audio'
import { type App, titles, read, save, games, type Place, timeAt } from './catalog'
import { type Stage, times } from './world'
import { type WM } from './wm'
const params = new URLSearchParams(location.search)
function Brand() {
  return (
    <div className="brand">
      <img src="/panes.svg" />
      Aniket <sup>xp</sup>
    </div>
  )
}
let sound: AudioContext | undefined
function chime(volume: number, notes = [392, 523, 659, 784, 1046]) {
  if (!volume) return
  sound ??= new AudioContext()
  sound.resume()
  const ctx = sound
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + i * 0.108
    osc.type = 'sine'
    osc.frequency.value = f
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.22 * volume, t + 0.022)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + 1.23)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 1.25)
  })
}
function send(action: string, value?: string) {
  if (parent !== window) parent.postMessage({ action, value }, location.origin)
}
export function Shell({ stage, wm }: { stage: Stage; wm: WM }) {
  const [, render] = useReducer((x) => x + 1, 0)
  const [phase, setPhase] = useState(params.has('fast') ? 'desktop' : 'boot'),
    [menu, setMenu] = useState(''),
    [time, setTime] = useState(0),
    [point, setPoint] = useState([0, 0]),
    [date, setDate] = useState(new Date()),
    [message, tell] = useState(''),
    [grain, setGrain] = useState(false),
    [scan, setScan] = useState(false),
    [muted, mute] = useState(false),
    [vol, volume] = useState(0.45),
    [place, setPlace] = useState<Place>(read('place') === 'india' ? 'india' : 'eire'),
    [memo, note] = useState('')
  const audio = useBoombox(place)
  const shared = (parent as Window & { xpAudio?: typeof audio }).xpAudio || audio
  const timer = useRef(0)
  function balloon(s: string) {
    tell(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => tell(''), 4200)
  }
  function move(p: Place) {
    setPlace(p)
    save('place', p)
    send('place', p)
  }
  function open(id: App) {
    setMenu('')
    wm.open(id)
  }
  function reset(next: string) {
    for (const a of [...wm.windows]) wm.close(a.id)
    setPhase(next)
    setMenu('')
    tell('')
    if (next === 'off') shared.stop()
  }
  function login() {
    setPhase('welcome')
    chime(muted ? 0 : vol)
    setTimeout(() => {
      setPhase('desktop')
      balloon('Double-click an icon to open it. Try My Projects to run a lab.')
    }, 1040)
  }
  function pop(s: string) {
    setMenu(menu === s ? '' : s)
  }
  function secret() {
    open('paper')
    send('party')
  }
  const settings = (
    <div className="settings">
      {times.map((label, i) => (
        <button
          key={label}
          aria-pressed={i === time}
          onClick={() => {
            stage.relight(i)
            setTime(i)
            setMenu('')
          }}
        >
          <Icon id="sun" />
          {label}
          {time === i ? ' ✓' : ''}
        </button>
      ))}
    </div>
  )
  const effects = (
    <div className="effects">
      <label>
        <input type="checkbox" checked={grain} onChange={() => setGrain(!grain)} /> Film grain
      </label>
      <label>
        <input type="checkbox" checked={scan} onChange={() => setScan(!scan)} /> CRT scan lines
      </label>
    </div>
  )
  useEffect(() => {
    wm.subscribe(render)
    let hold = 0
    function context(x: number, y: number) {
      setPoint([Math.min(x, innerWidth - 366), Math.min(y, innerHeight - 203)])
      setMenu('Context')
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenu('')
        tell('')
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (phase === 'boot') setPhase('login')
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && phase === 'desktop') {
        e.preventDefault()
        open('terminal')
      }
    }
    function target(e: Event) {
      return e.target as HTMLElement
    }
    function down(e: PointerEvent) {
      if (!target(e).closest('.popup,.bar,.start')) setMenu('')
      if (target(e).matches('canvas') && phase === 'desktop' && !target(e).closest('.window')) {
        for (const o of stage.icons) o.el.classList.remove('selected')
        if (e.pointerType === 'touch') hold = window.setTimeout(() => context(e.clientX, e.clientY), 520)
      }
    }
    function up() {
      clearTimeout(hold)
    }
    function right(e: MouseEvent) {
      e.preventDefault()
      if (phase === 'desktop' && !target(e).closest('.bar,.window,.start')) context(e.clientX, e.clientY)
    }
    function receive(e: MessageEvent) {
      if (e.origin !== location.origin || e.source !== parent) return
      const { action, value } = e.data || {}
      if (action === 'audio') render()
      if (action === 'place') setPlace(value)
      if (action === 'sleep') stage.paused = true
      if (action === 'enter') {
        stage.paused = false
        if (value === 'boot') reset('boot')
        else if (value in titles) {
          setPhase('desktop')
          open(value)
        } else if (phase === 'off') setPhase('boot')
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('contextmenu', right)
    window.addEventListener('message', receive)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('contextmenu', right)
      window.removeEventListener('message', receive)
    }
  }, [phase])
  useEffect(() => {
    const id = params.get('app') as App
    if (id && id in titles) open(id)
    const t = setInterval(() => setDate(new Date()), 10000)
    requestAnimationFrame(() => send('ready'))
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (phase === 'boot') {
      const t = setTimeout(() => setPhase('login'), 3150)
      return () => clearTimeout(t)
    }
  }, [phase])
  useEffect(() => {
    shared.adjust(muted ? 0 : vol)
  }, [muted, vol])
  if (phase === 'boot')
    return (
      <button className="boot lifecycle" onClick={() => setPhase('login')}>
        <Brand />
        <div className="progress">
          <i />
        </div>
        <small>Click to skip</small>
      </button>
    )
  if (phase === 'off')
    return (
      <div className="boot lifecycle">
        <h2>It’s now safe to close this tab.</h2>
        <button onClick={() => setPhase('boot')}>Restart</button>
      </div>
    )
  if (phase === 'login' || phase === 'welcome')
    return (
      <div className="login lifecycle">
        {phase === 'welcome' ? (
          <strong>welcome</strong>
        ) : (
          <>
            <div>
              <Brand />
              <p>To begin, click your user name</p>
            </div>
            <div>
              <button className="user" onClick={login}>
                <Icon id="about" size={62} /> Aniket Shetty
              </button>
              {settings}
            </div>
            <button className="turn" onClick={() => reset('off')}>
              <Icon id="power" size={29} /> Turn Off
            </button>
          </>
        )}
      </div>
    )
  function choice(id: App, desc = '', size = 24) {
    return (
      <button key={id} onClick={() => open(id)}>
        <Icon id={id} size={size} />
        <span>
          {titles[id]}
          {desc && <small>{desc}</small>}
        </span>
      </button>
    )
  }
  const tray = [
    ['Time of Day', 'sun'],
    ['Visual Effects', 'display'],
    ['Network', 'network'],
    ['Volume', 'volume'],
    ['Clock', 'clock'],
  ]
  const fullDate = date.toLocaleDateString('en-IE', {
    dateStyle: 'full',
    timeZone: place === 'india' ? 'Asia/Kolkata' : 'Europe/Dublin',
  })
  return (
    <>
      {wm.windows.map(({ id, el }) =>
        createPortal(
          <>
            <div className="caption" onDoubleClick={() => wm.max(id)}>
              <Icon id={id} />
              <b>{titles[id]}</b>
              {(['Minimize', 'Maximize', 'Close'] as const).map((text, i) => (
                <button
                  key={i}
                  aria-label={text}
                  onDoubleClick={(e) => e.stopPropagation()}
                  onClick={() => [wm.min, wm.max, wm.close][i](id)}
                >
                  {['▁', '□', '×'][i]}
                </button>
              ))}
            </div>
            <div className="body">
              {id === 'run' ? (
                <form
                  className="run"
                  onSubmit={(e) => {
                    e.preventDefault()
                    let c = String(new FormData(e.currentTarget).get('command'))
                      .trim()
                      .toLowerCase()
                      .replace(/\.exe$/, '')
                    const dest =
                      (
                        {
                          cmd: 'terminal',
                          help: 'welcome',
                          scranton: 'paper',
                          mspaint: 'paint',
                          winmine: 'mines',
                        } as Record<string, App>
                      )[c] || c
                    if (Object.hasOwn(titles, dest)) {
                      wm.close('run')
                      open(dest as App)
                      if (c === 'scranton') send('party')
                    } else balloon('Cannot find that program. Try help, cmd or paint.')
                  }}
                >
                  <p>
                    <Icon id="run" size={34} /> Type the name of a program or enter help.
                  </p>
                  Open　
                  <input name="command" autoFocus />
                  <p>
                    <button>OK</button>{' '}
                    <button type="button" onClick={() => wm.close(id)}>
                      Cancel
                    </button>
                  </p>
                </form>
              ) : id === 'display' ? (
                <div className="display">
                  <div>
                    <Icon id="computer" size={82} />
                  </div>
                  <h3>Time of Day</h3>
                  {settings}
                  <h3>Visual Effects</h3>
                  {effects}
                  <button onClick={() => wm.close(id)}>OK</button>
                </div>
              ) : id === 'memo' ? (
                <textarea aria-label="Notepad" value={memo} onChange={(e) => note(e.target.value)} />
              ) : (
                <Apps
                  {...{
                    id,
                    open,
                    move,
                    place,
                    audio: shared,
                    secret,
                    readFile: (s: string) => {
                      note(s)
                      open('memo')
                    },
                  }}
                />
              )}
            </div>
            {['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((edge) => (
              <i key={edge} data-edge={edge} style={{ cursor: edge + '-resize' }} />
            ))}
          </>,
          el,
          id,
        ),
      )}
      {menu === 'Start' && (
        <div className="start">
          <header>
            <Icon id="about" size={49} />
            Aniket Shetty
          </header>
          <main>
            <div>
              {choice('projects', 'Engineering labs and demos', 36)}
              {choice('resume', 'Experience and education', 36)}
              <hr />
              {choice('contact', 'Write to Aniket', 36)}
              {choice('music', 'Radio and cassette', 36)}
              {choice('paint', 'Draw a picture', 36)}
              {choice('notepad', 'Write a note', 36)}
              <div className="fly">
                {choice('games', 'Open the Games folder', 36)}
                <b>▶</b>
                <div>{games.map((g) => choice(g))}</div>
              </div>
            </div>
            <aside>
              {choice('about')}
              {choice('computer')}
              {choice('pictures')}
              {choice('certs')}
              <hr />
              {choice('browser')}
              {choice('network')}
              {choice('display')}
              <hr />
              {choice('terminal')}
              {choice('run')}
            </aside>
          </main>
          <footer>
            <button onClick={() => reset('login')}>
              <Icon id="exit" size={26} />
              Log Off
            </button>
            <button onClick={() => reset('off')}>
              <Icon id="power" size={26} />
              Turn Off
            </button>
          </footer>
        </div>
      )}
      {menu === 'Context' ? (
        <div className="popup context" style={{ left: point[0], top: point[1] }}>
          <button
            onClick={() => {
              stage.arrange()
              pop('')
            }}
          >
            Arrange Icons
          </button>
          <button
            onClick={() => {
              stage.arrange()
              stage.relight(time)
              pop('')
            }}
          >
            Refresh
          </button>
          <hr />
          <div className="fly">
            <button>Time of Day</button>
            <b>▶</b>
            {settings}
          </div>
          <hr />
          <button onClick={() => open('display')}>Properties</button>
        </div>
      ) : (
        menu &&
        menu !== 'Start' && (
          <div className="popup">
            <b>{menu}</b>
            {menu === 'Time of Day' ? (
              settings
            ) : menu === 'Visual Effects' ? (
              effects
            ) : menu === 'Volume' ? (
              <div className="volume">
                <input
                  aria-label="Volume level"
                  type="range"
                  min="0"
                  max="1"
                  step=".01"
                  value={vol}
                  onChange={(e) => volume(+e.target.value)}
                />
                <label>
                  <input type="checkbox" checked={muted} onChange={() => mute(!muted)} /> Mute
                </label>
              </div>
            ) : menu === 'Network' ? (
              <>
                <p>Aniket Net · 56 kbps</p>Connected. DNS has agreed to cooperate.
                <p>
                  <button onClick={() => open('azure')}>Network diagram</button>
                </p>
              </>
            ) : (
              <p>{fullDate}</p>
            )}
          </div>
        )
      )}
      {message && (
        <button className="balloon" onClick={() => tell('')}>
          {message}　×
        </button>
      )}
      <div className="bar">
        <button className="startBtn" onClick={() => pop('Start')}>
          <img src="/panes.svg" />
          start
        </button>
        {wm.windows.map((w) => (
          <button
            key={w.id}
            className={'task ' + (wm.active() === w.id ? 'active' : '')}
            onClick={() => (wm.active() === w.id ? wm.min(w.id) : wm.focus(w.id))}
          >
            <Icon id={w.id} />
            {titles[w.id]}
          </button>
        ))}
        <div className="tray">
          {tray.map(([s, id]) => (
            <button
              key={s}
              aria-label={s}
              title={
                s === 'Clock' ? fullDate : s === 'Network' ? 'Aniket Net · 56 kbps · It’s always DNS.' : s
              }
              onClick={() => {
                pop(s)
                tell('')
                if (s === 'Network') chime(muted ? 0 : vol, [640, 960])
              }}
            >
              {s === 'Clock' ? timeAt(place, date) : <Icon id={id} size={21} />}
            </button>
          ))}
        </div>
      </div>
      <div className={'fx ' + (grain ? 'grain ' : '') + (scan ? 'scan' : '')} />
    </>
  )
}
