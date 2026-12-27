import * as T from 'three'
import { Workshop, type Point, add, pi, tau, ring } from '../workshop'
import { PrintAtlas, paint, script, tide } from '../printing'
import { shell, leaf } from '../fittings'
import { brass, gold, deep, cream, parchment, red, teal } from '../rail/shared'
import { type Souvenirs, maple, walnut, teacup } from './shared'

const indigo = 0x304469
const cloth = 0xf5ead2
const zero: Point = [0, 0, 0]

/** 七号行李架挂网。帽檐压过一条旧丝带，半边铜鱼的断口沿折线收住。 */
export function strawHat(b: Workshop, low: boolean) {
  const x = -5.991
  for (const s of [-1, 1]) {
    const u = x + 0.591 * s
    b.rod([u, 1.08, -1.224], [u, 1.082, -0.635], 0.025, brass, 6)
    b.rod([u, 1.079, -0.64], [u, 1.622, -0.644], 0.018, deep, 6)
    b.rod([u, 1.612, -0.643], [u, 1.956, -1.243], 0.015, brass, 5)
  }
  b.box([x, 1.107, -0.924], [1.193, 0.054, 0.612], walnut)
  b.box([x, 1.138, -0.636], [1.223, 0.048, 0.057], brass)
  const lip = (u: number): Point => [
    x - 0.592 + 1.184 * u,
    1.613 - 0.312 * Math.sin(pi * u),
    -0.623 + 0.032 * Math.sin(pi * u),
  ]
  b.rope(
    Array.from({ length: 13 }, (_, i) => lip(i / 12)),
    0.016,
    0xe3aa5e,
    6
  )
  for (const s of [-1, 1]) {
    const n = low ? 10 : 17
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const upper = lip(u)
      const lower: Point = [x - 0.589 + 1.178 * Math.min(1, Math.max(0, u + 0.17 * s)), 1.132, -0.601]
      b.rod(upper, lower, 0.005, 0xa17440, 3, 0.006, false)
    }
  }
  b.at(
    [x, 1.515, -0.966],
    -0.071,
    () => {
      b.lathe(
        zero,
        [
          [-0.043, 0.133],
          [-0.016, 0.364],
          [0.012, 0.392],
          [0.04, 0.399],
          [0.063, 0.368],
          [0.031, 0.201],
          [0.052, 0.168],
          [0.203, 0.154],
          [0.248, 0.093],
        ],
        [0x93602b, 0xc39046, 0x965324, 0xb97838, 0xe7bd66, 0xe0b05d, 0xc49342, 0xd4a652],
        17
      )
      b.lathe(
        zero,
        [
          [0.064, 0.177],
          [0.139, 0.171],
          [0.149, 0.161],
        ],
        [0x953426, 0xbc4a2d],
        17
      )
      for (const [r, h] of [
        [0.352, 0.064],
        [0.303, 0.063],
        [0.251, 0.051],
        [0.117, 0.236],
      ])
        b.loop([0, h, 0], r, 0.005, 0x8e6128, 22, 3)
      b.at([0.127, 0.106, 0.066], -0.03, () => {
        for (const s of [-1, 1]) {
          b.tri([0, 0.045, 0], [0.12, 0.012, s * 0.052], [0.104, -0.041, s * 0.038], 0xb54022)
          b.tri([0, 0.046, 0], [0.116, 0.024, s * 0.031], [0.219, 0.01, s * 0.108], 0x8d2d23)
        }
      })
    },
    pi * 0.457,
    0.138
  )
  b.at(
    [x + 0.078, 1.654, -0.757],
    0,
    () => {
      const p = (u: number, v: number, z = 0.036): Point => [u, v, z]
      const spine = p(-0.028, 0.002, 0.058)
      const outline = [
        p(-0.135, 0),
        p(-0.082, 0.054),
        p(-0.004, 0.081),
        p(0.057, 0.048),
        p(0.026, 0.017),
        p(0.055, -0.014),
        p(0.024, -0.052),
        p(-0.051, -0.049),
      ]
      for (let i = 0; i < outline.length; i++)
        b.tri(spine, outline[i], outline[(i + 1) % outline.length], i % 2 ? 0xd6943d : 0xf2bc59, 1.53, 0.772, 1.06)
      b.rod([-0.078, 0.019, 0.062], [-0.078, 0.019, 0.073], 0.013, deep, 6)
      b.rod([-0.078, 0.019, 0.073], [-0.078, 0.019, 0.079], 0.005, cream, 6)
      b.rope(
        [
          [-0.036, 0.051, 0.056],
          [-0.017, 0.008, 0.063],
          [-0.041, -0.027, 0.058],
        ],
        0.006,
        brass,
        4
      )
      b.tri([-0.064, 0.043, 0.039], [0.039, 0.113, 0.038], [0.028, 0.047, 0.039], gold)
      b.rod([-0.074, 0.025, -0.135], [-0.074, 0.025, 0.052], 0.012, brass, 5)
    },
    0,
    -0.254
  )
}

