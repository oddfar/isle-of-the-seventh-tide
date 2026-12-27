import { type Point, add, pi, tau, brass, gold, iron, drift } from '../workshop'
import { net, shell, bottle } from '../fittings'
import {
  type Market,
  blue,
  green,
  warm,
  wood,
  ochre,
  tar,
  leg,
  lantern,
  marker,
  creel,
  crab,
  signalBuoy,
} from './objects'
import { type Ink, paint, script, tide } from '../printing'

const center = 3.846
const left = center - 0.891,
  right = center + 0.891,
  front = 0.389,
  back = -2.119

/** 旧帆缝成另一顶双坡遮阳棚，外缘有青海波纹，正面三片门帘各自随风起落。 */
function cover({ b, cloth }: Market) {
  const apex = 3.129
  const pad = cloth.stamp(588, 328, (c, w, h) => {
    paint(c, w, h, '#fae7bc')
    c.fillStyle = '#efe0b3'
    for (let i = 0; i < 6; i++) c.fillRect((i * w) / 6, 0, w / 12, h)
    c.lineWidth = 2
    c.strokeStyle = '#976b3866'
    c.setLineDash([9, 7])
    for (let i = 1; i < 6; i++) {
      c.beginPath()
      c.moveTo((i * w) / 6, 0)
      c.lineTo((i * w) / 6, h)
      c.stroke()
    }
    c.setLineDash([])
    tide(c, w, h, 34, 0.844 * h, '#296e79', '#aed0b3')
    c.fillStyle = '#215667'
    c.fillRect(0, h - 24, w, 24)
    c.fillRect(0, 0, w, 17)
    c.fillStyle = '#c7864b'
    c.fillRect(0, h - 24, w, 4)
    c.fillRect(0, 13, w, 4)
  })
  for (const s of [-1, 1]) {
    const p = (u: number, v: number): Point => [
      center + s * (1 - v) * 1.193,
      2.384 +
        v * (apex - 2.384) -
        0.102 * Math.sin(pi * v) -
        0.072 * Math.sin(pi * u) -
        0.024 * Math.sin(6 * pi * u) ** 2,
      0.79 - u * 3.298 + 0.06 * Math.sin(pi * v),
    ]
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 12; i++) {
        const u = i / 12,
          v = j / 6
        b.quad(
          p(u, v),
          p(u + 1 / 12, v),
          p(u + 1 / 12, v + 1 / 6),
          p(u, v + 1 / 6),
          j === 0 ? green : warm,
          0.881,
          1.015
        )
      }
    cloth.grid(pad, 24, 12, (u, v) => add(p(u, v), [0, 0.025, 0]))
    for (let j = 0; j < 12; j++) {
      const a = p(j / 12, 0),
        d = p((j + 1) / 12, 0)
      b.quad(a, d, add(d, [0, -0.116, 0]), add(a, [0, -0.116, 0]), blue)
      b.quad(add(a, [0, -0.122, 0]), add(d, [0, -0.122, 0]), add(d, [0, -0.139, 0]), add(a, [0, -0.139, 0]), gold)
    }
    for (const v of [0, 1]) {
      const points = Array.from({ length: 8 }, (_, j) => add(p(v, j / 7), [0, 0.019, 0]))
      b.rope(points, 0.02, green, 5)
    }
  }
  b.beam([center, apex, -2.564], [center, apex, 0.846], 0.076, 0.071, blue)
  for (const z of [-2.57, 0.839]) b.rod([center, apex, z - 0.039], [center, apex, z + 0.039], 0.052, brass, 7)
  const plain = cloth.stamp(242, 154, (c, w, h) => {
    paint(c, w, h, '#feebbf')
    tide(c, w, h, 28, 0.949 * h, '#297985', '#eee2b6')
    c.strokeStyle = '#ca5737'
    c.lineWidth = 8
    c.beginPath()
    c.arc(w / 2, h * 0.404, h * 0.262, 0, tau)
    c.stroke()
    c.save()
    c.translate(w / 2, h * 0.401)
    claws(c)
    c.restore()
  })
  const dye = cloth.stamp(242, 154, (c, w, h) => {
    paint(c, w, h, '#21667b')
    tide(c, w, h, 27, 0.956 * h, '#17576c', '#f0c677')
    c.save()
    c.translate(w / 2, h * 0.468)
    for (let j = -3; j <= 3; j++) {
      c.save()
      c.rotate(j * 0.293)
      c.fillStyle = j % 2 === 0 ? '#ffe9b7' : '#ffc872'
      c.beginPath()
      c.moveTo(0, 15)
      c.lineTo(-8, -27)
      c.quadraticCurveTo(0, -44, 8, -27)
      c.fill()
      c.restore()
    }
    c.restore()
  })
  b.beam([left - 0.14, 2.299, 0.668], [right + 0.14, 2.299, 0.668], 0.058, 0.061, wood)
  for (let j = -1; j < 2; j++) {
    cloth.grid(
      j === 0 ? plain : dye,
      9,
      5,
      (u, v) => [
        center + j * 0.687 + (u - 0.5) * 0.663,
        2.299 - (1 - v) * (0.391 + 0.029 * Math.sin((u + j + 0.31) * 3.29)),
        0.718 + 0.028 * Math.sin((u + 0.34 * j) * pi * 4.74) + 0.031 * (1 - v),
      ],
      (u, v) => 0.071 * (1 - v) ** 1.39 * (1 + 0.183 * Math.sin(u * pi))
    )
  }
}

