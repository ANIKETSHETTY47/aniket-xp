import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
const { certs, simulation, times } = JSON.parse(await readFile('./src/evidence.json', 'utf8'))
assert.equal(times.length, 120)
assert.equal(certs.length, 6)
assert.equal(simulation.length, 12)
const cv = 'dist/Aniket-Shetty.pdf'
const plain = execFileSync('pdftotext', ['-layout', cv, '-']).toString(),
  links = execFileSync('pdfinfo', ['-url', cv]).toString()
assert.deepEqual(
  (await readdir('dist')).filter((s) => s.endsWith('.pdf')),
  ['Aniket-Shetty.pdf'],
)
assert(!/tel:|\+353/.test(plain + links))
assert(links.includes('https://aniketshetty.eu'))
for (const [, link, id] of certs) assert(plain.includes(id) && links.includes(link), id)
assert((await readFile('dist/room.glb')).includes('KHR_draco_mesh_compression'))
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
await mkdir('.playwright', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
let page
const errors = []
async function setup(w, h, mobile = false, reduced = false) {
  const p = await browser.newPage({
    viewport: { width: w, height: h },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    acceptDownloads: true,
  })
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return p
}
async function shot(name, wait = 170) {
  await page.waitForTimeout(wait)
  await page.screenshot({ path: '.playwright/' + name + '.png', timeout: 30000 })
  console.log(name)
}
const select = (s, root = page) => root.locator(s).first()
const click = async (s, root = page) => select(s, root).click()
const text = (name, root = page) => root.getByText(name, { exact: true }).first()
const app = (id) => select('.app-' + id)
async function launch(id) {
  await select('.shortcut[data-id="' + id + '"]').dblclick({ force: true })
  await app(id).waitFor()
  await page.waitForTimeout(460)
}
const close = async (id) => click('[aria-label="Close"]', app(id))
async function run(command) {
  await click('.startBtn')
  await text('Run...', select('.start')).click()
  const field = select('input[name=command]')
  await field.fill(command)
  await field.press('Enter')
}
async function desktop() {
  page = await setup(1024, 773)
  await page.goto(base + '/crt/desktop.html?fast')
  await select('.shortcut').waitFor()
  await shot('desktop', 650)
  const item = select('[data-id=projects]')
  const r = await item.boundingBox()
  await page.mouse.move(r.x + 50, r.y + 35)
  await shot('hover', 850)
  await item.click({ force: true })
  assert.equal(await page.locator('.window').count(), 0)
  await click('.startBtn')
  await shot('start')
  await select('.fly').hover()
  await shot('flyout')
  await click('.startBtn')
  for (const name of ['Time of Day', 'Visual Effects', 'Network', 'Volume', 'Clock']) {
    await click('.tray [aria-label="' + name + '"]')
    await shot(name.replaceAll(' ', ''))
    if (name === 'Time of Day') {
      await text('Night', select('.popup')).click()
      await shot('night')
      await click('.tray [aria-label="Time of Day"]')
      await text('Day', select('.popup')).click()
    }
  }
  await page.mouse.click(512, 340, { button: 'right' })
  await select('.context').waitFor()
  await shot('context')
  await text('Properties').click()
  await app('display').waitFor()
  await shot('display', 500)
  await close('display')
  for (const id of [
    'projects',
    'resume',
    'bin',
    'paint',
    'games',
    'contact',
    'music',
    'terminal',
    'about',
    'computer',
  ]) {
    await launch(id)
    await shot(id)
    if (id === 'projects') {
      for (const [i, lab] of ['kube', 'azure', 'gpu', 'gateway'].entries()) {
        await app(id).locator('.fileset button').nth(i).click()
        await app(lab).waitFor()
        await shot(lab, 480)
        if (lab === 'kube') await app(lab).locator('input[type=range]').fill('35')
        if (lab === 'azure') {
          await app(lab).locator('select').first().selectOption({ index: 1 })
          await app(lab)
            .getByText(/resolves outside/)
            .waitFor()
        }
        if (lab === 'gpu') await app(lab).locator('select').first().selectOption({ index: 0 })
        if (lab === 'gateway') await app(lab).locator('select').nth(1).selectOption({ index: 1 })
        await close(lab)
      }
      const edge = app(id).locator('[data-edge=se]'),
        b = await edge.boundingBox()
      await page.mouse.move(b.x + 5, b.y + 5)
      await page.mouse.down()
      await page.mouse.move(b.x + 46, b.y + 36, { steps: 5 })
      await page.mouse.up()
      assert((await app(id).boundingBox()).width > 770)
    }
    if (id === 'resume') {
      const get = page.waitForEvent('download')
      await app(id).locator('[download]').click()
      assert((await readFile(await (await get).path())).equals(await readFile(cv)))
      await text('▶', app(id)).click()
      await shot('resume2')
    }
    if (id === 'bin') {
      await text('Views ▾', app(id)).click()
      await shot('details')
      await app(id).locator('.recycled>button').first().click({ button: 'right' })
      await shot('filemenu')
      await text('Open in Notepad').click()
      await app('memo').waitFor()
      assert.match(await app('memo').locator('textarea').inputValue(), /scranton/i)
      await close('memo')
      await text('Empty Recycle Bin', app(id)).click()
      await text('Yes').click()
      assert.equal(await app(id).locator('.recycled>button').count(), 0)
    }
    if (id === 'paint') {
      const c = app(id).locator('canvas')
      for (const label of [
        'Rectangle',
        'Fill',
        'Ellipse',
        'Pencil',
        'Brush',
        'Pick Colour',
        'Eraser',
        'Line',
      ]) {
        await click('[aria-label="' + label + '"]', app(id))
        const r = await c.boundingBox()
        await page.mouse.move(r.x + 51, r.y + 56)
        await page.mouse.down()
        await page.mouse.move(r.x + 211, r.y + 162, { steps: 4 })
        await page.mouse.up()
      }
      for (const [m, v] of [
        ['Edit', 'Undo'],
        ['Edit', 'Redo'],
        ['Image', 'Invert Colours'],
      ]) {
        await text(m, app(id)).click()
        await text(v, app(id)).click()
      }
      assert.equal(await c.evaluate((c) => c.getContext('2d').getImageData(5, 5, 1, 1).data[0]), 0)
      await shot('paint-edited')
    }
    if (id === 'games') {
      for (const [i, game] of [
        'mines',
        'solitaire',
        'pinball',
        'snake',
        'inbox',
        'reversi',
        'rush',
        'packet',
        'pod',
        'cable',
      ].entries()) {
        await app(id).locator('.fileset button').nth(i).click()
        const w = app(game)
        await w.waitFor()
        await page.waitForTimeout(500)
        const tap = (s) => click(s, w)
        if (game === 'mines') {
          await tap('[aria-label="Cell 41"]')
          assert((await w.locator('.dug').count()) >= 9)
        }
        if (game === 'solitaire') {
          await tap('.back')
          await text('Undo', w).click()
        }
        if (game === 'pinball') {
          await page.keyboard.press('Space')
          await page.keyboard.press('ArrowLeft')
          await w.locator('canvas[aria-label^="Pinball score"]').waitFor()
        }
        if (game === 'snake') await page.keyboard.press('ArrowRight')
        if (game === 'inbox' || game === 'rush') {
          await text('Start shift', w).click()
          if (game === 'inbox') await text('Junk', w).click()
          else {
            await w.locator('input').fill('Dublin welcomes the evening rain')
            await w.locator('input').press('Enter')
          }
        }
        if (game === 'reversi') await tap('section button:not(:disabled)')
        if (game === 'packet') await tap('[aria-label="Node 2"]')
        if (game === 'pod') await w.locator('.pods button').nth(1).click()
        if (game === 'cable') await tap('[aria-label="Plug 1"]')
        await shot(game)
        if (game === 'packet') {
          for (const k of [3, 8, 13, 18, 23, 24, 25]) await tap('[aria-label="Node ' + k + '"]')
          assert.match(await w.innerText(), /Delivered! 8 hops/)
        }
        if (game === 'cable') {
          for (const k of [5, 6, 7, 12, 13, 14, 1, 2, 3, 8, 10, 15, 20, 21, 22, 23, 16, 17, 18, 19, 24])
            await w.locator('.board button').nth(k).click()
          assert.match(await w.innerText(), /All four cables connected/)
        }
        if (game === 'pod') {
          for (const [tool, cells] of [
            [0, [4, 6]],
            [1, [0, 5, 7]],
            [2, [2, 3, 8]],
          ]) {
            await w.locator('.row button').nth(tool).click()
            for (const i of cells) await w.locator('.pods button').nth(i).click()
          }
          assert.match(await w.innerText(), /All replicas restored/)
        }
        if (['packet', 'pod', 'cable'].includes(game)) await shot(game + '-win')
        await close(game)
      }
    }
    await close(id)
  }
  await run('scranton')
  await app('paper').waitFor()
  await close('paper')
  await click('.startBtn')
  await text('Log Off').click()
  await select('.login').waitFor()
  await text('Turn Off').click()
  await text('It’s now safe to close this tab.').waitFor()
  await shot('off')
  await page.close()
}
async function desktopShortcut() {
  page = await setup(390, 844, true)
  await page.goto(base + '/desktop')
  await select('main.inside').waitFor()
  const crt = select('iframe')
  await select('.startBtn', page.frameLocator('iframe')).waitFor()
  await shot('shortcut-390', 950)
  assert.equal(await crt.evaluate((f) => f.contentWindow.innerWidth), 1024)
  assert((await crt.boundingBox()).width <= 390)
  assert.equal(await page.locator('canvas#room').count(), 1)
  await page.close()
}
async function room(w, h) {
  const phone = w < 500
  page = await setup(w, h, phone, w === 1366)
  await page.goto(base)
  await select('main.room').waitFor()
  await shot('room-' + w, 1300)
  const canvas = select('canvas#room')
  async function hot(x, y, hint) {
    const r = await canvas.boundingBox(),
      cx = r.x + (x * r.width) / 1440,
      cy = r.y + (y * r.height) / 900
    await page.mouse.move(cx, cy)
    assert.equal(await select('#tip').textContent(), hint)
    await page.mouse.click(cx, cy)
  }
  if (!phone) {
    if (w === 1366) {
      // Advance the animation clock without sleeping through the CRT idle timeout.
      await page.evaluate(() => {
        const raf = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (cb) => raf((t) => cb(t + 46000))
      })
      await shot('saver', 580)
      await page.mouse.move(350, 310)
      await page.reload()
      await select('main.room').waitFor()
    }
    await hot(530, 430, 'Desk lamp')
    await shot('lamp-off-' + w, 1200)
    await hot(255, 221, 'Dunder Mifflin')
    await select('#lb').waitFor()
    await shot('poster-' + w)
    await page.keyboard.press('Escape')
    await hot(1128, 183, 'Switch view')
  } else {
    await text(/Ireland/).click()
  }
  await shot('mumbai-' + w, 1450)
  await hot(720, 460, 'Use computer')
  await select('main.inside').waitFor()
  const site = page.frameLocator('iframe'),
    crt = select('iframe')
  assert.equal(await crt.getAttribute('width'), null)
  if (await site.locator('.progress').count()) {
    await shot('boot-' + w, 120)
    if (await site.locator('.boot').count()) await click('.boot', site)
  }
  await select('.user', site).waitFor()
  await shot('login-' + w, 700)
  const glass = await crt.boundingBox()
  assert(glass.x >= -1 && glass.width <= w && glass.width > w * 0.57)
  assert.equal(await crt.evaluate((f) => f.contentWindow.innerWidth), 1024)
  await click('.user', site)
  await select('.startBtn', site).waitFor()
  await shot('mumbai-desktop-' + w, 800)
  if (phone) {
    const siteArea = await crt.boundingBox()
    await page.touchscreen.tap(siteArea.x + siteArea.width * 0.05, siteArea.y + siteArea.height * 0.975)
    await select('.start', site).waitFor()
    await shot('start-' + w)
    await click('.startBtn', site)
  }
  if (w === 1366) {
    await click('.startBtn', site)
    await text('Run...', select('.start', site)).click()
    const field = select('input[name=command]', site)
    await field.fill('music')
    await field.press('Enter')
    await select('.app-music', site).waitFor()
    await text('▶ Play', select('.app-music', site)).click()
    await text('Ⅱ Pause', select('.app-music', site)).waitFor()
    await click('.app-music [aria-label="Close"]', site)
  }
  assert.equal(await select('#land canvas', site).count(), 1)
  assert.equal(await canvas.count(), 1)
  assert.equal(await page.evaluate(() => localStorage.getItem('xp47.place')), 'india')
  await text('See desk').click()
  await shot('desk-' + w, 1550)
  const wide = await crt.boundingBox()
  assert(wide.width < glass.width * 0.72, JSON.stringify({ wide, glass }))
  const timeOrigin = await crt.evaluate((f) => f.contentWindow.performance.timeOrigin)
  await text('Zoom in').click()
  await page.waitForTimeout(1200)
  await text('← Room').click()
  await select('main.room').waitFor()
  if (w === 1366) {
    await text(/Ⅱ.*Radio/).click()
    await hot(1060, 580, 'Azure network lab')
    await select('.app-azure', site).waitFor()
    await shot('room-switch', 600)
    await text('← Room').click()
    await select('main.room').waitFor()
    await hot(583, 500, 'My Résumé')
    await select('.app-resume', site).waitFor()
    await text('← Room').click()
    await select('main.room').waitFor()
  }
  await text(/In a hurry/).click()
  await page.locator('#lane button').nth(1).click()
  await select('.app-projects', site).waitFor()
  await shot('projects-' + w, 800)
  assert.equal(await crt.evaluate((f) => f.contentWindow.performance.timeOrigin), timeOrigin)
  assert.equal(page.url(), base + '/')
  await page.close()
}
try {
  if (!process.env.ROOM_ONLY) await desktop()
  if (!process.env.DESKTOP_ONLY) await desktopShortcut()
  if (!process.env.DESKTOP_ONLY)
    for (const [w, h] of [
      [390, 844],
      [1366, 800],
      [1600, 1000],
    ])
      await room(w, h)
  assert.deepEqual(errors, [])
  console.log('PASS · no console, page or HTTP errors')
} catch (e) {
  console.error(errors)
  if (page && !page.isClosed()) await shot('failed')
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
