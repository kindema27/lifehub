// One illustrated "world" per area: same style (layered pastel landscape + frosted glass),
// different place and time of day, so every section feels its own.
export type AreaKey =
  | 'oggi' | 'nutrizione' | 'ricette' | 'allenamento' | 'corpo' | 'acqua'
  | 'lavoro' | 'finanze' | 'vita' | 'relax' | 'todo' | 'pietra'

export type Kind = 'peaks' | 'hills' | 'dunes' | 'fields'

export interface Layer {
  c: string // fill
  y: number // base line (viewBox 400×260)
  amp: number // height of the relief
  kind: Kind
  n?: number // number of bumps
  seed?: number
  snow?: boolean // light caps on the summits
}

export interface Scene {
  name: string // shown in the area grid
  sky: [string, string, string]
  sun: { x: number; y: number; r: number; c: string; glow: string; moon?: boolean }
  layers: Layer[]
  water?: { top: number; c1: string; c2: string }
  extras?: ('birds' | 'clouds' | 'pines' | 'blossom' | 'lemons' | 'branch' | 'stars' | 'trees' | 'house' | 'cliff' | 'furrows' | 'waves' | 'leaves')[]
  deep: string // dark tone of the place: glass band, scrim
  bg: [string, string, string] // page background, top → bottom
  glow: string // soft blob behind the cards
  dark?: boolean // night sky: white title
}

