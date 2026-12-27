import { type Workshop, type Point, add, pi, tau, gold, brass, cord, iron, drift } from '../workshop'
import { fish, bottle, plankScars } from '../fittings'
import {
  type Market,
  blue,
  warm,
  brick,
  wood,
  ochre,
  tar,
  leg,
  lantern,
  creel,
  signalBuoy,
  cable,
  floor,
} from './objects'
import { paint, script, tide } from '../printing'

const back = -4.237
const poles = [-2.744, -0.519, 1.931, 4.277]
const caps = [2.876, 2.556, 2.521, 3.407]

/** 收上来的手抛网。横向每隔一排错开半个网目，受力后中段向下坠。 */
function hangingNet(b: Workshop) {
  const n = 9,
    m = 7
  const p = (u: number, v: number): Point => [
    3.105 + (u - 0.5) * (2.292 - 0.217 * v) + 0.051 * Math.sin(v * pi),
    2.162 - 1.026 * v - 4 * u * (1 - u) * (0.251 + 0.182 * v),
    back + 0.079 + 0.145 * Math.sin(pi * u) + 0.057 * Math.cos(v * 1.692 * pi + 3 * u),
  ]
  for (const s of [0, 1]) {
    b.rope(
      Array.from({ length: 10 }, (_, i) => p(i / 9, s)),
      0.023,
      cord,
      4
    )
    b.rope(
      Array.from({ length: 8 }, (_, i) => p(s, i / 7)),
      0.024,
      cord,
      4
    )
  }
  b.detail(() => {
    for (let i = 0; i < 5; i++) {
      const at = p((i + 0.5) / 5, 0)
      b.lathe(
        at,
        [
          [-0.067, 0.041],
          [-0.045, 0.066],
          [0.02, 0.067],
          [0.052, 0.051],
        ],
        [brick, warm, brick],
        6
      )
      b.lathe(
        p((i + 0.5) / 5, 1),
        [
          [-0.067, 0.024],
          [-0.011, 0.039],
          [0.013, 0.018],
        ],
        iron,
        5
      )
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const l = i / n,
          r = (i + 1) / n,
          c = (l + r) * 0.5
        const a = j / m,
          h = (j + 1) / m
        const start = p(l, j % 2 ? a : h),
          end = p(r, j % 2 ? a : h)
        b.rope([start, p(c, j % 2 ? h : a), end], 0.009, j % 2 ? 0xbcc9aa : 0xf2daae, 3)
      }
  })
}

function squid(b: Workshop, p: Point, yaw: number, ratio: number) {
  b.at(
    p,
    yaw,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [-0.141, 0.053],
          [-0.116, 0.079],
          [0.028, 0.084],
          [0.132, 0.034],
          [0.166, 0.013],
        ],
        [0x9f4b39, 0xd78f66, 0xe5ab7d, 0xc96a49],
        6,
        0,
        true,
        0.519
      )
      for (const s of [-1, 1]) {
        b.tri([0, 0.146, 0.008], [s * 0.128, 0.031, 0.01], [s * 0.042, -0.067, 0], 0xe8a475)
        b.rod([s * 0.041, -0.131, -0.036], [s * 0.041, -0.131, 0.031], 0.012, tar, 5)
      }
      for (let i = -2; i <= 2; i++) {
        const u = i * 0.023
        b.rope(
          [
            [u, -0.118, 0],
            [u * 1.57, -0.189, 0],
            [u * 1.26, -0.226, 0.022],
            [u * 1.68, -0.277 + 0.042 * Math.cos(i), 0.031],
          ],
          0.009,
          i % 2 ? 0xc5794e : 0xf9c98b,
          4
        )
      }
    },
    0,
    0,
    ratio
  )
}

