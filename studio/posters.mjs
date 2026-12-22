// Print plates, 2x supersampling. Curve originals in a 600-unit design space.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
for (const name of ['paper', 'mumbai', 'ireland', 'card0', 'card1', 'card2', 'card3', 'card4']) {
  const url = await page.evaluate((name) => {
    let seed = 274
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const c = document.createElement('canvas'),
      p = c.getContext('2d'),
      card = name.startsWith('card'),
      h = card ? 564 : 825
    c.width = 1200
    c.height = h * 2
    p.scale(2, 2)
    const ivory = '#ffeac6',
      ink = '#122e44',
      red = '#bf432a',
      teal = '#157379',
      gold = '#ecaa49'
    function path(d, col, w = 0) {
      const s = new Path2D(d)
      if (w) {
        p.lineWidth = w
        p.strokeStyle = col
        p.stroke(s)
      } else {
        p.fillStyle = col
        p.fill(s)
      }
    }
    function rect(x, y, w, h, col) {
      p.fillStyle = col
      p.fillRect(x, y, w, h)
    }
    function disc(x, y, r, col) {
      p.beginPath()
      p.arc(x, y, r, 0, Math.PI * 2)
      p.fillStyle = col
      p.fill()
    }
    function type(y, t, size, col, font = 'Georgia', spacing = 0, x = 300) {
      p.fillStyle = col
      p.font = size + 'px ' + font
      p.textAlign = 'center'
      p.letterSpacing = spacing + 'px'
      p.fillText(t, x, y, 508)
    }
    function wash(a, b, to) {
      let g = p.createLinearGradient(0, 0, 0, to)
      g.addColorStop(0, a)
      g.addColorStop(1, b)
      rect(0, 0, 600, h, g)
    }
    rect(0, 0, 600, h, ivory)
    p.save()
    p.beginPath()
    p.rect(21, 21, 558, h - 42)
    p.clip()
    if (name === 'paper') {
      wash('#173a56', '#071c2b', 800)
      for (let j = 0; j < 90; j++) {
        const x = j * 8
        path('M' + x + ' 0q-115 137 0 310t0 520', '#456078', 0.55)
      }
      for (let i = 11; i >= 0; i--) {
        p.save()
        p.translate(300, 192 + i * 6)
        p.rotate(-0.29)
        path('M-161 -64Q-97 15 -47 -36T141 -40L175 46Q118 0 57 45T-142 36Z', i % 2 ? teal : ivory)
        p.restore()
      }
      type(78, 'S C R A N T O N     •     P A', 18, ivory, 'Arial', 2)
      type(445, 'DUNDER', 132, ivory, 'Impact', 4)
      type(568, 'MIFFLIN', 132, ivory, 'Impact', 4)
      rect(70, 589, 460, 41, red)
      type(618, 'PAPER COMPANY', 24, ivory, 'Arial Black', 5)
      type(712, 'The people person’s paper people.', 27, ivory)
    } else {
      const bom = name === 'mumbai' || name === 'card0',
        sea = bom ? '#ad412d' : '#006572'
      wash(bom ? '#753249' : '#165181', bom ? '#ffc869' : '#ffe19a', 425)
      disc(bom ? 405 : 205, 302, 135, '#fff0b0')
      for (let i = 0; i < 42; i++) {
        let x = rand() * 600,
          y = 212 + rand() * 200
        path('M' + x + ' ' + y + 'q25 -9 83 -3l94 3Z', '#ffe7ab70')
      }
      for (let i = 0; i < 5; i++)
        path(
          'M' + (70 + rand() * 128) + ' ' + (206 + rand() * 107) + 'q10 -4 17 4q6 -13 21 -10q-12 0 -19 16Z',
          ink,
        )
      rect(0, 423, 600, 410, sea)
      for (let i = 0; i < 510; i++) {
        let x = rand() * 600,
          y = 425 + rand() * 314
        rect(
          x,
          y,
          rand() * 60,
          1 + rand() * 3,
          Math.abs(x - (bom ? 404 : 202)) < 50 + rand() * 61 ? '#ffe6adbc' : '#ffeba948',
        )
      }
      if (bom) {
        for (let i = 0; i < 80; i++) {
          let x = rand() * 600,
            y = 326 + rand() * 85
          rect(x, y, 16, 430 - y, '#904156')
          rect(x + 3, y - 5, 4, 9, '#904156')
          for (let z = y; z < 401; z += 7) rect(x + 1, z, 6, 2, gold)
        }
        // Sea Link, harp stays
        for (let [x, y, w] of [
          [85, 352, 93],
          [246, 265, 172],
          [495, 169, 252],
        ]) {
          for (let i = 1; i <= 21; i++)
            for (let j of [-1, 1])
              path(
                'M' +
                  x +
                  ' ' +
                  (y + i * 3) +
                  ' L' +
                  (x + (j * w * i) / 21) +
                  ' ' +
                  (470 - (x + (j * w * i) / 21) * 0.095),
                ink,
                1.3,
              )
          path(
            'M' + (x - 18) + ' 495L' + (x - 4) + ' ' + y + 'h8L' + (x + 17) + ' 495h-8l-9 -118l-10 118Z',
            ink,
          )
        }
        path('M0 465L600 408v19L0 478Z', ink)
        for (let x = 0; x < 600; x += 55) rect(x, 468 - x * 0.095, 6, 18, ink)
        for (const [x, y, s] of [
          [61, 269, 1],
          [564, 324, 0.69],
          [145, 462, 0.39],
        ]) {
          p.save()
          p.translate(x, y)
          p.scale(s, s)
          path('M-70 452Q-12 231 0 0Q-43 248 -108 452Z', ink)
          for (let i = 0; i < 11; i++) {
            p.save()
            p.rotate(i * 0.54)
            path('M0 0Q68 -56 156 29Q88 4 0 0', ink)
            for (let n = 0; n < 28; n++)
              path('M' + n * 5 + ' ' + (-Math.sin(n / 10) * 16 + n * 0.86) + 'q13 -1 28 24l-23 -15Z', ink)
            p.restore()
          }
          p.restore()
        }
        path('M207 574h113l-21 12h-74ZM250 568l12 -75v75ZM269 501l29 65h-29Z', ink)
      } else {
        for (let i = 0; i < 4; i++) {
          p.save()
          p.translate(0, i * 27)
          path(
            'M0 375Q49 313 139 389T310 368Q359 313 410 325L490 266L611 371V429H0Z',
            ['#809a87', '#417975', '#275665', ink][i],
          )
          p.restore()
        }
        path('M-20 439Q91 412 183 446L349 459L338 521L308 514L294 569L203 588L220 615L109 635L0 700Z', ink)
        for (let i = 0; i < 120; i++) {
          let x = rand() * 306
          path('M' + x + ' 453l-28 ' + rand() * (215 - x * 0.5) + 'l21 -74Z', '#42807977')
        }
        path('M0 397Q48 372 122 417T355 457Q325 483 165 471L0 564Z', '#83a746')
        path('M75 440Q136 432 225 444T340 452Q312 463 206 452T75 440', gold)
        path('M151 427L164 283H202L220 427Z', ivory)
        path('M188 283H202L220 427H192Z', '#dfaa75')
        path('M156 284V270H211V284ZM164 264V237H202V264Z', ink)
        rect(169, 240, 26, 19, gold)
        path('M153 237L183 214L213 237ZM161 314H206L209 342H159Z', red)
        for (let i = 0; i < 4; i++) rect(173, 291 + i * 32, 6, 12, ink)
        path('M215 432v-46h72v46Z', ivory)
        path('M202 392l25 -29h52l20 29Z', red)
        for (let i = 0; i < 3; i++) rect(226 + i * 21, 405, 9, 16, ink)
      }
      path('M0 583Q208 723 600 548V850H0Z', ink)
      if (!card) {
        type(136, bom ? 'MUMBAI' : 'IRELAND', 93, ivory, 'Impact', 7)
        type(
          184,
          bom ? 'B A N D R A    •    W O R L I' : 'W I L D    A T L A N T I C   W A Y',
          17,
          ivory,
          'Arial',
          2,
        )
        type(711, bom ? 'Across the Arabian Sea' : 'On the western shore', 34, ivory)
        type(766, bom ? '19°  N     /     72°  E' : '52°  N     /     10°  W', 15, gold, 'Arial', 3)
      } else {
        const i = +name[4]
        if (i > 1) {
          wash([ink, ink, teal, '#244974', '#a93b27'][i], ink, 505)
          for (let j = 0; j < 100; j++) {
            p.save()
            p.translate(300, 220)
            p.rotate(j * 0.063)
            path('M65 0Q165 43 400 0', '#fff3b955', 1)
            p.restore()
          }
          disc(300, 215, 154, gold)
          disc(300, 215, 144, ivory)
          if (i === 4) {
            path('M168 242Q185 86 244 125Q294 85 329 117Q395 75 429 242Q458 334 308 330T168 242', gold)
            path('M210 265h181v16H210ZM211 258L216 210L383 159L396 203Z', red)
          } else {
            for (let j = 0; j < 3; j++) {
              p.save()
              p.translate([240, 360, 300][j], [248, 248, 144][j])
              path('M-47 -20L0 -47L47 -20L0 7Z', teal)
              path('M-47 -17L0 10V63L-47 34Z', ink)
              path('M3 9L47 -17V34L3 62Z', red)
              p.restore()
            }
          }
        }
        rect(21, 401, 558, 147, ivory)
        type(
          462,
          ['Bandra • Worli', 'Atlantic coast', 'Ready replicas', 'Private DNS', 'Evidence A'][i],
          45,
          ink,
        )
        type(512, 'POST  /  AIR MAIL     ' + ('0' + (i + 1)), 18, red, 'Courier', 3)
      }
    }
    p.restore()
    let d = p.getImageData(0, 0, c.width, c.height)
    for (let i = 0; i < d.data.length; i += 4) {
      let n = (rand() - 0.5) * 24
      for (let j = 0; j < 3; j++) d.data[i + j] += n
    }
    p.putImageData(d, 0, 0)
    return c.toDataURL('image/webp', 0.94)
  }, name)
  writeFileSync('public/' + name + '.webp', Buffer.from(url.split(',')[1], 'base64'))
}
await browser.close()
