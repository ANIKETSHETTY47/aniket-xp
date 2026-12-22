import { Icon } from './Icons'
import { useEffect, useState } from 'react'
const each = Array.from({ length: 25 }, (_, i) => i)
function adjacent(a: number, b: number) {
  return (Math.abs(a - b) === 1 && Math.floor(a / 5) === Math.floor(b / 5)) || Math.abs(a - b) === 5
}
const leads = ['#5ac5ff', '#ffbf3e', '#ff7d69', '#71f4bb']
function Trace({ paths }: { paths: number[][] }) {
  return (
    <svg className="trace" viewBox="0 0 300 300" aria-hidden>
      {paths.map((points, i) => {
        const chain = points
          .map((j) => [(j % 5) * 60 + 30, Math.floor(j / 5) * 60 + 30].join(','))
          .join(' ')
        return (
          points.length > 1 && (
            <g key={i}>
              <polyline stroke="#03132e" strokeWidth="15" points={chain} />
              <polyline stroke={leads[i]} strokeWidth="9" points={chain} />
              <polyline className="pulse" stroke="#fff9" strokeWidth="3" points={chain} />
            </g>
          )
        )
      })}
    </svg>
  )
}
function Console({ id, title, score }: { id: string; title: string; score: string }) {
  return (
    <header className="scoreboard">
      <Icon id={id} size={34} />
      <b>{title}</b>
      <span>{score}</span>
    </header>
  )
}
export function Packet() {
  const [path, set] = useState([0])
  const at = path.at(-1)!
  const dead = [3, 6, 8, 11, 13, 16, 19, 21]
  const door = path.length % 4 < 2 ? 18 : 12
  return (
    <>
      <Console
        id="packet"
        title="Packet Delivery"
        score={String(path.length - 1).padStart(2, '0') + ' HOPS'}
      />
      <p>Reach the computer in eight hops. The blocked link moves every two hops.</p>
      <div className="board">
        <Trace paths={[path]} />
        {each.map((i) => (
          <button
            key={i}
            aria-label={'Node ' + (i + 1)}
            className={at === i ? 'current' : path.includes(i) ? 'visited' : ''}
            disabled={at === 24 || !adjacent(at, i) || dead.includes(i) || i === door}
            onClick={() => set([...path, i])}
          >
            {at === i ? (
              <Icon id="packet" size={34} />
            ) : i === 24 ? (
              <Icon id="computer" size={36} />
            ) : dead.includes(i) ? (
              <Icon id="mines" size={22} />
            ) : door === i ? (
              <Icon id="power" />
            ) : (
              i + 1
            )}
          </button>
        ))}
      </div>
      <p role="status">
        {at === 24 ? 'Delivered! ' : ''}
        {path.length - 1} hops
      </p>
    </>
  )
}
export function Rescue() {
  const [seconds, tick] = useState(35),
    [done, set] = useState<number[]>([])
  const problems = [
    ['Config error', 'Fix configuration'],
    ['Broken image', 'Roll back'],
    ['Probe failure', 'Correct port'],
  ]
  const cells = [1, 0, 2, 2, 0, 1, 0, 1, 2]
  const [tool, choose] = useState(0)
  const finished = done.length === cells.length || !seconds
  useEffect(() => {
    if (finished) return
    const interval = setInterval(() => tick((x) => Math.max(0, x - 1)), 1000)
    return () => clearInterval(interval)
  }, [finished])
  return (
    <>
      <Console id="pod" title="Pod Rescue" score={seconds + ' SEC'} />
      <p>Match the repair to each fault. A wrong fix costs two seconds.</p>
      <div className="row">
        {problems.map(([_, s], i) => (
          <button key={s} aria-pressed={tool === i} onClick={() => choose(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="board pods">
        {cells.map((p, i) => (
          <button
            className={done.includes(i) ? 'ok' : 'fault fault' + p}
            disabled={done.includes(i) || seconds === 0}
            key={i}
            onClick={() => (p === tool ? set([...done, i]) : tick((n) => Math.max(0, n - 2)))}
          >
            <Icon id={done.includes(i) ? 'sun' : 'pod'} size={35} />
            {done.includes(i) ? '✓ Ready' : problems[p][0]}
          </button>
        ))}
      </div>
      <p role="status">
        {done.length === cells.length
          ? 'All replicas restored!'
          : seconds
            ? seconds + 's remaining'
            : 'Timeout. Try again.'}
        　{done.length} / 9
      </p>
    </>
  )
}
export function Cables() {
  const endpoints = [
    [0, 14],
    [1, 8],
    [10, 23],
    [16, 24],
  ]
  const [paths, set] = useState<number[][]>([[], [], [], []]),
    [active, pick] = useState(0)
  const win = paths.every((p, i) => p.at(-1) === endpoints[i][1])
  function click(i: number) {
    const k = endpoints.findIndex((e) => e[0] === i)
    const next = paths.map((p) => [...p])
    if (k >= 0) {
      pick(k)
      next[k] = [i]
    } else if (paths[active].includes(i)) {
      next[active] = next[active].slice(0, next[active].indexOf(i) + 1)
    } else if (
      !paths.flat().includes(i) &&
      adjacent(i, paths[active].at(-1) ?? -99) &&
      !endpoints.some(([_, end], n) => i === end && n !== active) &&
      paths[active].at(-1) !== endpoints[active][1]
    )
      next[active].push(i)
    set(next)
  }
  return (
    <>
      <Console
        id="cable"
        title="Cable Chaos"
        score={paths.filter((p, i) => p.at(-1) === endpoints[i][1]).length + ' / 4'}
      />
      <p>Connect plugs to matching sockets, one step at a time. Tap a plug to redraw.</p>
      <div className="board">
        <Trace paths={paths} />
        {each.map((i) => {
          const e = endpoints.findIndex((a) => a.includes(i)),
            p = paths.findIndex((a) => a.includes(i))
          return (
            <button
              key={i}
              aria-label={
                e >= 0 ? (endpoints[e][0] === i ? 'Plug ' : 'Socket ') + (e + 1) : 'Tile ' + (i + 1)
              }
              style={e >= 0 ? { background: leads[e] } : {}}
              onClick={() => click(i)}
            >
              {e >= 0 && <Icon id={endpoints[e][0] === i ? 'network' : 'computer'} size={26} />}
              {e >= 0 ? (endpoints[e][0] === i ? '▶' : '◎') + (e + 1) : p >= 0 ? '' : '·'}
            </button>
          )
        })}
      </div>
      <p role="status">{win ? 'All four cables connected!' : 'Drawing cable ' + (active + 1)}</p>
    </>
  )
}
