import { Workshop, type Point, add, sub, mul, mix, norm, ring, pi, tau, gold, brass, iron, cord } from './workshop'
import { lantern } from './fittings'
import {
  type Aerie,
  deckY,
  planks,
  braces,
  honey,
  brown,
  pitch,
  ink,
  jade,
  aqua,
  steel,
  chalk,
  rose,
} from './aerie/shared'
import { brassScope } from './aerie/scope'
import { chartTable } from './aerie/guide'
import { windsock } from './aerie/sock'

export type { Aerie } from './aerie/shared'

const outer = 3.2,
  tail = 2.16,
  launch = 6.9,
  nose = 7.6,
  stripe = 1.28
const rOuter = 2.381,
  sector = pi / 18
const flat = rOuter * Math.cos(sector)
const seam = rOuter * Math.sin(sector)
const pointOnWall = (x: number) =>
  Math.max(tail, Math.min(flat, flat / Math.cos(2 * sector) - Math.abs(x) * Math.tan(2 * sector)) - 0.008)

/** 梁底斜撑咬在塔身两道抱箍上，整副三角架停在门楣上方，不落到地面。 */
function framing(b: Workshop) {
  for (const height of [7.481, 10.891]) {
    const radius = 2.271 - (height - 0.86) * 0.076
    b.lathe(
      [0, height - deckY, 0],
      [
        [-0.123, radius + 0.049],
        [-0.089, radius + 0.063],
        [0.09, radius + 0.051],
        [0.124, radius + 0.034],
      ],
      [steel, ink, brass],
      18,
      0,
      false
    )
  }
  for (const s of [-1, 1]) {
    const low: Point = [s * 1.044, 7.48 - deckY, 1.391]
    const shoulder: Point = [s * 1.116, 10.895 - deckY, 1.156]
    const lip: Point = [s * 2.489, -0.396, 6.419]
    const butt: Point = [s * 2.461, -0.386, 2.447]
    const toe = mix(low, lip, 0.494)
    b.beam(low, lip, 0.216, 0.239, braces[2])
    b.beam(shoulder, lip, 0.236, 0.227, braces[1])
    b.beam(shoulder, butt, 0.193, 0.196, braces[0])
    b.beam(butt, lip, 0.242, 0.216, brown)
    b.beam(butt, toe, 0.137, 0.159, steel)
    b.beam(toe, [s * 2.479, -0.322, 4.467], 0.152, 0.152, braces[0])
    b.beam(low, shoulder, 0.118, 0.145, ink)
    for (const p of [low, shoulder]) {
      const a = Math.atan2(p[0], p[2])
      b.at(p, a, () => {
        b.box([0, 0, 0.041], [0.511, 0.577, 0.224], ink, 0.032)
        b.box([0, 0, 0.148], [0.423, 0.461, 0.096], steel, 0.018)
        for (const x of [-0.146, 0.146])
          for (const y of [-0.172, 0.172]) b.rod([x, y, 0.176], [x, y, 0.241], 0.032, brass, 6)
      })
    }
    const axle = (p: Point, r: number) => {
      b.rod(add(p, [-r, 0, 0]), add(p, [r, 0, 0]), 0.071, ink, 7)
      b.rod(add(p, [(r - 0.012) * s, 0, 0]), add(p, [(r + 0.036) * s, 0, 0]), 0.046, brass, 6)
    }
    axle(butt, 0.188)
    axle(toe, 0.182)
    axle(lip, 0.194)
    b.detail(() => {
      const toward = norm(sub(lip, low))
      for (const f of [0.106, 0.443, 0.559, 0.931]) {
        const p = mix(low, lip, f)
        b.beam(add(p, mul(toward, -0.082)), add(p, mul(toward, 0.082)), 0.244, 0.256, ink)
        axle(p, 0.138)
      }
      const side = add(lip, [s * 0.131, 0, 0])
      b.tri(add(side, [0, 0.104, 0.131]), add(side, [0, -0.415, -0.482]), add(side, [0, 0.104, -0.481]), steel)
    })
    b.beam([s * 0.842, -0.268, 1.633], [s * 0.842, -0.268, 7.548], 0.224, 0.139, braces[0])
    b.beam([s * 0.835, -0.252, 7.486], [s * 1.357, -0.192, 6.694], 0.149, 0.128, braces[2])
    b.beam([s * 2.057, -0.147, 2.152], [s * 2.057, -0.147, 6.901], 0.129, 0.097, brown)
    b.beam([s * 3.094, -0.158, 2.139], [s * 3.094, -0.158, 6.901], 0.154, 0.114, pitch)
    b.box([s * 3.167, -0.121, 4.519], [0.067, 0.184, 4.703], jade)
    b.box([s * 3.199, -0.073, 4.519], [0.023, 0.022, 4.711], brass)
  }
  b.beam([-1.814, -2.453, 3.875], [1.814, -2.453, 3.875], 0.125, 0.134, brown)
  for (const s of [-1, 1]) {
    const join: Point = [s * 2.479, -0.401, 5.864]
    b.beam([-s * 1.737, -2.453, 3.875], join, 0.119, 0.067, steel)
    b.box(join, [0.274, 0.267, 0.218], ink, 0.014)
    b.rod(add(join, [s * 0.113, 0, 0]), add(join, [s * 0.163, 0, 0]), 0.043, brass, 6)
  }
  const cross: Point = [0, -1.608, 4.694]
  b.rod(add(cross, [0, 0.081, -0.079]), add(cross, [0, -0.078, 0.076]), 0.082, ink, 8)
  b.rod(add(cross, [0, -0.069, 0.068]), add(cross, [0, -0.105, 0.102]), 0.044, brass, 6)
  for (const z of [2.361, 3.357, 4.415, 5.529, 6.681]) {
    b.box([0, -0.222, z], [6.399, 0.216, 0.157], z === 6.681 ? ink : b.pick(braces))
    for (const x of [-3.21, 3.21]) b.box([x, -0.203, z], [0.077, 0.244, 0.193], steel)
  }
  b.box([0, -0.181, 7.476], [2.49, 0.18, 0.124], ink)
  for (const s of [-1, 1]) {
    b.box([s * 2.239, -0.128, 6.869], [1.927, 0.186, 0.078], jade)
    b.box([s * 2.238, -0.107, 6.917], [1.922, 0.042, 0.024], brass)
    b.box([s * 2.239, -0.132, 2.21], [1.929, 0.201, 0.102], brown)
    b.box([s * 1.246, -0.136, 7.235], [0.064, 0.162, 0.721], jade)
  }
}

