import { useEffect, useRef, useState } from 'react'
import { type Game, titles } from '../catalog'
import { Icon } from '../Icons'
import { Packet, Rescue, Cables } from '../Games'
import { Menu } from './kit'
import { Mines, Solitaire, Reversi } from './boards'
import { Pinball } from './pinball'
import './games.css'
function Snake() {
  const [snake, set] = useState([125, 124, 123]),
    [apple, put] = useState(155),
    [status, play] = useState('Ready')
  const dir = useRef(1),
    next = useRef(1),
    board = useRef<HTMLDivElement>(null)
  const dirs: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -20, ArrowDown: 20 }
  function turn(key: string) {
    if (dirs[key] !== -dir.current) next.current = dirs[key]
    if (status === 'Ready') play('Running')
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (board.current?.closest('.inactive')) return
      if (dirs[e.key]) {
        e.preventDefault()
        turn(e.key)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (status !== 'Running') return
    const id = setTimeout(
      () => {
        dir.current = next.current
        const x = snake[0] + dir.current
        if (
          x < 0 ||
          x >= 320 ||
          Math.abs((x % 20) - (snake[0] % 20)) > 1 ||
          snake.slice(0, -1).includes(x)
        ) {
          play('Game over')
          return
        }
        if (x === apple) {
          const options = Array.from({ length: 320 }, (_, i) => i).filter(
            (i) => !snake.includes(i) && x !== i,
          )
          if (!options.length) play('You win!')
          else put(options[Math.floor(Math.random() * options.length)])
        }
        set([x, ...(x === apple ? snake : snake.slice(0, -1))])
      },
      Math.max(68, 195 - snake.length * 4),
    )
    return () => clearTimeout(id)
  }, [snake, status])
  return (
    <div ref={board}>
      <p>
        {status}　 •　 Score {snake.length - 3}
      </p>
      <div className="snake">
        {Array.from({ length: 320 }, (_, i) => (
          <i
            key={i}
            style={{
              background:
                i === apple ? '#eb273b' : i === snake[0] ? '#e4ff63' : snake.includes(i) ? '#6bdd47' : '',
            }}
          />
        ))}
      </div>
      {Object.keys(dirs).map((s, i) => (
        <button key={s} onClick={() => turn(s)}>
          {['←', '→', '↑', '↓'][i]}
        </button>
      ))}{' '}
      <button
        disabled={!['Running', 'Paused'].includes(status)}
        onClick={() => play(status === 'Paused' ? 'Running' : 'Paused')}
      >
        {status === 'Paused' ? 'Play' : 'Pause'}
      </button>
    </div>
  )
}
const messages = [
  ['Invoice for yesterday’s imaginary meeting', 'Junk'],
  ['Alert · Replica count below threshold', 'Escalate'],
  ['Team picnic photos', 'Archive'],
  ['Win a free datacentre today', 'Junk'],
  ['Critical · Restore failed', 'Escalate'],
  ['Thanks for the patch notes', 'Archive'],
  ['Claim your instant promotion', 'Junk'],
  ['Production certificate expires in 2 hours', 'Escalate'],
  ['Friday lunch menu', 'Archive'],
  ['Printer is now online', 'Archive'],
]
const news = [
  'Dublin welcomes the evening rain',
  'Packet crosses the Irish Sea',
  'Mumbai trains run into the night',
  'Blue skies above the hill',
  'Backup passes the restore check',
  'New branch opens in Scranton',
  'Late goal wins the cup',
  'Satellite enters lunar orbit',
  'Robot finds the missing stapler',
  'All services back online',
]
function Rush({ mail = false }: { mail?: boolean }) {
  const [round, go] = useState(0),
    [score, add] = useState(0),
    [remaining, tick] = useState(45),
    [text, type] = useState(''),
    [last, say] = useState(''),
    [playing, start] = useState(false)
  const done = round === 10 || remaining === 0
  useEffect(() => {
    if (!playing || done) return
    const t = setInterval(() => tick((x) => Math.max(0, x - 1)), 1000)
    return () => clearInterval(t)
  }, [playing, done])
  function answer(s: string) {
    const correct = s === (mail ? messages[round][1] : news[round])
    if (correct) {
      say('Correct　 +100')
      add(score + 100)
    } else {
      say('Missed　 −3 seconds')
      tick((x) => Math.max(0, x - 3))
    }
    type('')
    go(round + 1)
  }
  return (
    <div className="rush">
      <h2>
        <Icon id={mail ? 'contact' : 'notepad'} size={49} /> {mail ? 'Inbox Zero' : 'Headline Rush'}
      </h2>
      <header>
        {remaining}s　 •　 {score} points　 •　 {round} / 10
      </header>
      {done ? (
        <h3>
          {score === 1000 ? 'Perfect round!' : remaining ? 'Shift complete' : 'Time’s up'}　{score} / 1000
        </h3>
      ) : !playing ? (
        <button onClick={() => start(true)}>Start shift</button>
      ) : mail ? (
        <>
          <p>Subject</p>
          <h3>{messages[round][0]}</h3>
          {['Junk', 'Archive', 'Escalate'].map((t) => (
            <button key={t} onClick={() => answer(t)}>
              {t}
            </button>
          ))}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            answer(text)
          }}
        >
          <h3>{news[round]}</h3>
          <input autoFocus aria-label="Headline" value={text} onChange={(e) => type(e.target.value)} />{' '}
          <button>File story</button>
        </form>
      )}
      <p>{last}</p>
    </div>
  )
}
const programs = {
  mines: Mines,
  solitaire: Solitaire,
  pinball: Pinball,
  snake: Snake,
  reversi: Reversi,
  packet: Packet,
  pod: Rescue,
  cable: Cables,
  inbox: () => <Rush mail />,
  rush: Rush,
}
const instructions: Record<Game, string> = {
  mines: 'Find the 71 safe squares. Flag the ten mines.',
  solitaire: 'Build down in alternating colours. Move aces up by suit. Click the empty deck to recycle.',
  pinball: '← → flippers · Space to launch · Tap either side',
  snake: 'Use arrow keys or the controls. Avoid the edges and your tail.',
  reversi: 'Two players. Trap discs between your own. A player with no moves passes.',
  packet: 'Avoid mines and offline nodes.',
  pod: 'Match each repair to a broken replica.',
  cable: 'Connect all four pairs without sharing a tile.',
  inbox: 'Escalate incidents, archive ordinary mail and junk the scams.',
  rush: 'Type each headline exactly and press Enter before the deadline.',
}
export function Arcade({ id }: { id: Game }) {
  const [round, start] = useState(0),
    [help, show] = useState(false),
    Program = programs[id]
  const reset = () => {
    start(round + 1)
    show(false)
  }
  return (
    <div className={'arcade ' + id}>
      <Menu items={{ Game: { 'New Game': reset }, Help: { 'How to play': () => show(true) } }} />
      <div className="gameScreen">
        <Program key={round} />
      </div>
      <div className="statusbar">
        <button onClick={reset}>Restart</button> {instructions[id]}
      </div>
      {help && (
        <div className="dialog">
          <strong>{titles[id]}</strong>
          <p>{instructions[id]}</p>
          <button onClick={() => show(false)}>OK</button>
        </div>
      )}
    </div>
  )
}