function claws(c: Ink) {
  c.fillStyle = '#c1492e'
  c.strokeStyle = '#c1492e'
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(0, 4, 19, 14, 0, 0, tau)
  c.fill()
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.beginPath()
    c.moveTo(16, 0)
    c.lineTo(22, -12)
    c.stroke()
    c.beginPath()
    c.moveTo(22, -12)
    c.arc(22, -16, 9, -0.99, 0.99 * pi + 1.231)
    c.fill()
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.moveTo(12, 2 + 5 * i)
      c.lineTo(22, 2 + 5 * i)
      c.lineTo(27 - i * 2, 5 + 7 * i)
      c.stroke()
    }
    c.restore()
  }
}

function frame({ b }: Market) {
  for (const x of [left, right]) {
    for (const z of [back, front]) {
      leg(b, x, z, 2.506)
      b.block(x, z, 0.159, 0.158, -0.401, 2.539)
      const s = z === front ? -1 : 1
      b.beam([x, 1.834, z], [x, 2.361, z + s * 0.544], 0.078, 0.081, wood)
    }
    b.beam([x, 2.36, back - 0.28], [x, 2.36, front + 0.343], 0.118, 0.129, wood)
  }
  for (const z of [front, back]) {
    b.box([center, 2.316, z], [2.23, 0.114, 0.11], wood)
    b.box([center, 2.673, z], [0.096, 0.716, 0.096], tar)
    for (const s of [-1, 1]) {
      b.beam([center + 1.135 * s, 2.204, z], [center, 2.943, z], 0.081, 0.084, blue)
      b.beam([center + 0.372 * s, 2.317, z], [center, 2.696, z], 0.062, 0.062, ochre)
    }
  }
  // 低檐和屋脊单独阻挡跟拍，棚底留出两米以上净高。
  b.block(center, -0.852, 2.414, 3.314, 2.206, 2.572)
  b.block(center, -0.852, 1.423, 3.314, 2.55, 3.155)
  b.block(center, 0.714, 2.04, 0.078, 1.878, 2.32)
  b.block(right, -0.888, 0.221, 2.392, 0.127, 2.288)
  b.detail(() => net(b, [right, 2.258, -0.861], 2.171, 0.759, pi / 2, 0.165))
}

