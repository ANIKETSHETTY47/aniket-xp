import { access, copyFile } from 'node:fs/promises'
// Keep the approved PDF local to this preview. A standalone checkout may
// supply a different approved public copy at the same path.
const pdf = new URL('../public/Aniket_Shetty.pdf', import.meta.url)
try {
  await access(pdf)
} catch {
  await copyFile(new URL('../../resume/Aniket_Shetty_Master.pdf', import.meta.url), pdf)
}