function handkerchief() {
  const b = new Workshop('七号窗·手帕', 9942)
  b.at([2.329, 0.503, 0.896], 2.42, () => {
    b.box([0, 0.008, 0], [0.272, 0.022, 0.23], 0xe9d9b8, 0.007)
    b.box([0.004, 0.023, 0.004], [0.265, 0.011, 0.217], cloth, 0.005)
    for (const s of [-1, 1]) {
      b.box([s * 0.115, 0.031, 0], [0.004, 0.003, 0.198], 0xd0a557)
      b.box([0, 0.032, s * 0.091], [0.234, 0.002, 0.003], 0xd0a557)
    }
    b.tri([-0.119, 0.034, -0.087], [0.114, 0.035, -0.086], [0.115, 0.036, 0.089], 0xf6e8cd)
    b.at([0.04, 0.039, -0.019], 0, () => b.shade(1.54, () => shell(b, [0, 0, 0], 0.078, 0xdc9739)), -pi / 2)
  })
  return b.finish().root
}

function oldShawl() {
  const b = new Workshop('七号窗·旧斗篷', 85911)
  const points: Point[] = [
    [1.821, 0.749, 0.65],
    [1.791, 0.919, 0.654],
    [1.833, 1.073, 0.661],
    [1.861, 1.239, 0.669],
    [1.892, 1.28, 0.678],
    [1.981, 1.283, 0.683],
    [2.043, 1.211, 0.679],
    [2.064, 1.082, 0.659],
    [2.093, 0.778, 0.618],
    [2.123, 0.557, 0.582],
    [2.168, 0.527, 0.574],
    [2.312, 0.527, 0.558],
    [2.398, 0.518, 0.52],
  ]
  const at = (u: number, i: number): Point => {
    const [x, y, z] = points[i]
    const angle = u * 10.437 + i * 0.287
    const a = points[Math.max(0, i - 1)],
      c = points[Math.min(points.length - 1, i + 1)]
    const dx = c[0] - a[0],
      dy = c[1] - a[1]
    const k = (0.009 + 0.016 * Math.cos(angle)) / Math.max(0.003, Math.hypot(dx, dy))
    return [x - dy * k, y + dx * k, z + (0.5 - u) * (0.263 + 0.046 * Math.cos(i * 0.48))]
  }
  for (let i = 0; i < points.length - 1; i++)
    for (let j = 0; j < 12; j++) {
      const u = j / 12,
        v = (j + 1) / 12
      const c =
        j === 0 || j === 11 || i === 0 || i === points.length - 2
          ? indigo
          : j === 1 || j === 10
            ? 0xd9ac63
            : j % 2
              ? 0xeedbc0
              : 0xe9d7bb
      b.quad(at(u, i), at(v, i), at(v, i + 1), at(u, i + 1), c, 0.866, 1.119)
    }
  b.at([2.125, 0.913, 0.627], pi * 0.5, () => b.shade(1.461, () => shell(b, [0, 0, 0], 0.123, 0xc88937)))
  b.rope(
    [
      [2.124, 0.586, 0.519],
      [2.189, 0.514, 0.446],
      [2.242, 0.326, 0.398],
    ],
    0.009,
    red,
    4
  )
  return b.finish().root
}

