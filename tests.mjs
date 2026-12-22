import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const { certs, simulation, times } = JSON.parse(await readFile('./src/evidence.json', 'utf8'))
assert.equal(times.length, 120)
assert.equal(certs.length, 6)
assert.equal(simulation.length, 12)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
await mkdir('.playwright', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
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
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return p
}
const shot = async (n) => page.screenshot({ path: '.playwright/' + n + '.png' })
const button = (name, root = page) => root.getByRole('button', { name, exact: true }).first()
const click = async (name, root) => {
  const b = button(name, root)
  await b.waitFor()
  if (await b.evaluate((el) => el.classList.contains('hit'))) {
    const r = await b.boundingBox()
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
  } else await b.click()
}
const visible = async (text) =>
  page.getByText(text, { exact: false }).first().waitFor({ state: 'visible' })
async function modal() {
  await page.locator('dialog[open]').waitFor()
}
async function close() {
  await page.keyboard.press('Escape')
}
const go = (path) => page.goto(base + path, { waitUntil: 'domcontentloaded' })
try {
  page = await setup(1366, 800)
  await go('/')
  await page.waitForFunction(() => document.querySelector('.hit')?.style.transform)
  const movement = async (x, y) => {
    await page.mouse.move(x, y)
    await page.waitForTimeout(810)
    return page.evaluate(() =>
      [...document.querySelectorAll('.crt,.hit')].map((e) => {
        const r = e.getBoundingClientRect()
        return [r.x, r.y]
      }),
    )
  }
  const a = await movement(5, 90)
  await shot('left')
  const b = await movement(1340, 720)
  await shot('right')
  console.log('Projected motion from left to right', a[0], b[0])
  assert(Math.abs(a[0][0] - b[0][0]) > 5)
  assert(Math.abs(a[5][0] - b[5][0] - (a[0][0] - b[0][0])) > 1)
  await page.mouse.move(40, 40)
  await page.waitForTimeout(320)
  const missed = await page.locator('.hit').evaluateAll((nodes) =>
    nodes
      .filter((el) => {
        const b = el.getBoundingClientRect()
        return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button') !== el
      })
      .map((a) => a.ariaLabel),
  )
  assert.deepEqual(missed, [])
  await click('Dunder Mifflin')
  await modal()
  await click('Paper inventory')
  await visible('Scranton warehouse')
  await close()
  await click('Azure network lab')
  await modal()
  await page.locator('select').selectOption({ label: 'Integrity mismatch' })
  await visible('checksum differs')
  await shot('azure')
  await close()
  await click('In a hurry? Résumé + projects')
  await modal()
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.locator('a[download]').click()])
  assert.equal(
    createHash('sha256')
      .update(await readFile(await pdf.path()))
      .digest('hex'),
    createHash('sha256')
      .update(await readFile('public/Aniket_Shetty.pdf'))
      .digest('hex'),
  )
  await close()
  await click('Desk lamp')
  await page.locator('img[src="/eireOff.webp"]').waitFor()
  await click('Desk lamp')
  await page.locator('img[src="/eireOn.webp"]').waitFor()
  await click('Sound settings')
  await click('▶ Play')
  await click('Ⅱ Pause')
  await click('Cassette')
  await visible('mixtape is blank')
  await close()
  await click('Change location from Ireland')
  await page.locator('img[src="/indiaOn.webp"]').waitFor()
  await page.reload()
  await page.locator('img[src="/indiaOn.webp"]').waitFor()
  await shot('monsoon')
  await click('Change location from Mumbai')
  await page.locator('img[src="/eireOn.webp"]').waitFor()
  await click('Use computer')
  await page.locator('video').waitFor()
  await page.waitForURL('**/desktop')
  await visible('Hi, I’m Aniket Shetty.')
  await page.waitForTimeout(380)
  await shot('desktop')
  await click('Explore projects')
  await visible('Choose an experiment')
  await page.getByText('Kubernetes release recovery', { exact: true }).first().click()
  await click('Inspect logs')
  await click('Roll back')
  await visible('Previous revision ready')
  await close()
  await close()
  await close()
  const shortcuts = page.locator('.shortcuts')
  await click('Command Prompt', shortcuts)
  await page.locator('.cmd input').fill('scranton')
  await page.keyboard.press('Enter')
  await page.locator('.scranton').waitFor()
  await close()
  await click('Games', shortcuts)
  await click('Packet Delivery')
  for (const n of [2, 3, 8, 13, 18, 23, 24, 25]) await click('Node ' + n)
  await visible('Delivered!')
  await click('Cable Chaos')
  for (const path of [
    [0, 5, 6, 11, 12, 13, 14],
    [1, 2, 3, 8],
    [10, 15, 20, 21, 22, 23],
    [16, 17, 18, 19, 24],
  ])
    for (const i of path) await page.locator('.board button').nth(i).click()
  await visible('All four cables connected')
  await click('Pod Rescue')
  for (const [key, cells] of [
    ['Fix configuration', [1, 4, 6]],
    ['Roll back', [0, 5, 7]],
    ['Correct port', [2, 3, 8]],
  ]) {
    await click(key)
    for (const j of cells) await page.locator('.pods button').nth(j).click()
  }
  await visible('All replicas restored')
  await close()
  await click('start')
  await click('Notepad')
  await page.locator('textarea').fill('Test note')
  await close()
  await click('start')
  await click('Notepad')
  assert.equal(await page.locator('textarea').inputValue(), 'Test note')
  await close()
  await click('start')
  await click('Paint')
  await page.locator('.paint').click()
  await click('Full screen')
  await click('Show monitor')
  await click('Back to room')
  await page.locator('.quick').waitFor()
  console.log('Room, navigation, audio, games, terminal, notes and download OK')
  await page.close()
  page = await setup(390, 844, true, true)
  await go('/')
  await shot('mobile')
  await click('Enter desktop')
  await page.waitForURL('**/desktop')
  await shot('mobile-desktop')
  await click('Explore projects')
  await visible('Choose an experiment')
  await click('Back to room')
  await page.locator('.quick').waitFor()
  for (const path of [
    '/about',
    '/resume',
    '/projects',
    '/quick',
    '/projects/kube-release-recovery',
    '/projects/azure-private-restore',
    '/projects/gpu-checkpoint-lab',
    '/projects/runbook-access-gateway',
    '/contact',
  ]) {
    await go(path)
    await modal()
    assert(
      await page.locator('.content').evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      path + ' overflow',
    )
    if (path === '/quick') await shot('mobile-quick')
    if (path.includes('gpu-')) {
      await page.getByLabel('Preemption').selectOption({ label: 'very high' })
      await visible('15.7% more')
      await page.locator('[type=checkbox]').check()
      await visible('resumed at 40')
    }
    if (path.includes('runbook-')) {
      await page.getByLabel('Topic').selectOption('Rollout')
      await visible('Provider skipped')
      await page.getByLabel('Team').selectOption('Platform')
      await visible('platform-rollout-1')
    }
  }
  console.log('Phone, reduced motion, direct links and lab controls OK')
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('failed')
  console.log('Route', page.url(), errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