/** 中央跳板顺风向铺设。后端的边缘按灯塔原有十八边形廊台切口。 */
function deck(b: Workshop) {
  // 木板下压着一层旧沥青毡，板缝不再透出海面高光。
  const liner = (r: number, a: number, d: number) =>
    b.quad([-r, -0.02, a], [-r, -0.02, d], [r, -0.02, d], [r, -0.02, a], pitch)
  liner(3.164, 2.342, 6.876)
  liner(1.256, 6.876, 7.558)
  const nail = (x: number, z: number, r = 0.014) => {
    const at = (j: number): Point => [x + Math.cos((j * tau) / 5) * r, 0.004, z + Math.sin((j * tau) / 5) * r]
    for (let i = 1; i < 4; i++) b.tri(at(0), at(i), at(i + 1), iron, 0.793, 0.942, 1.222)
  }
  const board = (x0: number, x1: number, z0: number, z1: number, tone: number) => {
    const a: Point = [x0, 0, z0],
      c: Point = [x1, 0, z1]
    const d: Point = [x1, 0, z0],
      e: Point = [x0, 0, z1]
    const down: Point = [0, -0.113, 0]
    b.quad(a, e, c, d, tone, 0.977, 1.031)
    b.quad(add(a, down), add(d, down), add(c, down), add(e, down), brown)
    const points = [a, e, c, d]
    for (let i = 0; i < 4; i++) {
      const p = points[i],
        q = points[(i + 1) % 4]
      b.quad(add(p, down), add(q, down), q, p, brown, 0.578, 0.901)
    }
  }
  for (const s of [-1, 1]) {
    const count = 21
    const width = (launch - tail) / count
    for (let i = 0; i < count; i++) {
      const z = tail + (i + 0.5) * width
      const x0 = s * (stripe + 0.007),
        x1 = s * (outer - b.rand(0, 0.026))
      board(Math.min(x0, x1), Math.max(x0, x1), z - width / 2 + 0.005, z + width / 2 - 0.004, b.pick(planks))
      b.detail(() => {
        for (const x of [1.357, 3.059]) nail(s * x, z + b.rand(-0.041, 0.044))
        const cuts: number[] = []
        for (let j = 0; j < 4; j++) {
          const start = b.rand(1.342, 2.353) * s
          const v = z + b.rand(-0.068, 0.068)
          const end = start + b.rand(0.146, 0.691) * s
          const tone = b.pick([0x966040, 0xdf9861, 0xa3633d])
          if (cuts.some((c) => Math.abs(v - c) < 0.018)) continue
          cuts.push(v)
          b.tri([start, 0.002, v], [end, 0.002, v + 0.009], [start + 0.109 * s, 0.002, v - 0.009], tone)
        }
      })
    }
  }
  const count = 9
  for (let i = 0; i < count; i++) {
    const left = i === 0 ? -stripe : (i / count - 0.5) * 2 * stripe + 0.004
    const right = i === count - 1 ? stripe : ((i + 1) / count - 0.5) * 2 * stripe - 0.004
    const tongue = b.pick([0xca8952, 0xd19357, 0xd0995e, 0xc4834e, 0xcb8853])
    const edge = [left, ...[-0.929, -seam, seam, 0.929].filter((x) => x > left && x < right), right]
    for (let j = 0; j + 1 < edge.length; j++) {
      const lo = edge[j],
        hi = edge[j + 1]
      const a: Point = [lo, 0, pointOnWall(lo)],
        c: Point = [hi, 0, pointOnWall(hi)]
      const end: Point = [lo, 0, nose],
        tip: Point = [hi, 0, nose]
      const q = (p: Point): Point => add(p, [0, -0.117, 0])
      b.quad(a, end, tip, c, tongue, 0.927, 1.044)
      b.quad(q(a), q(c), q(tip), q(end), brown)
      b.quad(q(a), q(c), c, a, braces[0])
      b.quad(q(tip), q(end), end, tip, honey, 0.663, 0.964)
      if (!j) b.quad(q(end), q(a), a, end, brown)
      if (j === edge.length - 2) b.quad(q(c), q(tip), tip, c, brown)
    }
    b.detail(() => {
      for (const z of [2.439, 3.348, 4.441, 5.528, 6.678, 7.496]) {
        for (const x of [left + 0.049, right - 0.047]) {
          const v = z + b.rand(-0.017, 0.017)
          if (Math.hypot(x, v - 5.22) > 0.68) nail(x, v)
        }
      }
      for (let j = 0; j < 13; j++) {
        const x = b.rand(left + 0.026, right - 0.026)
        const z = b.rand(2.435, 7.069)
        b.tri(
          [x, 0.002, z],
          [x + 0.013, 0.002, z + 0.051],
          [x - 0.004, 0.002, z + b.rand(0.167, 0.516)],
          b.pick([0x9e6239, 0xc67c4e, 0xe1ad6a])
        )
      }
    })
  }
  for (const sign of [-1, 1]) {
    b.box([sign * 1.237, 0.002, 4.869], [0.066, 0.007, 5.413], jade)
    b.box([sign * 1.182, 0.004, 4.869], [0.014, 0.005, 5.413], gold)
    for (const z of [2.367, 3.358, 4.408, 5.517, 6.682, 7.469]) nail(sign * 1.237, z, 0.019)
    // 跳板端部的燕羽向海上收拢，外侧两枚先出尖。
    for (let i = 0; i < 2; i++) {
      const x = 0.556 + i * 0.388
      const q = (u: number, v: number, h = 0.005): Point => [sign * (x + u), h, 6.795 + v + i * 0.081]
      b.quad(q(-0.111, 0.036), q(0.115, -0.033), q(0.072, 0.351), q(-0.106, 0.439), rose, 0.96, 0.874)
      b.tri(q(-0.106, 0.439), q(0.072, 0.351), q(-0.178, 0.655), rose)
      b.tri(q(-0.132, 0.456, 0.006), q(-0.027, 0.417, 0.006), q(-0.178, 0.655, 0.006), paperTone)
      b.tri(q(0.013, 0.151, 0.006), q(-0.037, 0.448, 0.006), q(-0.011, 0.396, 0.006), 0xd47d47)
    }
  }
  b.box([0, -0.037, 7.571], [2.561, 0.079, 0.062], brass)
  b.box([0, -0.126, 7.564], [2.553, 0.118, 0.067], jade)
  b.box([0, 0.006, 2.348], [1.332, 0.012, 0.116], brass)
  for (const x of [-0.571, 0, 0.571]) b.rod([x, 0.011, 2.349], [x, 0.015, 2.349], 0.019, ink, 6)
}

