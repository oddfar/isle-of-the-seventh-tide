import {
  Workshop,
  type Point,
  add,
  sub,
  mul,
  mix,
  norm,
  ring,
  pi,
  tau,
  gold,
  brass,
  iron,
  rim,
  cord,
  dark,
  timber,
  drift,
} from './workshop'
import { lantern, plankScars } from './fittings'
import { boatTide, ripples, type Ripple } from './swell'
import { bindHull, fittings } from './boatware'
import { pierwork, type Stake } from './pierwork'

const deckPlanks = [0xc69163, 0xcb9266, 0xba8765, 0xda9c6a, 0xc68a60, 0xc99371, 0xb58360]
const lightRope = 0xffd69a

function coil(b: Workshop, at: Point, yaw: number, scale = 1) {
  b.at(
    at,
    yaw,
    () => {
      const pts: Point[] = []
      for (let i = 0; i <= 63; i++) {
        const t = (i * tau) / 13
        const r = 0.044 + 0.00358 * i
        pts.push(ring(t, Math.sin(t * 3) * 0.003, r, r * 0.823))
      }
      pts.push([0.232, 0.008, -0.217], [0.35, -0.005, -0.094], [0.369, 0.006, -0.14])
      b.rope(pts, 0.0253, cord, 5)
      b.rope(
        [
          [0.015, 0, 0],
          [0.032, 0.066, 0.091],
          [-0.04, 0.055, 0.214],
          [-0.082, 0.011, 0.267],
        ],
        0.024,
        lightRope
      )
    },
    0,
    0,
    scale
  )
}

function piling(b: Workshop, x: number, z: number, height: number) {
  b.at([x, 0, z], b.rand(0, 1.77), () => {
    const r = b.rand(0.113, 0.143)
    b.lathe(
      [0, 0, 0],
      [
        [-2.67, r * 1.156],
        [-0.696, r * 1.09],
        [-0.583, r * 1.054],
        [height - 0.068, r],
        [height, r * 0.907],
      ],
      [0x553b36, 0x594a35, b.pick(timber), 0xdda778],
      8
    )
    b.lathe(
      [0, height, 0],
      [
        [0, r * 0.706],
        [0.005, r * 0.694],
      ],
      0xbc8662,
      8
    )
    for (let i = 0; i < 3; i++) {
      const a = i * 1.877 + 1.44
      const r1 = r * 0.876
      b.tri(
        ring(a + 0.22, height + 0.006, r1),
        ring(a + 0.289, height + 0.006, r1),
        ring(a, height + 0.006, r * 0.286),
        0x704638
      )
      const p = ring(a, -0.667 + b.rand(-0.02, 0.053), r)
      b.rod(p, add(p, ring(a, 0.019, 0.033)), 0.031, b.pick([0xbeb99a, 0x689688, 0x7d8c6b]), 5, 0.017)
    }
    b.detail(() => {
      for (let i = -1; i <= 1; i++)
        b.loop([0, height - 0.158 + 0.038 * i, 0], r + 0.011, 0.023, i ? cord : lightRope, 8, 4)
    })
    if (b.random() > 0.46) {
      b.rope(
        [
          [0.133, height - 0.157, 0],
          [0.187, height - 0.216, 0.048],
          [0.153, height - 0.346, 0.041],
        ],
        0.016,
        cord,
        4
      )
    }
    b.block(x, z, 2 * r, 2 * r, -2.579, height)
  })
}

function pierLadder(b: Workshop) {
  const x = -6.964,
    z = 1.297
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.237
    b.rope(
      [
        [u, -1.279, z],
        [u, 0.201, z],
        [u, 0.268, z - 0.049],
        [u, 0.293, z - 0.148],
        [u, 0.242, z - 0.259],
        [u, 0.022, z - 0.297],
      ],
      0.028,
      rim,
      6
    )
    b.box([u, 0.016, z - 0.296], [0.106, 0.036, 0.117], iron)
  }
  for (let i = 0; i < 5; i++) b.box([x, 0.091 - i * 0.278, z], [0.511, 0.054, 0.092], b.pick(drift))
}

