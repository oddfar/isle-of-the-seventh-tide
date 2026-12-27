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
  iron,
  cord,
  timber,
  drift,
} from './workshop'
import { barrel, crate, net, ivy, bottle } from './fittings'
import { bookPages } from './folio'
import { hull, hullPoint, type Station } from './marine'
import { baggage, clasp, crossedPaddles, stowedOar, crackedTimber, crossStitches } from './wreckage'

const hullStations: Station[] = [
  [-5.279, 0.051, 1.982, -0.371],
  [-4.33, 0.736, 1.767, -0.451],
  [-3.319, 1.305, 1.597, -0.656],
  [-2.149, 1.729, 1.437, -0.784],
  [-1.195, 1.922, 1.315, -0.869],
  [-0.314, 1.953, 1.266, -0.898],
  [0.536, 1.94, 1.317, -0.884],
  [1.315, 1.833, 1.384, -0.852],
  [2.351, 1.706, 1.573, -0.805],
  [3.379, 1.541, 1.775, -0.697],
  [4.223, 1.317, 1.967, -0.608],
  [5.017, 1.112, 2.223, -0.451],
]

function planks(b: Workshop) {
  // 破口的半根外板断成不等长的尖角，中央留出一条可走入的通道。
  for (const [j, direction] of [
    [4, 1],
    [7, -1],
  ]) {
    const s = hullStations[j]
    const edge = [0.426, 0.592, 0.741, 0.849, 0.935, 1]
    for (let i = 0; i + 1 < edge.length; i++) {
      const a = hullPoint(s, 1, edge[i]),
        c = hullPoint(s, 1, edge[i + 1])
      const end = add(mix(a, c, b.rand(0.237, 0.718)), [
        b.rand(-0.109, 0.064),
        b.rand(-0.031, 0.051),
        direction * b.rand(0.173, 0.432),
      ])
      const inside: Point = [-0.097, 0, 0]
      b.tri(a, c, end, b.pick([0x784c35, 0x784331, 0x9b6244]))
      b.tri(add(a, inside), add(c, inside), add(end, inside), 0x5e3a32)
      b.quad(c, end, add(end, inside), add(c, inside), 0xd1925b)
      b.quad(a, end, add(end, inside), add(a, inside), 0x5e342a)
    }
  }
  for (const [j, k, y] of [
    [0, 1, 0.182],
    [1, 2, 0.14],
    [2, 3, 0.082],
    [3, 4, 0.055],
    [7, 8, 0.063],
    [8, 9, 0.092],
    [9, 10, 0.129],
    [10, 11, 0.166],
  ]) {
    const a = hullStations[j],
      c = hullStations[k]
    const p = (t: number, x: number): Point => {
      const width = (a[1] + t * (c[1] - a[1])) * 0.669
      return [x * width, y + t * 0.027, a[0] + (c[0] - a[0]) * t]
    }
    for (let i = 0; i < 4; i++) {
      const t = i / 4
      b.quad(p(t, -1), p(t, 1), p(t + 0.236, 1), p(t + 0.236, -1), b.pick(timber), 0.663, 0.884)
    }
  }
  for (const j of [1, 3, 8, 10]) {
    const station = hullStations[j]
    b.beam(
      hullPoint(station, -1, 0.86, -0.065),
      hullPoint(station, 1, 0.86, -0.065),
      0.151,
      0.213,
      b.pick(timber),
      0.013
    )
    if (j === 8 || j === 10)
      b.box(
        [0, (station[2] + station[3]) / 2, station[0]],
        [0.204, (station[2] - station[3]) * 0.792, 0.157],
        0x5f3d2e
      )
  }
  for (const u of [-1, 1]) {
    b.beam([u * 0.025, -0.255, -4.974], [0, 2.38, -5.422], 0.182, 0.179, 0x744132)
    b.beam([u * 0.548, 0.806, 4.906], [u * 0.594, 2.387, 5.079], 0.153, 0.158, 0x684031)
  }
  b.beam([0, 0.018, 4.852], [0, 2.38, 5.275], 0.239, 0.21, 0x8c512e)
  b.box([0, 2.114, 5.089], [1.998, 0.112, 0.147], 0xae784d)
  // 沙地上的两组断木各有一头相叠，另一头陷进干沙，没有整段木头悬在舷边。
  b.at([-1.991, 0.045, -0.908], 0.114, () => b.box([0, 0, 0], [0.104, 0.094, 2.116], 0x774632))
  b.at([-2.206, 0.0942, -0.746], 0.278, () => crackedTimber(b, 0.117, 0.081, 2.413, 0x956346, false), -0.047)
  b.at([1.66, 0.059, 2.466], 0.383, () => crackedTimber(b, 0.319, 0.122, 2.137, b.pick(drift), false))
  b.at([2.197, 0.1397, 2.47], -0.204, () => crackedTimber(b, 0.22, 0.124, 1.822, b.pick(timber), true), -0.089)
  b.at([1.66, 0.004, 2.466], 0.383, () => b.contact([0, 0, 0], 0.326, 1.334, 0.521))
  b.at([2.197, 0.004, 2.47], -0.204, () => b.contact([0, 0, 0], 0.244, 1.027, 0.399))
  b.at([-2.103, 0.004, -0.806], 0.187, () => b.contact([0, 0, 0], 0.457, 1.432, 0.397))
}

