// Animations of the gym exercises (keys of src/gym/guide.ts).
import {
  ball, bar, barbell, bench, box, cable, dumbbells, GROUND, handle, kettlebell, mat, METAL, PAD, PLATE, roller, seat, sled,
  type Anim, type Joints, type PoseIn, type PropFn,
} from './figure'

const G = GROUND
type V = [number, number]

// ------------------------------------------------------------ base poses

/** standing, side view */
const S: PoseIn = { x: 120, y: G, t: 0, u: 0, a: 0 }
/** standing, front view */
const F: PoseIn = { x: 120, y: G, t: 0, u: 8, a: 4 }
/** lying on a flat bench, head to the right, feet on the floor */
const LIE: PoseIn = { x: 84, y: 146, at: 'hip', t: 90, u: -62, f: 180, a: -64, b: 0 }
const FLAT = bench(34, 151, 130)
/** seated on a machine, side view */
const SIT: PoseIn = { x: 104, y: 162, at: 'hip', t: -4, u: 0, a: 88, b: 0 }
const SEAT = seat(104, 167, { x: 84, top: 98 })
/** seated, front view */
const FS: PoseIn = { x: 120, y: 160, at: 'hip', t: 0, u: 10, a: 6, b: 0, tl: 0.22 }
const FRONT_SEAT: PropFn = () => <g><rect x="96" y="92" width="48" height="74" rx="8" fill={PAD} opacity=".55" /><rect x="88" y="165" width="64" height="8" rx="4" fill={PAD} /></g>
/** lying on the floor face up, head to the left */
const FLOOR: PoseIn = { x: 128, y: 196, at: 'hip', t: -90, u: -90, f: -90, a: 150, b: 30 }
/** high plank on the hands */
const PLANK: PoseIn = { x: 160, y: G - 2, at: 'hands', t: 65, u: 0, f: 0, a: -65, b: -65, fo: 0 }

// ------------------------------------------------------------ special props