function counter(m: Market) {
  const { b } = m
  b.block(center, 0.179, 1.793, 0.723, -0.42, 1.122)
  b.box([center, 0.308, 0.162], [1.69, 0.895, 0.588], tar)
  for (let j = 0; j < 8; j++) {
    const x = center + (j - 3.5) * 0.205
    b.box([x, 0.312, 0.484], [0.199, 0.853, 0.072], j % 3 === 0 ? green : blue)
  }
  for (const y of [0.088, 0.644]) b.box([center, y, 0.519], [1.722, 0.096, 0.073], wood)
  for (const s of [-1, 1]) {
    b.box([center, 0.785, 0.178 + s * 0.201], [1.809, 0.088, 0.393], b.pick(drift))
    b.box([center + s * 0.766, 0.366, 0.549], [0.089, 0.628, 0.073], ochre)
    b.rod([center + s * 0.766, 0.61, 0.561], [center + s * 0.766, 0.61, 0.604], 0.019, iron, 5)
    b.rod([center + s * 0.766, 0.143, 0.561], [center + s * 0.766, 0.143, 0.604], 0.019, iron, 5)
    shell(b, [center + s * 0.538, 0.356, 0.546], 0.209, warm)
  }
  b.box([center, 0.824, 0.57], [1.814, 0.048, 0.036], ochre)
  b.detail(() => {
    const platter: Point = [center - 0.342, 0.829, 0.175]
    b.at(platter, 0.073, () => {
      b.box([0, 0.034, 0], [0.766, 0.054, 0.535], 0xc28650, 0.019)
      for (const s of [-1, 1]) {
        b.box([0, 0.095, s * 0.256], [0.769, 0.098, 0.029], 0x93603c)
        b.box([s * 0.369, 0.086, 0], [0.031, 0.126, 0.529], 0xa97141)
      }
      b.box([0, 0.071, 0], [0.716, 0.029, 0.485], 0xd4e7df)
      for (let j = 0; j < 29; j++) {
        b.at(
          [b.rand(-0.314, 0.312), 0.082, b.rand(-0.204, 0.213)],
          b.rand(0, pi),
          () => {
            b.box([0, 0, 0], [0.069, 0.037, 0.045], j % 2 ? 0xa9d2d7 : 0xf2f9e9)
          },
          b.rand(-0.36, 0.35)
        )
      }
      crab(b, [-0.126, 0.133, -0.061], 0.761, 0.814)
      crab(b, [0.129, 0.134, 0.034], -0.74, 0.852)
    })
    creel(b, [center + 0.405, 0.829, 0.159], 0.891, '贝', -0.89)
    marker(m, center - 0.433, 0.929, 0.591, '梭子蟹', '六文', -0.044)
    marker(m, center + 0.381, 0.928, 0.599, '彩贝', '两文', 0.104)
    for (const s of [-1, 1]) {
      b.rod([center + 0.124 * s, 0.36, 0.549], [center + 0.124 * s, 0.36, 0.604], 0.021, brass, 6)
    }
  })
}

function side(m: Market) {
  const { b, cloth } = m
  b.box([4.518, 0.354, -1.167], [0.481, 0.059, 1.73], wood)
  b.block(4.524, -1.168, 0.558, 1.736, -0.372, 0.689)
  for (const z of [-1.829, -0.483]) {
    b.box([4.477, 0.011, z], [0.088, 0.678, 0.075], wood)
    b.beam([4.477, 0.061, z], [4.715, 0.35, z], 0.052, 0.049, ochre)
  }
  b.detail(() => {
    creel(b, [4.515, 0.386, -0.68], 0.834, '海带', -0.166)
    creel(b, [4.51, 0.386, -1.314], 0.837, '空', 1.18)
    bottle(b, [4.581, 0.384, -1.823], 0.92, green, true)
    bottle(b, [4.401, 0.384, -1.813], 1.017, 0x964e35)
    for (let i = 0; i < 3; i++) {
      signalBuoy(b, [4.769, 1.962, -1.951 + 0.121 * i], 0.74 + 0.087 * i, i)
    }
  })
  const plate = cloth.stamp(366, 97, (c, w, h) => {
    paint(c, w, h, '#773d29')
    c.font = 'bold 61px ' + script
    c.fillStyle = '#ffe0a2'
    c.fillText('月螺汀', 232, h * 0.53)
    c.strokeStyle = '#eeae5b'
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(113, 50)
    c.lineTo(38, 50)
    c.moveTo(64, 26)
    c.lineTo(35, 50)
    c.lineTo(64, 76)
    c.stroke()
    c.strokeStyle = '#db9554'
    c.lineWidth = 3
    c.strokeRect(5, 5, w - 10, h - 10)
  })
  b.box([4.797, 0.957, -0.763], [0.07, 0.349, 1.242], wood, 0.019)
  // 面向东岸的木牌从栈桥方向可见。看向西边时，左手方向沿路向南。
  cloth.front(plate, [4.836, 0.957, -0.763], 1.188, 0.31, pi / 2)
  b.rod([right, 2.437, front], [right, 2.437, 0.813], 0.028, wood, 6)
  b.rod([right, 2.391, back], [right, 2.391, -2.36], 0.026, wood, 6)
  lantern(m, [right, 2.437, 0.81], 0.951, false, 0.437)
  lantern(m, [right, 2.381, -2.326], 0.86, true, 0.258)
}

export function oysters(m: Market) {
  frame(m)
  cover(m)
  counter(m)
  side(m)
}
