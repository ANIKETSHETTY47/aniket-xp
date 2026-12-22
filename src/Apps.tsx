import { useEffect, useState } from 'react'
import {
  type App,
  type Open,
  type Place,
  art,
  stories,
  titles,
  places,
  github,
  email,
  linkedin,
  timeAt,
  ids,
  projects,
} from './catalog'
import { certs } from './evidence.json'
import { Lab, ProjectList } from './Projects'
import { Notes, Paint, Terminal } from './Tools'
import { Games } from './Games'
import { Boombox, type useBoombox } from './Audio'
import { Icon } from './Icons'

export function Clock({ place }: { place: Place }) {
  const [now, set] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 5000)
    return () => clearInterval(timer)
  }, [])
  return <time>{timeAt(place, now)}</time>
}
function Contact() {
  return (
    <div className="row links">
      <a href={'mailto:' + email}>{email}</a>
      <a href={linkedin} target="_blank" rel="noreferrer">
        LinkedIn ↗
      </a>
      <a href={github} target="_blank" rel="noreferrer">
        GitHub ↗
      </a>
    </div>
  )
}
function Profile() {
  return (
    <>
      <div className="profile">
        <Icon id="about" />
        <div>
          <h2>Aniket Shetty</h2>Cloud infrastructure engineer
          <br />
          Newbridge, Ireland
        </div>
      </div>
      <p>
        I’ve supported Azure environments, investigated incidents and maintained Windows Server and Linux
        systems. In my labs, I break things on purpose to see how they recover.
      </p>
    </>
  )
}
function History() {
  return (
    <>
      <h3>Experience</h3>
      <b>Noventiq · Cloud Trainee Engineer</b>
      <br />
      India, Jan – Jul 2025
      <p>
        I managed Azure VMs for multiple clients, investigated alerts with Azure Monitor and Log
        Analytics, applied patches, renewed TLS certificates and supported network storage.
      </p>
      <b>Cloudstrats Technologies · Cloud Engineer Intern</b>
      <br />
      India, Jun – Dec 2024
      <p>
        I administered Active Directory, onboarded employees, set up role-based access, supported Windows
        and Linux systems and helped test database restores.
      </p>
      <h3>Education</h3>
      <p>
        <b>MSc Cloud Computing</b> · National College of Ireland, Dublin, 2026
        <br />
        Second Class Honours (Masters)
      </p>
      <p>
        <b>BE Information Technology</b> · University of Mumbai, 2024
        <br />
        Rajiv Gandhi Institute of Technology · CGPI 7.62/10
      </p>
      <h3>Technical skills</h3>
      <p>
        Azure, Windows Server, Linux, Active Directory, Kubernetes, networking, DNS, storage recovery,
        AWS and GitHub Actions.
      </p>
    </>
  )
}
function Certs() {
  return (
    <>
      <h3>Certifications</h3>
      {certs.map(([name, url, id]) => (
        <p key={id}>
          <a target="_blank" rel="noreferrer" href={url}>
            {name} ↗
          </a>
          <br />
          <small>Credential ID {id}</small>
        </p>
      ))}
    </>
  )
}
function Resume() {
  return (
    <div className="row">
      <a className="btn primary" href="/Aniket_Shetty.pdf" download>
        Download résumé (PDF)
      </a>
      <a href="/Aniket_Shetty.pdf" target="_blank" rel="noreferrer">
        View PDF ↗
      </a>
    </div>
  )
}
export type Shared = {
  open: Open
  move: (p: Place) => void
  place: Place
  audio: ReturnType<typeof useBoombox>
  secret: () => void
  find: (s: string) => void
}
export function Apps({ id, open, move, place, audio, secret, find }: Shared & { id: App }) {
  const [inventory, show] = useState(false)
  const [deleted, restore] = useState(false)
  if (ids.some((x) => x === id)) return <Lab id={id as keyof typeof projects} open={open} />
  if (art.some((x) => x === id)) {
    const key = id as keyof typeof stories
    return (
      <div className="art">
        <img src={'/' + id + '.webp'} alt={titles[id]} />
        <div>
          <h2>{titles[id]}</h2>
          <p>{stories[key]}</p>
          {key === 'paper' && (
            <>
              <button
                onClick={() => {
                  show(!inventory)
                  find('inventory')
                }}
              >
                Paper inventory
              </button>
              {inventory && (
                <pre>
                  Scranton warehouse{'\n'}A4 reams　 47{'\n'}Staplers　　0{'\n'}Jellies　　 1
                </pre>
              )}
            </>
          )}
          {(key === 'ireland' || key === 'mumbai') && (
            <button onClick={() => move(key === 'ireland' ? 'eire' : 'india')}>
              View from my window
            </button>
          )}
          {key === 'card2' && <button onClick={() => open('kube')}>Rollout lab</button>}
          {key === 'card3' && <button onClick={() => open('azure')}>Network diagram</button>}
          <p>
            <button onClick={() => open('pictures')}>All pictures</button>
          </p>
        </div>
      </div>
    )
  }
  switch (id) {
    case 'welcome':
      return (
        <div className="welcome">
          <div className="profile">
            <Icon id="about" />
            <div>
              <h2>Hi, I’m Aniket Shetty.</h2>
              <p>
                I’m a cloud infrastructure engineer based in Ireland. I work with Azure, Linux,
                Kubernetes and infrastructure recovery.
              </p>
            </div>
          </div>
          <div className="row">
            <button onClick={() => open('resume')}>View résumé</button>
            <button className="primary" onClick={() => open('projects')}>
              Explore projects
            </button>
            <button onClick={() => open('about')}>About me</button>
          </div>
        </div>
      )
    case 'contact':
      return (
        <>
          <h2>Get in touch</h2>
          <p>I’m based in Newbridge, County Kildare, and eligible to work in Ireland.</p>
          <Contact />
        </>
      )
    case 'about':
      return (
        <>
          <Profile />
          <p>
            My path here took me from the University of Mumbai to a master’s in Dublin. That’s why the
            view from my desk changes when you click the window. The stapler in jelly is a nod to one of
            my favourite shows, <i>The Office</i>.
          </p>
          <div className="row">
            <button onClick={() => open('computer')}>Work and education</button>
            <button onClick={() => open('globe')}>My journey</button>
          </div>
          <Contact />
        </>
      )
    case 'computer':
      return (
        <>
          <History />
          <button onClick={() => open('certs')}>View certifications</button>
        </>
      )
    case 'resume':
    case 'quick':
      return (
        <article>
          <Profile />
          <Resume />
          <Contact />
          <h3>Engineering projects</h3>
          <ProjectList open={open} />
          <History />
          <Certs />
        </article>
      )
    case 'certs':
      return <Certs />
    case 'terminal':
      return <Terminal open={open} move={move} secret={secret} />
    case 'music':
    case 'radio':
      return <Boombox audio={audio} />
    case 'notepad':
      return <Notes />
    case 'games':
      return <Games />
    case 'paint':
      return <Paint />
    case 'network':
      return <Lab id="azure" open={open} />
    case 'projects':
    case 'files':
      return (
        <>
          <h2>Engineering projects</h2>
          <p>Choose an experiment to explore the results.</p>
          <ProjectList open={open} />
        </>
      )
    case 'pictures':
      return (
        <div className="gallery">
          {art.map((k) => (
            <button key={k} onClick={() => open(k)}>
              <img alt="" src={'/' + k + '.webp'} />
              {titles[k]}
            </button>
          ))}
        </div>
      )
    case 'browser':
      return (
        <>
          <h2>Favourites</h2>
          <Contact />
          <h3>GitHub repositories</h3>
          {ids.map((x) => (
            <p key={x}>
              <a href={github + '/' + projects[x][0]} target="_blank" rel="noreferrer">
                {titles[x]} ↗
              </a>
            </p>
          ))}
          <button onClick={() => open('projects')}>Preview projects</button>
        </>
      )
    case 'clock':
    case 'globe':
      return (
        <>
          <h2>Mumbai to Ireland</h2>
          <p>
            BE in Information Technology, Mumbai · 2024
            <br />
            MSc in Cloud Computing, Dublin · 2026
          </p>
          <p>Choose a view for the room and desktop.</p>
          <div className="row">
            {(['india', 'eire'] as const).map((x) => (
              <button key={x} aria-pressed={x === place} onClick={() => move(x)}>
                {places[x]} · <Clock place={x} />
              </button>
            ))}
          </div>
        </>
      )
    case 'bin':
      return (
        <>
          <button
            onClick={() => {
              restore(true)
              find('bin')
            }}
          >
            Assistant_to_the_Regional_Manager.txt
          </button>
          {deleted && (
            <pre>
              Position restored. Authority still pending.{'\n'}Try typing scranton in Command Prompt.
            </pre>
          )}
        </>
      )
    case 'bag':
      return (
        <>
          <h2>University backpack</h2>
          <p>Laptop, charger and a notebook full of checkpoint intervals.</p>
          <button onClick={() => open('gpu')}>Read my MSc experiment</button>
        </>
      )
    default:
      return null
  }
}
