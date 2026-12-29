export const gameTitles = {
  mines: 'Mines',
  solitaire: 'Solitaire',
  pinball: 'Pinball',
  snake: 'Grass Snake',
  inbox: 'Inbox Zero',
  reversi: 'Reversi',
  rush: 'Headline Rush',
  packet: 'Packet Delivery',
  pod: 'Pod Rescue',
  cable: 'Cable Chaos',
}
export type Game = keyof typeof gameTitles
export const games = Object.keys(gameTitles) as Game[]
export const titles = {
  ...gameTitles,
  run: 'Run...',
  display: 'Display Properties',
  memo: 'Notepad',
  welcome: 'Welcome to Aniket XP',
  about: 'About me',
  computer: 'My Computer',
  projects: 'My Projects',
  kube: 'Kubernetes release recovery',
  azure: 'Azure private restore',
  gpu: 'GPU checkpoint lab',
  gateway: 'Runbook access gateway',
  resume: 'My Résumé',
  quick: 'Quick view',
  certs: 'Certifications',
  contact: 'Contact me',
  terminal: 'Command Prompt',
  pictures: 'My Pictures',
  music: 'My Music',
  notepad: 'Notepad',
  paint: 'Paint',
  games: 'Games',
  bin: 'Recycle Bin',
  browser: 'Explorer',
  paper: 'Scranton paper supply',
  mumbai: 'Mumbai',
  ireland: 'Ireland',
  card0: 'Bandra–Worli Sea Link',
  card1: 'Atlantic coast',
  card2: 'Kubernetes',
  card3: 'Private DNS',
  card4: 'Evidence A',
  globe: 'Two places, one desk',
  clock: 'World clock',
  bag: 'My backpack',
  network: 'Network Connections',
  files: 'Floppy drive',
  radio: 'Sound settings',
}
export type App = keyof typeof titles
export type Open = (app: App) => void
export type Place = 'eire' | 'india'
export const art = ['paper', 'mumbai', 'ireland', 'card0', 'card1', 'card2', 'card3', 'card4'] as const
export const stories = {
  paper: 'My favourite paper supplier. The Scranton branch reports that a stapler has gone missing again.',
  mumbai:
    'I studied Information Technology at the University of Mumbai. My first cloud roles in India involved everything from setting up accounts to investigating incidents on Azure.',
  ireland:
    'I completed my MSc in Cloud Computing at the National College of Ireland in Dublin. I’m now based in Newbridge, County Kildare.',
  card0: 'The Bandra–Worli Sea Link at dusk. One half of the journey on my globe.',
  card1: 'A postcard from the Irish coast.',
  card2:
    'A Service sends traffic to ready pods. In my lab a broken readiness check stalled a release while two older replicas kept serving requests.',
  card3:
    'A storage hostname needs to resolve to the private endpoint. My first check when a client gets a public address is the private DNS zone link.',
  card4: 'Filed by the Scranton branch. One stapler, lightly used. One serving of jelly, hardly touched.',
}
export const github = 'https://github.com/ANIKETSHETTY47'
export const email = 'aniket@aniketshetty.eu'
export const linkedin = 'https://www.linkedin.com/in/aniket-shetty-cloud/'
export const projects = {
  kube: [
    'kube-release-recovery',
    '50920048129',
    'How can a release fail while every client request succeeds?',
    'I broke a readiness probe in a three-node kind cluster and compared the rollout events with an independent client.',
    'Client → Service → two ready pods. The new pod stays out of the endpoint list.',
    'The workload was a controlled drill. NetworkPolicy enforcement still needs a compatible network provider.',
  ],
  azure: [
    'azure-private-restore',
    '50919990995',
    'Could a successful download still be yesterday’s file?',
    'I designed a private Blob Storage path with versioning and wrote an offline diagnostic tool and a local file verifier.',
    'The DNS link resolves the storage name to a private endpoint. Public network access is disabled in the template.',
    'Seven synthetic cases and two verified local files. Live Azure deployment, permissions and recovery time remain untested.',
  ],
  gpu: [
    'gpu-checkpoint-lab',
    '50920017991',
    'When does interruptible capacity stop saving money?',
    'My MSc research compared scheduling costs and completion time across 960 simulation runs. I also tested restart behaviour in a separate CPU process.',
    'Simulated jobs → scheduling policy → interruptions → cost and elapsed time. Each comparison uses the same 20 seeds.',
    'The scheduling data is simulated. The restart test used a CPU worker, with no physical GPU measurements.',
  ],
  gateway: [
    'runbook-access-gateway',
    '50920039252',
    'Which runbook should each operator be allowed to read?',
    'I built a local retrieval gateway that filters documents before ranking and rechecks access before returning an answer.',
    'Team and expiry check → ranking → test provider → access and citation validation.',
    '40 synthetic cases, 18 calls to the test provider and zero unauthorised excerpts. Live identity and model integrations remain untested.',
  ],
}
export const ids = Object.keys(projects) as (keyof typeof projects)[]
export const paths: Partial<Record<App, string>> = {
  quick: '/quick',
  about: '/about',
  resume: '/resume',
  contact: '/contact',
  projects: '/projects',
  ...Object.fromEntries(ids.map((k) => [k, '/projects/' + projects[k][0]])),
}
export const startApps: App[] = [
  'about',
  'computer',
  'resume',
  'projects',
  'certs',
  'terminal',
  'network',
  'browser',
  'contact',
  'pictures',
  'music',
  'games',
  'notepad',
  'paint',
  'bin',
  'bag',
]
export const zones = { eire: 'Europe/Dublin', india: 'Asia/Kolkata' }
export const places = { eire: 'Ireland', india: 'Mumbai' }
export function timeAt(place: Place, dt: Date) {
  return dt.toLocaleTimeString('en-GB', { timeZone: zones[place], hour: '2-digit', minute: '2-digit' })
}
export function read(k: string) {
  try {
    return localStorage.getItem('xp47.' + k)
  } catch {
    return null
  }
}
export function save(k: string, v: string) {
  try {
    localStorage.setItem('xp47.' + k, v)
  } catch {
    /* memory only */
  }
}
