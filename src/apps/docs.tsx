import { useState } from 'react'
import { type Open, email, linkedin, github } from '../catalog'
import { Icon } from '../Icons'
import { Menu } from './kit'
const pdf = '/Aniket-Shetty.pdf'
export function Reader({ open }: { open: Open }) {
  const [page, go] = useState(1),
    [zoom, set] = useState(100)
  async function print() {
    const w = window.open('', '_blank')
    if (!w) return
    const d = w.document
    d.title = 'Aniket Shetty'
    const style = d.createElement('style')
    style.textContent =
      '@page{size:letter;margin:0}body{margin:0}img{width:8.5in;height:11in;display:block;break-after:page}img:last-child{break-after:auto}'
    d.head.append(style)
    await Promise.all(
      [1, 2].map((n) => {
        const image = d.createElement('img')
        image.src = new URL('/cv-' + n + '.png', location.href).href
        d.body.append(image)
        return image.decode()
      }),
    )
    w.focus()
    w.print()
  }
  return (
    <div className="reader">
      <div className="toolbar">
        <button disabled={page === 1} onClick={() => go(1)}>
          ◀
        </button>{' '}
        {page} / 2{' '}
        <button disabled={page === 2} onClick={() => go(2)}>
          ▶
        </button>
        <button onClick={() => set(Math.max(60, zoom - 15))}>−</button>Zoom {zoom}%
        <button onClick={() => set(Math.min(250, zoom + 15))}>+</button>
        <button onClick={print}>Print</button>
        <a href={pdf} download>
          <Icon id="resume" /> Save PDF
        </a>
        <button onClick={() => open('contact')}>Contact</button>
        <button onClick={() => open('certs')}>Credentials</button>
      </div>
      <section key={page}>
        <img
          src={'/cv-' + page + '.png'}
          style={{ width: zoom + '%' }}
          alt={'Aniket Shetty, page ' + page + ' of 2. Open Save PDF for selectable text and links.'}
        />
      </section>
      <div className="statusbar">
        Aniket Shetty　 •　{' '}
        <a href="https://aniketshetty.eu" target="_blank" rel="noreferrer">
          aniketshetty.eu
        </a>
        　 •　 US Letter
      </div>
    </div>
  )
}
export function Compose() {
  const [help, show] = useState(false)
  const [subject, set] = useState(''),
    [body, write] = useState('')
  const draft =
    'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
  function compose() {
    location.href = draft
  }
  return (
    <div className="mail">
      <Menu
        items={{
          File: { 'Open draft in mail app': compose },
          Edit: { 'Clear message': () => write('') },
          Help: { 'How to send': () => show(true) },
        }}
      />
      <div className="toolbar">
        <button onClick={compose}>
          <Icon id="contact" size={28} />
          Open in mail app
        </button>
        <a href={linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a href={github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href="https://aniketshetty.eu" target="_blank" rel="noreferrer">
          aniketshetty.eu
        </a>
      </div>
      {help && (
        <div className="dialog">
          <strong>Contact Aniket</strong>
          <p>Open your email app to review the draft and send it to {email}.</p>
          <button onClick={() => show(false)}>OK</button>
        </div>
      )}
      <label>
        To <a href={'mailto:' + email}>{email}</a>
      </label>
      <label>
        Subject <input value={subject} onChange={(e) => set(e.target.value)} />
      </label>
      <textarea placeholder="Write a message..." value={body} onChange={(e) => write(e.target.value)} />
      <div className="statusbar">Review and send from your own email app.</div>
    </div>
  )
}