export function pier() {
  const b = new Workshop('搁潮栈桥', 16627)
  for (const z of [-0.836, 0, 0.836]) {
    b.box([-5, -0.182, z], [10.008, 0.174, 0.167], b.pick(timber), 0, 0.64)
  }
  const count = 38
  const dx = 10 / count
  for (let i = 0; i < count; i++) {
    const x = -10 + (i + 0.5) * dx
    const width = dx - b.rand(0.011, 0.024)
    const length = 2.246 + b.rand(-0.044, 0.047)
    const y = b.rand(-0.009, 0.006)
    b.at([x, y, b.rand(-0.035, 0.03)], b.rand(-0.007, 0.008), () => {
      b.box([0, -0.06, 0], [width, 0.116, length], b.pick(deckPlanks), 0, 0.55)
      for (const side of [-1, 1]) {
        const z = side * b.rand(0.796, 0.857)
        const nx = b.rand(-0.06, 0.061)
        b.detail(() => {
          const q = (j: number): Point => add([nx, 0.003, z], ring((j * tau) / 5, 0, 0.017))
          for (let j = 1; j < 4; j++) b.tri(q(0), q(j), q(j + 1), iron, 0.667, 0.974, 1.121)
        })
        const start = length * 0.5 * side
        const score = b.rand(-0.08, 0.06)
        b.tri(
          [score, 0.001, start],
          [score + 0.024, 0.001, start],
          [score + 0.013, 0.001, start - side * b.rand(0.047, 0.279)],
          b.pick([0x643924, 0x895939, 0x946043])
        )
      }
      b.at([0, 0.0003, 0], 0, () => plankScars(b, [0, 0, 0], length, width, 5, true), -pi / 2)
    })
  }
  const xs = [-9.807, -7.917, -6.046, -4.176, -2.31, -0.43]
  const posts: Stake[] = []
  const waves: Ripple[] = []
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    b.box([x, -0.339, 0], [0.186, 0.134, 2.327], 0x6b493d)
    for (const sign of [-1, 1]) {
      const z = sign * 1.028
      const h = sign === -1 && i === 1 ? 0.769 : [0.457, 0.366, 0.481, 0.608, 0.587, 0.65][i] + b.rand(-0.046, 0.064)
      piling(b, x, z, h)
      posts.push({ x, z, h })
      if (i <= 3) {
        waves.push({
          path: Array.from({ length: 8 }, (_, j) => {
            const a = pi * (0.04 + j * 0.128)
            return [x + 0.271 * Math.cos(a), z + sign * (0.179 * Math.sin(a) - 0.019)] as const
          }),
          outward: [0, sign],
        })
      }
      if (i > 0 && (i + (sign + 1) * 0.5) % 2 === 0) {
        b.beam([xs[i - 1], -0.693, z], [x, -0.255, z], 0.096, 0.111, 0x674137)
      }
    }
  }
  for (let i = 3; i < 5; i++) {
    const p: Point = [xs[i], i === 3 ? 0.45 : 0.4, -1.028]
    const q: Point = [xs[i + 1], i === 3 ? 0.4 : 0.455, -1.028]
    b.arc(p, q, i === 3 ? 0.165 : 0.108, 0.025, cord)
    b.block((p[0] + q[0]) / 2, -1.028, 1.851, 0.071, 0.218, 0.44)
  }
  b.rod([-7.917, 0.769, -1.028], [-7.917, 0.831, -1.028], 0.126, iron, 8, 0.064)
  lantern(b, [-7.917, 1.026, -1.028], 0.843)
  b.detail(() => {
    pierLadder(b)
    coil(b, [-8.985, 0.032, 0.699], 2.06, 1.184)
  })
  // 旧锚链与绳头悬在海面上，末端随意垂落，避免小船开走后仍被系在原处。
  b.rope(
    [
      [-9.807, 0.27, 0.919],
      [-9.987, 0.173, 0.806],
      [-10.149, -0.112, 0.745],
      [-10.184, -0.366, 0.784],
      [-10.16, -0.675, 0.833],
    ],
    0.026,
    cord
  )
  // 松缆末端绕一圈止脱结，细小散股只在近岸出现。
  b.detail(() => {
    b.rope(
      [
        [-10.163, -0.571, 0.817],
        [-10.19, -0.608, 0.861],
        [-10.135, -0.631, 0.864],
        [-10.118, -0.588, 0.821],
        [-10.162, -0.602, 0.799],
        [-10.174, -0.638, 0.83],
      ],
      0.016,
      0xb68753,
      5
    )
    b.rod([-10.163, -0.629, 0.825], [-10.16, -0.661, 0.832], 0.029, 0x3c7581, 7)
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2
      b.rod(
        [-10.16, -0.662, 0.833],
        [-10.16 + 0.026 * Math.cos(a), -0.709 - 0.014 * Math.cos(a * 1.9), 0.84 + 0.019 * Math.sin(a)],
        0.009,
        cord,
        4,
        0.003,
        false
      )
    }
  })
  b.rope(
    [
      [-9.734, 0.283, -1.139],
      [-9.862, 0.215, -1.158],
      [-9.985, 0.096, -1.141],
      [-10.003, -0.176, -1.147],
      [-9.953, -0.468, -1.067],
    ],
    0.025,
    cord
  )
  ripples(b, waves, -0.76)
  return pierwork(b, posts)
}

