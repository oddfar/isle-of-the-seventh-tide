import { Float32BufferAttribute, Group, Vector3 } from 'three'
import { Sculpt, clamp, clothBuffer, fabricNormals, joint, mix, smooth } from '../shape'
import { along, dye as c, Framework } from './framework'
import { kiteSilk } from './painting'

/** 后缘飞羽向翼尖逐级让开。前缘是一根弯过三道折轴的长篾。 */
const trailing = [
  [0, 41],
  [9, 36],
  [19, 31],
  [24, 28],
  [26, 24],
  [37, 30],
  [48, 32],
  [50, 29],
  [53, 25],
  [63, 28],
  [72, 29],
  [76, 27],
  [80, 23],
  [91, 28],
  [99, 32],
  [103, 33],
  [107, 31],
  [110, 26],
  [117, 34],
  [125, 41],
  [128, 42],
  [130, 41],
  [132, 34],
  [138, 40],
  [147, 48],
  [151, 49],
  [154, 41],
  [160, 48],
  [166, 54],
  [171, 57],
  [172, 55],
  [174, 46],
  [180, 52],
  [185, 55],
  [189, 56],
  [192, 45],
  [197, 47],
  [201, 49],
  [204, 50],
  [205, 38],
  [210, 34],
  [213, 30.5],
  [214, 27.8],
]
const ribs = [0, 18, 34, 54, 71, 94, 119, 142, 163, 183, 199]
const spine = Array.from(new Set([...ribs, ...trailing.map((row) => row[0])]))
const stations = spine
  .concat(Array.from({ length: 36 }, (_, i) => i * 6).filter((x) => !spine.some((d) => Math.abs(d - x) < 2.1)))
  .sort((a, b) => a - b)
const n = 16
function edges(x: number) {
  let k = 1
  while (k < trailing.length - 1 && trailing[k][0] < x) k++
  const [a, p] = trailing[k - 1],
    [b, q] = trailing[k]
  const z = mix(p, q, (x - a) / (b - a))
  // 三次曲线的导数在翼肩由负转正，主梁再向后掠。
  const u = x / 214
  const front = -42.9 - 54.03 * u - 23.71 * u * u + 147.84 * u * u * u
  const back =
    38 -
    9 * smooth(x / 49) +
    4 * smooth((x - 71) / 31) +
    21 * smooth((x - 91) / 76) -
    4 * smooth((x - 179) / 28) -
    22.2 * smooth((x - 199) / 15)
  // 剪口只影响飞羽后段，前面绷在主梁上的绢纸和墨线保持平顺。
  const chord = Math.min(back - front, 1.26 * (z - front))
  const cut = z - front - chord
  return { front, chord, cut }
}

function station(x: number) {
  const { front, chord, cut } = edges(x)
  let r = 1
  while (r < ribs.length - 1 && ribs[r] < x) r++
  const pocket = x >= 199 ? 0 : Math.sin((Math.PI * (x - ribs[r - 1])) / (ribs[r] - ribs[r - 1]))
  const depth = Array.from({ length: n + 1 }, (_, i) => front + (chord * i) / n + cut * smooth((i / n - 0.54) / 0.46))
  return {
    x,
    front,
    chord,
    pocket,
    depth,
    points: Array.from({ length: n + 1 }, () => new Vector3()),
    segment: x < 71 ? 0 : x < 142 ? 1 : 2,
    along: x - (x < 71 ? 0 : x < 142 ? 71 : 142),
    span: x / 214,
    normal: new Vector3(0, 1, 0),
    dock: [] as { v: number; below: number; point: Vector3 }[],
  }
}

export interface Wind {
  t: number
  open: number
  pressure: number
  speed: number
  bank: number
  dive: number
  lift: number
  night: number
}

