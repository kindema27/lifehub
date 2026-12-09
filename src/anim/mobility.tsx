// Animations of the mobility exercises (ids of src/mobility/routines.ts).
import { arc, box, chair, GROUND, wall, type Anim, type PoseIn } from './figure'

const G = GROUND
/** standing, side view */
const S: PoseIn = { x: 120, y: G, t: 0, u: 0, a: 0 }
/** seated on a chair, side view */
const SEAT: PoseIn = { x: 108, y: 160, at: 'hip', t: 0, u: 12, f: 78, a: 88, b: 0 }
const CH = chair(104, 166)
/** standing, front view */
const F: PoseIn = { x: 120, y: G, t: 0, u: 8, a: 4 }
/** seated, front view (thighs toward you) */
const FS: PoseIn = { x: 120, y: 160, at: 'hip', t: 0, u: 10, f: -20, a: 6, b: 0, tl: 0.22 }
const frontChair = () => <rect x="90" y="165" width="60" height="7" rx="3" fill="#d8c6b3" />

const desk = () => (
  <g>
    <rect x="150" y="128" width="70" height="7" rx="3" fill="#d8c6b3" />
    <line x1="212" y1="135" x2="212" y2={G + 3} stroke="#8a90a3" strokeWidth="4" />
    <rect x="186" y="92" width="6" height="36" rx="2" fill="#5b607d" />
    <rect x="183" y="86" width="12" height="4" rx="2" fill="#5b607d" />
  </g>
)

