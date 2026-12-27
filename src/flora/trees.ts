import {
  Garden,
  type Joint,
  type Rng,
  type Tint,
  type V,
  gain,
  mix,
  offset,
  random,
  rgb,
  ring,
  tau,
  v,
} from './model'

export type TreeKind = 'oak' | 'pine' | 'palm' | 'dead'
const joint = (p: V, r: number): Joint => [p.x, p.y, p.z, r]

/** 深青→叶绿→透阳的黄绿。以树冠的整体高度控制明暗，而非随机涂色。 */
function leafTone(t: number) {
  const x = Math.max(0, Math.min(1, t))
  const low = rgb(0x07503d),
    mid = rgb(0x539d31),
    top = rgb(0xc9e540)
  return x < 0.53 ? mix(low, mid, x / 0.53) : mix(mid, top, (x - 0.53) / 0.47)
}

function roots(g: Garden, rnd: Rng, n: number, size: number, bark: Tint) {
  for (let i = 0; i < n; ++i) {
    const a = (i * tau) / n + rnd() * 0.43
    const base = ring(a, size * 0.34, size * 1.4)
    const knee = ring(a + 0.14, size * 1.35, 0.085)
    const tip = ring(a - 0.21, size * (2.1 + rnd() * 1.14), -0.084)
    g.bough([joint(base, size * 0.56), joint(knee, size * 0.42), joint(tip, 0.014)], bark, 4, rnd, 0.13)
  }
}

/** 海橡，树冠不对称，低垂的几枝长在迎风面。 */
function oak(g: Garden, rnd: Rng, variant: number, low: boolean) {
  const bark = rgb(variant === 1 ? 0x7d5741 : 0x674139)
  const lean = 0.26 + 0.4 * rnd()
  const trunk = v(lean * 0.25, 1.87 + rnd() * 0.37, 0.073)
  const crown = v(lean, 3.53, -0.29)
  g.bough(
    [
      [0, -0.49, 0, 0.36],
      [0, 0.23, 0, 0.29],
      [-0.079, 1.19, 0.05, 0.23],
      joint(trunk, 0.225),
      [lean * 0.81, 2.63, -0.19, 0.16],
      joint(crown, 0.084),
      [lean * 1.42, 4.31, -0.17, 0.048],
    ],
    bark,
    low ? 5 : 7,
    rnd
  )
  if (!low) roots(g, rnd, 5, 0.27, bark)
  const n = low ? 5 : variant === 1 ? 7 : 6
  for (let i = 0; i < n; ++i) {
    const t = i / n
    const a = 2.4 * i + 0.51 * rnd()
    const base = trunk.clone().lerp(crown, t * 0.82)
    const length = 1.81 - t * 0.92 + 0.46 * rnd()
    const bend = offset(base, a + 0.27, length * 0.4, 0.65)
    const end = offset(base, a, length, 0.94 + rnd() * 0.29)
    const off = offset(bend, a - 0.21, length * 0.32, 0.09)
    g.bundle(
      bend
        .clone()
        .lerp(end, 0.58)
        .add(v(0, 0.38, 0)),
      1.62
    )
    g.bough(
      [joint(base, 0.145 - t * 0.059), joint(bend, 0.103), joint(off, 0.071), joint(end, 0.036)],
      bark,
      low ? 3 : 5,
      rnd,
      0.1,
      0.014
    )
    const split = offset(bend, a + 1.04, 0.85, 0.85)
    if (!low) g.bough([joint(bend, 0.071), joint(split, 0.02)], bark, 4, rnd, 0.12, 0.017)
    const r = (low ? 1.05 : 0.84) + 0.5 * rnd()
    const cluster = offset(end, a, -0.28, 0.29)
    const t0 = (cluster.y - 2.4) / 3.25
    const light = leafTone(t0 + 0.31)
    g.crown(cluster, [r * 1.16, r * 0.85, r], leafTone(t0 - 0.54), light, rnd, 0.075)
    g.crown(offset(split, a, -0.19, 0.41), [0.94, 0.87, 0.96], leafTone(t0 - 0.31), leafTone(t0 + 0.24), rnd, 0.078)
    if (low) continue
    for (let j = 0; j < 3; ++j) {
      const ang = a + 1.01 * (j - 1)
      const dh = (rnd() - 0.4) * r * 0.94
      const extra = offset(cluster, ang, r * 0.83, dh)
      const u = 0.33 + rnd() * 0.34
      const shade = leafTone(t0 - 0.4 + dh * 0.51)
      const tint = leafTone(t0 + 0.21 + dh * 0.42)
      g.crown(extra, [u * 1.17, u * 0.82, u], shade, tint, rnd, 0.083, 0.21)
      for (let k = 0; k < 2; ++k) {
        const a2 = ang + (k === 0 ? 0.51 : -0.38)
        const pos = offset(extra, a2, u * 0.78, u * 0.05)
        g.leaf(pos, offset(pos, a2, 0.24, rnd() * 0.31), ring(a2 + 1.57, 0.117), 0.081, shade, tint, 0.081, 0.122)
      }
    }
  }
  g.bundle()
  g.crown(offset(crown, 0.13, 0.11, 0.89), [1.32, 1.21, 1.28], leafTone(0.39), leafTone(1), rnd, 0.09)
}

