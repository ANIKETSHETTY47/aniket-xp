import { useEffect, useState } from 'react'
const each = Array.from({ length: 25 }, (_, i) => i)
function adjacent(a: number, b: number) {
  return (Math.abs(a - b) === 1 && Math.floor(a / 5) === Math.floor(b / 5)) || Math.abs(a - b) === 5
}
function Packet() {
  const [path, set] = useState([0])
  const at = path.at(-1)!
  const dead = [3, 6, 8, 11, 13, 16, 19, 21]
  const door = path.length % 4 < 2 ? 18 : 12
  return (
    <>
      <p>
        Get the packet to node 25. Move one square at a time. The amber link goes down every two hops.
        Aim for eight hops.
      </p>
      <div className="board">
        {each.map((i) => (
          <button
            key={i}
            aria-label={'Node ' + (i + 1)}
            className={path.includes(i) ? 'visited' : ''}
            disabled={at === 24 || !adjacent(at, i) || dead.includes(i) || i === door}
            onClick={() => set([...path, i])}
          >
            {at === i ? '✉' : i === 24 ? '⚑' : dead.includes(i) ? '×' : door === i ? '🔒' : i + 1}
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
function Rescue() {
  const [seconds, tick] = useState(15),
    [done, set] = useState<number[]>([])
  const problems = [
    ['Config error', 'Fix configuration'],
    ['Broken image', 'Roll back'],
    ['Probe failure', 'Correct port'],
  ]
  const cells = [1, 0, 2, 2, 0, 1, 0, 1, 2]
  const [tool, choose] = useState(0)
  useEffect(() => {
    if (done.length === cells.length || !seconds) return
    const interval = setInterval(() => tick((x) => Math.max(0, x - 1)), 1000)
    return () => clearInterval(interval)
  }, [done.length, seconds])
  return (
    <>
      <p>Choose a fix, then apply it to each matching pod. A wrong fix costs two seconds.</p>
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
            disabled={done.includes(i) || seconds === 0}
            key={i}
            onClick={() => (p === tool ? set([...done, i]) : tick((n) => Math.max(0, n - 2)))}
          >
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
function Cables() {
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
      <p>
        Start at a numbered plug. Select adjacent squares to reach its matching socket without crossing
        cables. Tap a plug to redraw.
      </p>
      <div className="board">
        {each.map((i) => {
          const e = endpoints.findIndex((a) => a.includes(i)),
            p = paths.findIndex((a) => a.includes(i))
          return (
            <button
              key={i}
              aria-label={
                e >= 0 ? (endpoints[e][0] === i ? 'Plug ' : 'Socket ') + (e + 1) : 'Tile ' + (i + 1)
              }
              style={
                p >= 0 || e >= 0
                  ? { background: ['#79c8fc', '#ffcc54', '#ff877a', '#6fe4bf'][Math.max(p, e)] }
                  : {}
              }
              onClick={() => click(i)}
            >
              {e >= 0 ? (endpoints[e][0] === i ? '▶' : '◎') + (e + 1) : p >= 0 ? '●' : '·'}
            </button>
          )
        })}
      </div>
      <p role="status">{win ? 'All four cables connected!' : 'Drawing cable ' + (active + 1)}</p>
    </>
  )
}
export function Games() {
  const [id, choose] = useState(-1),
    [round, set] = useState(0)
  const Game = [Packet, Rescue, Cables][id]
  return (
    <>
      <h2>Games</h2>
      <div className="row">
        {['Packet Delivery', 'Pod Rescue', 'Cable Chaos'].map((s, i) => (
          <button aria-pressed={i === id} key={i} onClick={() => choose(i)}>
            {s}
          </button>
        ))}
      </div>
      {Game ? (
        <>
          <Game key={round} />
          <button onClick={() => set(round + 1)}>Restart</button>
        </>
      ) : (
        <p>
          Pick a game. Repair a cluster against the clock or solve a network puzzle at your own pace.
        </p>
      )}
    </>
  )
}
