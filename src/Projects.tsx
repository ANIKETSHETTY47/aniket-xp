import { useEffect, useState } from 'react'
import { Globe2, Network, Database, History, Monitor, ShieldX } from 'lucide-react'
import { github, ids, projects, titles, type Open } from './catalog'
import { times, simulation } from './evidence.json'

function Kube() {
  const [i, jump] = useState(5),
    [playing, play] = useState(false),
    [logs, toggle] = useState(false)
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => jump((n) => Math.min(n + 1, 119)), 85)
    return () => clearInterval(t)
  }, [playing])
  useEffect(() => {
    if (i === 119) play(false)
  }, [i])
  const state =
    i < 5
      ? 'Ready'
      : i < 35
        ? 'New pod unready'
        : i === 35
          ? 'Rollout timed out'
          : 'Previous revision ready'
  return (
    <>
      <h3>Recorded drill · 21 December 2026</h3>
      <div className="console">
        22:{new Date((54 * 60 + 18 + i) * 1000).toISOString().slice(14, 19)} UTC　{state}
        <br />
        v1 × 2　● Ready　　 {i >= 5 && i < 36 ? 'v2 × 1　✕ port 9999' : ''}
        <br />
        Check {i + 1} / 120　HTTP 200　{times[i].toFixed(2)} ms
      </div>
      <input
        aria-label="Recorded probe"
        type="range"
        min="0"
        max="119"
        value={i}
        onChange={(e) => {
          play(false)
          jump(+e.target.value)
        }}
      />
      <div className="row">
        <button
          onClick={() => {
            if (!playing) jump(0)
            play(!playing)
          }}
        >
          {playing ? 'Pause' : 'Replay'}
        </button>
        <button onClick={() => toggle(!logs)}>Inspect logs</button>
        <button
          onClick={() => {
            play(false)
            jump(36)
          }}
        >
          Roll back
        </button>
      </div>
      {logs && (
        <pre>
          22:54:23　Probe targets closed port 9999{'\n'}22:54:53　Failed readiness and rollout timeout
          {'\n'}22:54:54　Prior revision ready
        </pre>
      )}
      <p>
        All 120 checks returned the expected payload within 500 ms. The 95th percentile was 1.81 ms. The
        31-second interval included a deliberate wait.
      </p>
      <a
        href={github + '/kube-release-recovery/actions/runs/50918989625'}
        target="_blank"
        rel="noreferrer"
      >
        Recorded cluster run
      </a>
    </>
  )
}
const faults = [
  ['Healthy path', 'The latest version matches the reference files.', -1],
  [
    'Incorrect DNS',
    'The name resolves outside the endpoint subnet. Check the private DNS zone link.',
    0,
  ],
  ['Wrong route', 'The next hop is unexpected. Check the effective route table.', 1],
  ['Blocked connection', 'TCP times out. Inspect the network security group and firewall.', 1],
  ['TLS mismatch', 'The certificate name differs. Check the hostname used by the client.', 1],
  ['Access denied', 'HTTP 403. Check the identity, data role and storage firewall.', 2],
  [
    'Wrong version',
    'The expected version is missing. Compare blob version IDs and soft deletion history.',
    3,
  ],
  [
    'Integrity mismatch',
    'HTTP 200, but a checksum differs. Compare independent source and restore directories before accepting the copy.',
    3,
  ],
] as const
function Azure() {
  const [fault, set] = useState(0),
    [node, inspect] = useState(0)
  const symbols = [Globe2, Network, Database, History]
  const labels = ['Private DNS', 'Endpoint', 'Storage', 'Versions']
  return (
    <>
      <h3>Private storage · Offline walkthrough</h3>
      <div className="network" aria-label="Private storage network diagram">
        <div className="client">
          <Monitor /> Client subnet
        </div>
        {labels.map((n, i) => {
          const Icon = symbols[i]
          return (
            <button key={i} aria-pressed={node === i} onClick={() => inspect(i)}>
              <Icon />
              <span>
                {i === faults[fault][2] ? '✕ ' : ''}
                {n}
              </span>
            </button>
          )
        })}
        <div className="denied">
          <ShieldX /> Public access disabled
        </div>
      </div>
      <p>
        {
          [
            'The client subnet uses a private DNS zone linked to its virtual network.',
            'The Blob private endpoint provides an address inside the virtual network.',
            'The storage account still requires authorisation over the private connection.',
            'Versioning and seven-day soft deletion protect previous copies.',
          ][node]
        }
      </p>
      <label>
        Inject a fault{' '}
        <select
          value={fault}
          onChange={(e) => {
            set(+e.target.value)
            inspect(Math.max(0, faults[+e.target.value][2]))
          }}
        >
          {faults.map(([n], i) => (
            <option value={i} key={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <p className="console">
        {fault ? 'Check ' + labels[Math.max(0, faults[fault][2])] + ' · ' : ''}
        {faults[fault][1]}
      </p>
    </>
  )
}
function GPU() {
  const [load, setLoad] = useState('moderate'),
    [risk, setRisk] = useState('moderate'),
    [damage, toggle] = useState(false)
  const [, , delta, a, b] = simulation.find((r) => r[0] === load && r[1] === risk)!
  return (
    <>
      <h3>Scheduling simulator results</h3>
      <div className="row">
        <label>
          Load{' '}
          <select value={load} onChange={(e) => setLoad(e.target.value)}>
            {['light', 'moderate', 'heavy'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Preemption{' '}
          <select value={risk} onChange={(e) => setRisk(e.target.value)}>
            {['low', 'moderate', 'high', 'very high'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Hybrid scheduling costs{' '}
        <b>
          {Math.abs(+delta)}% {+delta > 0 ? 'more' : 'less'}
        </b>{' '}
        than elastic on-demand at {load} load and {risk} preemption.
      </p>
      {['Elastic on-demand', 'Hybrid'].map((s, i) => (
        <div key={s}>
          {s} · {i ? b : a} minutes
          <progress value={+(i ? b : a)} max={180} />
        </div>
      ))}
      <h3>CPU restart drill</h3>
      <label>
        <input type="checkbox" checked={damage} onChange={() => toggle(!damage)} /> Damage the latest
        checkpoint
      </label>
      <p className="console">
        Stopped at 57 → resumed at {damage ? 40 : 50} → repeated {damage ? 17 : 7} steps. Final result
        matches the reference.
      </p>
    </>
  )
}
function Gateway() {
  const [team, set] = useState('Network'),
    [query, ask] = useState('DNS'),
    [mode, change] = useState('Normal')
  const allowed = query === 'DNS' || team === 'Platform'
  const src =
    team === 'Network' ? 'net-dns-2' : query === 'DNS' ? 'platform-dns-3' : 'platform-rollout-1'
  return (
    <>
      <h3>Synthetic operator request</h3>
      <div className="row">
        <label>
          Team{' '}
          <select value={team} onChange={(e) => set(e.target.value)}>
            <option>Network</option>
            <option>Platform</option>
          </select>
        </label>
        <label>
          Topic{' '}
          <select value={query} onChange={(e) => ask(e.target.value)}>
            <option>DNS</option>
            <option>Rollout</option>
          </select>
        </label>
        <label>
          Provider{' '}
          <select value={mode} onChange={(e) => change(e.target.value)}>
            <option>Normal</option>
            <option>Timeout</option>
            <option>Unknown citation</option>
          </select>
        </label>
      </div>
      <p className="console">
        {!allowed
          ? 'No authorised document. Provider skipped.'
          : mode === 'Unknown citation'
            ? 'Citation rejected. No excerpt returned.'
            : mode === 'Timeout'
              ? 'Timeout. Authorised source only · ' + src + ' v' + src.slice(-1)
              : src +
                ' → ' +
                (team === 'Network'
                  ? 'Check the private zone link.'
                  : query === 'DNS'
                    ? 'Inspect the cluster DNS resolver.'
                    : 'Review deployment events and readiness.')}
      </p>
    </>
  )
}
export function ProjectList({ open }: { open: Open }) {
  return (
    <div className="project-list">
      {ids.map((k) => (
        <button key={k} onClick={() => open(k)}>
          <strong>{titles[k]}</strong>
          {projects[k][2]}
        </button>
      ))}
    </div>
  )
}
export function Lab({ id, open }: { id: keyof typeof projects; open: Open }) {
  const [slug, ci, question, desc, arch, limits] = projects[id]
  const Demo = { kube: Kube, azure: Azure, gpu: GPU, gateway: Gateway }[id]
  return (
    <>
      <button onClick={() => open('projects')}>‹ All projects</button>
      <h2>{question}</h2>
      <p>{desc}</p>
      <p>{arch}</p>
      <section className="demo">
        <Demo />
      </section>
      <p>{limits}</p>
      <div className="row">
        <a href={github + '/' + slug} target="_blank" rel="noreferrer">
          Source on GitHub ↗
        </a>
        <a href={github + '/' + slug + '/actions/runs/' + ci} target="_blank" rel="noreferrer">
          CI results ↗
        </a>
      </div>
    </>
  )
}