/** 松针以层层扇状的枝叶面体现，不用堆叠的圆锥。 */
function pine(g: Garden, rnd: Rng, variant: number, low: boolean) {
  const bark = rgb(0x795044)
  const tint = variant ? rgb(0xa4cd48) : rgb(0x79c77a)
  const lean = 0.53 + rnd() * 0.71
  const at = (t: number) => v(t * t * lean, t * 6.28, Math.sin(t * 4.39) * 0.15)
  g.bough(
    [
      joint(at(-0.071), 0.28),
      joint(at(0.14), 0.21),
      joint(at(0.45), 0.157),
      joint(at(0.71), 0.098),
      joint(at(1), 0.028),
    ],
    bark,
    low ? 4 : 7,
    rnd
  )
  if (!low) roots(g, rnd, 4, 0.239, bark)
  const rows = low ? 6 : 7
  for (let row = 0; row < rows; ++row) {
    const t = row / rows
    const anchor = at(0.247 + t * 0.751)
    const length = 1.61 - t * 1.34
    const dark = mix(rgb(0x043f39), rgb(0x247242), t)
    const light = mix(rgb(0x207347), tint, Math.pow(t + 0.105, 1.42))
    const n = low ? 5 : row > 4 ? 5 : 6
    for (let i = 0; i < n; ++i) {
      const a = (i * tau) / n + row * 2.42 + rnd() * 0.47
      const start = anchor.clone().add(v(0, (rnd() - 0.5) * 0.34, 0))
      const r = length * (0.78 + 0.37 * rnd() + 0.14 * Math.cos(a))
      const tip = offset(start, a, r, -0.079 + t * 0.49 + (rnd() - 0.5) * 0.33)
      const pit = start.clone().lerp(tip, 0.57)
      g.bundle(pit.clone().add(v(0, 0.31, 0)), Math.max(0.54, r * 0.72))
      if (!low && row < 3) {
        const jointEnd = pit.clone().add(v(0, 0.083, 0))
        g.bough([joint(start, 0.042), joint(jointEnd, 0.014)], bark, 3, rnd)
      }
      const top = offset(pit, a, -r * 0.19, 0.56 + rnd() * 0.29)
      const west = offset(pit, a + 1.57, r * 0.54, 0.039)
      const east = offset(pit, a - 1.57, r * 0.51, 0.117)
      const peak = offset(start, a, 0.095, 0.92)
      const c = gain(light, 0.8 + rnd() * 0.38)
      const f = gain(c, 0.55)
      g.tri(west, tip, top, [f, c, c], [0.05, 0.083, 0.05], 0.09)
      g.tri(east, tip, top, [f, c, light], [0.05, 0.083, 0.05], 0.09)
      g.tri(west, top, peak, [f, c, light], 0.043, 0.16)
      g.tri(east, top, peak, [f, c, light], 0.047, 0.16)
      g.tri(start, west, tip, [dark, dark, f], [0, 0.045, 0.083], 0.01)
      g.tri(start, east, tip, [dark, dark, f], [0, 0.045, 0.083], 0.01)
      g.tri(start, peak, west, [dark, c, f], 0.037, 0.01)
      g.tri(start, peak, east, [dark, c, f], 0.037, 0.01)
      if (low) continue
      for (const sign of [-1, 1]) {
        const side = sign < 0 ? west : east
        const apex = offset(side, a + 0.23 * sign, r * 0.238, -0.16 - 0.061 * rnd())
        const spine = offset(side, a, -r * 0.055, 0.23)
        g.tri(pit, apex, spine, [dark, light, c], [0.03, 0.094, 0.06], 0.13)
        g.tri(side, apex, spine, [f, c, light], [0.05, 0.094, 0.06], 0.12)
        g.tri(pit, spine, top, [dark, c, c], 0.048, 0.12)
        g.tri(spine, side, top, [light, f, c], 0.054, 0.09)
      }
    }
  }
  const center = at(0.9)
  g.bundle(center, 0.74)
  for (let i = 0; i < 7; ++i) {
    const a = (i * tau) / 7
    g.tri(
      offset(center, a, 0.39, 0.05),
      offset(center, a + tau / 7, 0.39, 0.05),
      at(1.05),
      [rgb(0x528839), rgb(0x679532), tint],
      [0.061, 0.061, 0.153],
      0.06
    )
  }
}