function catchLine(b: Workshop) {
  const z = back + 0.156
  b.beam([poles[0] - 0.086, 2.158, z], [poles[1] + 0.097, 2.158, z], 0.081, 0.077, wood)
  b.beam([poles[0], 0.931, z], [poles[1], 0.931, z], 0.065, 0.044, wood)
  const catches: Point[] = []
  for (let i = 0; i < 7; i++) {
    const p: Point = [poles[0] + 0.189 + i * 0.31, 2.166, z]
    b.rod(p, add(p, [0, -0.136, 0]), 0.014, cord, 4)
    b.box(add(p, [0, -0.093, 0]), [0.056, 0.119, 0.052], i % 3 ? ochre : brick)
    catches.push(p)
  }
  const breeze = catches.map(() => ({ x: 0, z: 0 }))
  let indices: Uint8Array | undefined
  b.detail(() =>
    b.moving(
      '旧鱼市·晾晒的鱼干',
      () => {
        for (const [i, p] of catches.entries()) {
          const a = 0.183 * Math.sin(5.3 * i)
          if (i === 2 || i === 5) {
            squid(b, add(p, [0, -0.321, 0]), a, 1.221)
          } else {
            fish(b, add(p, [0, -0.409, 0]), a, 1.164 + 0.13 * Math.cos(i), i % 2 === 0, 0, -pi / 2)
          }
        }
      },
      (t, rest, out) => {
        if (!indices) {
          indices = new Uint8Array(rest.length / 3)
          for (let k = 0; k < rest.length; k += 3)
            indices[k / 3] = Math.min(6, Math.max(0, Math.floor((rest[k] - poles[0] - 0.031) / 0.31)))
        }
        for (const [i, p] of breeze.entries()) {
          const sway = 2.984 * t + i * 0.836
          p.x = 0.065 * Math.sin(sway)
          p.z = 0.133 * Math.sin(0.762 * sway + 0.149 * t)
        }
        for (let k = 0; k < out.length; k += 3) {
          const x = rest[k],
            y = rest[k + 1]
          const below = Math.max(0, 2.047 - y)
          const { x: u, z: v } = breeze[indices[k / 3]]
          out[k] = x + below * u
          out[k + 1] = y + below * (u * u + v * v) * 0.5
          out[k + 2] = rest[k + 2] + below * v
        }
      }
    )
  )
  const p: Point = [-1.634, 0.92, back + 0.128]
  b.box(p, [2.189, 0.071, 0.556], wood)
  for (const s of [-1, 1]) {
    b.beam(add(p, [0.955 * s, -0.023, 0.219]), add(p, [s * 0.955, -0.534, -0.122]), 0.074, 0.061, ochre)
  }
  b.detail(() => {
    for (let i = 0; i < 3; i++) {
      const q = add(p, [0.642 * (i - 1), 0.039, 0.014 * i])
      b.lathe(
        q,
        [
          [0, 0.211],
          [0.027, 0.255],
          [0.086, 0.278],
          [0.092, 0.243],
          [0.056, 0.237],
        ],
        [ochre, 0xbc7f3c, cord, wood],
        11
      )
      for (let j = 0; j < 3; j++) {
        fish(b, add(q, [(j - 1) * 0.119, 0.1, 0.01]), pi * 0.5 - 0.16 + 0.171 * i, 0.601, true, 1.4)
      }
    }
  })
}