function deckSeal(b: Workshop) {
  b.at([0, 0, 5.22], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.004, 0.67],
        [0.002, 0.67],
        [0.003, 0.632],
        [0.004, 0.578],
        [0.004, 0.566],
        [0.004, 0.546],
      ],
      [brass, jade, ink, gold, aqua],
      32
    )
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      b.tri(
        ring(a - 0.022, 0.005, 0.654),
        ring(a + 0.022, 0.005, 0.654),
        ring(a, 0.005, i % 4 === 0 ? 0.572 : 0.612),
        i % 4 === 0 ? gold : brass
      )
    }
    // 黄铜镶嵌与甲板齐平。燕喙朝南，落脚时鞋底不会陷进徽记。
    for (const s of [-1, 1]) {
      b.tri([0, 0.006, 0.092], [0.21 * s, 0.006, 0.166], [0.48 * s, 0.006, 0.102], chalk)
      b.tri([0, 0.006, 0.092], [0.48 * s, 0.006, 0.102], [0.306 * s, 0.006, 0.033], chalk)
      b.tri([0, 0.006, 0.092], [0.306 * s, 0.006, 0.033], [0.174 * s, 0.006, -0.064], chalk)
      b.tri([0, 0.006, 0.092], [0.174 * s, 0.006, -0.064], [0.056 * s, 0.006, -0.072], paperTone)
      b.tri([0, 0.007, -0.078], [s * 0.164, 0.007, -0.289], [s * 0.052, 0.007, -0.009], gold)
      b.tri([s * 0.051, 0.008, 0.059], [0, 0.008, -0.118], [0, 0.008, 0.233], chalk)
    }
    b.tri([-0.024, 0.009, 0.206], [0.024, 0.009, 0.206], [0, 0.009, 0.324], gold)
  })
}
const paperTone = 0xf5c679