/** plate across the upper back (back squat) */
const backBar: PropFn = (j) => <g><circle cx={j.sh[0] - 6} cy={j.sh[1] - 2} r="15" fill={PLATE} stroke="#575c78" strokeWidth="2" /><circle cx={j.sh[0] - 6} cy={j.sh[1] - 2} r="3" fill={METAL} /></g>
/** plate on the hips (hip thrust) */
const hipBar: PropFn = (j) => <g><circle cx={j.hip[0] + 4} cy={j.hip[1] - 14} r="14" fill={PLATE} stroke="#575c78" strokeWidth="2" /></g>
/** lat bar across the hands with the cable going up */
const latBar: PropFn = (j) => {
  const c: V = [(j.ha1[0] + j.ha2[0]) / 2, (j.ha1[1] + j.ha2[1]) / 2]
  return (
    <g>
      <line x1={c[0]} y1="14" x2={c[0]} y2={c[1]} stroke="#6f7590" strokeWidth="2" />
      <line x1={j.ha2[0] - 14} y1={j.ha2[1] - 4} x2={j.ha1[0] + 14} y2={j.ha1[1] - 4} stroke={METAL} strokeWidth="5" strokeLinecap="round" />
      <circle cx={c[0]} cy="14" r="5" fill="#fff" stroke={METAL} strokeWidth="2.5" />
    </g>
  )
}
/** cables to both hands from two high (or low) pulleys, front view */
const twinCables = (y: number): PropFn => (j) => (
  <g stroke="#6f7590" strokeWidth="2">
    <line x1="26" y1={y} x2={j.ha2[0]} y2={j.ha2[1]} />
    <line x1="214" y1={y} x2={j.ha1[0]} y2={j.ha1[1]} />
    <circle cx="26" cy={y} r="5" fill="#fff" stroke={METAL} strokeWidth="2.5" />
    <circle cx="214" cy={y} r="5" fill="#fff" stroke={METAL} strokeWidth="2.5" />
  </g>
)
/** bars at the hands (machines with two handles), front view */
const grips: PropFn = (j) => <g><circle cx={j.ha1[0]} cy={j.ha1[1]} r="5" fill={METAL} /><circle cx={j.ha2[0]} cy={j.ha2[1]} r="5" fill={METAL} /></g>
const kneePad: PropFn = (j) => <rect x={j.kn1[0] - 14} y={j.kn1[1] + 4} width="30" height="7" rx="3" fill={PAD} />
const chestPad: PropFn = (j) => <rect x={j.sh[0] + 6} y={j.sh[1] - 2} width="9" height="40" rx="4" fill={PAD} />
const preacher: PropFn = (j) => <line x1={j.sh1[0] + 2} y1={j.sh1[1] + 14} x2={j.el1[0] + 6} y2={j.el1[1] + 8} stroke={PAD} strokeWidth="10" strokeLinecap="round" />
const hyperPad: PropFn = (j) => (
  <g>
    <line x1="60" y1={G + 3} x2="118" y2="150" stroke={METAL} strokeWidth="5" />
    <rect x={j.hip[0] - 4} y={j.hip[1] + 2} width="18" height="9" rx="4" fill={PAD} transform={`rotate(-40 ${j.hip[0]} ${j.hip[1]})`} />
    <rect x="44" y="190" width="26" height="7" rx="3" fill={PAD} />
  </g>
)
const treadmill: PropFn = () => (
  <g>
    <rect x="44" y={G - 4} width="150" height="10" rx="5" fill="#5b607d" />
    <line x1="182" y1={G - 4} x2="196" y2="110" stroke={METAL} strokeWidth="5" strokeLinecap="round" />
    <rect x="186" y="100" width="26" height="12" rx="4" fill="#5b607d" />
  </g>
)
const bike: PropFn = (j) => (
  <g>
    <line x1="104" y1="124" x2="132" y2={G} stroke={METAL} strokeWidth="6" strokeLinecap="round" />
    <line x1="132" y1={G} x2="168" y2="108" stroke={METAL} strokeWidth="6" strokeLinecap="round" />
    <rect x="92" y="117" width="28" height="8" rx="4" fill={PAD} />
    <rect x="160" y="102" width="20" height="7" rx="3" fill="#5b607d" />
    <circle cx="132" cy="170" r="12" fill="none" stroke={METAL} strokeWidth="3" />
    <line x1={j.an1[0]} y1={j.an1[1]} x2={j.an2[0]} y2={j.an2[1]} stroke={METAL} strokeWidth="3" />
    <rect x="70" y={G - 2} width="110" height="7" rx="3" fill="#5b607d" />
  </g>
)
const rower: PropFn = () => (
  <g>
    <rect x="30" y="188" width="190" height="8" rx="4" fill="#5b607d" />
    <circle cx="206" cy="176" r="16" fill="none" stroke={METAL} strokeWidth="5" />
    <rect x="166" y="178" width="12" height="18" rx="3" fill={PAD} />
  </g>
)
const rowerSeat: PropFn = (j) => <rect x={j.hip[0] - 14} y={j.hip[1] + 4} width="28" height="7" rx="3" fill={PAD} />
const handleRope = (j: Joints) => <line x1={j.ha1[0]} y1={j.ha1[1]} x2="200" y2="178" stroke="#6f7590" strokeWidth="2" />
const stairs: PropFn = () => (
  <g fill="#d8d3e6">
    <rect x="60" y="185" width="140" height="22" rx="3" />
    <rect x="100" y="165" width="100" height="22" rx="3" />
    <rect x="140" y="145" width="60" height="22" rx="3" />
  </g>
)
const rope = (over: boolean): PropFn => (j) => {
  const l = j.ha2, r = j.ha1
  const y = over ? Math.min(j.head[1] - 30, 30) : j.an1[1] + 12
  return <path d={`M${l[0]} ${l[1]} Q120 ${y} ${r[0]} ${r[1]}`} fill="none" stroke="#e07a12" strokeWidth="2.5" />
}
const legPressFrame: PropFn = () => (
  <g>
    <line x1="40" y1="184" x2="104" y2="140" stroke={PAD} strokeWidth="10" strokeLinecap="round" />
    <line x1="100" y1="168" x2="210" y2="58" stroke="#c3c7d4" strokeWidth="5" strokeLinecap="round" />
    <line x1="60" y1="190" x2="60" y2={G + 3} stroke={METAL} strokeWidth="4" />
  </g>
)

// ------------------------------------------------------------ exercises

const lie = (p: Partial<PoseIn>): PoseIn => ({ ...LIE, ...p })
const incline: PoseIn = { x: 92, y: 160, at: 'hip', t: 52, u: -40, f: -172, a: -78, b: 0 }
const INCLINE = bench(62, 165, 60, { at: 90, deg: 38, len: 80 })