/** 棕榈叶脊两侧有独立垂下的小叶，树梢在同一股风里逐层摆动。 */
function palm(g: Garden, rnd: Rng, variant: number, low: boolean) {
  const bend = 0.83 + variant * 0.41
  const bark = rgb(0x996547)
  // 人物高度内保留较直的干身，从两米处逐渐向海面探出，使腰部碰撞圆柱也能护住头发。
  const at = (t: number) =>
    v(
      (1 - Math.cos(t * Math.PI * 0.75)) * bend * 0.66 * (0.54 + 0.46 * t * t),
      t * 4.52,
      Math.sin(t * Math.PI * 1.36) * 0.135 * (0.11 + 0.89 * t)
    )
  const chain: Joint[] = [joint(at(-0.068), 0.29)]
  const segments = low ? 6 : 11
  for (let i = 0; i <= segments; ++i) {
    const t = i / segments,
      r = 0.18 + (1 - t) ** 4 * 0.073 + t ** 6 * 0.079
    chain.push(joint(at(t), r))
    if (!low && i < segments) chain.push(joint(at(t + 0.028), r * 1.1))
  }
  g.bough(
    chain,
    bark,
    low ? 5 : 7,
    rnd,
    0.065,
    0,
    low
      ? undefined
      : (a, b, c, d, tint, k) => {
          if (k % 2 !== 0 || k < 2) return
          const ax = a.clone().lerp(d, 0.31),
            bx = b.clone().lerp(c, 0.31)
          const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(0.005)
          g.strip(
            a.clone().add(normal),
            b.clone().add(normal),
            bx.add(normal),
            ax.add(normal),
            gain(tint, 0.52),
            gain(tint, 0.81)
          )
        }
  )
  const center = at(1)
  for (let k = 0; k < (low ? 3 : 5); ++k) {
    const nut = offset(center, k * 2.4, 0.242, -0.23 + rnd() * 0.18)
    g.crown(nut, [0.157, 0.207, 0.157], rgb(0x704126), rgb(0xf1ad3b), rnd, 0, 0.069)
  }
  const count = low ? 9 : 13
  for (let i = 0; i < count; ++i) {
    const a = i * 2.4 + 0.23 * rnd()
    const h = (i / (count - 1)) ** 1.71
    const r = 2.48 - h * 1.41 + 0.25 * rnd()
    const y = -1.05 + h * 2.34 + rnd() * 0.32
    const span = 0.46 - 0.23 * h
    const dark = mix(rgb(0x17603b), rgb(0x558630), h)
    const light = mix(rgb(0x6bb92e), rgb(0xd0e339), h)
    const blade = (t: number) =>
      offset(center, a + t * 0.23, r * t, y * t * t + Math.sin(t * Math.PI) * (0.83 + 0.18 * h))
    g.bundle(blade(0.54), 1.37)
    const side = ring(a + 1.57)
    const parts = low ? 4 : 7
    for (let j = 0; j < parts; ++j) {
      const start = j / parts,
        end = (j + 1) / parts
      const p = blade(start),
        q = blade(end)
      const color = mix(dark, light, Math.sin(end * 2.21) * 0.82)
      const inset = gain(color, 0.72)
      for (const sign of [-1, 1]) {
        const half = span * (0.43 + 0.62 * Math.sin(start * Math.PI))
        const s0 = p.clone().addScaledVector(side, half * 0.45 * sign)
        const s1 = q.clone().addScaledVector(side, half * 0.49 * sign)
        s0.y -= 0.073
        s1.y -= 0.097
        const tail = offset(q, a, 0.11, -0.31 * (1 - h) - rnd() * 0.14).addScaledVector(side, sign * half)
        if (low) {
          g.tri(p, s0, q, [color, inset, light], [start * 0.19, start * 0.19, end * 0.19], 0.17)
          g.tri(q, s0, tail, [light, inset, color], [end * 0.19, start * 0.19, end * 0.22], 0.17)
          continue
        }
        g.tri(p, s0, q, [color, inset, light], [start * 0.19, start * 0.19, end * 0.19], 0.17)
        g.tri(q, s0, s1, [light, inset, color], [end * 0.19, start * 0.19, end * 0.19], 0.17)
        g.tri(s0, s1, tail, [inset, color, gain(light, 0.75)], [start * 0.19, end * 0.19, end * 0.23], 0.28)
      }
    }
  }
}

