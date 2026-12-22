import { chromium } from 'playwright'
const c = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const p = await c.newPage({ viewport: { width: 1440, height: 840 } })
p.on('pageerror', console.log)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
await p.goto('http://127.0.0.1:5187/' + (process.argv[2] || ''))
await p.waitForTimeout(1250)
await p.screenshot({ path: '.playwright/s.png' })
await c.close()
