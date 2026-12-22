import { webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { port: 0, host: '127.0.0.1' } })
const browser = await webkit.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === 'webgl2' ? null : original.call(this, name, ...args)
    }
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/resume')
  await page.locator('#lane a[download]').waitFor()
  assert.equal(await page.locator('#lane a[href*="github.com"]').count(), 4)
  assert.equal(await page.locator('iframe[src]').count(), 0)
  assert.deepEqual(errors, [])
  console.log('PASS · WebKit non-WebGL reading links')
} finally {
  await browser.close()
  server.httpServer.close()
}
