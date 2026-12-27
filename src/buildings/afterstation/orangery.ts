import * as T from 'three'
import { type Workshop, type Point, add, pi, tau, ring } from '../workshop'
import { shell, flowerPot, ivy, leaf, bottle } from '../fittings'
import { type Lamp } from '../lamplight'
import { PrintAtlas, paint, script, tide } from '../printing'
import { brass, gold, dark, deep, teal, cream, parchment, timber, red, enamel } from '../rail/shared'
import { walnut, maple, alabaster, bouquet, teacup, pendant, leatherBook } from './shared'
import { fascia } from './depot'

const cx = 7.48,
  cz = 10.732,
  hx = 3.547,
  hz = 2.312
const eave = 3.116,
  rise = 1.758
const petal = [0xfaaf51, 0xef6643, 0xffdb79, 0xfff0cc, 0xf08664]
const greens = [0x637b34, 0x6b972f, 0x799439, 0x537646, 0x759d4c, 0x8db642]

/** 弧拱温室的玻璃实为一张连续曲面，竖向压条单独塑形。 */
function skylight(b: Workshop, low: boolean) {
  const pos: number[] = [],
    colors: number[] = []
  const vertex = (p: Point, opacity: number) => {
    pos.push(...p)
    colors.push(0.527, 0.878, 0.823, opacity)
  }
  const face = (a: Point, c: Point, d: Point, e: Point, alpha: number) => {
    vertex(a, alpha * 0.5)
    vertex(c, alpha)
    vertex(d, alpha * 0.94)
    vertex(a, alpha * 0.5)
    vertex(d, alpha * 0.94)
    vertex(e, alpha * 0.63)
  }
  const n = 14
  const p = (u: number, v: number): Point => [
    cx + hx * Math.sin((pi * u) / 2),
    eave + rise * Math.cos((pi * u) / 2),
    cz + hz * v,
  ]
  for (let i = 0; i < n; i++) {
    const u = (i * 2) / n - 1,
      r = ((i + 1) * 2) / n - 1
    face(p(u, -1), p(r, -1), p(r, 1), p(u, 1), i % 2 ? 0.204 : 0.18)
    b.rod(p(u, -1), p(u, 1), i % 2 ? 0.031 : 0.043, i % 2 ? teal : deep, 5)
    if (i === n - 1) b.rod(p(1, -1), p(1, 1), 0.044, teal, 5)
    for (const s of [-1, 1]) {
      const l = p(u, s),
        h = p(r, s)
      const lowL: Point = [l[0], eave, l[2]]
      const lowR: Point = [h[0], eave, h[2]]
      // 两端在檐口收成三角形，去掉高为零的另一半。
      if (i === 0) {
        vertex(lowL, 0.106)
        vertex(h, 0.212 * 0.94)
        vertex(lowR, 0.212 * 0.63)
      } else if (i === n - 1) {
        vertex(lowL, 0.106)
        vertex(l, 0.212)
        vertex(h, 0.212 * 0.94)
      } else face(lowL, l, h, lowR, 0.212)
      if (i > 0) b.rod(lowL, l, 0.026, teal, 5, 0.026, false)
    }
  }
  for (const s of [-1, 1]) {
    const x = cx + s * hx
    face([x, 0.741, cz - hz], [x, eave, cz - hz], [x, eave, cz + hz], [x, 0.741, cz + hz], 0.154)
    const v = cx + s * 2.206
    for (const q of [-1, 1]) {
      const z = cz + q * hz
      b.beam([v, eave, z], [cx, eave + 1.062, z], 0.085, 0.102, teal)
    }
  }
  face(
    [cx - hx, 0.743, cz + hz],
    [cx - hx, eave, cz + hz],
    [cx + hx, eave, cz + hz],
    [cx + hx, 0.743, cz + hz],
    0.175
  )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const glass = new T.Mesh(g, mat)
  glass.name = '花房茶铺·弧窗'
  b.root.add(glass)
  b.animate((_t, night) => (mat.opacity = 0.91 - 0.551 * night))
  for (let i = 0; i <= 6; i++) {
    const v = i / 3 - 1
    const points = Array.from({ length: n + 1 }, (_, j) => p((j * 2) / n - 1, v))
    b.rope(points, i % 3 ? 0.041 : 0.076, i % 3 ? teal : deep, low ? 4 : 6)
    if (!low && (i === 0 || i === 6)) {
      b.rope(
        points.map((q) => add(q, [0, 0.047, i === 0 ? -0.044 : 0.044])),
        0.027,
        brass,
        5
      )
    }
  }
  for (const s of [-1, 1]) {
    const z = cz + s * hz
    b.box([cx, eave, z], [hx * 2 + 0.166, 0.123, 0.136], deep)
    b.box([cx, eave - 0.07, z], [hx * 2 + 0.211, 0.033, 0.137], brass)
    const x = cx + s * hx
    b.box([x, eave, cz], [0.156, 0.128, hz * 2 + 0.161], deep)
    for (const y of [0.13, 0.781, 2.426]) b.box([x, y, cz], [0.108, 0.076, hz * 2], teal)
    b.box([x, 0.411, cz], [0.098, 0.803, hz * 2 - 0.014], 0x769886)
    for (let i = 0; i < 7; i++) {
      const v = cz + ((i - 3) * hz) / 3
      b.rod([x, -0.043, v], [x, eave, v], i % 3 ? 0.026 : 0.074, deep, 6)
      b.rod([x, 0.672, v], [x, 0.847, v], i % 3 ? 0.031 : 0.083, brass, 6)
    }
    b.block(x, cz, 0.148, hz * 2 + 0.217, -0.163, eave + 0.134)
    b.block(cx + 2.826 * s, cz, 1.523, 4.804, 3.027, 4.56)
  }
  b.block(cx, cz, 4.172, 4.786, 3.97, 4.996)
  for (const y of [0.137, 0.814, 2.413]) b.box([cx, y, cz + hz], [hx * 2, 0.076, 0.114], teal)
  for (let i = 0; i < 13; i++) b.box([cx + ((i - 6) * hx) / 6, 1.568, cz + hz], [0.038, 3.179, 0.053], deep)
  b.box([cx, 0.416, cz + hz], [hx * 2 - 0.016, 0.814, 0.089], 0x739384)
  b.block(cx, cz + hz, hx * 2, 0.149, -0.338, eave + 0.133)
  for (let i = 0; i < 21; i++) {
    const x = cx + (i - 10) * 0.341
    b.box([x, -0.024, cz], [0.333, 0.071, 4.786], b.pick(timber))
  }
  b.box([cx, 0.012, cz - hz - 0.091], [7.251, 0.044, 0.091], brass)
  b.box([cx, 0.01, cz + hz + 0.038], [7.191, 0.062, 0.141], maple)
}