function reminders() {
  const b = new Workshop('未检票的便签', 9784)
  const atlas = new PrintAtlas('两张便签', 1024, 256)
  const paper = (a: string, c: string) =>
    atlas.stamp(461, 217, (g, w, h) => {
      paint(g, w, h, '#fae3b2')
      g.fillStyle = '#a7432d'
      g.font = 'bold 49px ' + script
      g.fillText(a, w * 0.503, h * 0.328)
      g.fillStyle = '#4b3624'
      g.font = 'bold 48px ' + script
      g.fillText(c, w * 0.5, h * 0.637)
      tide(g, w, h, 34, h * 1.061, '#efd29c', '#b57942')
    })
  const note = paper('未检票的旅客', '请先去站房找乔姨')
  b.box([1.373, 1.243, 1.681], [0.571, 0.274, 0.021], parchment, 0.006)
  b.box([1.373, 1.396, 1.664], [0.083, 0.076, 0.029], 0x985732)
  b.rod([1.373, 1.409, 1.648], [1.373, 1.409, 1.688], 0.021, brass, 7)
  atlas.front(note, [1.373, 1.243, 1.694], 0.56, 0.266)
  const q = paper('先去检票', '别又忙着给海鸥让座')
  const yaw = 2.427
  b.at([2.331, 0.511, 0.889], yaw, () => b.box(zero, [0.394, 0.014, 0.194], parchment, 0.005))
  atlas.front(q, [2.331, 0.522, 0.889], 0.387, 0.186, yaw, -pi / 2)
  atlas.mount(b)
  return b.finish()
}

/** 按检票、所选结局和是否入座显示实物，便签在检票时收走。 */
export function seatDetails(parent: T.Group) {
  const blank = reminders(),
    cloth = handkerchief(),
    wrap = oldShawl()
  const saucer = new Workshop('随车杨梅茶', 1707)
  // 两只小杯放在窗框右侧的铜夹杯架中。托盘离开窗栓行程，也给挥手的手腕留出净空。
  const tray: Point = [2.973, 1.053, 1.257]
  saucer.at(tray, 0, () => {
    saucer.box([0, 0, 0], [0.343, 0.021, 0.166], walnut, 0.009)
    for (const s of [-1, 1]) {
      saucer.box([s * 0.136, -0.031, 0.024], [0.021, 0.057, 0.063], brass, 0.005)
      saucer.box([s * 0.1675, 0.017, 0], [0.011, 0.033, 0.171], brass)
      saucer.box([0, 0.018, s * 0.081], [0.34, 0.019, 0.011], brass)
      const p: Point = [0.08 * s, 0.011, 0]
      teacup(saucer, p, 0.737, s < 0 ? teal : red)
      saucer.loop(add(p, [0, 0.02, 0]), 0.066, 0.006, brass, 12, 4)
    }
  })
  const cup = saucer.finish().root
  parent.add(blank.root, cloth, wrap, cup)
  return (data: Souvenirs, time: number, night: number) => {
    const seated = !!data.seated
    blank.root.visible = !data.checked && !seated
    cloth.visible = !!data.checked && !seated
    wrap.visible = !!data.pair && cloth.visible
    cup.visible = !!data.tea && seated
    if (blank.root.visible) blank.update?.(time, night)
  }
}