/** 龙骨纵剖站，依次为 Z、半宽、船舷顶、吃水底。 */
export type Station = [number, number, number, number]

export const skiff: Station[] = [
  [-2.006, 0.028, 0.649, -0.028],
  [-1.766, 0.251, 0.551, -0.185],
  [-1.321, 0.531, 0.471, -0.332],
  [-0.791, 0.724, 0.419, -0.398],
  [-0.24, 0.799, 0.393, -0.437],
  [0.318, 0.804, 0.388, -0.436],
  [0.862, 0.747, 0.399, -0.391],
  [1.451, 0.607, 0.441, -0.308],
  [1.901, 0.435, 0.484, -0.252],
]

export function hullPoint([z, width, top, base]: Station, side: number, u: number, offset = 0): Point {
  const flare = 0.078 + 0.922 * Math.pow(Math.max(0, u), 0.5)
  return [side * (width * flare + offset), base + (top - base) * u, z]
}

export function interpolate(stations: Station[], z: number): Station {
  const j = stations.findIndex((k) => k[0] >= z)
  if (j === 0) return stations[0]
  if (j === -1) return stations[stations.length - 1]
  const a = stations[j - 1],
    c = stations[j]
  const t = (z - a[0]) / (c[0] - a[0])
  return [z, a[1] + t * (c[1] - a[1]), a[2] + t * (c[2] - a[2]), a[3] + t * (c[3] - a[3])]
}

/** 从艏柱到艉板逐块拼接，内衬、外壳与吃水线分色。破船个别区块留空。 */
export function hull(b: Workshop, stations: Station[], broken = false) {
  const plating = broken
    ? [0x392c34, 0x4c3738, 0x543a32, 0x63412d, 0x784e37, 0x6c4231, 0x26505b, 0x8c5633]
    : [0x3c2b33, 0x463239, 0x724335, 0x985230, 0xa96040, 0xb97348, 0x346878, 0xd99863]
  const n = plating.length
  const indices = [0, 0.11, 0.235, 0.426, 0.592, 0.741, 0.849, 0.935, 1]
  const gain = broken ? 1.921 : 1
  const first = stations[0],
    last = stations[stations.length - 1]
  for (const side of [-1, 1]) {
    for (let j = 0; j + 1 < stations.length; j++) {
      const a = stations[j],
        c = stations[j + 1]
      for (let i = 0; i < n; i++) {
        if (broken && side === 1 && j >= 4 && j <= 6 && i >= 2) continue
        if (broken && side === -1 && j < 3 && i > 5 + (j % 2)) continue
        const u = indices[i],
          v = indices[i + 1]
        const base = 0.011 * gain,
          top = 0.002 * gain
        b.quad(
          hullPoint(a, side, u, base),
          hullPoint(c, side, u, base),
          hullPoint(c, side, v, top),
          hullPoint(a, side, v, top),
          plating[i],
          b.rand(0.69, 0.817),
          b.rand(0.91, 1.117)
        )
        b.quad(
          hullPoint(a, side, u, base),
          hullPoint(c, side, u, base),
          hullPoint(c, side, u, -0.047 * gain),
          hullPoint(a, side, u, -0.047 * gain),
          dark,
          0.53,
          0.76
        )
        b.quad(
          hullPoint(c, side, u, -0.041 * gain),
          hullPoint(a, side, u, -0.041 * gain),
          hullPoint(a, side, v, -0.041 * gain),
          hullPoint(c, side, v, -0.041 * gain),
          broken ? b.pick(timber) : b.pick(drift),
          0.43 + (i / n) * 0.25,
          0.61 + (i / n) * 0.431
        )
      }
      if (!(broken && ((side === 1 && j >= 4 && j <= 6) || (side === -1 && j < 3)))) {
        const p = hullPoint(a, side, 1, -0.014)
        const q = hullPoint(c, side, 1, -0.014)
        const dir = mul(norm(sub(q, p)), 0.019 * gain)
        b.beam(sub(p, dir), add(q, dir), 0.065 * gain, 0.099 * gain, broken ? 0x936042 : 0xe7ad71)
        b.beam(
          hullPoint(a, side, 0.865, 0.012),
          hullPoint(c, side, 0.865, 0.012),
          0.016 * gain,
          0.019 * gain,
          broken ? 0xb18951 : gold
        )
      }
    }
    for (let i = 1; i + 1 < stations.length; i++) {
      const s = stations[i]
      if (broken && side === 1 && i > 4 && i < 7) continue
      const h = [0.07, 0.29, 0.618, 0.949]
      for (let j = 1; j < h.length; j++) {
        const p = hullPoint(s, side, h[j - 1], -0.053 * gain)
        const q = hullPoint(s, side, h[j], -0.053 * gain)
        b.beam(p, q, 0.059 * gain, 0.071 * gain, broken ? 0x553326 : 0x825239)
      }
    }
  }
  for (const end of [first, last]) {
    for (let i = 0; i < n; i++) {
      const u = indices[i],
        v = indices[i + 1]
      b.quad(
        hullPoint(end, -1, u),
        hullPoint(end, 1, u),
        hullPoint(end, 1, v),
        hullPoint(end, -1, v),
        plating[i],
        0.74,
        0.93
      )
    }
    b.box([0, end[2], end[0]], [end[1] * 2 + 0.061 * gain, 0.07 * gain, 0.106 * gain], broken ? 0x9b6946 : 0xd39860)
  }
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      c = stations[i]
    b.quad(hullPoint(a, -1, 0), hullPoint(a, 1, 0), hullPoint(c, 1, 0), hullPoint(c, -1, 0), 0x493237)
    b.beam([0, a[3], a[0]], [0, c[3], c[0]], 0.111 * gain, 0.069 * gain, dark)
  }
}