function orchid(b: Workshop, p: Point, scale: number, n: number) {
  b.at(
    p,
    b.rand(0, tau),
    () => {
      const origin: Point = [0, 0, 0]
      b.lathe(
        origin,
        [
          [0, 0.163],
          [0.037, 0.181],
          [0.264, 0.219],
          [0.299, 0.245],
          [0.339, 0.229],
          [0.336, 0.193],
        ],
        [0x653625, 0xa85533, 0xbd6337, 0xcb7040, 0x683728],
        9
      )
      b.rod([0, 0.323, 0], [0, 0.334, 0], 0.193, walnut, 8)
      for (let i = 0; i < n; i++) {
        const a = i * 2.443
        const top = ring(a, b.rand(0.457, 0.807), b.rand(0.204, 0.415))
        const q = ring(a, 0.326, b.rand(0.013, 0.113))
        leaf(b, q, top, b.rand(0.047, 0.108), [0, 1, 0], b.pick(greens))
        if (i % 4) continue
        const c = b.pick(petal)
        const bloom = add(top, [0, b.rand(0.112, 0.238), 0])
        b.rod(q, bloom, 0.009, greens[1], 3, 0.005, false)
        for (let j = 0; j < 5; j++) {
          const a = (tau * j) / 5
          b.tri(
            add(bloom, ring(a - 0.33, 0.052, 0.095)),
            add(bloom, ring(a + 0.49, 0.033, 0.089)),
            bloom,
            c,
            1.247,
            1.089,
            0.693
          )
        }
        b.rod(bloom, add(bloom, [0, 0.029, 0]), 0.023, gold, 5)
      }
    },
    0,
    0,
    scale
  )
}