export const MOBILITY_ANIM: Record<string, Anim> = {
  mento: { back: [CH], frames: [SEAT, { ...SEAT, hx: -7, h: 10 }], ms: 900, hold: 600 },
  'collo-lat': { view: 'front', frames: [F, { ...F, h: 38, u2: 14 }], ms: 1300, hold: 900 },
  'collo-rot': { view: 'front', front: [arc(120, 52, 24, 200, 340)], frames: [F, { ...F, hx: 8, sw: 0.9 }], ms: 1200, hold: 900 },
  'spalle-giri': {
    loop: true, ms: 450, hold: 0, front: [arc(121, 82, 14, 120, 420)],
    frames: [S, { ...S, sy: -7 }, { ...S, sx: -6, sy: -3 }, { ...S, sy: 3 }, { ...S, sx: 4 }],
  },
  scapole: { frames: [{ ...S, u: 10, f: 175 }, { ...S, u: -28, f: -172, sx: -4, h: -4 }], ms: 800, hold: 700 },
  petto: { frames: [{ ...S, u: -14, f: -18 }, { ...S, u: -48, f: -50, t: -6, h: -14, c: -6, sx: -2 }], ms: 1100, hold: 900 },
  braccio: {
    view: 'front',
    frames: [{ ...F, u: -40, f: -60, u2: -20, f2: -110 }, { ...F, u: -98, f: -98, u2: -30, f2: -118, sw: 0.85 }],
    ms: 1000, hold: 900,
  },
  gatto: {
    frames: [
      { ...S, t: 42, a: 22, b: -12, u: 30, f: 18, c: 0, h: 0 },
      { ...S, t: 42, a: 22, b: -12, u: 30, f: 18, c: -9, h: -32 },
      { ...S, t: 46, a: 22, b: -12, u: 30, f: 18, c: 13, h: 38 },
    ],
    ms: 1100, hold: 400,
  },
  'torace-rot': {
    view: 'front', back: [frontChair], front: [arc(120, 100, 34, 200, 340)],
    frames: [{ ...FS, u: -28, f: -100, u2: -18, f2: -82 }, { ...FS, u: -28, f: -100, u2: -18, f2: -82, sw: 0.35, hx: 7 }],
    ms: 1200, hold: 900,
  },
  schienale: { back: [CH], frames: [{ ...SEAT, u: -155, f: 55 }, { ...SEAT, u: -168, f: 40, t: -16, c: -8, h: -18 }], ms: 1200, hold: 800 },
  lato: {
    view: 'front',
    frames: [{ ...F, u: 178, f: 178, u2: 10 }, { ...F, u: -158, f: -140, u2: 18, t: -18, c: 6 }],
    ms: 1200, hold: 900,
  },
  'braccia-su': {
    view: 'front',
    frames: [{ ...F, u: 172, f: 178 }, { ...F, y: G - 9, u: 176, f: -178, fo: 150 }],
    ms: 1000, hold: 900,
  },
  affondo: {
    frames: [
      { x: 112, y: 156, at: 'hip', t: -2, u: 0, a: 72, b: -8, a2: -24, b2: -86, fo2: 0 },
      { x: 124, y: 158, at: 'hip', t: -6, u: 0, a: 64, b: -22, a2: -40, b2: -88, fo2: 0 },
    ],
    ms: 1100, hold: 900,
  },
  figura4: { back: [CH], frames: [{ ...SEAT, a: 42, b: 122, fo: 200, u: 30, f: 80 }, { ...SEAT, t: 28, a: 42, b: 122, fo: 200, u: 50, f: 95 }], ms: 1200, hold: 900 },
  squat: {
    frames: [{ ...S, u: 0 }, { ...S, t: 38, a: 96, b: -28, u: 88, f: 88 }],
    ms: 1000, hold: 250,
  },
  femorali: {
    back: [box(170, 44, 46)],
    frames: [
      { x: 108, y: 123, at: 'hip', t: 0, u: 0, a: 74, b: 92, fo: 180, a2: -2, b2: 0 },
      { x: 104, y: 124, at: 'hip', t: 38, u: 40, f: 52, a: 74, b: 92, fo: 180, a2: 2, b2: 0 },
    ],
    ms: 1200, hold: 900,
  },
  quadricipite: {
    back: [wall(196)],
    frames: [
      { x: 120, y: 123, at: 'hip', t: 0, u: -18, f: -26, u2: 64, f2: 86, a: 0, b: -120, a2: 0, b2: 0, fo: -40 },
      { x: 120, y: 123, at: 'hip', t: 0, u: -14, f: -16, u2: 64, f2: 86, a: -8, b: -168, a2: 0, b2: 0, fo: -80 },
    ],
    ms: 1000, hold: 900,
  },
  polpacci: { back: [desk], frames: [{ ...S, u: 70, f: 90 }, { ...S, y: G - 10, fo: 140, u: 68, f: 88 }], ms: 700, hold: 200 },
  caviglie: {
    back: [CH], front: [arc(168, 196, 14, -60, 260)], loop: true, ms: 450, hold: 0,
    frames: [{ ...SEAT, a: 80, b: 70, fo: 120 }, { ...SEAT, a: 80, b: 70, fo: 170 }, { ...SEAT, a: 80, b: 70, fo: 220 }, { ...SEAT, a: 80, b: 70, fo: 150 }],
  },
  cammina: {
    loop: true, ms: 420, hold: 0,
    frames: [
      { x: 120, y: 125, at: 'hip', t: 3, u: -22, f: -5, u2: 24, f2: 50, a: 24, b: 4, a2: -18, b2: -32 },
      { x: 120, y: 123, at: 'hip', t: 3, u: 0, f: 20, u2: 0, f2: 20, a: 2, b: 0, a2: 12, b2: -40 },
      { x: 120, y: 125, at: 'hip', t: 3, u: 24, f: 50, u2: -22, f2: -5, a: -18, b: -32, a2: 24, b2: 4 },
      { x: 120, y: 123, at: 'hip', t: 3, u: 0, f: 20, u2: 0, f2: 20, a: 12, b: -40, a2: 2, b2: 0 },
    ],
  },
  'polso-flex': { frames: [{ ...S, u: 88, f: 90, w: 30, u2: 60, f2: 105 }, { ...S, u: 88, f: 90, w: -28, u2: 55, f2: 95 }], ms: 900, hold: 900 },
  'polso-est': { frames: [{ ...S, u: 88, f: 90, w: 60, u2: 60, f2: 105 }, { ...S, u: 88, f: 90, w: 0, u2: 52, f2: 80 }], ms: 900, hold: 900 },
  mani: { view: 'front', frames: [{ ...F, u: 40, f: 160, hs: 0.35 }, { ...F, u: 40, f: 160, hs: 1.5 }], ms: 260, hold: 160 },
  'polsi-giri': {
    view: 'front', loop: true, ms: 380, hold: 0, front: [arc(120, 108, 16, -90, 240)],
    frames: [{ ...F, u: -25, f: -115, w: -150 }, { ...F, u: -25, f: -115, w: -60 }, { ...F, u: -25, f: -115, w: -10 }, { ...F, u: -25, f: -115, w: -100 }],
  },
  occhi: {
    back: [CH, desk, () => <g><path d="M200 70 l12 -16 l12 16 z" fill="#b9c8b5" /><path d="M214 70 l9 -11 l9 11 z" fill="#9fb59a" /></g>],
    front: [(j) => <line x1={j.head[0] + 9} y1={j.head[1] - 2} x2="210" y2="62" stroke="#e07a12" strokeWidth="2.5" strokeDasharray="4 6" strokeLinecap="round" opacity={j.head[1] < 100 ? 0.9 : 0} />],
    frames: [{ ...SEAT, h: 14, u: 60, f: 92 }, { ...SEAT, h: -14, u: 60, f: 92 }],
    ms: 900, hold: 1200,
  },
}