/** 六号餐车真的摆出菜单上写的三样东西。小玻璃碟中留一撮海盐。 */
export function supper(b: Workshop) {
  const at: Point = [-0.023, 1.017, -0.873]
  b.at(at, 0.032, () => {
    b.lathe(
      zero,
      [
        [0, 0.203],
        [0.019, 0.267],
        [0.051, 0.296],
        [0.046, 0.278],
        [0.027, 0.228],
      ],
      [deep, cream, brass, 0xf5eddc],
      14,
      0,
      true,
      0.653
    )
    grilledFish(b)
  })
  const place: Point = [-0.496, 1.021, -0.907]
  b.lathe(
    place,
    [
      [0, 0.091],
      [0.023, 0.141],
      [0.093, 0.156],
      [0.101, 0.15],
      [0.026, 0.117],
    ],
    [deep, 0x3c8782, brass, parchment],
    10
  )
  for (let i = 0; i < 7; i++) {
    const p = add(place, ring(i * 2.444, 0.067 + i * 0.013, 0.087))
    b.lathe(
      p,
      [
        [-0.026, 0.026],
        [0, 0.043],
        [0.034, 0.022],
      ],
      [0x941e23, 0xba2739],
      7
    )
    for (let u = 0; u < 8; u++) {
      const a = (tau * u) / 8
      b.tri(
        add(p, ring(a, 0.028, 0.027)),
        add(p, ring(a + 0.331, 0.009, 0.041)),
        add(p, ring(a - 0.391, 0.017, 0.041)),
        0xf95a44
      )
    }
    b.rod(add(p, [0, 0.029, 0]), add(p, [0.011, 0.052, 0.004]), 0.004, maple, 4)
    if (i === 2 || i === 6)
      leaf(b, add(p, [0.01, 0.04, 0.004]), add(p, [0.086, 0.074, 0.006]), 0.028, [0, 1, 0], 0x608634)
  }
  b.at([0.914, 1.019, -0.864], 0, () => {
    b.lathe(
      zero,
      [
        [0, 0.063],
        [0.046, 0.107],
        [0.137, 0.134],
        [0.208, 0.113],
        [0.251, 0.091],
        [0.267, 0.067],
        [0.268, 0.038],
        [0.253, 0.034],
      ],
      [0x487131, 0x7d9d36, 0xaeb550, 0xe7d789, cream, cloth, walnut],
      11
    )
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11
      b.tri(ring(a, 0.043, 0.114), ring(a + 0.034, 0.136, 0.14), ring(a - 0.031, 0.214, 0.115), 0xb6b854)
    }
    b.rope(
      [
        [0.011, 0.24, 0],
        [0.037, 0.329, 0.024],
        [0.116, 0.344, 0.031],
      ],
      0.009,
      red,
      5
    )
    b.rod([-0.043, 0.254, 0], [-0.113, 0.344, 0], 0.013, walnut, 6)
  })
}