function greenhouse(b: Workshop, low: boolean) {
  for (const s of [-1, 1]) {
    const x = cx + 3.121 * s
    for (const z of [8.894, 11.413, 12.611])
      for (const d of [-1, 1]) {
        b.box([x + d * 0.226, 0.827, z], [0.045, 1.643, 0.074], deep)
      }
    for (let j = 0; j < 3; j++) {
      const y = 0.224 + j * 0.698
      b.box([x, y, 10.769], [0.578, 0.072, 3.963], maple)
      b.box([x - 0.279 * s, y + 0.043, 10.769], [0.038, 0.052, 3.948], brass)
      for (let i = 0; i < 6; i++) {
        const z = 9.14 + i * 0.619
        if (low && (i + j) % 3 === 0) continue
        if ((i + j) % 4 === 1) bouquet(b, [x, y + 0.038, z], 1.158)
        else orchid(b, [x, y + 0.039, z], b.rand(0.593, 0.865), low ? 5 : 9)
      }
    }
    b.block(x, 10.76, 0.613, 4.011, -0.042, 2.244)
    orchid(b, [cx + 2.536 * s, 0.012, 8.841], 1.659, low ? 12 : 19)
    b.block(cx + 2.536 * s, 8.841, 0.614, 0.646, -0.083, 1.426)
    b.detail(() => {
      if (!low) ivy(b, [cx + 3.175 * s, 3.171, 8.362], 1.029, 0.418, pi)
    })
  }
  for (const s of [-1, 1]) {
    const x = cx + s * 2.192
    flowerPot(b, [x, 0.025, 12.52], 1.413)
    b.block(x, 12.52, 0.828, 0.74, -0.034, 1.381)
  }
  for (let i = -1; i <= 1; i++) {
    const x = cx + i * 1.521
    b.box([x, 0.486, 12.576], [1.468, 0.941, 0.583], deep)
    for (const s of [-1, 1]) {
      b.box([x + s * 0.353, 0.473, 12.262], [0.669, 0.768, 0.091], teal)
      b.rod([x + s * 0.125, 0.522, 12.197], [x + s * 0.125, 0.523, 12.232], 0.049, brass, 7)
    }
    b.box([x, 0.975, 12.589], [1.512, 0.086, 0.693], maple)
    b.block(x, 12.55, 1.526, 0.774, -0.084, 1.106)
    if (i === 0) {
      b.lathe(
        [x, 1.024, 12.562],
        [
          [0, 0.242],
          [0.092, 0.253],
          [0.439, 0.21],
          [0.487, 0.207],
          [0.543, 0.062],
          [0.621, 0.058],
        ],
        [dark, 0xa94e2c, brass, teal, gold],
        11
      )
      b.rod([x, 1.192, 12.472], [x, 1.177, 12.243], 0.031, brass, 6)
    } else {
      for (let j = 0; j < 5; j++)
        bottle(
          b,
          [x + (j - 2) * 0.253, 1.021, 12.431 + 0.097 * (j % 3)],
          b.rand(0.921, 1.31),
          b.pick([teal, red, alabaster, 0x8c4e27]),
          true
        )
    }
  }
}

function pot(b: Workshop, p: Point, r: number) {
  b.at(
    p,
    -0.193,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.118],
          [0.029, 0.137],
          [0.115, 0.162],
          [0.21, 0.126],
          [0.248, 0.092],
          [0.265, 0.089],
          [0.274, 0.101],
          [0.301, 0.067],
        ],
        [deep, teal, enamel, 0x68a48a, brass, teal, deep],
        12
      )
      b.loop([0, 0.036, 0], 0.139, 0.004, 0xdcbd76, 18, 4)
      b.loop([0, 0.216, 0], 0.124, 0.004, gold, 18, 4)
      b.at([0, 0.124, -0.151], pi, () => shell(b, [0, 0, 0], 0.079, 0xe6b459), -0.239)
      b.rod([0, 0.307, 0], [0, 0.339, 0], 0.031, brass, 7, 0.044)
      b.rope(
        [
          [-0.122, 0.087, 0],
          [-0.186, 0.097, 0],
          [-0.242, 0.18, 0],
          [-0.238, 0.247, 0],
          [-0.183, 0.294, 0],
          [-0.111, 0.221, 0],
        ],
        0.021,
        deep,
        6
      )
      for (let i = 0; i < 5; i++) {
        const y = 0.178 + i * 0.014
        b.rod([-0.242, y, 0], [-0.241, y + 0.011, 0], 0.025, i % 2 ? brass : parchment, 7)
      }
      b.rod([0.077, 0.093, 0], [0.212, 0.177, 0], 0.066, teal, 7, 0.041)
      b.rod([0.197, 0.157, 0], [0.271, 0.261, 0], 0.042, teal, 7, 0.025)
      b.rod([0.261, 0.243, 0], [0.282, 0.274, 0], 0.031, brass, 7, 0.028)
    },
    0,
    0,
    r
  )
}