function repair(m: Market) {
  const { b, cloth } = m
  const ox = 0.699,
    z = back + 0.347
  // 桌边留出一条可以从西侧山道走到东岸的小巷。
  b.block(ox, z, 2.249, 0.839, -0.219, 1.079)
  b.box([ox, 0.44, z], [2.133, 0.74, 0.659], tar)
  for (let i = 0; i < 10; i++) {
    const x = ox + (i - 4.5) * 0.212
    b.box([x, 0.379, z + 0.347], [0.204, 0.732, 0.055], b.pick(drift))
  }
  for (const i of [-1, 1]) {
    b.box([ox, 0.808, z + 0.199 * i], [2.251, 0.077, 0.389], b.pick(drift))
    b.box([ox, 0.418 + 0.274 * i, z + 0.386], [2.197, 0.072, 0.062], wood)
    b.box([ox + i * 1.036, 0.368, z + 0.4], [0.078, 0.743, 0.058], tar)
  }
  // 上下两扇百叶片。后方挂钉与备用缆绳遮住取网用的小抽屉。
  for (let j = 0; j < 7; j++) {
    const color = [0x336d78, 0x317882, 0x276970, 0x3e7d74][j % 4]
    b.box([ox, 0.911 + j * 0.149, back - 0.032], [2.373, 0.143, 0.078], color)
  }
  b.beam([-0.532, 1.963, back], [1.984, 1.963, back], 0.091, 0.111, wood)
  b.beam([-0.532, 2.286, back + 0.699], [1.984, 2.286, back + 0.699], 0.084, 0.111, wood)
  for (const x of [ox - 1.181, ox + 1.184]) {
    b.beam([x, 2.466, back - 0.262], [x, 2.272, back + 0.784], 0.091, 0.096, wood)
    b.beam([x, 2.243, back + 0.638], [x, 1.804, back], 0.07, 0.079, wood)
  }
  for (let j = 0; j < 12; j++) {
    const x = ox + (j - 5.5) * 0.226
    b.beam([x, 2.53, back - 0.319], [x, 2.335, back + 0.795], 0.069, 0.222, b.pick(drift))
  }
  b.block(ox, back + 0.273, 2.69, 1.097, 2.236, 2.587)
  b.box([ox, 2.128, back + 0.557], [1.488, 0.359, 0.081], wood, 0.019)
  b.box([ox, 2.128, back + 0.591], [1.433, 0.312, 0.046], blue)
  const mark = cloth.stamp(394, 84, (c, w, h) => {
    paint(c, w, h, '#144b56')
    c.fillStyle = '#ffdda6'
    c.font = 'bold 59px ' + script
    c.fillText('修船   补网', w * 0.5, h * 0.54)
    c.strokeStyle = '#e49d57'
    c.lineWidth = 3
    c.strokeRect(4, 4, w - 8, h - 8)
    c.fillStyle = '#d5a35b'
    c.beginPath()
    c.arc(w * 0.5, h * 0.53, 6, 0, tau)
    c.fill()
  })
  cloth.front(mark, [ox, 2.129, back + 0.619], 1.409, 0.289)
  b.detail(() => {
    for (let i = 0; i < 4; i++) {
      const x = ox - 0.819 + i * 0.353
      const q: Point = [x, 1.734, back + 0.049]
      b.rod(q, add(q, [0, 0, 0.139]), 0.018, iron, 5)
      b.at(
        add(q, [0, -0.118, 0.097]),
        0,
        () => {
          for (let j = 0; j < 3; j++)
            b.loop(
              [0, 0, j * 0.023],
              0.129 + 0.011 * j,
              0.013,
              i === 2 ? brick : i === 3 ? 0x67a193 : cord,
              11,
              4,
              1.396
            )
        },
        pi / 2
      )
    }
    const p: Point = [1.308, 0.849, z]
    b.box(add(p, [0, 0.111, 0]), [0.531, 0.208, 0.352], wood)
    b.box(add(p, [0, 0.218, 0]), [0.561, 0.042, 0.361], ochre)
    b.box(add(p, [0, 0.164, 0.186]), [0.077, 0.091, 0.022], gold)
    for (const x of [-0.194, 0.194]) {
      b.box(add(p, [x, 0.138, 0.007]), [0.034, 0.217, 0.364], iron)
    }
    bottle(b, [0.082, 0.847, z - 0.104], 1.149, greenBlue, true)
    bottle(b, [0.293, 0.847, z - 0.166], 0.882, 0xa55736)
    b.box([0.71, 0.872, z + 0.106], [0.377, 0.054, 0.11], iron, 0.018)
    b.rod([0.761, 0.874, z + 0.145], [0.512, 0.868, z + 0.316], 0.035, wood, 6)
    b.box([0.502, 0.861, z + 0.354], [0.084, 0.061, 0.14], iron)
    b.lathe(
      [0.138, 0.847, z + 0.19],
      [
        [0, 0.136],
        [0.025, 0.154],
        [0.107, 0.145],
        [0.123, 0.133],
        [0.051, 0.109],
      ],
      blue,
      9
    )
    for (let j = 0; j < 5; j++)
      b.rod([0.111 + 0.022 * j, 0.926, z + 0.16], [0.098 + 0.027 * j, 0.96, z + 0.266], 0.011, brass, 5)
  })
}

const greenBlue = 0x327478