/** 每片翼有三段可绕铜销转动的竹骨。绢纸跨越接缝，所有撑杆与吊线共享翼面上的系点。 */
export function wing(parent: Group, s: number) {
  const side = s < 0 ? '左' : '右'
  const pinA = joint(parent, side + '翼根铜销', s * 9.24, 0, 0)
  const pinB = joint(pinA, side + '翼肘铜销', s * 71, 0, 0)
  const pinC = joint(pinB, side + '翼腕铜销', s * 71, 0, 0)
  const segments = [pinA, pinB, pinC]
  const columns = stations.map(station)
  const frame = new Framework()
  const b = new Sculpt(),
    uv: number[] = []
  const row = columns.length
  const pi = Math.PI
  const bulge = Array.from({ length: n + 1 }, (_, j) => Math.sin((j / n) * pi) ** 0.88)
  b.grid(
    row - 1,
    n,
    (_u, v, i, j) => {
      const col = columns[i]
      const seam = 1 - 0.104 * (1 - col.pocket) ** 5
      b.v(s * (col.x + 9.24), 0, col.depth[j], 0xffffff, seam * (0.83 + 0.185 * Math.sin(v * pi) ** 0.27))
      uv.push((col.x + 1) / 216, 1 - (col.depth[j] + 62) / 128)
    },
    false,
    s > 0
  )
  const silk = kiteSilk()
  const mesh = b.finish(parent, side + '翼染绢', silk)
  mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  const { positions, live } = clothBuffer(mesh, 184)
  const normals = fabricNormals(mesh)

  function on(col: ReturnType<typeof station>, v: number, below: number) {
    const point = new Vector3()
    col.dock.push({ v, below, point })
    return point
  }
  function pin(x: number, v: number, below: number) {
    const j = stations.indexOf(x)
    if (j < 0) throw new Error('翼骨上没有系绳点 ' + x)
    return on(columns[j], v, below)
  }
  // 长篾只需要在横肋、折轴和弯曲段落取样，后缘则沿每一道羽尖剪口走线。
  const rail = columns.filter((col, i) => i % 2 === 0 || ribs.includes(col.x) || col.x > 190 || col.x === 151)
  const main = rail.map((col) => on(col, 5, 1.14))
  frame.curve(main, 1.17, c.cane, along, 6, 0.96)
  frame.curve(
    rail.map((col) => on(col, 0, 0)),
    0.87,
    c.bark,
    along,
    6,
    0.86,
    c.ring
  )
  frame.curve(
    columns.map((col) => on(col, n, 0.04)),
    0.39,
    c.navy,
    along,
    4
  )
  frame.curve(
    rail.filter((col) => col.x <= 151).map((col) => on(col, 12, 0.84)),
    0.71,
    c.bark,
    along,
    5
  )
  const socket = [0, 71, 142]
  for (const x of ribs) {
    const hinge = socket.includes(x)
    const points = Array.from({ length: 9 }, (_, i) => pin(x, i * 2, 0.68))
    frame.curve(points, hinge ? 1.06 : 0.58, hinge ? c.bark : c.cane, undefined, 5, hinge ? 0.73 : 0.45)
    if (hinge) {
      // 铜销露出纸面的一端压着红绳，另一端贴着主梁。
      frame.stem(pin(x, 3.8, 1.76), pin(x, 6.1, 1.97), [
        [0, 0.82, c.wood],
        [0.09, 1.61, c.pitch],
        [0.19, 1.72, c.ring],
        [0.23, 1.44, c.bark],
        [0.36, 1.66, c.wood],
        [0.41, 1.94, c.red],
        [0.62, 1.94, c.red],
        [0.7, 1.84, c.ring],
        [0.79, 1.72, c.ring],
        [0.93, 1.53, c.pitch],
        [1, 0.59, c.bark],
      ])
      frame.stem(
        pin(x, 5, 2.38),
        pin(x, 5, -1.23),
        [
          [0, 0.31, c.sun],
          [0.13, 1.49, c.ring],
          [0.29, 1.63, c.wood],
          [0.59, 1.61, c.wood],
          [0.72, 2.24, c.wood],
          [0.81, 2.04, c.ring],
          [0.91, 1.26, c.sun],
          [1, 0.24, c.sun],
        ],
        along,
        8
      )
    } else {
      frame.stem(
        pin(x, 4.53, 1.58),
        pin(x, 5.48, 1.65),
        [
          [0, 0.76, c.cord],
          [0.22, 1.46, c.red],
          [0.64, 1.46, c.bright],
          [0.78, 1.37, c.ring],
          [1, 0.61, c.bark],
        ],
        undefined,
        5
      )
    }
  }
  // 两束吊线连在第二根和第四根翼肋上，后面一根落在肩后。
  const stay = pin(34, 12, 1.32),
    strut = pin(54, 5, 1.67),
    pitch = pin(71, 12, 1.22)
  const ribbon = pin(151, 16, 0.47)
  frame.stem(pin(151, 15.2, 0.36), pin(151, 16, 0.47), [
    [0, 0.21, c.ring],
    [0.24, 1.89, c.wood],
    [0.54, 2.36, c.red],
    [0.8, 1.96, c.ring],
    [1, 1.53, c.ring],
  ])
  const draw = frame.build(parent, side + '翼竹骨和铰链')
  const ax = [0, 0, 0],
    ay = [0, 0, 0],
    ca = [0, 0, 0],
    sa = [0, 0, 0],
    angle = [0, 0, 0]
  const slope = [0, 0, 0, 0]
  const point = new Vector3()

  function update(w: Wind) {
    const { open, t, bank, dive, lift, pressure } = w
    if (silk.emissiveMap) silk.emissiveIntensity = 0.08 + 0.84 * w.night
    const load = 0.53 * lift + 0.25 * w.speed + 0.22 * pressure
    const wave = Math.cos(t * 2.83 + s * 0.34) * 0.62 + Math.sin(t * 4.28 + s * 0.71) * 0.38
    const recover = Math.sin(5.2 * open) * Math.sin(pi * open)
    const flex = 0.061 * Math.abs(bank) + 0.033 * load
    // 三段篾条交替叠合，中段后开，翼尖最后绷紧，留少许竹材回弹。
    const root = smooth((open - 0.07) / 0.83),
      middle = smooth((open - 0.12) / 0.77),
      tip = smooth((open - 0.18) / 0.82)
    angle[0] = mix(1.508, 0.138 + flex + 0.012 * wave, root) - 0.048 * recover
    angle[1] = mix(-1.5, 0.209 + flex + 0.023 * wave - 0.029 * pressure, middle) - 0.021 * recover
    angle[2] = mix(1.484, -0.046 + flex + 0.048 * wave - 0.039 * dive + 0.069 * lift, tip) + 0.12 * recover
    for (let i = 0; i < 3; i++) {
      segments[i].rotation.z = s * (angle[i] - (angle[i - 1] ?? 0))
      ca[i] = Math.cos(angle[i])
      sa[i] = Math.sin(angle[i])
      ax[i] = i ? ax[i - 1] + ca[i - 1] * 71 : 9.24
      ay[i] = i ? ay[i - 1] + sa[i - 1] * 71 : 0
    }

    const spread = 0.131 + 0.869 * smooth((open - 0.048) / 0.79)
    const billow = smooth((open - 0.27) / 0.64)
    const bend = smooth((open - 0.39) / 0.53)
    slope[0] = sa[0] - 0.176 - 0.17 * pressure
    slope[1] = 0.5 * (sa[0] + sa[1]) + 0.037
    slope[2] = 0.5 * (sa[1] + sa[2]) - 0.028
    slope[3] = sa[2] - 0.16 + 0.019 * wave
    const pulse = 0.67 + 0.19 * load + 0.066 * Math.sin(t * 3.13) + 0.043 * wave
    for (let i = 0; i < row; ++i) {
      const col = columns[i],
        { segment: j, along: d, span, x } = col
      // 关节两侧共用同一排绢面。弦向收束时，绢布落在平行排列的篾条之间。
      const length = j === 2 ? 72 : 71,
        h = d / length,
        r = 1 - h
      // 竹材受力弯曲，折轴处保留共同斜率。锁扣松开时恢复三节直篾。
      const from = slope[j] - sa[j],
        to = slope[j + 1] - sa[j]
      const deflect = length * bend * h * r * (r * from - h * to)
      const tangent = sa[j] + ((r - 2 * h) * r * from - (2 * r - h) * h * to)
      const folded =
        angle[j] +
        (j > 0 ? (angle[j - 1] - angle[j]) * 0.5 * smooth(1 - d / 5) : 0) +
        (j < 2 ? (angle[j + 1] - angle[j]) * 0.5 * smooth((d - 66) / 5) : 0)
      const a = mix(folded, Math.atan2(tangent, ca[j]), bend)
      const ny = Math.cos(a),
        nx = -s * Math.sin(a)
      col.normal.set(nx, ny, 0)
      const baseX = s * (ax[j] + ca[j] * d),
        baseY = ay[j] + sa[j] * d + deflect
      const end = Math.min(1, col.chord / 34)
      const flutter = Math.sin(t * 6.49 - x * 0.078 + s * 0.34) + 0.57 * Math.cos(t * 4.62 - x * 0.129)
      const liftEdge = (0.48 + span * 1.72) * flutter * billow
      const height = (0.115 * col.chord + col.pocket * (1.46 + 0.33 * flutter)) * pulse * billow
      const pleat = col.pocket * (1 - billow) * 1.24 * end
      const deflection = span * span * (2.46 + wave * 2.41) * billow
      for (let v = 0; v <= n; ++v) {
        const f = v / n
        const rise = bulge[v] * height + end * f * f * (liftEdge - 1.42 * billow) + pleat + deflection
        const z = spread * col.depth[v] + pleat * 0.34
        const q = col.points[v].set(baseX + nx * rise, baseY + ny * rise, z)
        q.toArray(live, (v * row + i) * 3)
      }
      for (const pin of col.dock) {
        const lo = Math.min(n - 1, Math.floor(pin.v))
        point.lerpVectors(col.points[lo], col.points[lo + 1], clamp(pin.v - lo))
        pin.point.copy(point).addScaledVector(col.normal, -pin.below)
      }
    }
    positions.needsUpdate = true
    normals()
    draw()
  }
  return { update, stay, strut, pitch, ribbon }
}