export const GYM_ANIM: Record<string, Anim> = {
  // --- chest
  'panca-piana': { back: [FLAT], front: [barbell()], frames: [lie({ u: -178, f: 180 }), lie({})], ms: 1000 },
  'panca-manubri': { back: [FLAT], front: [dumbbells()], frames: [lie({ u: -178, f: 180 }), lie({})], ms: 1000 },
  'panca-inclinata': { back: [INCLINE], front: [barbell()], frames: [{ ...incline, u: -142, f: -142 }, incline], ms: 1000 },
  'panca-inclinata-manubri': { back: [INCLINE], front: [dumbbells()], frames: [{ ...incline, u: -142, f: -142 }, incline], ms: 1000 },
  'panca-multipower': { back: [FLAT, bar(150, 152, 20, false), () => <line x1="150" y1="20" x2="150" y2={G + 3} stroke="#c3c7d4" strokeWidth="5" />], front: [barbell()], frames: [lie({ u: -178, f: 180 }), lie({})], ms: 1000 },
  'chest-press': { back: [SEAT], front: [handle()], frames: [{ ...SIT, u: -62, f: 82 }, { ...SIT, u: 84, f: 86 }], ms: 1000 },
  'croci-manubri': {
    view: 'front', back: [() => <rect x="104" y="40" width="32" height="140" rx="10" fill={PAD} opacity=".7" />], front: [dumbbells()],
    frames: [{ ...F, u: 96, f: 104, a: 14 }, { ...F, u: 56, f: -100, a: 14 }], ms: 1100,
  },
  'pec-deck': { view: 'front', back: [FRONT_SEAT], front: [grips], frames: [{ ...FS, u: 90, f: 178 }, { ...FS, u: 28, f: -150 }], ms: 1000 },
  'croci-cavi': { view: 'front', back: [twinCables(34)], frames: [{ ...F, u: 128, f: 112, a: 6 }, { ...F, u: 26, f: -32, a: 6, t: 0 }], ms: 1100 },
  piegamenti: { frames: [PLANK, { ...PLANK, t: 77, u: -80, f: 18, a: -77, b: -77 }], ms: 900 },
  'piegamenti-stretti': { frames: [PLANK, { ...PLANK, t: 77, u: -100, f: 18, a: -77, b: -77 }], ms: 900 },
  dip: {
    back: [bar(100, 150, 118, true)],
    frames: [{ x: 126, y: 118, at: 'hands', t: 4, u: 0, f: 0, a: 12, b: -70 }, { x: 126, y: 118, at: 'hands', t: 14, u: -68, f: 8, a: 18, b: -64 }],
    ms: 900, noFloor: false,
  },

  // --- back
  'lat-machine': { view: 'front', back: [FRONT_SEAT], front: [latBar], frames: [{ ...FS, u: 154, f: 166 }, { ...FS, u: 62, f: 172 }], ms: 1000 },
  'lat-presa-stretta': { view: 'front', back: [FRONT_SEAT], front: [latBar], frames: [{ ...FS, u: 172, f: 178 }, { ...FS, u: 22, f: -160 }], ms: 1000 },
  'pulley-basso': {
    back: [bench(40, 172, 110), box(176, 12, 30), cable(222, 178, 'hand', false)],
    frames: [{ x: 92, y: 167, at: 'hip', t: 12, u: 86, f: 86, a: 72, b: 100 }, { x: 92, y: 167, at: 'hip', t: -6, u: -42, f: 82, a: 72, b: 100 }], ms: 1000,
  },
  'rematore-bilanciere': { front: [barbell(14)], frames: [{ ...S, t: 62, a: 18, b: -12, u: 0, f: 0 }, { ...S, t: 62, a: 18, b: -12, u: -58, f: 8 }], ms: 800 },
  'rematore-manubrio': {
    back: [bench(120, 150, 90)], front: [dumbbells('near')],
    frames: [{ x: 98, y: 124, at: 'hip', t: 82, u: 0, f: 0, u2: 2, f2: 2, a: -2, b: 0, a2: 40, b2: -70 }, { x: 98, y: 124, at: 'hip', t: 82, u: -66, f: -4, u2: 2, f2: 2, a: -2, b: 0, a2: 40, b2: -70 }],
    ms: 800,
  },
  'rematore-macchina': { back: [seat(98, 167), chestPad], front: [handle()], frames: [{ ...SIT, x: 98, t: 8, u: 84, f: 86 }, { ...SIT, x: 98, t: 4, u: -46, f: 80 }], ms: 900 },
  trazioni: {
    view: 'front', noFloor: true, back: [bar(60, 180, 34, true)],
    frames: [{ x: 160, y: 34, at: 'hands', t: 0, u: 162, f: 168, a: 4, b: 0 }, { x: 160, y: 34, at: 'hands', t: 0, u: 96, f: 158, a: 4, b: 0 }], ms: 1000,
  },
  'trazioni-assistite': {
    noFloor: false, back: [bar(70, 175, 34, true)], front: [kneePad],
    frames: [{ x: 126, y: 34, at: 'hands', t: 0, u: 178, f: 178, a: 0, b: -90 }, { x: 126, y: 34, at: 'hands', t: 0, u: 26, f: 168, a: 0, b: -90 }], ms: 1000,
  },
  'pullover-cavi': { back: [cable(214, 30)], frames: [{ ...S, t: 22, a: 6, b: -4, u: 148, f: 148 }, { ...S, t: 22, a: 6, b: -4, u: -8, f: -8 }], ms: 1000 },
  stacco: { front: [barbell(18)], frames: [{ ...S, t: 56, a: 58, b: -18, u: 0, f: 0 }, { ...S, t: 0, a: 0, b: 0, u: 0, f: 0 }], ms: 1100 },
  hyperextension: {
    back: [hyperPad],
    frames: [{ x: 116, y: 150, at: 'hip', t: 160, u: 50, f: -50, a: -46, b: -46 }, { x: 116, y: 150, at: 'hip', t: 46, u: 50, f: -50, a: -46, b: -46 }], ms: 1100,
  },
  'face-pull': { view: 'front', front: [cable(120, 58, 'hand', false)], frames: [{ ...F, u: 72, f: -24 }, { ...F, u: 100, f: 168 }], ms: 900 },

  // --- legs
  squat: { front: [backBar], frames: [{ ...S, u: -38, f: 150 }, { ...S, t: 40, a: 96, b: -30, u: -10, f: 150 }], ms: 1100 },
  'goblet-squat': { front: [kettlebell()], frames: [{ ...S, u: 12, f: 160 }, { ...S, t: 24, a: 104, b: -34, u: 30, f: 170 }], ms: 1100 },
  'squat-multipower': {
    back: [() => <g><line x1="104" y1="20" x2="104" y2={G + 3} stroke="#c3c7d4" strokeWidth="5" /></g>], front: [backBar],
    frames: [{ ...S, x: 124, u: -38, f: 150 }, { ...S, x: 124, t: 30, a: 98, b: -14, u: -10, f: 150 }], ms: 1100,
  },
  'leg-press': {
    back: [legPressFrame], front: [sled(45)],
    frames: [{ x: 88, y: 156, at: 'hip', t: -52, u: 30, f: 60, a: 152, b: 62 }, { x: 88, y: 156, at: 'hip', t: -52, u: 30, f: 60, a: 128, b: 128 }], ms: 1100,
  },
  affondi: {
    front: [dumbbells()],
    frames: [{ x: 120, y: 123, at: 'hip', t: 0, u: 0, a: 0, b: 0, a2: 0, b2: 0 }, { x: 115, y: 157, at: 'hip', t: 0, u: 0, a: 80, b: -6, a2: -18, b2: -86, fo2: 0 }], ms: 1000,
  },
  bulgaro: {
    back: [bench(24, 164, 60)], front: [dumbbells()],
    frames: [{ x: 120, y: 127, at: 'hip', t: 4, u: 0, a: 12, b: -4, a2: -30, b2: -108, fo2: 0 }, { x: 116, y: 158, at: 'hip', t: 8, u: 0, a: 78, b: -8, a2: 8, b2: -94, fo2: 0 }], ms: 1100,
  },
  'step-up': {
    back: [box(138, 64, 36)], front: [dumbbells()],
    frames: [{ x: 112, y: 120, at: 'hip', t: 6, u: 0, a: 66, b: -6, a2: 0, b2: 0 }, { x: 150, y: 88, at: 'hip', t: 2, u: 0, a: 0, b: 0, a2: 30, b2: -40 }], ms: 1000,
  },
  'leg-extension': { back: [SEAT], front: [roller([146, 162])], frames: [{ ...SIT, u: 10, f: 30, b: 0 }, { ...SIT, u: 10, f: 30, b: 84 }], ms: 900 },
  'leg-curl': {
    back: [bench(56, 150, 128)], front: [roller([160, 146])],
    frames: [{ x: 118, y: 144, at: 'hip', t: -90, u: -40, f: -40, a: 90, b: 90, fo: 180 }, { x: 118, y: 144, at: 'hip', t: -90, u: -40, f: -40, a: 90, b: 196, fo: 280 }], ms: 900,
  },
  'leg-curl-seduto': { back: [SEAT], front: [roller([146, 162])], frames: [{ ...SIT, u: 10, f: 30, b: 86 }, { ...SIT, u: 10, f: 30, b: -18 }], ms: 900 },
  'stacco-rumeno': { front: [barbell(15)], frames: [{ ...S, t: 0, a: 4, b: -2 }, { ...S, t: 72, a: 16, b: -6 }], ms: 1100 },
  'hip-thrust': {
    back: [bench(24, 150, 60)], front: [hipBar],
    frames: [{ x: 108, y: 188, at: 'hip', t: -42, u: -90, f: -50, a: 130, b: 6 }, { x: 116, y: 154, at: 'hip', t: -90, u: -90, f: -50, a: 94, b: 4 }], ms: 900,
  },
  'ponte-glutei': {
    back: [mat()],
    frames: [{ ...FLOOR, x: 120, y: 197, a: 140, b: 24 }, { ...FLOOR, x: 122, y: 170, t: -122, a: 112, b: 8 }], ms: 900,
  },
  abductor: { view: 'front', back: [FRONT_SEAT], frames: [{ ...FS, u: 18, f: 10, tl: 0.6, a: 6, b: 0 }, { ...FS, u: 18, f: 10, tl: 0.6, a: 42, b: 12 }], ms: 900 },
  adductor: { view: 'front', back: [FRONT_SEAT], frames: [{ ...FS, u: 18, f: 10, tl: 0.6, a: 44, b: 14 }, { ...FS, u: 18, f: 10, tl: 0.6, a: 8, b: 0 }], ms: 900 },
  'kickback-cavi': {
    back: [cable(214, 196, 'ankle')],
    frames: [{ ...S, t: 16, u: 64, f: 84, a: 0, b: 0, a2: 0 }, { x: 110, y: 123, at: 'hip', t: 22, u: 64, f: 84, a: -46, b: -40, a2: 2, b2: 0 }], ms: 800,
  },
  'calf-raise': { front: [dumbbells()], frames: [S, { ...S, y: G - 11, fo: 142 }], ms: 700 },
  'sumo-squat': { view: 'front', front: [kettlebell()], frames: [{ ...F, a: 22, b: 8, u: -8, f: -8 }, { ...F, a: 70, b: -4, u: -10, f: -10 }], ms: 1000 },
  'kettlebell-swing': { front: [kettlebell()], frames: [{ ...S, t: 62, a: 22, b: -10, u: -24, f: -24 }, { ...S, t: -2, u: 92, f: 92 }], ms: 650, hold: 80 },

  // --- shoulders
  'military-press': { view: 'front', front: [barbell(14)], frames: [{ ...F, u: 40, f: 172 }, { ...F, u: 170, f: 176 }], ms: 900 },
  'shoulder-press-manubri': { view: 'front', back: [FRONT_SEAT], front: [dumbbells()], frames: [{ ...FS, u: 90, f: 180 }, { ...FS, u: 164, f: 174 }], ms: 900 },
  'shoulder-press-macchina': { view: 'front', back: [FRONT_SEAT], front: [grips], frames: [{ ...FS, u: 90, f: 180 }, { ...FS, u: 164, f: 174 }], ms: 900 },
  'arnold-press': { view: 'front', back: [FRONT_SEAT], front: [dumbbells()], frames: [{ ...FS, u: 18, f: 176 }, { ...FS, u: 164, f: 174 }], ms: 1100 },
  'alzate-laterali': { view: 'front', front: [dumbbells()], frames: [{ ...F, u: 10, f: 14 }, { ...F, u: 88, f: 92 }], ms: 900 },
  'alzate-laterali-cavi': { view: 'front', back: [cable(30, 196)], frames: [{ ...F, u: -14, f: -10, u2: 30, f2: 120 }, { ...F, u: 88, f: 92, u2: 30, f2: 120 }], ms: 900 },
  'alzate-frontali': { front: [dumbbells()], frames: [{ ...S, u: 0, f: 0 }, { ...S, u: 94, f: 94 }], ms: 900 },
  'alzate-posteriori': { view: 'front', front: [dumbbells()], frames: [{ ...F, a: 10, b: -4, tz: 0.36, h: 0, u: 2, f: 2 }, { ...F, a: 10, b: -4, tz: 0.36, u: 84, f: 88 }], ms: 900 },
  'reverse-pec-deck': { view: 'front', back: [FRONT_SEAT], front: [grips], frames: [{ ...FS, u: 54, f: -74 }, { ...FS, u: 90, f: 92 }], ms: 900 },
  'tirate-mento': { view: 'front', front: [barbell(12)], frames: [{ ...F, u: -6, f: -6 }, { ...F, u: 96, f: -84 }], ms: 900 },
  scrollate: { view: 'front', front: [dumbbells()], frames: [{ ...F, u: 6, f: 6 }, { ...F, u: 6, f: 6, sy: -9 }], ms: 700 },

  // --- biceps / triceps
  'curl-bilanciere': { front: [barbell(13)], frames: [{ ...S, u: 2, f: 6 }, { ...S, u: 8, f: 158 }], ms: 900 },
  'curl-manubri': { front: [dumbbells()], frames: [{ ...S, u: 2, f: 6 }, { ...S, u: 8, f: 158 }], ms: 900 },
  'curl-martello': { front: [dumbbells()], frames: [{ ...S, u: 2, f: 6 }, { ...S, u: 6, f: 150 }], ms: 900 },
  'curl-scott': { back: [seat(98, 167), preacher], front: [barbell(12)], frames: [{ ...SIT, x: 98, t: 8, u: 44, f: 54 }, { ...SIT, x: 98, t: 8, u: 44, f: 164 }], ms: 900 },
  'curl-cavi': { back: [cable(214, 196)], frames: [{ ...S, u: 4, f: 24 }, { ...S, u: 8, f: 160 }], ms: 900 },
  'curl-concentrato': {
    back: [bench(70, 166, 70)], front: [dumbbells('near')],
    frames: [{ x: 100, y: 162, at: 'hip', t: 36, u: 4, f: 4, u2: 40, f2: 60, a: 80, b: 4 }, { x: 100, y: 162, at: 'hip', t: 36, u: 4, f: 150, u2: 40, f2: 60, a: 80, b: 4 }],
    ms: 900,
  },
  'french-press': { back: [FLAT], front: [barbell(12)], frames: [lie({ u: -168, f: 180 }), lie({ u: -168, f: 62 })], ms: 900 },
  'pushdown-cavi': { back: [cable(176, 30)], frames: [{ ...S, t: 8, u: -4, f: 112 }, { ...S, t: 8, u: -4, f: 4 }], ms: 800 },
  'pushdown-corda': { back: [cable(176, 30)], frames: [{ ...S, t: 8, u: -4, f: 112 }, { ...S, t: 8, u: -6, f: -6 }], ms: 800 },
  'estensioni-sopra-testa': { front: [dumbbells('near')], frames: [{ ...S, u: 176, f: -24 }, { ...S, u: 176, f: -184 }], ms: 900 },
  'kickback-manubrio': {
    back: [bench(140, 150, 70)], front: [dumbbells('near')],
    frames: [{ ...S, x: 112, t: 72, a: 12, b: -6, u: -70, f: 0, u2: 60, f2: 40 }, { ...S, x: 112, t: 72, a: 12, b: -6, u: -70, f: -74, u2: 60, f2: 40 }], ms: 800,
  },
  'dip-panca': {
    back: [bench(30, 152, 70)],
    frames: [{ x: 92, y: 152, at: 'hands', t: 2, u: -16, f: -16, a: 84, b: 80 }, { x: 92, y: 152, at: 'hands', t: 4, u: -82, f: -10, a: 70, b: 52 }], ms: 900,
  },

  // --- core
  plank: { back: [mat()], frames: [{ x: 168, y: G - 2, at: 'hands', t: 74, u: 0, f: 90, a: -74, b: -74, fo: 0 }, { x: 168, y: G - 2, at: 'hands', t: 74, u: 0, f: 90, a: -74, b: -74, fo: 0, sy: 1 }], ms: 1400, hold: 600 },
  'plank-laterale': {
    view: 'front', back: [mat()],
    frames: [{ x: 160, y: G, at: 'hands', t: 66, u: 4, f: 4, u2: 170, f2: 170, a: -66, b: -66, a2: 66, b2: 66 }, { x: 160, y: G, at: 'hands', t: 58, u: 4, f: 4, u2: 170, f2: 170, a: -58, b: -58, a2: 58, b2: 58 }],
    ms: 1100, hold: 500,
  },
  crunch: { back: [mat()], frames: [{ ...FLOOR, u: 150, f: -112 }, { ...FLOOR, t: -58, c: 10, u: 176, f: -96 }], ms: 800 },
  'crunch-inverso': { back: [mat()], frames: [{ ...FLOOR, a: 180, b: 92 }, { ...FLOOR, y: 190, c: 6, a: 222, b: 136 }], ms: 800 },
  'leg-raise': { back: [mat()], frames: [{ ...FLOOR, x: 110, a: 88, b: 88, fo: 178 }, { ...FLOOR, x: 110, a: 178, b: 178, fo: 268 }], ms: 1000 },
  'leg-raise-sbarra': {
    noFloor: true, back: [bar(70, 175, 30, true)],
    frames: [{ x: 120, y: 30, at: 'hands', t: 0, u: 180, f: 180, a: 4, b: 4 }, { x: 120, y: 30, at: 'hands', t: -6, u: 180, f: 180, a: 98, b: 98 }], ms: 1000,
  },
  'russian-twist': {
    view: 'front', back: [mat()], front: [ball()], loop: true, ms: 600, hold: 120,
    frames: [
      { ...FS, y: 192, u: 30, f: -70, u2: -10, f2: -90, sw: 0.5, hx: 6 },
      { ...FS, y: 192, u: 14, f: -86, u2: 14, f2: -86, sw: 1 },
      { ...FS, y: 192, u: -10, f: -90, u2: 30, f2: -70, sw: 0.5, hx: -6 },
      { ...FS, y: 192, u: 14, f: -86, u2: 14, f2: -86, sw: 1 },
    ],
  },
  'mountain-climber': {
    loop: true, ms: 320, hold: 0,
    frames: [{ ...PLANK, a: 18, b: -60, a2: -65, b2: -65 }, { ...PLANK, a: -65, b: -65, a2: 18, b2: -60 }],
  },
  'crunch-cavi': {
    front: [cable(176, 22)],
    frames: [{ x: 120, y: 162, at: 'hip', t: 10, u: 150, f: 40, a: 0, b: -90, fo: 0 }, { x: 120, y: 162, at: 'hip', t: 78, c: 12, u: 120, f: 60, a: 0, b: -90, fo: 0 }], ms: 900,
  },
  'crunch-bicicletta': {
    back: [mat()], loop: true, ms: 500, hold: 60,
    frames: [{ ...FLOOR, t: -66, c: 6, u: -150, f: 140, a: 210, b: 110, a2: 120, b2: 110 }, { ...FLOOR, t: -66, c: 6, u: -150, f: 140, a: 120, b: 110, a2: 210, b2: 110 }],
  },
  'dead-bug': {
    back: [mat()], loop: true, ms: 800, hold: 200,
    frames: [{ ...FLOOR, u: 180, f: 180, a: 180, b: 92 }, { ...FLOOR, u: -98, f: -98, u2: 180, f2: 180, a: 180, b: 92, a2: 92, b2: 92 }, { ...FLOOR, u: 180, f: 180, a: 180, b: 92 }, { ...FLOOR, u: 180, f: 180, u2: -98, f2: -98, a: 92, b: 92, a2: 180, b2: 92 }],
  },

  // --- cardio and functional
  'tapis-roulant': {
    back: [treadmill], loop: true, ms: 330, hold: 0,
    frames: [
      { x: 112, y: 118, at: 'hip', t: 8, u: -40, f: 50, u2: 40, f2: 120, a: 36, b: 6, a2: -24, b2: -80 },
      { x: 112, y: 114, at: 'hip', t: 8, u: 0, f: 90, u2: 0, f2: 90, a: 0, b: -40, a2: 20, b2: -60 },
      { x: 112, y: 118, at: 'hip', t: 8, u: 40, f: 120, u2: -40, f2: 50, a: -24, b: -80, a2: 36, b2: 6 },
      { x: 112, y: 114, at: 'hip', t: 8, u: 0, f: 90, u2: 0, f2: 90, a: 20, b: -60, a2: 0, b2: -40 },
    ],
  },
  cyclette: {
    back: [bike], loop: true, ms: 300, hold: 0,
    frames: [
      { x: 106, y: 114, at: 'hip', t: 32, u: 62, f: 66, a: 52, b: -16, a2: 14, b2: 24 },
      { x: 106, y: 114, at: 'hip', t: 32, u: 62, f: 66, a: 34, b: 14, a2: 34, b2: -6 },
      { x: 106, y: 114, at: 'hip', t: 32, u: 62, f: 66, a: 14, b: 24, a2: 52, b2: -16 },
      { x: 106, y: 114, at: 'hip', t: 32, u: 62, f: 66, a: 34, b: -6, a2: 34, b2: 14 },
    ],
  },
  ellittica: {
    back: [() => <g><rect x="50" y={G - 2} width="140" height="7" rx="3" fill="#5b607d" /><line x1="170" y1={G} x2="176" y2="80" stroke={METAL} strokeWidth="5" /></g>], loop: true, ms: 450, hold: 0,
    frames: [
      { x: 116, y: 112, at: 'hip', t: 4, u: 30, f: 80, u2: 60, f2: 100, a: 24, b: -6, a2: -14, b2: -30 },
      { x: 116, y: 110, at: 'hip', t: 4, u: 45, f: 90, u2: 45, f2: 90, a: 6, b: -20, a2: 6, b2: -20 },
      { x: 116, y: 112, at: 'hip', t: 4, u: 60, f: 100, u2: 30, f2: 80, a: -14, b: -30, a2: 24, b2: -6 },
      { x: 116, y: 110, at: 'hip', t: 4, u: 45, f: 90, u2: 45, f2: 90, a: 6, b: -20, a2: 6, b2: -20 },
    ],
  },
  vogatore: {
    back: [rower, rowerSeat], front: [handleRope],
    frames: [{ x: 86, y: 182, at: 'hip', t: 26, u: 86, f: 86, a: 150, b: 40 }, { x: 122, y: 182, at: 'hip', t: -22, u: -40, f: 84, a: 98, b: 90 }], ms: 900, hold: 100,
  },
  stepper: {
    back: [stairs], loop: true, ms: 500, hold: 60,
    frames: [{ x: 120, y: 102, at: 'hip', t: 8, u: -20, f: 40, u2: 20, f2: 70, a: 52, b: -8, a2: 0, b2: 0 }, { x: 140, y: 82, at: 'hip', t: 8, u: 20, f: 70, u2: -20, f2: 40, a: 0, b: 0, a2: 52, b2: -8 }],
  },
  corda: {
    view: 'front', loop: true, ms: 260, hold: 0,
    frames: [{ ...F, u: 24, f: 60, fo: 120 }, { ...F, y: G - 12, u: 24, f: 60, fo: 140 }],
    front: [(j) => rope(j.an1[1] < G - 6)(j)],
  },
  'jumping-jack': {
    view: 'front', ms: 380, hold: 40,
    frames: [{ ...F, u: 6, f: 6, a: 3 }, { ...F, y: G - 6, u: 160, f: 170, a: 22, b: 22 }],
  },
  burpees: {
    loop: true, ms: 380, hold: 120,
    frames: [
      { x: 120, y: 123, at: 'hip', t: 0, u: 0, f: 0, a: 0, b: 0 },
      { x: 116, y: 168, at: 'hip', t: 60, u: 30, f: 10, a: 130, b: -50 },
      { x: 92, y: 168, at: 'hip', t: 66, u: 0, f: 0, a: -66, b: -66, fo: 0 },
      { x: 116, y: 168, at: 'hip', t: 60, u: 30, f: 10, a: 130, b: -50 },
      { x: 120, y: 100, at: 'hip', t: 0, u: 172, f: 176, a: 0, b: 0, fo: 150 },
    ],
  },
  'box-jump': {
    back: [box(150, 64, 44)], ms: 500, hold: 150,
    frames: [{ x: 100, y: 150, at: 'hip', t: 36, u: -40, f: -30, a: 96, b: -30 }, { x: 140, y: 92, at: 'hip', t: 10, u: 150, f: 160, a: 60, b: -50 }, { x: 170, y: 124, at: 'hip', t: 20, u: 70, f: 80, a: 70, b: -30 }],
  },
  'squat-jump': { ms: 450, hold: 100, frames: [{ ...S, t: 36, a: 96, b: -30, u: -30, f: -20 }, { ...S, y: G - 22, u: 160, f: 170, fo: 150 }] },
}
