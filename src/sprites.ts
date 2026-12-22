const colors: Record<string, string> = {
  k: '#15254b',
  w: '#fff',
  s: '#add8fd',
  b: '#3187db',
  n: '#1247a0',
  g: '#62ba34',
  y: '#ffdc4b',
  o: '#ed871e',
  r: '#dd312b',
  d: '#727890',
  a: '#b6c1d4',
  m: '#a65735',
  f: '#f9ad67',
  h: '#3a201a',
  t: '#71e2ce',
}
const pixels = {
  music: [
    '......kkkk......',
    '....kkwwwwkk....',
    '...kwwsssttwk...',
    '..kwwwsstttggk..',
    '.kawwwssttggggk.',
    '.kaawwkkkggyggk.',
    '.kdaakwwwkyyyyk.',
    '.kddbkwwwkyyyyk.',
    '.kbbbnkkkyyoook.',
    '.kbbnnadddoorrk.',
    '..knnaadddrrrk..',
    '...knnaaddrrk...',
    '....kknnddkk....',
    '......kkkk......',
    '................',
    '................',
  ],
  games: [
    '......kkkk......',
    '.....krwwwk.....',
    '.....krrrwk.....',
    '.....krrrmk.....',
    '......kkkk......',
    '.......kd.......',
    '.......kd.......',
    '...kkkkkdkkkk...',
    '..kssskkdkwrrk..',
    '.kssskkkkkssrrk.',
    'kasssssssssssssk',
    'kaaaaaaaaaaaaaak',
    'kddddddddddddddk',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  bin: [
    '.....kk..kk.....',
    '...kkwwkkwwkk...',
    '..kwwsswwwwwwk..',
    '.kwwwwwwwwwwwwk.',
    '.kksaaaaaaaaskk.',
    '..kskkwwwwkksk..',
    '..kwsssgggssak..',
    '..kwssggwggsak..',
    '..kwsggsssggak..',
    '..kwssssssgsak..',
    '..kwsggsssggak..',
    '...kwggggggak...',
    '...kwssssssak...',
    '...kaaaaaaaak...',
    '....kkkkkkkk....',
    '................',
  ],

  computer: [
    '..kkkkkkkkkkkk..',
    '..kwwwwwwwwwak..',
    '..kwkkkkkkkkak..',
    '..kwkssbbbbkak..',
    '..kwksbbbbnkak..',
    '..kwkbbbnnnkak..',
    '..kwkbbgttgkak..',
    '..kwkggggggkak..',
    '..kwkkkkkkkkak..',
    '..kaaaaaaagddk..',
    '..kkkkkkkkkkkk..',
    '.kaaaaadddddddk.',
    'kwwwwwwwwwwwwwak',
    'kaagaaakkkaaaadk',
    'kddddddddddddddk',
    '.kkkkkkkkkkkkkk.',
  ],
  projects: [
    '................',
    '..kkkkk.........',
    '.kyyyyyk........',
    '.kywwwyykkkkkk..',
    '.kyooooooooook..',
    '.kykkkkkkkkkkk..',
    '.kykwwwwwwwwwk..',
    '.kykyyyyyyyyyykk',
    '.kkyyyyyyyyyyyyk',
    '.kkyyyyyyyyyyyok',
    '.kyyyyyyyyyyyok.',
    '.kyyyyyyyyyyyok.',
    'kyyyyyyyyyyyok..',
    'kyyyyyyyyyyyok..',
    'kkkkkkkkkkkkk...',
    '................',
  ],
  resume: [
    '...kkkkkkkk.....',
    '..kwwwwwwwwk....',
    '..kwbbbbbwksk...',
    '..kwwwwwwwkssk..',
    '..kwbbbbbwkkkk..',
    '..kwwwwwwwwwwk..',
    '..kwbbbbbbbswk..',
    '..kwwwwwwwwwwk..',
    '..kwbbbbbbbswk..',
    '..kwwwwwwwwwwk..',
    '..kwbbbbwwwwsk..',
    '..kwwwwwwnnnsk..',
    '..kwbbwwnssssk..',
    '..kwwwwwwwwssk..',
    '..kssssssssssk..',
    '..kkkkkkkkkkkk..',
  ],
  about: [
    '.....hhhhh......',
    '....hhhhhhh.....',
    '...hhhhhhhhh....',
    '...hhhffffhh....',
    '...hfffffffh....',
    '...hfhffhffh....',
    '..fmfkffkffmf...',
    '...mfffffffm....',
    '....ffmmfff.....',
    '....mfffffm.....',
    '.....mfffm......',
    '...kbbfffbbk....',
    '..kbbbwfwbbbk...',
    '.ksbbbbwbbbbnk..',
    '.ksbbbbbbbbbnk..',
    '.knnnnnnnnnnnk..',
  ],
  contact: [
    '................',
    '................',
    '................',
    'kkkkkkkkkkkkkkkk',
    'kwkwwwwwwwwwwkwk',
    'kwwkwwwwwwwwkwwk',
    'kwwwkwwwwwwkwwwk',
    'kwwwwkwwwwkwwwwk',
    'kwwwsskkkksswwwk',
    'kwwskwwwwwwkswwk',
    'kwskwwwwwwwwkswk',
    'kskwwwwwwwwwwksk',
    'kssssssssssssssk',
    'kkkkkkkkkkkkkkkk',
    '................',
    '................',
  ],
  terminal: [
    '................',
    '................',
    'kkkkkkkkkkkkkkkk',
    'kbbbbbbbbbbbbrrk',
    'kaaaaaaaaaaaaaak',
    'kkkkkkkkkkkkkkkk',
    'kkwkkkkkkkkkkkkk',
    'kkkwkkkkkkkkkkkk',
    'kkkkwkkkkkkkkkkk',
    'kkkwkkkkkkkkkkkk',
    'kkwkkwwwwkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kaaaaaaaaaaaaaak',
    'kkkkkkkkkkkkkkkk',
    '................',
  ],
}
const aliases: Record<string, string> = {
  files: 'projects',
  radio: 'music',
  quick: 'resume',
  memo: 'notepad',
  run: 'terminal',
  display: 'computer',
  welcome: 'about',
  browser: 'globe',
  clock: 'sun',
  gateway: 'certs',
  bag: 'projects',
  azure: 'network',
  inbox: 'contact',
  rush: 'notepad',
  kube: 'pod',
  gpu: 'computer',
  packet: 'contact',
  cable: 'network',
  pictures: 'paint',
}
const models = new Map<string, { x: number; y: number; d: number; color: string }[]>()
export function voxels(id: string) {
  id = aliases[id] || id
  if (models.has(id)) return models.get(id)!
  let g = (pixels[id as keyof typeof pixels] || pixels.projects).map((r) => [...r])
  const clear = () => (g = Array.from({ length: 16 }, () => Array(16).fill('.')))
  function box(x: number, y: number, w: number, h: number, c: string) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < 16) g[j][i] = c
  }
  function dot(x: number, y: number, r: number, c: string) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.4) box(x + i, y + j, 1, 1, c)
  }
  if (
    [
      'paint',
      'globe',
      'sun',
      'volume',
      'pod',
      'mines',
      'network',
      'snake',
      'certs',
      'pinball',
      'solitaire',
      'reversi',
      'notepad',
      'power',
      'exit',
    ].includes(id)
  )
    clear()
  switch (id) {
    case 'paint':
      dot(7, 8, 7, 'm')
      dot(7, 8, 6, 'f')
      dot(10, 11, 2, '.')
      dot(3, 8, 1, 'r')
      dot(6, 4, 1, 'g')
      dot(10, 5, 1, 'b')
      for (let i = 0; i < 8; i++) box(7 + i, 9 - i, 2, 2, 'm')
      dot(7, 10, 1, 'k')
      break
    case 'network':
      for (const i of [0, 6]) {
        box(i, i, 10, 9, 'k')
        box(i + 1, i + 1, 8, 7, 'a')
        box(i + 2, i + 2, 6, 5, 'b')
        box(i + 2, i + 2, 5, 1, 't')
        box(i + 3, i + 9, 4, 1, 'k')
      }
      break
    case 'volume':
      box(1, 6, 5, 5, 'k')
      for (let i = 0; i < 6; i++) box(i + 4, 6 - i, 1, 5 + i * 2, i === 5 ? 'k' : 'y')
      for (let i = -1; i < 2; i++) box(12, 8 + i * 4, 3, 1, 'n')
      break
    case 'snake':
      for (let i = 0; i < 13; i++) dot(2 + i, Math.round(9 + 3 * Math.sin(i / 2)), 2, 'g')
      dot(3, 6, 3, 'g')
      dot(2, 5, 1, 'k')
      box(0, 8, 3, 1, 'r')
      break
    case 'solitaire':
      box(1, 2, 11, 13, 'k')
      box(2, 3, 9, 11, 'w')
      box(5, 0, 11, 14, 'k')
      box(6, 1, 9, 12, 'w')
      dot(9, 6, 1, 'r')
      dot(12, 6, 1, 'r')
      box(9, 7, 4, 2, 'r')
      box(10, 9, 2, 1, 'r')
      break
    case 'notepad':
      g = pixels.resume.map((r) => [...r])
      for (let i = 2; i < 14; i += 2) box(i, 0, 1, 3, 'd')
      break
    case 'pod':
      for (let i = 0; i < 7; i++) {
        box(1 + i, (4 - i / 2) | 0, 1, 9, 'n')
        box(14 - i, (4 - i / 2) | 0, 1, 9, 'b')
        box(1 + i, (4 + i / 2) | 0, 1, 2, 's')
        box(14 - i, (4 + i / 2) | 0, 1, 2, 'w')
      }
      break
    case 'exit':
    case 'power':
      box(1, 1, 14, 14, id === 'power' ? 'r' : 'o')
      dot(8, 8, 5, 'w')
      dot(8, 8, 3, id === 'power' ? 'r' : 'o')
      box(7, 1, 2, 7, 'w')
      break
    case 'certs':
    case 'sun':
    case 'globe':
    case 'mines':
    case 'pinball':
    case 'reversi':
      if (id === 'certs') box(4, 7, 8, 9, 'r')
      if (id === 'mines' || id === 'sun') {
        box(7, 0, 2, 16, 'o')
        box(0, 7, 16, 2, 'o')
        for (let i = 1; i < 15; i++) {
          box(i, i, 1, 1, 'o')
          box(15 - i, i, 1, 1, 'o')
        }
      }
      dot(
        8,
        7,
        6,
        id === 'globe' ? 'b' : ['sun', 'certs'].includes(id) ? 'y' : id === 'pinball' ? 'a' : 'k',
      )
      dot(6, 5, 2, 'w')
      if (id === 'globe') {
        dot(11, 5, 3, 'g')
        dot(6, 9, 2, 'g')
      }
      if (id === 'reversi') {
        dot(5, 10, 5, 'd')
        dot(5, 10, 4, 'w')
      }
  }
  const data = g.flatMap((row, y) =>
    row.flatMap((v, x) =>
      colors[v] ? [{ x, y, d: v === 'k' ? 2 : v === 'w' ? 3.6 : 3, color: colors[v] }] : [],
    ),
  )
  models.set(id, data)
  return data
}
const images = new Map<string, string>()
export function sprite2D(id: string) {
  if (!images.has(id)) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const p = c.getContext('2d')!
    for (const { x, y, color } of voxels(id)) {
      p.fillStyle = color
      p.fillRect(x * 4, y * 4, 4, 4)
      p.fillStyle = '#fff2'
      p.fillRect(x * 4, y * 4, 4, 1)
    }
    images.set(id, c.toDataURL())
  }
  return images.get(id)!
}