function pastries(b: Workshop, p: Point) {
  b.at(p, 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.137],
        [0.012, 0.179],
        [0.032, 0.201],
        [0.038, 0.187],
        [0.021, 0.151],
      ],
      [brass, alabaster, teal, cream],
      12
    )
    for (let i = 0; i < 4; i++) {
      const q = ring((i * pi) / 2 + 0.641, 0.028, 0.101)
      b.at(q, i * 0.422, () => {
        b.lathe(
          [0, 0, 0],
          [
            [0, 0.052],
            [0.051, 0.067],
            [0.067, 0.056],
          ],
          [0xf8ce83, 0xd99042],
          7
        )
        for (let j = 0; j < 5; j++) {
          const a = (j * tau) / 5
          b.tri(ring(a, 0.074, 0.012), ring(a - 0.401, 0.073, 0.041), ring(a + 0.439, 0.073, 0.036), 0x973b28)
        }
      })
    }
  })
}

function tea(b: Workshop, ink: PrintAtlas, lights: Lamp[]) {
  const z = 11.14
  const y = 0.872
  b.box([cx, 0.42, z], [3.681, 0.863, 0.854], deep)
  for (let i = 0; i < 20; i++)
    b.box([cx + (i - 9.5) * 0.182, 0.437, z], [0.177, 0.761, 0.871], i % 2 ? 0x2a766e : 0x327e74)
  b.box([cx, 0.819, z], [3.864, 0.116, 0.953], walnut, 0.016)
  b.box([cx, 0.163, z], [3.776, 0.073, 0.921], brass)
  b.box([cx, 0.743, z], [3.768, 0.033, 0.891], gold)
  b.box([cx, 0.879, z], [1.916, 0.011, 0.957], parchment)
  for (const s of [-1, 1]) {
    b.box([cx + s * 0.861, 0.885, z], [0.069, 0.008, 0.957], red)
    b.box([cx + s * 0.748, 0.885, z], [0.023, 0.008, 0.957], red)
    b.box([cx + s * 0.934, 0.714, z - 0.483], [0.045, 0.339, 0.019], red)
  }
  b.box([cx, 0.66, z - 0.48], [1.898, 0.451, 0.017], parchment)
  for (const s of [-1, 1]) b.box([cx + s * 0.821, 0.653, z - 0.496], [0.05, 0.426, 0.014], red)
  b.block(cx, z, 3.86, 0.951, -0.103, 1.253)
  b.contact([cx, 0.014, z], 2.652, 0.876, 0.473)
  b.at([cx, 0.644, z - 0.501], pi, () => shell(b, [0, 0, 0], 0.289, 0x9d3e2d))
  const top = y + 0.018
  pot(b, [cx + 0.076, top, z + 0.108], 1.091)
  b.contact([cx + 0.076, top + 0.001, z + 0.108], 0.306, 0.242, 0.536)
  for (const s of [-1, 1]) {
    teacup(b, [cx + s * 0.433, top, z - 0.16], 1.187, s < 0 ? teal : red)
    b.contact([cx + s * 0.433, top + 0.002, z - 0.16], 0.179, 0.136, 0.452)
    for (let i = 0; i < 12; i++) {
      const p: Point = [cx + s * 0.687, top + 0.001, z - 0.42 + 0.076 * i]
      b.quad(add(p, [-0.013, 0, 0]), add(p, [0, 0, 0.026]), add(p, [0.013, 0, 0]), add(p, [0, 0, -0.026]), teal)
    }
    if (s > 0) pastries(b, [cx + s * 1.194, y + 0.006, z - 0.15])
  }
  bouquet(b, [cx + 1.528, 0.883, z + 0.216], 1.531)
  leatherBook(b, [cx + 1.594, 0.882, z - 0.211], 0.123, 0x856232, 1.23)
  for (let j = 0; j < 3; j++)
    bottle(b, [cx - 1.715 + j * 0.229, 0.879, z + 0.196], 0.937, b.pick([teal, red, cream]), true)
  const sign = ink.stamp(347, 222, (c, w, h) => {
    paint(c, w, h, '#744331')
    c.fillStyle = '#ffe5bc'
    c.font = 'bold 54px ' + script
    c.fillText('今日茶点', w * 0.5, h * 0.213)
    c.font = 'bold 33px ' + script
    c.fillText('鲜桂花糕    杨梅茶', w * 0.5, h * 0.504)
    tide(c, w, h, 39, h - 0.5, '#744331', '#f0b575')
  })
  b.box([cx - 1.665, 1.102, z - 0.292], [0.458, 0.336, 0.049], brass, 0.012)
  b.box([cx - 1.665, 0.905, z - 0.294], [0.369, 0.054, 0.182], deep)
  ink.front(sign, [cx - 1.665, 1.102, z - 0.328], 0.436, 0.296, pi)
  till(b, ink)
  steamTea(b)
  for (const s of [-1, 1]) {
    const x = cx + s * 1.446
    pendant(b, [x, 3.349, 11.114], 0.828, 1.181)
    b.glow([x, 2.361, 11.114], 0xff9a47, 2.61, 1.39)
    lights.push([x, 2.337, 11.114, 3.569, 1.734])
    b.block(x, 11.114, 0.563, 0.563, 2.192, 3.657)
  }
  b.box([cx, 3.361, 11.114], [6.841, 0.149, 0.124], teal)
}