function mast(b: Workshop) {
  const foot: Point = [-0.69, -0.357, -1.13]
  const top: Point = [-1.405, 6.332, -0.408]
  const p = (t: number) => mix(foot, top, t)
  const dir = norm(sub(top, foot))
  b.rod(foot, top, 0.203, 0x663e2f, 9, 0.136)
  for (let j = 0; j < 8; j++) {
    const a = add(top, ring((j * tau) / 8, 0, 0.124))
    const c = add(top, ring(((j + 1) * tau) / 8, 0, 0.129))
    b.tri(a, c, add(mix(a, c, 0.431), [-0.046, b.rand(0.129, 0.493), 0.027]), b.pick([0x644331, 0x9e6d49, 0xbb865d]))
  }
  for (const t of [0.241, 0.462, 0.718, 0.892]) {
    const r = 0.221 - 0.066 * t
    b.rod(p(t), add(p(t), mul(dir, 0.12)), r, iron, 9)
  }
  const left: Point = [-1.727, 5.176, -3.547]
  const right: Point = [-0.724, 4.541, 1.958]
  b.rod(left, right, 0.098, 0x8b5639, 9, 0.108)
  for (const t of [0.052, 0.248, 0.753, 0.967]) {
    const start = mix(left, right, t)
    b.rod(start, mix(left, right, t + 0.019), 0.114, cord, 8)
  }
  b.rope([p(0.952), mix(left, right, 0.051)], 0.021, cord)
  b.rope([p(0.961), mix(left, right, 0.96)], 0.021, cord)
  b.arc(p(0.915), [0, 2.248, -5.402], 0.307, 0.025, 0xc29d6a, 12)
  b.arc(p(0.924), [-0.611, 2.294, 5.018], 0.468, 0.029, 0xb99c72, 12)
  b.arc(right, [1.547, 1.788, 3.434], 0.356, 0.022, cord, 10)
  b.arc(left, [-1.703, 1.402, -2.104], 0.614, 0.019, 0xb18a5c)
  b.rope([right, [-0.63, 3.621, 1.845], [-0.829, 2.517, 1.719], [-0.621, 2.083, 1.827]], 0.018, cord, 4)
  b.moving(
    '破帆',
    () => sail(b, left, right),
    (t, src, dst) => {
      for (let j = 0; j < src.length; j += 3) {
        const z = src[j + 2]
        const f = Math.max(0, 4.77 - 0.111 * z - src[j + 1]) / 2.71
        const wind = Math.sin(t * 2.46 + z * 1.046) + 0.482 * Math.sin(t * 5.08 - z * 2.48 + 1.09 * f)
        dst[j] = src[j] - f * f * wind * 0.187
        dst[j + 1] = src[j + 1] + f * 0.034 * wind
      }
    }
  )
  for (let j = 0; j < 5; j++) {
    const p = mix(left, right, 0.091 + j * 0.191)
    b.rod(p, add(p, [0.149, -0.134, 0]), 0.021, cord)
  }
  b.at(p(0.867), 0.638, () => {
    b.quad([0, 0.223, 0], [0, -0.208, 0], [-0.539, -0.107, 0.109], [-0.536, 0.276, 0.11], 0x9c382b)
    b.tri([-0.536, 0.276, 0.11], [-0.539, -0.107, 0.109], [-1.301, 0.331, -0.192], 0xc44a2e)
    b.tri([-0.528, 0.049, 0.111], [-0.54, -0.111, 0.11], [-1.122, -0.069, -0.112], 0xa44638)
  })
}