function grilledFish(b: Workshop) {
  // 用扁椭圆断面塑出煎过的鱼腹、焦皮和翘起的尾鳍。
  const body = [
    [-0.208, 0.078, 0.008, 0.009],
    [-0.181, 0.083, 0.045, 0.038],
    [-0.13, 0.089, 0.057, 0.063],
    [-0.045, 0.094, 0.069, 0.075],
    [0.028, 0.093, 0.058, 0.071],
    [0.089, 0.091, 0.042, 0.053],
    [0.138, 0.094, 0.023, 0.029],
    [0.167, 0.098, 0.017, 0.017],
  ]
  const pt = (i: number, j: number): Point => {
    const [x, y, h, r] = body[i]
    return [x, y + Math.cos((j * tau) / 9) * h, Math.sin((j * tau) / 9) * r]
  }
  const skin = [0xc7762d, 0xe49241, 0xf5c070, 0xffd685, 0xd18d42, 0x9c572c, 0x794329, 0x7c482a, 0xb9662f]
  for (let i = 0; i < body.length - 1; i++)
    for (let j = 0; j < 9; j++) b.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), skin[j], 0.932, 1.076)
  b.rod([-0.16, 0.091, 0.042], [-0.16, 0.101, 0.063], 0.019, 0xe5bc67, 8)
  b.rod([-0.16, 0.102, 0.062], [-0.16, 0.106, 0.066], 0.012, 0x452a24, 8)
  b.rope(
    [
      [-0.199, 0.073, 0.014],
      [-0.175, 0.07, 0.037],
      [-0.158, 0.065, 0.044],
    ],
    0.003,
    0x642e1f,
    4
  )
  b.rope(
    [
      [-0.142, 0.139, 0.028],
      [-0.111, 0.11, 0.067],
      [-0.118, 0.079, 0.072],
      [-0.139, 0.053, 0.044],
    ],
    0.005,
    0x934120,
    4
  )
  b.tri([-0.082, 0.121, 0.046], [-0.038, 0.187, -0.019], [0.071, 0.127, 0.006], 0x884022)
  b.tri([-0.111, 0.084, 0.073], [-0.042, 0.078, 0.109], [-0.071, 0.06, 0.085], 0xb5682c)
  const tail: Point = [0.152, 0.099, 0]
  for (const s of [-1, 1]) {
    const a = add(tail, [0.092, s * 0.071, 0.009]),
      k = add(tail, [0.073, 0.003, 0.026])
    b.tri(tail, a, k, s > 0 ? 0xaf5325 : 0x9b4726)
    b.tri(tail, a, [0.149, 0.104 * s + 0.097 * (1 - s), -0.019], 0xd9772b)
    b.rod(tail, add(a, [-0.021, -s * 0.005, 0.006]), 0.003, 0x834328, 4)
  }
  for (let i = 0; i < 3; i++) {
    const n = i + 2
    const a = pt(n, 0),
      k = pt(n + 1, 1)
    b.rope(
      [add(a, [0.024, 0.006, 0.003]), add(k, [-0.008, 0.01, 0.004]), add(pt(n + 1, 2), [0.012, 0.003, 0.002])],
      0.004,
      0x783719,
      4
    )
  }
  for (let i = -1; i < 2; i++) {
    leaf(b, [-0.094, 0.039, 0.078], [0.016 + i * 0.093, 0.063, 0.149], 0.026, [0, 1, 0], 0x6a8a32)
    b.rod([-0.044 + i * 0.022, 0.157, -0.012], [0.056 + i * 0.011, 0.171, 0.033 + 0.009 * i], 0.004, 0xffd380, 4)
  }
  b.at(
    [0.131, 0.067, 0.081],
    -0.232,
    () => {
      b.rod([0, -0.013, 0], [0, 0.012, 0], 0.058, gold, 10)
      b.rod([0, 0.012, 0], [0, 0.016, 0], 0.051, cream, 10)
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8
        b.tri(ring(a, 0.019, 0.004), ring(a - 0.331, 0.018, 0.048), ring(a + 0.331, 0.018, 0.048), 0xffb226)
      }
    },
    0.327
  )
}

export function teaReceipt() {
  const b = new Workshop('花房茶铺·欠条', 530)
  const ink = new PrintAtlas('压在杯底的字条', 347, 188)
  const p: Point = [6.978, 0.894, 10.923]
  b.at(p, pi - 0.151, () => b.box(zero, [0.279, 0.006, 0.149], parchment))
  const text = ink.stamp(318, 151, (c, w, h) => {
    paint(c, w, h, '#f3d9ac')
    c.fillStyle = '#773321'
    c.font = 'bold 38px ' + script
    c.fillText('杨梅茶　壹杯', w * 0.498, h * 0.267)
    c.font = 'bold 49px ' + script
    c.fillText('下次再给', w * 0.5, h * 0.719)
  })
  ink.front(text, add(p, [0, 0.005, 0]), 0.276, 0.142, pi - 0.151, -pi / 2)
  ink.mount(b)
  return b.finish()
}