function awning(b: Workshop, ink: PrintAtlas, lights: Lamp[]) {
  const z = 8.391
  const margin = 1.12,
    drop = 0.313,
    tilt = Math.atan(drop / margin)
  const length = Math.hypot(margin, drop)
  for (let i = 0; i < 17; i++) {
    const x = cx + (i - 8) * 0.403
    const c = i % 2 ? 0xe7d8ac : 0x3f8880
    b.at(
      [x, 3.125 - drop * 0.5, z - margin * 0.5],
      0,
      () => b.box([0, 0, 0], [0.405, 0.033, length + 0.084], c),
      -tilt
    )
    const mid: Point = [x, 2.829, z - margin - 0.039]
    const path = (a: number): Point =>
      add(mid, [0.201 * Math.cos(a), -0.031 - 0.208 * Math.sin(a), 0.018 * Math.sin(a)])
    for (let j = 0; j < 7; j++) b.tri(mid, path(((j + 1) * pi) / 7), path((j * pi) / 7), c, 0.908, 1.042, 1.106)
    for (const s of [-1, 1]) b.tri(mid, add(mid, [s * 0.218, -0.044, 0]), add(mid, [s * 0.199, 0.027, 0]), c)
    if (i % 2 === 0) b.rod([x - 0.204, 3.153, z], [x - 0.204, 2.82, z - margin - 0.053], 0.016, brass, 5)
  }
  b.rod([cx - 3.617, 2.828, z - margin - 0.049], [cx + 3.617, 2.828, z - margin - 0.049], 0.041, deep, 6)
  b.block(cx, z - 0.598, 7.227, 1.344, 2.507, 3.221)
  for (const s of [-1, 1]) {
    const x = cx + s * 3.411
    b.rod([x, 2.831, z - margin - 0.033], [x, 2.208, z], 0.027, teal, 6)
    b.rod([x, 2.219, z], [x, 3.121, z], 0.032, brass, 6)
    const u = cx + 2.599 * s
    const p: Point = [u, 2.223, z - 0.791]
    b.rod([u, 2.849, z - 0.791], p, 0.011, walnut, 5)
    b.lathe(
      p,
      [
        [-0.223, 0.049],
        [-0.157, 0.112],
        [0.126, 0.14],
        [0.222, 0.073],
      ],
      [brass, red, brass],
      9
    )
    b.lit(() => b.rod(add(p, [0, -0.116, 0]), add(p, [0, 0.119, 0]), 0.131, 0xffab5f, 9, 0.146))
    b.glow(p, 0xff962d, 1.931, 1.093)
    lights.push([u, 2.164, z - 0.943, 2.451, 1.264])
    b.block(u, z - 0.791, 0.338, 0.338, 1.989, 2.884)
  }
  fascia(b, ink, '花房茶铺', [cx, 3.58, z - 0.069], 2.344, 0.587, '#7c3c2a')
  b.rod([cx - 1.157, 4.112, z - 0.073], [cx + 1.157, 4.112, z - 0.073], 0.031, deep, 7)
  const drapes = ink.stamp(229, 286, (c, w, h) => {
    paint(c, w, h, '#1f6664')
    c.fillStyle = '#fff0c1'
    c.font = 'bold 132px ' + script
    c.fillText('茶', w * 0.5, h * 0.421)
    tide(c, w, h, 28, h * 0.912, '#1f6664', '#deac61')
  })
  for (const s of [-1, 1]) {
    const x = cx + s * 3.098
    ink.grid(
      drapes,
      7,
      9,
      (u, v) => [x + (0.5 - u) * 0.651, 2.963 - (1 - v) * 0.87, z - 0.095 + 0.035 * Math.sin(u * 19.54)],
      (u, v) => 0.134 * (1 - v) * (0.916 + 0.13 * Math.cos(u * 8.371))
    )
  }
}