/** 大补丁顺船腹曲率成形，每块都留补油布、条钉和缝隙。 */
function patch(b: Workshop, side: number, center: number, w: number, h: number, shift: number) {
  const at = (u: number, v: number, extra = 0): Point => {
    const s = interpolate(skiff, center + u * w + v * 0.051)
    return hullPoint(s, side, 0.645 + v * h + u * shift, 0.032 + extra)
  }
  for (let i = 0; i < 3; i++) {
    const a = i / 3 - 0.5,
      c = (i + 1) / 3 - 0.5
    b.quad(at(a, -0.5), at(c, -0.5), at(c, 0.5), at(a, 0.5), 0x4b3834)
    b.quad(
      at(a * 0.91, -0.432, 0.008),
      at(c * 0.91, -0.432, 0.008),
      at(c * 0.91, 0.432, 0.008),
      at(a * 0.91, 0.432, 0.008),
      0xcc9960,
      0.74,
      0.99
    )
  }
  for (const u of [-0.364, 0, 0.364]) {
    for (const v of [-0.298, 0.298]) {
      b.rod(at(u, v, 0.008), at(u, v, 0.023), 0.018, iron, 5)
      // 从船外钉进来的补丁，里侧能看见钉尖和被顶开的木茬。
      b.rod(at(u, v, -0.063), at(u, v, -0.115), 0.012, iron, 5, 0.003)
      b.rod(at(u, v, -0.064), at(u, v, -0.087), 0.019, 0x51352b, 5, 0.014, false)
    }
  }
  b.rope(
    [at(-0.28, 0.033, 0.018), at(-0.121, -0.017, 0.018), at(-0.067, 0.137, 0.018), at(0.14, 0.158, 0.018)],
    0.008,
    0x593327,
    3
  )
}

export function oar(b: Workshop, a: Point, c: Point, scale = 1) {
  const p = (t: number) => mix(a, c, t)
  const tangent = norm(sub(c, a))
  const across: Point = [tangent[2] * 0.097 * scale, 0.04 * scale, -tangent[0] * 0.097 * scale]
  b.rod(a, p(0.77), 0.024 * scale, 0xd1975c, 7, 0.037 * scale)
  b.rod(p(0.071), p(0.12), 0.03 * scale, cord, 7)
  b.rod(p(0.412), p(0.498), 0.036 * scale, 0x386975, 7, 0.041 * scale)
  const color = 0xb7774a
  for (const side of [-1, 1]) {
    const u = add(p(0.802), mul(across, side * 0.879))
    const v = add(c, mul(across, side))
    const mid = add(c, [0, 0.023 * scale, 0])
    b.tri(p(0.723), u, p(0.832), color, 0.76, 1.046, 1.14)
    b.quad(u, v, mid, p(0.832), color, 1.046, 0.817)
  }
}