function post(b: Workshop, x: number, z: number, high: number) {
  b.lathe(
    [x, 0, z],
    [
      [-0.268, 0.079],
      [0.064, 0.081],
      [0.102, 0.087],
      [0.148, 0.074],
      [high - 0.181, 0.061],
      [high - 0.144, 0.078],
      [high - 0.051, 0.077],
      [high, 0.054],
    ],
    [pitch, ink, brass, brown, jade, jade, brass],
    8
  )
  b.detail(() => {
    for (const y of [high - 0.122, high - 0.087, 0.298, 0.331]) b.loop([x, y, z], 0.081, 0.017, cord, 8, 4)
    b.contact([x, 0.01, z], 0.179, 0.191, 0.442)
  })
}

function rails(b: Workshop) {
  for (const s of [-1, 1]) {
    const nodes: Point[] = [
      [s * 0.721, 0.916, 2.222],
      [s * 1.918, 0.844, 2.248],
      [s * 3.096, 0.876, 2.247],
      [s * 3.096, 0.866, 3.757],
      [s * 3.096, 0.861, 5.273],
      [s * 3.096, 0.849, 6.813],
      [s * 1.406, 0.834, 6.813],
    ]
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1],
        c = nodes[i]
      post(b, c[0], c[2], c[1] + 0.102)
      for (const [h, slack, r, col] of [
        [-0.016, 0.117, 0.026, cord],
        [-0.433, 0.09, 0.019, 0xc78e58],
      ]) {
        const off: Point = [0, h, 0]
        b.arc(add(a, off), add(c, off), slack, r, col, 9, 5)
      }
      b.beam([a[0], 0.069, a[2]], [c[0], 0.069, c[2]], 0.115, 0.067, jade)
    }
    for (const z of [2.774, 5.042]) {
      b.rod([3.152 * s, -0.135, z], [3.261 * s, -0.135, z], 0.062, steel, 7, 0.034)
    }
    // 小灯嵌入舷边，中央跳板从头到尾不设挡杆。
    b.lathe(
      [3.096 * s, 0.949, 6.813],
      [
        [0, 0.079],
        [0.024, 0.091],
        [0.093, 0.082],
        [0.132, 0.069],
      ],
      [ink, steel, brass],
      8
    )
    b.lit(() =>
      b.lathe(
        [3.096 * s, 1.003, 6.813],
        [
          [0, 0.093],
          [0.039, 0.094],
        ],
        0xffbe5b,
        8
      )
    )
  }
}