export const SCENES: Record<AreaKey, Scene> = {
  oggi: {
    name: 'Alba sul lago',
    sky: ['#f6bfc0', '#fbd5c8', '#fdeedf'],
    sun: { x: 268, y: 92, r: 30, c: '#fff3df', glow: '#ffd9bd' },
    layers: [
      { c: '#c0bce6', y: 150, amp: 58, kind: 'peaks', n: 5, seed: 3, snow: true },
      { c: '#9497d2', y: 166, amp: 34, kind: 'peaks', n: 8, seed: 9 },
    ],
    water: { top: 168, c1: '#d3d2f1', c2: '#b4b7e6' },
    extras: ['blossom', 'birds'],
    deep: '#3c3e7c',
    bg: ['#fbe4dc', '#f5eef5', '#eef0fa'],
    glow: '#f7c9d3',
  },
  nutrizione: {
    name: 'Prati di primavera',
    sky: ['#d7ecdd', '#eaf4e3', '#fbf5e6'],
    sun: { x: 304, y: 78, r: 26, c: '#fffbe9', glow: '#fff0c2' },
    layers: [
      { c: '#c4e0bd', y: 148, amp: 26, kind: 'hills', n: 3, seed: 2 },
      { c: '#9ccb9f', y: 172, amp: 24, kind: 'hills', n: 3, seed: 5 },
      { c: '#71ad82', y: 200, amp: 18, kind: 'hills', n: 2, seed: 8 },
      { c: '#4e8f66', y: 228, amp: 12, kind: 'hills', n: 2, seed: 11 },
    ],
    extras: ['trees', 'clouds'],
    deep: '#2d6847',
    bg: ['#e5f2e8', '#eff5eb', '#f6f4ec'],
    glow: '#cfe8c9',
  },
  ricette: {
    name: 'Campi dorati',
    sky: ['#fcd2a8', '#fde3c5', '#fef1e0'],
    sun: { x: 206, y: 108, r: 32, c: '#fff4de', glow: '#ffd59c' },
    layers: [
      { c: '#f0cb94', y: 150, amp: 18, kind: 'hills', n: 3, seed: 4 },
      { c: '#e2ac6c', y: 178, amp: 16, kind: 'fields', n: 3, seed: 7 },
      { c: '#c98a4e', y: 208, amp: 14, kind: 'fields', n: 2, seed: 1 },
      { c: '#a76a3b', y: 236, amp: 10, kind: 'hills', n: 2, seed: 13 },
    ],
    extras: ['furrows', 'birds'],
    deep: '#6e3f1f',
    bg: ['#fdebd8', '#fbf1e6', '#f7f2ec'],
    glow: '#fbd8b0',
  },
  allenamento: {
    name: 'Tramonto in vetta',
    sky: ['#f39a8a', '#ffc39c', '#ffe5c7'],
    sun: { x: 300, y: 100, r: 34, c: '#fff0d8', glow: '#ffc48f' },
    layers: [
      { c: '#f2a68d', y: 140, amp: 70, kind: 'peaks', n: 4, seed: 6, snow: true },
      { c: '#d9836f', y: 168, amp: 52, kind: 'peaks', n: 6, seed: 12 },
      { c: '#a65d62', y: 200, amp: 36, kind: 'peaks', n: 7, seed: 4 },
      { c: '#6c3d58', y: 232, amp: 20, kind: 'hills', n: 3, seed: 2 },
    ],
    extras: ['pines', 'birds'],
    deep: '#6b3442',
    bg: ['#ffe4d8', '#fdeee5', '#f8f1ed'],
    glow: '#ffc9b0',
  },
  corpo: {
    name: 'Dune rosa',
    sky: ['#f6c3cf', '#fad6dc', '#fde8e4'],
    sun: { x: 118, y: 88, r: 28, c: '#fff1ea', glow: '#ffd0d4' },
    layers: [
      { c: '#efb3c1', y: 160, amp: 30, kind: 'dunes', n: 2, seed: 5 },
      { c: '#df92a7', y: 186, amp: 28, kind: 'dunes', n: 2, seed: 9 },
      { c: '#c4708e', y: 214, amp: 24, kind: 'dunes', n: 2, seed: 3 },
      { c: '#9f5378', y: 240, amp: 14, kind: 'dunes', n: 1, seed: 7 },
    ],
    extras: ['birds'],
    deep: '#7e3558',
    bg: ['#fbe2e6', '#f9ecef', '#f6f0f3'],
    glow: '#f7c4d0',
  },
  acqua: {
    name: 'Laguna',
    sky: ['#b9dff6', '#d4ecfa', '#eef8fd'],
    sun: { x: 92, y: 72, r: 24, c: '#ffffff', glow: '#e0f3ff' },
    layers: [{ c: '#94c3e8', y: 150, amp: 16, kind: 'hills', n: 2, seed: 4 }],
    water: { top: 150, c1: '#a8d7f3', c2: '#5fa8df' },
    extras: ['waves', 'clouds', 'birds'],
    deep: '#1c5a96',
    bg: ['#dff0fb', '#eaf4fb', '#f1f5fa'],
    glow: '#bfe2f7',
  },
  lavoro: {
    name: 'Crepuscolo lilla',
    sky: ['#b6abee', '#d0c8f5', '#ebe5fb'],
    sun: { x: 300, y: 84, r: 22, c: '#fff6ee', glow: '#e9ddff' },
    layers: [
      { c: '#aaa3e6', y: 146, amp: 62, kind: 'peaks', n: 5, seed: 8, snow: true },
      { c: '#8981d3', y: 172, amp: 44, kind: 'peaks', n: 7, seed: 2 },
      { c: '#6a61be', y: 202, amp: 30, kind: 'peaks', n: 8, seed: 14 },
      { c: '#4a4396', y: 232, amp: 16, kind: 'hills', n: 3, seed: 5 },
    ],
    extras: ['clouds'],
    deep: '#352e7a',
    bg: ['#e9e4fb', '#efecf9', '#f3f2f9'],
    glow: '#d6cdf6',
  },
  finanze: {
    name: 'Scogliere',
    sky: ['#c3ece4', '#e0f5ee', '#fff0e2'],
    sun: { x: 112, y: 98, r: 28, c: '#fff6e6', glow: '#ffe3c4' },
    layers: [{ c: '#a9d9cf', y: 156, amp: 10, kind: 'hills', n: 2, seed: 3 }],
    water: { top: 158, c1: '#a5ded4', c2: '#5bb5a8' },
    extras: ['cliff', 'waves', 'birds'],
    deep: '#185f58',
    bg: ['#def4ef', '#ecf6f2', '#f4f4f0'],
    glow: '#bfe9df',
  },
  vita: {
    name: 'Colline al tramonto',
    sky: ['#ebc6e3', '#f4d8e8', '#fbebe5'],
    sun: { x: 280, y: 90, r: 26, c: '#fff2ea', glow: '#f9d3e2' },
    layers: [
      { c: '#e1b2d6', y: 152, amp: 24, kind: 'hills', n: 3, seed: 6 },
      { c: '#c88dbb', y: 178, amp: 22, kind: 'hills', n: 3, seed: 1 },
      { c: '#a76b9b', y: 206, amp: 18, kind: 'hills', n: 2, seed: 9 },
      { c: '#7c4b74', y: 234, amp: 12, kind: 'hills', n: 2, seed: 4 },
    ],
    extras: ['house', 'trees'],
    deep: '#5f3359',
    bg: ['#f8e3ef', '#f6ecf2', '#f4f0f3'],
    glow: '#efc9e1',
  },
  relax: {
    name: 'Notte serena',
    sky: ['#1d2156', '#3a3879', '#8a6b9f'],
    sun: { x: 292, y: 66, r: 20, c: '#fdf3dc', glow: '#b9b0ff', moon: true },
    layers: [
      { c: '#47457f', y: 150, amp: 50, kind: 'peaks', n: 5, seed: 5, snow: true },
      { c: '#2f2f68', y: 170, amp: 30, kind: 'peaks', n: 8, seed: 10 },
    ],
    water: { top: 172, c1: '#3d3b7a', c2: '#1d1f4d' },
    extras: ['stars'],
    deep: '#151845',
    bg: ['#e3e1f6', '#ebe9f6', '#f1f0f8'],
    glow: '#cdc6f2',
    dark: true,
  },
  todo: {
    name: 'Limonaia',
    sky: ['#fbe9a6', '#fcf2cc', '#fefaea'],
    sun: { x: 236, y: 104, r: 26, c: '#fffbea', glow: '#ffe789' },
    layers: [
      { c: '#dfe2ae', y: 152, amp: 22, kind: 'hills', n: 3, seed: 9 },
      { c: '#c0cb8a', y: 178, amp: 20, kind: 'hills', n: 2, seed: 4 },
      { c: '#98ab65', y: 206, amp: 16, kind: 'hills', n: 2, seed: 15 },
      { c: '#6f8848', y: 236, amp: 10, kind: 'hills', n: 2, seed: 2 },
    ],
    extras: ['lemons', 'branch'],
    deep: '#465a24',
    bg: ['#faf4d8', '#f6f5e6', '#f4f4ee'],
    glow: '#f6e7a3',
  },
  pietra: {
    name: 'Pietra e salvia',
    sky: ['#e3e2d9', '#ebeae3', '#f4f3ee'],
    sun: { x: 300, y: 80, r: 24, c: '#fbfaf4', glow: '#f2efe2' },
    layers: [
      { c: '#d3d5c8', y: 154, amp: 22, kind: 'hills', n: 3, seed: 7 },
      { c: '#b8bfad', y: 180, amp: 20, kind: 'hills', n: 2, seed: 3 },
      { c: '#9ba591', y: 208, amp: 16, kind: 'hills', n: 2, seed: 12 },
      { c: '#7f8a75', y: 236, amp: 10, kind: 'hills', n: 2, seed: 6 },
    ],
    extras: ['leaves'],
    deep: '#454e3d',
    bg: ['#ecebe4', '#f0efea', '#f4f3ef'],
    glow: '#dfe3d4',
  },
}

/** Which world a route belongs to. */
export function areaOfPath(path: string): AreaKey {
  const seg = path.replace(/^#?\/?/, '').split(/[/?]/)[0]
  const map: Record<string, AreaKey> = {
    '': 'oggi', nutrizione: 'nutrizione', ricette: 'ricette', allenamento: 'allenamento', corpo: 'corpo', acqua: 'acqua',
    lavoro: 'lavoro', finanze: 'finanze', vita: 'vita', relax: 'relax', todo: 'todo', aree: 'pietra', impostazioni: 'pietra',
  }
  return map[seg] ?? 'pietra'
}
