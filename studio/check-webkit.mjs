import { webkit } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
const server = await preview({ preview: { port: 0, host: '127.0.0.1' } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await webkit.launch()
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
p.setDefaultTimeout(7500)
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
await p.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (name, ...args) {
    if (name === 'webgl2') return null
    return original.call(this, name, ...args)
  }
})
try {
  await p.goto(base)
  const click = async (name) => p.getByRole('button', { name, exact: true }).first().click()
  await click('Research notebook')
  await p.locator('dialog').getByText('20.4% less').waitFor()
  await p.keyboard.press('Escape')
  await click('Use computer')
  await p.waitForURL('**/desktop')
  await click('Explore projects')
  await p.getByText('Choose an experiment', { exact: false }).first().waitFor()
  await click('Back to room')
  await p.locator('button.quick').waitFor()
  await p.setViewportSize({ width: 375, height: 812 })
  await p.locator('.quick').click()
  await p.locator('dialog[open]').waitFor()
  assert.deepEqual(errors, [])
  console.log('WebKit still fallback, labs, both transitions and phone quick view passed')
} finally {
  await browser.close()
  await server.close()
}