function sail(b: Workshop, left: Point, right: Point) {
  // 旧帆自桁杆往下撕裂，少数布条被海风吹向同一侧。
  const torn = [
    0.824, 0.611, 0.659, 0.978, 0.882, 0.477, 0.76, 0.894, 0.646, 0.375, 0.686, 0.935, 0.85, 0.758, 0.683, 0.442,
    0.52, 0.74, 0.812,
  ]
  const span = torn.length - 1
  const cloth = (j: number, t: number) => {
    const q = j / span
    const u = mix(left, right, 0.062 + q * 0.897)
    return add(u, [
      0.074 + 0.523 * Math.sin(t * pi * 0.782) + 0.139 * Math.sin(q * 22.3 + t * 1.304) * t,
      -t * 2.829,
      t * Math.sin(q * 3.14 + 0.553) * 0.184,
    ])
  }
  for (let j = 0; j < span; j++) {
    const h = Math.min(torn[j], torn[j + 1])
    const c = b.pick([0xd8bc8e, 0xe9cea7, 0xe3c8a9, 0xcdb893])
    const ys = [0, 0.106, 0.146, 0.242, 0.384, 0.626, 0.751, 0.953]
    for (let i = 0; i + 1 < ys.length; i++) {
      const u = ys[i],
        v = Math.min(h, ys[i + 1])
      if (u >= v) break
      const sewn = (j === 3 || j === 4) && i === 3
      const panel: [Point, Point, Point, Point] = [cloth(j, u), cloth(j + 1, u), cloth(j + 1, v), cloth(j, v)]
      b.quad(...panel, i === 1 ? 0x489291 : sewn ? 0xa6664a : c, 0.82, 0.989)
      if (sewn) crossStitches(b, panel, j === 3)
    }
    b.tri(
      cloth(j, h),
      cloth(j + 1, h),
      cloth(torn[j] > h ? j : j + 1, Math.max(torn[j], torn[j + 1])),
      c,
      0.913,
      0.962,
      0.758
    )
  }
}

