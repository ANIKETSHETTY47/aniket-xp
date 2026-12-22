import { useEffect, useRef } from 'react'
export function Pinball() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      p = canvas.getContext('2d')!
    let x = 365,
      y = 471,
      vx = 0,
      vy = 0,
      score = 0,
      balls = 3,
      live = false,
      left = 0,
      right = 0,
      anim = 0,
      last = performance.now(),
      acc = 0
    const held = new Set<string>(),
      pads = [
        [116, 139, 32],
        [245, 138, 32],
        [181, 227, 36],
        [72, 302, 22],
        [286, 302, 22],
      ]
    const walls = [
      [24, 79, 24, 392],
      [24, 392, 66, 447],
      [66, 447, 108, 464],
      [318, 133, 318, 392],
      [318, 392, 284, 447],
      [284, 447, 252, 464],
      [343, 108, 343, 520],
      [386, 75, 386, 516],
      [24, 79, 65, 34],
      [65, 34, 296, 34],
      [296, 34, 386, 75],
      [50, 325, 94, 388],
      [307, 325, 262, 388],
    ]
    function launch() {
      if (!live && balls) {
        live = true
        vy = -1120
        vx = 0
      }
    }
    function down(e: KeyboardEvent) {
      if (canvas.closest('.inactive')) return
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault()
        held.add(e.code)
        if (e.code === 'Space') launch()
      }
    }
    function up(e: KeyboardEvent) {
      held.delete(e.code)
    }
    function touch(e: PointerEvent) {
      const r = canvas.getBoundingClientRect()
      const key = e.clientX < r.x + r.width / 2 ? 'ArrowLeft' : 'ArrowRight'
      held.add(key)
      canvas.setPointerCapture(e.pointerId)
      launch()
    }
    function release() {
      held.clear()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', release)
    canvas.onpointerdown = touch
    canvas.onpointerup = canvas.onpointercancel = release
    function contact(cx: number, cy: number, r: number, kick = 0) {
      const d = Math.hypot(x - cx, y - cy) || 0.01
      if (d > r + 9) return
      const nx = (x - cx) / d,
        ny = (y - cy) / d,
        speed = nx * vx + ny * vy
      x = cx + nx * (r + 9.1)
      y = cy + ny * (r + 9.1)
      if (speed < 0) {
        vx -= 1.84 * speed * nx
        vy -= 1.84 * speed * ny
      }
      if (kick === 1) {
        vx += nx * 130
        vy += ny * 130
        score += 100
        canvas.setAttribute('aria-label', 'Pinball score ' + score)
      }
      if (kick === 2 && ny < 0) {
        vy = -810
        vx += x < 180 ? 113 : -113
      }
    }
    function segment([a, b, c, d]: number[], r: number, kick = 0) {
      const t = Math.max(
        0,
        Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
      )
      contact(a + t * (c - a), b + t * (d - b), r, kick)
    }
    function paddles() {
      return [
        [108, 464, 156, 490 - 64 * left],
        [252, 464, 204, 490 - 64 * right],
      ]
    }
    function step() {
      const before = [left, right]
      left = Math.max(0, Math.min(1, left + (held.has('ArrowLeft') ? 0.084 : -0.07)))
      right = Math.max(0, Math.min(1, right + (held.has('ArrowRight') ? 0.084 : -0.07)))
      if (!live) return
      vy += 940 / 240
      x += vx / 240
      y += vy / 240
      for (const wall of walls) segment(wall, 4)
      pads.forEach(([a, b, r]) => contact(a, b, r, 1))
      paddles().forEach((line, i) => segment(line, 9, [left, right][i] > before[i] ? 2 : 0))
      if (y > 540) {
        balls--
        live = false
        x = 365
        y = 471
        vx = vy = 0
      }
    }
    function circle(a: number, b: number, r: number, color: string) {
      p.fillStyle = color
      p.beginPath()
      p.arc(a, b, r, 0, Math.PI * 2)
      p.fill()
    }
    function line([a, b, c, d]: number[], w: number, col: string) {
      p.strokeStyle = col
      p.lineWidth = w
      p.beginPath()
      p.moveTo(a, b)
      p.lineTo(c, d)
      p.stroke()
    }
    function loop(t: number) {
      acc += Math.min(0.07, (t - last) / 1000)
      last = t
      while (acc > 1 / 240) {
        step()
        acc -= 1 / 240
      }
      p.fillStyle = '#06132d'
      p.fillRect(0, 0, 410, 550)
      for (let i = 0; i < 140; i++) circle((i * 73) % 410, (i * i * 73) % 540, (i % 3) * 0.55, '#849dc9')
      p.lineCap = 'round'
      for (let i = 0; i < 14; i++) line([184, 160, i * 35 - 44, 540], 1, '#184478')
      for (let i = 0; i < 12; i++) line([28, 260 + 2 * i * i, 310, 260 + 2 * i * i], 1, '#184478')
      for (const wall of walls) {
        line(wall, 10, '#274196')
        line(wall, 5, '#4de5ed')
      }
      p.textAlign = 'center'
      p.font = 'bold 17px monospace'
      p.fillStyle = '#ffae52'
      p.fillText('ORBITAL   /   47', 180, 76)
      for (const [a, b, r] of pads) {
        circle(a, b, r + 3, '#ec5339')
        circle(a, b, r, '#ffb732')
        circle(a, b, r - 7, '#af263e')
        circle(a, b, r - 11, '#eb4258')
        p.fillStyle = 'white'
        p.fillText('100', a, b + 5)
      }
      for (const l of paddles()) {
        line(l, 19, '#eb772e')
        line(l, 12, '#ffde70')
      }
      circle(x, y, 10, '#7788ac')
      circle(x - 2, y - 2, 7, '#d7eaff')
      circle(x - 4, y - 4, 3, 'white')
      p.fillStyle = '#71fff0'
      p.fillText('SCORE ' + String(score).padStart(6, '0') + '    BALLS ' + balls, 205, 20)
      if (!live) {
        p.fillStyle = '#0c204c'
        p.fillRect(45, 331, 265, 54)
        p.fillStyle = 'white'
        p.fillText(balls ? 'SPACE / TAP TO LAUNCH' : 'GAME OVER', 177, 365)
      }
      anim = requestAnimationFrame(loop)
    }
    anim = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(anim)
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', release)
    }
  }, [])
  return <canvas width={410} height={550} ref={ref} className="pinball" />
}