/** 摊后的小账单只有掌印，没有字据。旁边的旧灯正在等人把提环安回去。 */
function ledger({ b, cloth, lamps }: Market) {
  const bill = cloth.stamp(256, 308, (c, w, h) => {
    paint(c, w, h, '#ecd19a')
    c.strokeStyle = '#9d4639'
    c.lineWidth = 3
    c.strokeRect(8, 8, w - 16, h - 16)
    c.fillStyle = '#452621'
    c.font = 'bold 47px ' + script
    c.save()
    c.translate(w / 2, 61)
    c.rotate(-0.05)
    c.fillText('七两的账', 0, 0)
    c.restore()
    c.strokeStyle = '#96633d'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(23, 96)
    c.lineTo(w - 23, 96)
    c.stroke()
    c.fillStyle = '#6d372c'
    c.font = 'bold 37px ' + script
    c.fillText('欠鱼干七条', w * 0.496, 135)
    c.fillStyle = '#753f2e'
    c.font = 'bold 24px ' + script
    c.fillText('立爪为据', 81, 254)
    c.translate(179, 219)
    c.rotate(-0.35)
    c.fillStyle = '#ac352e'
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.ellipse((i - 1.5) * 16, i === 1 || i === 2 ? -24 : -13, 7.6, 11.4, i * 0.231 - 0.31, 0, tau)
      c.fill()
    }
    c.beginPath()
    c.ellipse(0, 7, 21, 15, 0, 0, tau)
    c.fill()
  })
  const p: Point = [1.352, 1.493, back + 0.029]
  b.box(p, [0.486, 0.581, 0.027], 0xdaab67)
  cloth.front(bill, add(p, [0, 0, 0.017]), 0.476, 0.57)
  b.rod(add(p, [0, 0.246, 0.012]), add(p, [0, 0.246, 0.049]), 0.019, brick, 6)
  b.detail(() => {
    const at: Point = [-0.207, 0.846, back + 0.368]
    b.at(at, 0, () => {
      const zero: Point = [0, 0, 0]
      b.lathe(
        zero,
        [
          [0, 0.087],
          [0.019, 0.096],
          [0.068, 0.083],
          [0.089, 0.046],
        ],
        [iron, blue, brass],
        8
      )
      b.lit(() =>
        b.lathe(
          zero,
          [
            [0.077, 0.046],
            [0.116, 0.074],
            [0.207, 0.056],
            [0.224, 0.043],
          ],
          0xffcb76,
          8
        )
      )
      b.lathe(
        zero,
        [
          [0.211, 0.076],
          [0.226, 0.074],
          [0.253, 0.041],
          [0.287, 0.033],
        ],
        [brass, blue, iron],
        8
      )
      for (const s of [-1, 1]) {
        b.rope(
          [
            [s * 0.069, 0.039, 0],
            [s * 0.097, 0.081, 0],
            [s * 0.097, 0.207, 0],
            [s * 0.028, 0.252, 0],
          ],
          0.01,
          brass,
          4
        )
      }
      b.loop([0.101, 0.011, 0.115], 0.074, 0.008, brass, 8, 4)
    })
    lamps.push([...add(at, [0, 0.169, 0]), 0.788, 0.983])
    for (let j = 0; j < 5; j++) plankScars(b, [0.833, 0.921 + 0.151 * j, back + 0.015], 1.319, 0.123, 7)
    for (let j = 0; j < 4; j++) b.box([-0.181 + j * 0.55, 0.389, back + 0.021], [0.534, 0.81, 0.051], b.pick(drift))
    for (let j = 0; j < 10; j++)
      b.box([-0.303 + j * 0.221, 0.408, back - 0.032], [0.207, 0.912, 0.051], b.pick(drift))
    for (const y of [0.137, 0.779, 1.841]) b.box([0.713, y, back - 0.072], [2.426, 0.074, 0.061], wood)
    b.beam([-0.531, 1.881, back - 0.111], [1.895, 0.786, back - 0.111], 0.086, 0.072, wood)
    for (const j of [0, 1]) {
      const q: Point = j === 0 ? [-0.482, 1.841, back - 0.111] : [1.847, 0.816, back - 0.111]
      b.rod(q, add(q, [0, 0, -0.061]), 0.023, brass, 6)
    }
  })
}

/** 旧船上拆下的窄板沿坡铺成垫脚路，保留原本的草地高度和行走边界。 */
function slats(b: Workshop) {
  b.detail(() => {
    for (let i = 0; i < 16; i++) {
      const x = -0.977 + i * 0.211
      const a = (i === 5 || i === 6 ? -2.368 : -2.61) + b.rand(-0.028, 0.051)
      const z = -1.784 + b.rand(-0.052, 0.079)
      const at = (u: number, v: number, h = 0.019): Point => [u, floor(u, v) + h, v]
      const planks = [at(x, a), at(x, z), at(x + 0.202, z), at(x + 0.202, a)]
      const shade = b.pick([0xbd8b60, 0xb17f5c, 0x93664f, 0x92745e, 0xb78a60])
      b.quad(planks[0], planks[1], planks[2], planks[3], shade, 0.746, 1)
      for (let j = 0; j < 4; j++) {
        const p = planks[j],
          q = planks[(j + 1) % 4]
        b.quad(p, q, add(q, [0, -0.05, 0]), add(p, [0, -0.05, 0]), tar)
      }
      for (const v of [a + 0.161, z - 0.149]) {
        const u = x + b.rand(0.071, 0.117)
        const c = at(u, v, 0.022)
        b.quad(
          add(c, [-0.011, 0, -0.011]),
          add(c, [-0.011, 0, 0.011]),
          add(c, [0.011, 0, 0.011]),
          add(c, [0.011, 0, -0.011]),
          iron
        )
      }
    }
  })
}