function tackle(b: Workshop) {
  // 旧锚索从栏下穿过，侧面有褪色救生圈和备用麻绳。
  b.at([-3.211, 0.457, 3.062], -pi / 2, () => {
    b.at(
      [0, 0, 0],
      0,
      () => {
        b.loop([0, 0, 0], 0.287, 0.073, rose, 20, 7)
        for (let i = 0; i < 4; i++) {
          const a = (i * pi) / 2
          b.rope([ring(a - 0.197, 0, 0.287), ring(a, 0, 0.287), ring(a + 0.197, 0, 0.287)], 0.076, chalk, 7)
        }
        b.loop([0, 0, 0], 0.388, 0.014, cord, 20, 4)
      },
      pi / 2
    )
  })
  b.rope(
    [
      [-3.224, 0.806, 3.056],
      [-3.155, 0.874, 3.039],
      [-3.067, 0.786, 3.024],
      [-3.053, 0.416, 3.023],
      [-3.111, 0.227, 3.052],
      [-3.173, 0.132, 3.049],
    ],
    0.015,
    cord,
    4
  )
  b.arc([-2.869, -0.21, 3.364], [-2.859, -0.224, 6.642], 0.722, 0.041, 0xc38f58, 10, 6)
  b.arc([2.897, -0.21, 2.489], [2.864, -0.213, 5.548], 0.51, 0.036, cord, 10, 6)
  b.detail(() => {
    const p: Point = [-2.499, 0.031, 3.084]
    const pts = Array.from({ length: 59 }, (_, i) =>
      add(p, ring((i * tau) / 12, 0.003 * Math.sin(1.7 * i), 0.061 + i * 0.0048, 0.052 + i * 0.0042))
    )
    pts.push([-2.794, 0.048, 3.152], [-2.877, 0.026, 3.262], [-2.966, 0.043, 3.158])
    b.rope(pts, 0.026, cord, 5)
    b.rod([-2.942, 0.07, 3.312], [-2.942, 0.194, 3.312], 0.033, iron, 6)
    b.rod([-2.942, 0.184, 3.213], [-2.942, 0.184, 3.422], 0.026, brass, 7)
    b.contact(add(p, [0, -0.021, 0]), 0.498, 0.391, 0.447)
  })
  b.rod([2.828, 0.317, 2.382], [2.828, 0.843, 2.382], 0.059, jade, 8)
  b.rod([2.828, 0.053, 2.382], [2.828, 0.344, 2.382], 0.088, brown, 8)
  lantern(b, [2.828, 0.979, 2.382], 0.63)
}

/** 始终留在塔上。交互、升降、通行边界和纸鸢起飞由场景负责。 */
export function createAerie(): Aerie {
  const b = new Workshop('归鸟岬·海鸟观测台', 64318)
  b.at([0, deckY, 0], 0, () => {
    framing(b)
    deck(b)
    deckSeal(b)
    rails(b)
    tackle(b)
    chartTable(b)
  })
  const scope = brassScope(b)
  const silk = windsock(b)
  const model = b.finish(34)
  function update(time: number, night: number) {
    model.update?.(time, night)
    scope()
    silk(time)
  }
  update(0, 0)
  return { root: model.root, update }
}