function logbook(b: Workshop) {
  b.at([-0.872, 0.006, 0.287], 0.136, () => {
    crate(b, [0, 0, 0], 0, 1.091)
    baggage(b)
    b.contact([0, 0.002, 0], 0.732, 0.663, 0.61)
    bottle(b, [-0.339, 0.724, -0.292], 1.097, 0x29716e)
  })
  b.at([-0.836, 0.742, 0.319], pi / 2 + 0.016, () => {
    b.contact([0, -0.009, 0], 0.462, 0.351, 0.471)
    b.box([0, 0, 0], [0.672, 0.028, 0.471], 0x623b36, 0.008)
    b.box([0, 0.006, 0.257], [0.026, 0.021, 0.196], 0xb83432)
    for (const sign of [-1, 1]) {
      b.at(
        [sign * 0.154, 0.038, 0],
        0,
        () => {
          b.box([0, -0.004, 0], [0.297, 0.035, 0.416], 0xcfa277, 0.005)
          b.box([0, 0.012, 0], [0.293, 0.012, 0.419], 0xf6e1ba)
        },
        0,
        -0.116 * sign
      )
    }
    bookPages(b, '日记')
    b.rope(
      [
        [-0.289, 0.051, 0.133],
        [-0.232, 0.057, 0.107],
        [-0.206, 0.061, 0.164],
        [-0.273, 0.056, 0.156],
        [-0.242, 0.057, 0.096],
        [-0.132, 0.074, 0.148],
        [-0.169, 0.062, 0.259],
        [-0.301, 0.017, 0.239],
        [-0.342, -0.123, 0.253],
      ],
      0.0043,
      gold,
      4
    )
    b.lathe(
      [-0.254, 0.054, 0.144],
      [
        [0, 0.043],
        [0.013, 0.044],
      ],
      gold,
      8
    )
    clasp(b)
  })
  // 从龙骨脱开的这块木料与其他碎片颜色不同，取走后箱顶日记仍留在原处。
  b.conditional('boardTaken', '可用的龙骨碎片', () => {
    b.at(
      [-0.806, 0.598, 0.98],
      pi / 2 - 0.058,
      () => {
        b.box([0, 0, 0], [0.298, 1.544, 0.107], 0xc88955, 0.022)
        b.box([-0.088, 0, 0.054], [0.052, 1.491, 0.008], 0x427580)
        for (const y of [-0.493, 0.622]) {
          b.rod([0.055, y, 0.052], [0.055, y, 0.081], 0.025, iron, 6)
        }
        b.box([0, 0.317, 0], [0.328, 0.085, 0.138], 0xc53e2b)
        b.tri([-0.14, 0.33, 0.071], [-0.107, 0.314, 0.073], [-0.23, -0.018, 0.118], 0xde4736)
      },
      -0.681
    )
  })
}

function cargo(b: Workshop) {
  crate(b, [-0.817, 0.068, 1.716], 0.177, 0.907)
  barrel(b, [-0.658, 0.175, 2.879], 0.948)
  barrel(b, [0.469, 0.122, 3.645], 1.129)
  crate(b, [-0.425, 0.132, 3.788], 0.168, 0.911)
  net(b, [-2.017, 1.331, 0.336], 2.853, 0.644, -pi / 2, 0.231)
  ivy(b, [-1.652, 1.862, 3.927], 1.698, 0.776, -1.609)
  ivy(b, [1.266, 2.08, 4.534], 1.092, 0.43, 1.229)
  stowedOar(b)
  crossedPaddles(b)
  logbook(b)
  // 旧舷梯抵住船尾，断裂的下段陷入沙层。
  for (const sign of [-1, 1]) {
    const x = sign * 0.344
    b.beam([x, -0.061, 1.342], [x, 1.436, 2.159], 0.119, 0.085, 0x765034)
  }
  for (const t of [0.224, 0.549, 0.799, 0.965]) {
    const y = -0.061 + 1.497 * t
    b.box([0, y, 1.342 + 0.817 * t], [0.802, 0.093, 0.144], b.pick(timber))
  }
}

function wreckBlocks(b: Workshop) {
  for (const [z, w, d, h] of [
    [-4.883, 0.823, 0.988, 2.411],
    [-4.119, 1.624, 0.769, 1.91],
    [-3.41, 2.316, 0.712, 1.683],
    [-2.751, 2.995, 0.796, 1.592],
    [-1.797, 3.592, 1.091, 1.401],
    [1.899, 3.483, 1.317, 1.504],
    [2.917, 3.192, 1.006, 1.782],
    [3.829, 2.847, 0.973, 2.023],
    [4.729, 2.324, 0.94, 2.316],
  ])
    b.block(0, z, w, d, -0.827, h)
  b.block(-1.513, 0, 0.716, 2.726, -0.663, 1.339)
  b.block(-0.871, 0.289, 0.938, 0.852, -0.131, 0.752, 0.136)
  b.block(-0.833, -0.937, 0.489, 0.537, 0.037, 3.083)
  b.block(-1.184, -0.657, 0.639, 0.639, 2.822, 6.38)
  b.block(-0.827, -0.652, 0.634, 5.005, 2.189, 4.977, 0.176)
}

export function wreck() {
  const b = new Workshop('折桅沉船', 771251)
  hull(b, hullStations, true)
  planks(b)
  mast(b)
  b.detail(() => cargo(b))
  wreckBlocks(b)
  return b.finish()
}