function bunt(m: Market) {
  const { b, cloth } = m
  const a: Point = [poles[0], 2.713, back]
  const c: Point = [poles[3], 3.264, back]
  const panels = [
    ['#b65832', '#fee8ad'],
    ['#176677', '#f3cc7e'],
    ['#f5d399', '#226576'],
  ].map(([base, line]) =>
    cloth.stamp(88, 93, (pen, w, h) => {
      paint(pen, w, h, base)
      tide(pen, w, h, 19, h * 0.835, base, line)
      pen.fillStyle = line
      pen.fillRect(-3, 6, w + 6, 3)
      pen.beginPath()
      pen.arc(w * 0.5, h * 0.361, 10, 0, tau)
      pen.fill()
    })
  )
  function string(start: Point, end: Point, sag: number, n: number) {
    const sample = cable(b, start, end, sag, 0.013)
    for (let i = 0; i < n; i++) {
      const along = (i + 0.5) / n
      const patch = panels[(i + n) % 3]
      cloth.grid(
        patch,
        4,
        3,
        (u, v) => {
          const p = sample(along + ((u - 0.5) * (0.621 + 0.155 * v)) / n)
          const offset: Point = [
            0.073 * (1 - v),
            -(1 - v) * (0.259 + 0.057 * Math.cos(i) - 0.065 * Math.sin(u * pi)),
            0.069 * (1 - v),
          ]
          return add(p, offset)
        },
        (_, v) => 0.096 * (1 - v)
      )
    }
  }
  string(a, c, 0.232, 15)
  string(a, [-2.063, 3.124, -1.124], 0.163, 7)
  const w = cable(b, c, [4.746, 2.566, -2.131], 0.115, 0.017)
  b.detail(() => {
    for (const u of [0.215, 0.439, 0.657, 0.82]) signalBuoy(b, w(u), 0.596, Math.floor(u * 9))
  })
}

/** 晒货架、补船案和抛网收在同一排后院，面朝小巷。 */
export function drying(m: Market) {
  const { b } = m
  for (let i = 0; i < poles.length; i++) leg(b, poles[i], back, caps[i], 0.069)
  b.block(0.748, back + 0.081, 7.159, 0.591, -0.548, 2.36)
  b.block(poles[0], back, 0.155, 0.16, 2.331, caps[0])
  b.block(poles[3], back, 0.154, 0.159, 2.335, caps[3])
  for (const x of [poles[0], poles[3]]) {
    const s = x > 0 ? -1 : 1
    b.beam([x, 0.199, back], [x + s * 0.73, 1.014, back], 0.092, 0.072, wood)
    b.beam([x, 1.742, back], [x + s * 0.382, 2.179, back], 0.067, 0.087, wood)
  }
  b.beam([poles[2], 2.161, back], [poles[3], 2.161, back], 0.096, 0.069, wood)
  b.beam([poles[2], 0.748, back], [poles[3], 0.748, back], 0.084, 0.096, wood)
  catchLine(b)
  hangingNet(b)
  repair(m)
  ledger(m)
  slats(b)
  bunt(m)
  lantern(m, [-0.491, 2.313, back + 0.612], 0.894, true, 0.253)
  lantern(m, [1.892, 2.313, back + 0.612], 0.901, false, 0.26)
  b.detail(() => {
    for (let i = 0; i < 3; i++) {
      const x = 2.401 + i * 0.629
      const base = floor(x, back + 0.187) - 0.044
      creel(b, [x, base, back + 0.187], 0.903, i === 1 ? '海带' : i === 2 ? '鱼' : '空', i * 0.617)
    }
    b.rod([poles[3], 3.287, back], [poles[3], 3.393, back], 0.085, brass, 7)
    for (const x of [-2.734, -0.527, 1.946, 4.27]) {
      for (let j = 0; j < 3; j++) b.loop([x, 1.764 + 0.027 * j, back], 0.073, 0.012, cord, 7, 3)
      b.rod([x, 2.134, back], [x, 2.134, back + 0.206], 0.024, iron, 6)
    }
  })
}
