import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
// Test the composited site by tapping browser coordinates. DOM clicks would
// miss scaling bugs in the iframe or in the CSS3D window hit targets.
await mkdir('.playwright', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
let page
const errors = []
try {
  for (const [width, height] of [
    [390, 844],
    [1366, 800],
    [1600, 1000],
  ]) {
    const mobile = width === 390
    page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.addInitScript(() => localStorage.setItem('xp47.place', 'india'))
    await page.goto(base + '/desktop')
    const f = page.frameLocator('iframe'),
      loc = (s) => f.locator(s).first()
    const shot = async (n) => {
      await page.waitForTimeout(500)
      await page.screenshot({ path: '.playwright/glass-' + width + '-' + n + '.png' })
      console.log(width, n)
    }
    await loc('.startBtn').waitFor()
    await page.waitForTimeout(1300)
    const glass = await page.locator('iframe').boundingBox()
    const touch = async (l, twice = false) => {
      const r = await l.boundingBox(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      if (mobile) {
        await page.touchscreen.tap(x, y)
        if (twice) await page.touchscreen.tap(x, y)
      } else if (twice) await page.mouse.dblclick(x, y)
      else await page.mouse.click(x, y)
    }
    async function inspect(id) {
      const app = loc('.app-' + id)
      await app.waitFor()
      await shot(id)
      const r = await app.boundingBox()
      assert(
        r.x >= glass.x - 2 &&
          r.y >= glass.y - 2 &&
          r.x + r.width <= glass.x + glass.width + 2 &&
          r.y + r.height <= glass.y + glass.height + 2,
        JSON.stringify({ r, glass }),
      )
    }
    async function close(id) {
      await touch(loc('.app-' + id + ' [aria-label="Close"]'))
      await loc('.app-' + id).waitFor({ state: 'detached' })
    }
    if (mobile) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 422 }] })
      await page.waitForTimeout(730)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await loc('.context').waitFor()
      await shot('long')
      await page.keyboard.press('Escape')
    } else {
      await loc('[data-id=projects]').hover({ force: true })
      await shot('hover')
    }
    await touch(loc('.startBtn'))
    await loc('.start').waitFor()
    await shot('start')
    await touch(loc('.startBtn'))
    for (const n of ['Time of Day', 'Visual Effects', 'Network', 'Volume']) {
      const l = loc('.tray [aria-label="' + n + '"]')
      await touch(l)
      await loc('.popup').waitFor()
      await shot(n.replaceAll(' ', ''))
      await touch(l)
    }
    for (const id of ['resume', 'projects', 'bin', 'paint', 'games']) {
      await touch(loc('.shortcut[data-id=' + id + ']'), true)
      await inspect(id)
      if (id === 'games')
        for (const [i, game] of [
          [0, 'mines'],
          [1, 'solitaire'],
          [2, 'pinball'],
          [7, 'packet'],
          [8, 'pod'],
          [9, 'cable'],
        ]) {
          await touch(f.locator('.app-games .fileset button').nth(i))
          await inspect(game)
          await close(game)
        }
      await close(id)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS · CRT window bounds, tray and touch input')
} catch (e) {
  console.log(errors)
  if (page && !page.isClosed()) await page.screenshot({ path: '.playwright/glass-failed.png' })
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