export function boat() {
  const b = new Workshop('补丁船', 151141)
  hull(b, skiff)
  b.beam([0, -0.208, -1.763], [0, 0.77, -2.059], 0.1, 0.092, 0x8e573d)
  b.rod([0, 0.643, -2.01], [0, 0.701, -2.032], 0.082, brass, 8)
  // 内底板从艏延伸到艉，摇摆时仍高于水平面，避免海面在船中穿出。
  const floor = (s: Station, pos: number): Point => {
    const u = (0.092 - s[3]) / (s[2] - s[3])
    return hullPoint(s, pos, u, -0.003)
  }
  for (let i = 1; i < skiff.length; i++) {
    const a = skiff[i - 1],
      c = skiff[i]
    for (let j = 0; j < 5; j++) {
      const l = j * 0.4 - 1,
        r = l + 0.4
      b.quad(
        floor(a, l),
        floor(a, r),
        floor(c, r),
        floor(c, l),
        [0x946241, 0x7d5039, 0xac734d, 0x84523a, 0x946241][j],
        0.807,
        0.898
      )
    }
  }
  for (const z of [-0.938, 0.061, 1.122]) {
    const w = interpolate(skiff, z)[1]
    const y = Math.abs(z) * 0.076 + 0.289
    b.box([0, y, z], [w * 1.649, 0.066, 0.233], b.pick(deckPlanks), 0.011)
    b.at([0, y + 0.035, z], 0, () => plankScars(b, [0, 0, 0], w * 1.639, 0.23, 4), -pi / 2)
    for (const sign of [-1, 1]) {
      b.box([sign * 0.773 * w, y - 0.063, z], [0.078, 0.069, 0.246], 0x7d4938)
      b.rod([sign * 0.761 * w, y + 0.031, z], [sign * 0.761 * w, y + 0.041, z], 0.017, iron, 5)
    }
  }
  b.tri([0, 0.619, -1.989], [0.481, 0.446, -1.39], [-0.481, 0.446, -1.39], 0xc18149)
  b.box([0, 0.406, 1.723], [0.814, 0.063, 0.313], 0xa16a45)
  for (const side of [-1, 1]) {
    patch(b, side, -0.53, 0.579, 0.348, 0.068)
    patch(b, side, 0.796, 0.403, 0.271, -0.036)
    b.rod([side * 0.79, 0.396, 0.207], [side * 0.789, 0.533, 0.207], 0.028, iron, 7)
    b.rod([side * 0.791, 0.512, 0.128], [side * 0.791, 0.513, 0.287], 0.031, brass, 7)
  }
  coil(b, [-0.111, 0.122, -0.392], -0.32, 1.013)
  const oarA: Point = [-0.496, 0.423, -1.212],
    oarB: Point = [0.396, 0.451, 1.487]
  oar(b, oarA, oarB)
  b.rope(
    [
      [0, 0.677, -2.018],
      [-0.112, 0.601, -1.84],
      [-0.003, 0.574, -1.743],
      [0.116, 0.602, -1.79],
      [0.113, 0.67, -1.934],
      [-0.093, 0.701, -2.073],
      [-0.145, 0.281, -2.113],
      [-0.276, -0.224, -2.065],
    ],
    0.018,
    cord
  )
  b.block(0, -1.386, 0.821, 1.066, -0.389, 0.635)
  b.block(0, 0.01, 1.576, 1.857, -0.478, 0.414)
  b.block(0, 1.412, 1.151, 0.983, -0.379, 0.447)
  fittings(b, oarA, oarB)
  const waves: Ripple[] = []
  for (const sign of [-1, 1]) {
    for (const [a, d] of [
      [-1.947, -0.701],
      [-0.687, 0.446],
      [0.627, 1.816],
    ]) {
      waves.push({
        path: Array.from({ length: 7 }, (_, j) => {
          const station = interpolate(skiff, a + ((d - a) * j) / 6)
          const [x, , z] = hullPoint(station, sign, -station[3] / (station[2] - station[3]), 0.038)
          return [x, z] as const
        }),
        outward: [sign, 0],
      })
    }
  }
  ripples(b, waves, 0)
  const result = bindHull(b.finish())
  boatTide(result)
  return result
}
