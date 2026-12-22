import { useEffect, useState } from 'react'
import { Icon } from '../Icons'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
function shuffle(a: number[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function neighbours(i: number) {
  return range(81).filter(
    (j) =>
      j !== i && Math.abs((i % 9) - (j % 9)) < 2 && Math.abs(Math.floor(i / 9) - Math.floor(j / 9)) < 2,
  )
}
export function Mines() {
  const [bombs, mine] = useState<number[]>([]),
    [flags, mark] = useState<number[]>([]),
    [open, reveal] = useState<number[]>([]),
    [time, tick] = useState(0),
    [flag, set] = useState(false)
  const lost = bombs.some((i) => open.includes(i)),
    won = !lost && open.length === 71
  useEffect(() => {
    if (!bombs.length || lost || won) return
    const t = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [bombs, lost, won])
  function play(i: number, alt = false) {
    if (lost || won) return
    if (alt || flag) {
      if (!open.includes(i)) mark(flags.includes(i) ? flags.filter((v) => v !== i) : [...flags, i])
      return
    }
    if (flags.includes(i)) return
    const b = bombs.length
      ? bombs
      : shuffle(range(81).filter((v) => v !== i && !neighbours(i).includes(v))).slice(0, 10)
    if (!bombs.length) mine(b)
    const next = new Set(open)
    function dig(j: number) {
      if (next.has(j) || flags.includes(j)) return
      next.add(j)
      if (!neighbours(j).some((v) => b.includes(v)) && !b.includes(j)) neighbours(j).forEach(dig)
    }
    if (
      next.has(i) &&
      neighbours(i).filter((j) => flags.includes(j)).length ===
        neighbours(i).filter((j) => b.includes(j)).length
    )
      neighbours(i).forEach(dig)
    else dig(i)
    reveal([...next])
  }
  return (
    <div className="mines">
      <header>
        <b>{String(10 - flags.length).padStart(3, '0')}</b>
        <button title="Flag mode" onClick={() => set(!flag)}>
          {lost ? '☹' : won ? '★' : flag ? '⚑' : '☺'}
        </button>
        <b>{String(time).padStart(3, '0')}</b>
      </header>
      <section>
        {range(81).map((i) => {
          const n = neighbours(i).filter((j) => bombs.includes(j)).length
          return (
            <button
              aria-label={'Cell ' + (i + 1)}
              key={i}
              style={{
                color: ['black', 'blue', 'green', 'red', 'navy', 'brown', 'teal', 'black', 'gray'][n],
              }}
              className={open.includes(i) ? 'dug' : ''}
              onClick={() => play(i)}
              onContextMenu={(e) => {
                e.preventDefault()
                play(i, true)
              }}
            >
              {lost && bombs.includes(i) ? (
                <Icon id="mines" size={23} />
              ) : flags.includes(i) ? (
                '⚑'
              ) : (
                (open.includes(i) && n) || ''
              )}
            </button>
          )
        })}
      </section>
      <p>
        {lost
          ? 'Boom! Start a new game.'
          : won
            ? 'Field clear!'
            : flag
              ? 'Flag mode • Click the flag to dig again'
              : 'Right-click to flag, or use the smiley.'}
      </p>
    </div>
  )
}
const suits = ['♣', '♦', '♠', '♥'],
  faces = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const suit = (v: number) => Math.floor(v / 13)
type Deal = { piles: number[][]; hidden: number[]; moves: number }
function deal(): Deal {
  const stock = shuffle(range(52)),
    piles = [stock, [], [], [], [], []]
  for (let i = 1; i <= 7; i++) piles.push(stock.splice(0, i))
  return { piles, hidden: [0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6], moves: 0 }
}
export function Solitaire() {
  const [state, save] = useState(deal),
    [sel, pick] = useState<number[]>([]),
    [history, record] = useState<Deal[]>([])
  const { piles, hidden, moves } = state
  function push(next: Deal) {
    record([...history.slice(-98), state])
    save(next)
    pick([])
  }
  function play(to: number, index = -1, from = sel) {
    const next = structuredClone(state)
    next.moves++
    const p = next.piles,
      dest = p[to],
      top = dest.at(-1)
    if (to === 0) {
      if (dest.length) p[1].push(dest.pop()!)
      else {
        p[0] = p[1].reverse()
        p[1] = []
      }
      push(next)
      return
    }
    const [src, pos] = from
    if (src !== undefined && src !== to) {
      const v = p[src][pos],
        count = p[src].length - pos
      const valid =
        to >= 2 && to < 6
          ? count === 1 && to === suit(v) + 2 && v % 13 === dest.length
          : to >= 6 &&
            (top === undefined ? v % 13 === 12 : suit(top) % 2 !== suit(v) % 2 && top % 13 === (v % 13) + 1)
      if (valid) {
        dest.push(...p[src].splice(pos))
        if (p[src].length && p[src].length === hidden[src]) next.hidden[src]--
        push(next)
        return
      }
    }
    pick(
      index >= hidden[to] && (to >= 6 || index === dest.length - 1) && !(src === to && pos === index)
        ? [to, index]
        : [],
    )
  }
  const won = piles.slice(2, 6).every((p) => p.length === 13)
  return (
    <div className="solitaire">
      <header>
        <button
          disabled={!history.length}
          onClick={() => {
            save(history.at(-1)!)
            record(history.slice(0, -1))
            pick([])
          }}
        >
          Undo
        </button>
        　{won ? 'You won!' : moves + ' moves　 •　 Select a card or run, then its destination.'}
      </header>
      <section>
        {piles.map((pile, i) => (
          <div
            key={i}
            style={{ gridColumn: i < 2 ? i + 1 : i < 6 ? i + 2 : i - 5 }}
            onClick={() => play(i)}
          >
            <span>{i === 0 ? '↻' : i >= 2 && i < 6 ? suits[i - 2] : ''}</span>
            {pile.map((v, n) => {
              if (i < 6 && n !== pile.length - 1) return null
              const down = i === 0 || n < hidden[i],
                s = suits[suit(v)],
                top = i < 6 ? 0 : Math.min(n, hidden[i]) * 13 + Math.max(0, n - hidden[i]) * 23
              return (
                <button
                  key={v}
                  title={down ? 'Draw' : faces[v % 13] + s}
                  className={(down ? 'back' : '') + (sel[0] === i && n >= sel[1] ? ' chosen' : '')}
                  style={{ top, color: suit(v) % 2 ? '#c0182e' : '#101124' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    play(i, n)
                  }}
                  onDoubleClick={() => {
                    if (i >= 6 || i === 1) play(2 + suit(v), -1, [i, n])
                  }}
                >
                  {!down && (
                    <>
                      {faces[v % 13]}
                      {s}
                      <strong>{s}</strong>
                      <em>
                        {faces[v % 13]}
                        {s}
                      </em>
                    </>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </section>
    </div>
  )
}
function flips(board: number[], i: number, who: number) {
  const result: number[] = []
  if (board[i]) return result
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue
      let x = (i % 8) + dx,
        y = Math.floor(i / 8) + dy
      const line: number[] = []
      while (x >= 0 && x < 8 && y >= 0 && y < 8) {
        const j = y * 8 + x
        if (board[j] !== -who) {
          if (board[j] === who) result.push(...line)
          break
        }
        line.push(j)
        x += dx
        y += dy
      }
    }
  return result
}
export function Reversi() {
  const [cells, set] = useState(() =>
      range(64).map<number>((i) => (i === 27 || i === 36 ? -1 : i === 28 || i === 35 ? 1 : 0)),
    ),
    [turn, choose] = useState(1)
  const moves = cells.map((_, i) => flips(cells, i, turn)),
    end = !moves.some((a) => a.length),
    black = cells.filter((x) => x === 1).length,
    white = cells.filter((x) => x === -1).length
  function play(i: number) {
    const next = cells.map((v, j) => (j === i || moves[i].includes(j) ? turn : v))
    set(next)
    if (next.some((_, k) => flips(next, k, -turn).length)) choose(-turn)
  }
  return (
    <div className="reversi">
      <p>
        Black {black}　 •　 White {white}　 |　{' '}
        {end
          ? black === white
            ? 'Draw'
            : (black > white ? 'Black' : 'White') + ' wins'
          : (turn === 1 ? 'Black' : 'White') + ' to play'}
      </p>
      <section>
        {cells.map((v, i) => (
          <button key={i} disabled={!moves[i].length} aria-label={'Square ' + i} onClick={() => play(i)}>
            {v ? <i className={v > 0 ? 'dark' : ''} /> : moves[i].length ? '•' : ''}
          </button>
        ))}
      </section>
    </div>
  )
}