export function orangery(b: Workshop, ink: PrintAtlas, lights: Lamp[], low: boolean) {
  skylight(b, low)
  greenhouse(b, low)
  tea(b, ink, lights)
  awning(b, ink, lights)
}

/** 温室的茶钱箱上留的是手写赊账条。投钱孔和小铜锁的位置彼此独立。 */
function till(b: Workshop, ink: PrintAtlas) {
  const at: Point = [6.208, 0.882, 10.977]
  b.at(at, pi, () => {
    b.box([0, 0.148, 0], [0.386, 0.286, 0.274], maple, 0.029)
    b.box([0, 0.268, 0], [0.402, 0.052, 0.281], walnut, 0.008)
    b.box([0, 0.302, 0], [0.372, 0.021, 0.263], teal, 0.007)
    b.box([0, 0.314, 0], [0.181, 0.009, 0.039], brass, 0.003)
    b.box([0, 0.322, 0], [0.143, 0.007, 0.018], dark)
    b.box([0, 0.149, 0.143], [0.337, 0.135, 0.015], parchment)
    b.contact([0, 0.003, 0], 0.287, 0.223, 0.519)
    b.box([0, 0.222, 0.153], [0.056, 0.08, 0.019], brass)
    b.rod([0, 0.205, 0.157], [0, 0.205, 0.174], 0.012, dark, 7)
    for (const s of [-1, 1]) {
      b.box([s * 0.167, 0.142, 0], [0.021, 0.239, 0.278], brass)
      b.box([s * 0.165, 0.048, 0.132], [0.054, 0.056, 0.031], gold)
    }
  })
  const note = ink.stamp(271, 104, (c, w, h) => {
    paint(c, w, h, '#efd095')
    c.fillStyle = '#873921'
    c.font = 'bold 54px ' + script
    c.fillText('下次再给', w * 0.503, h * 0.524)
  })
  ink.front(note, add(at, [0, 0.145, -0.157]), 0.309, 0.119, pi)
}

/** 热茶蒸汽是带状的有体积曲线，底部随杯口收窄，尖端向窗外散去。 */
function steamTea(b: Workshop) {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const n = 10
  const puffs: Point[] = [
    [7.047, 0.995, 10.98],
    [7.019, 0.997, 10.963],
    [7.846, 1.187, 11.311],
  ]
  for (let i = 0; i < puffs.length; i++)
    for (let j = 0; j <= n; j++) {
      const u = j / n
      const base = pos.length / 3
      for (const s of [-1, 0, 1]) {
        const p = add(puffs[i], [s * (0.009 + 0.046 * u), u * (0.282 + 0.077 * i), 0])
        pos.push(...p)
        colors.push(0.996, 0.913, 0.726, (s === 0 ? 0.266 : 0) * (1 - u) * Math.min(1, u * 7.317))
      }
      if (j === n) continue
      for (let k = base; k < base + 2; k++) indices.push(k, k + 1, k + 3, k + 3, k + 1, k + 4)
    }
  const geo = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', points)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius += 0.244
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  )
  mesh.name = '一冷一热·杯口蒸汽'
  b.mount(mesh)
  let last = -1
  b.animate((t) => {
    if (Math.abs(t - last) < 1 / 32 || !mesh.parent?.visible) return
    last = t
    for (let i = 0; i < puffs.length; i++)
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          phi = 2.721 * i + 9.242 * u - 3.663 * t
        const drift = 0.031 * u * Math.sin(phi) + 0.121 * u * u
        const z = 0.032 * u * Math.cos(0.83 * phi)
        for (let s = 0; s < 3; s++) {
          const k = 3 * ((n + 1) * i + j) + s
          points.setX(k, pos[k * 3] + drift)
          points.setZ(k, pos[k * 3 + 2] + z)
        }
      }
    points.needsUpdate = true
  })
}