/** 枯木只留折枝和几朵层孔菌，剪影以不规则的手指状为主。 */
function dead(g: Garden, rnd: Rng, variant: number, low: boolean) {
  const bark = rgb(variant ? 0x685553 : 0x78605a)
  if (!low) roots(g, rnd, 6, 0.258, bark)
  const trunk: Joint[] = [
    [0, -0.51, 0, 0.36],
    [0, 0.19, 0, 0.268],
    [0.12, 1.15, 0, 0.22],
    [-0.04, 1.85, -0.15, 0.184],
    [0.28, 2.46, -0.1, 0.164],
    [0.38, 3.18, 0.07, 0.115],
    [0.78, 3.93, 0.09, 0.08],
    [0.68, 4.41, 0.07, 0.039],
    [0.79, 4.91, -0.21, 0.009],
  ]
  g.bough(trunk, bark, low ? 5 : 7, rnd, 0.17)
  const n = low ? 7 : 9
  for (let i = 0; i < n; ++i) {
    const t = i / n
    const idx = 2 + Math.floor(t * 6)
    const k = trunk[idx]
    const p = v(k[0], k[1], k[2])
    const a = i * 2.399 + rnd() * 0.48
    const length = 1.76 - t * 1.09
    const elbow = offset(p, a + 0.31, length * 0.43, rnd() * 0.77)
    const wrist = offset(elbow, a - 0.32, length * 0.41, -0.08 + rnd() * 0.41)
    const tip = offset(wrist, a, length * 0.18, 0.33 + rnd() * 0.71)
    const split = offset(tip, a + 0.32, 0.33, 0.23)
    const hand = offset(wrist, a + 0.53, 0.35, 0.071)
    const loop = offset(elbow, a + 0.85, 0.41, 0.67)
    g.bundle(elbow.clone().lerp(wrist, 0.46), length * 0.61 + 0.51)
    const thickness = 1 - t * 0.67
    g.bough(
      [
        joint(p, 0.12 * thickness),
        joint(elbow, 0.091 * thickness),
        joint(wrist, 0.067 * thickness),
        joint(tip, 0.031 * thickness),
        joint(split, 0.006),
      ],
      bark,
      low ? 3 : 5,
      rnd
    )
    if (low) continue
    g.bough(
      [
        joint(wrist, 0.049 * thickness),
        joint(hand, 0.027 * thickness),
        joint(offset(hand, a - 0.15, 0.17, 0.31), 0.006),
      ],
      bark,
      4,
      rnd
    )
    g.bough(
      [
        joint(elbow, 0.052 * thickness),
        joint(loop, 0.027 * thickness),
        joint(offset(loop, a - 0.41, 0.19, 0.32), 0.009),
      ],
      bark,
      4,
      rnd
    )
  }
  if (low) return
  g.bundle()
  for (let i = 0; i < 6; ++i) {
    const a = 0.2 * i
    g.crown(
      offset(v(0.05, 0.21 + i * 0.12, 0), a, 0.23, 0),
      [0.14, 0.039, 0.123],
      rgb(0xa64120),
      rgb(0xffc64f),
      rnd,
      0,
      0.11,
      0.13
    )
  }
}

export function tree(kind: TreeKind, variant: number, low: boolean) {
  const g = new Garden()
  const rnd = random(13025 + variant * 752)
  const make = { oak, pine, palm, dead }[kind]
  make(g, rnd, variant, low)
  return g.geometry()
}
