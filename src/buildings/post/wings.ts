import { Workshop, type Point, add, mix, ring, pi, tau } from '../workshop'
import { bottle, plankScars, leaf, flowerPot } from '../fittings'
import {
  type Signs,
  deep,
  blue,
  aqua,
  ink,
  coffee,
  cedar,
  cypress,
  copper,
  bronze,
  brass,
  gold,
  paper,
  tea,
  red,
  aged,
  brown,
  envelope,
  medusa,
  smooth,
} from './common'
import { routeChart } from './routeChart'
import type { Mechanism } from './movement'

const oldPapers = [0xffe6b2, 0xf5c183, 0xd3c39f, 0xecc78c, 0xe2e1cd]
const linen = [0xc59f67, 0xcca368, 0xcc9557, 0xb78855, 0xd6af75]

/** 粗麻邮袋收在偏斜的袋口，沿缝线穿一圈绳。 */
function sack(b: Workshop, at: Point, yaw: number, size: number, green = false) {
  b.at(
    at,
    yaw,
    () => {
      const tone = green ? 0x4c8276 : b.pick(linen)
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.221],
          [0.041, 0.292],
          [0.273, 0.334],
          [0.527, 0.269],
          [0.668, 0.128],
          [0.709, 0.108],
        ],
        [aged, tone, tone, tone, brown],
        9,
        0.112,
        true,
        0.836
      )
      b.at(
        [0, 0.713, 0],
        0,
        () => {
          b.lathe(
            [0, 0, 0],
            [
              [-0.047, 0.098],
              [0.007, 0.113],
              [0.092, 0.197],
              [0.101, 0.144],
            ],
            [brown, tone, tone],
            8,
            0.165,
            false,
            0.691
          )
        },
        0.139,
        0.199
      )
      b.loop([0, 0.678, 0], 0.124, 0.016, brass, 9, 4, 0.816)
      b.rope(
        [
          [0, 0.677, 0.092],
          [-0.143, 0.733, 0.129],
          [-0.163, 0.692, 0.126],
          [-0.013, 0.678, 0.1],
          [0.139, 0.708, 0.128],
          [0.147, 0.678, 0.14],
          [0, 0.675, 0.111],
          [-0.048, 0.541, 0.226],
        ],
        0.012,
        0xf6d499,
        4
      )
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5 + 0.243
        b.tri(
          ring(a, 0.67, 0.124, 0.107),
          ring(a + 0.153, 0.519, 0.285, 0.236),
          ring(a + 0.313, 0.665, 0.134, 0.113),
          green ? deep : 0x9e7547
        )
      }
      b.at(
        [0, 0.297, 0.271],
        0,
        () => {
          b.box([0, 0, 0], [0.197, 0.205, 0.026], green ? paper : deep)
          b.at([0, 0.014, 0.017], 0, () => envelope(b, [0, 0, 0], 0.134, green ? deep : paper, false))
          b.box([0, -0.053, 0.02], [0.102, 0.017, 0.007], brass)
        },
        -0.073
      )
      b.contact([0, 0.013, 0], 0.451, 0.387, 0.61)
    },
    0,
    0,
    size
  )
}

function parcel(b: Workshop, at: Point, yaw: number, len: number, height: number, depth: number) {
  b.at(at, yaw, () => {
    const p: Point = [0, height / 2, 0]
    b.box(p, [len, height, depth], b.pick(linen), 0.019)
    b.box(p, [0.023, height + 0.009, depth + 0.009], brown)
    b.box(p, [len + 0.011, height + 0.014, 0.021], brown)
    b.at([-0.11 * len, height + 0.008, 0.197 * depth], 0.189, () => {
      b.box([0, 0, 0], [len * 0.304, 0.008, depth * 0.269], paper)
      b.box([0, 0.006, 0], [len * 0.196, 0.004, 0.008], bronze)
    })
    b.rod([0, height, 0], [0, height + 0.017, 0], 0.042, red, 7)
  })
}

function documentTable(b: Workshop, signs: Signs) {
  const x = -4.702,
    z = -0.419
  b.block(x, z, 0.852, 2.788, -0.01, 1.141)
  b.block(-5.029, z, 0.202, 2.239, 1.109, 2.66)
  b.at([x, 0, z], pi / 2, () => {
    const w = 2.723
    for (const sign of [-1, 1]) {
      const u = sign * 1.193
      for (const v of [-0.283, 0.283]) {
        b.box([u, 0.408, v], [0.129, 0.849, 0.126], brown)
        b.box([u, 0.091, v], [0.145, 0.128, 0.145], bronze)
      }
      b.box([u * 0.808, 0.499, 0], [0.638, 0.648, 0.612], coffee)
      for (let j = 0; j < 3; j++) {
        const cy = 0.305 + j * 0.198
        b.box([u * 0.808, cy, 0.313], [0.619, 0.181, 0.067], b.pick(cypress))
        b.rod([u * 0.808 - 0.063, cy, 0.364], [u * 0.808 + 0.063, cy, 0.364], 0.022, brass, 6)
      }
    }
    b.box([0, 0.819, 0], [w, 0.121, 0.81], cedar, 0.027)
    b.box([0, 0.778, 0.406], [w, 0.026, 0.018], brass)
    b.box([0, 0.718, 0], [1.405, 0.122, 0.624], brown)
    b.box([0, 0.883, 0.02], [1.173, 0.006, 0.681], blue)
    b.contact([0, 0.011, 0], 1.896, 0.67, 0.51)
    for (let i = 0; i < 4; i++)
      b.at(
        [-0.97, 0.892 + 0.019 * i, 0.087],
        i * 0.31,
        () => envelope(b, [0, 0, 0], 0.342, b.pick(oldPapers), i === 3),
        -pi / 2
      )
    b.at([-0.099, 0.895, 0.064], -0.236, () => {
      b.box([0, 0, 0], [0.469, 0.01, 0.46], paper)
      for (let j = 0; j < 6; j++) {
        const len = b.rand(0.163, 0.342)
        b.box([-0.171 + len / 2, 0.006, -0.149 + j * 0.051], [len, 0.003, 0.008], aged)
      }
      b.lathe(
        [0.154, 0.006, 0.154],
        [
          [0, 0.04],
          [0.008, 0.04],
        ],
        red,
        8
      )
    })
    bottle(b, [0.364, 0.885, -0.116], 0.413, 0x225060)
    b.rod([0.364, 1.044, -0.116], [0.503, 1.294, -0.094], 0.006, brass, 5)
    leaf(b, [0.439, 1.174, -0.103], [0.562, 1.376, -0.092], 0.047, [0, 0, 1], paper)
    b.lathe(
      [1.028, 0.883, -0.094],
      [
        [0, 0.122],
        [0.056, 0.139],
        [0.217, 0.154],
        [0.233, 0.173],
        [0.254, 0.149],
      ],
      [brown, blue, brass, bronze],
      9
    )
    for (let i = 0; i < 6; i++) {
      const a = 1.417 * i
      const end: Point = [1.028 + 0.136 * Math.sin(a), b.rand(1.256, 1.433), -0.094 + 0.117 * Math.cos(a)]
      b.rod([1.018, 0.963, -0.094], end, 0.032, b.pick(oldPapers), 7, 0.041)
    }
    b.box([0, 1.889, -0.39], [2.421, 1.336, 0.106], brown, 0.023)
    b.box([0, 1.889, -0.331], [2.371, 1.271, 0.036], brass, 0.012)
    for (const s of [-1, 1]) {
      b.rod([1.092 * s, 2.437, -0.333], [1.092 * s, 2.437, -0.293], 0.031, bronze, 7)
    }
    for (const y of [1.223, 2.544]) b.rod([-1.242, y, -0.301], [1.242, y, -0.301], 0.039, cedar, 8)
    b.at([0.903, 0.887, 0.226], -0.21, () => envelope(b, [0, 0, 0], 0.366), -pi / 2)
  })
  signs.surface([-5.011, 1.889, z], 2.322, 1.228, pi / 2, 401, routeChart)
  b.block(-3.649, -0.275, 0.524, 0.489, 0.011, 0.484)
  b.at([-3.649, 0, -0.275], 0.312, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0.396, 0.243],
        [0.462, 0.274],
        [0.481, 0.252],
      ],
      [blue, cedar],
      10
    )
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3
      b.rod(ring(a, 0.014, 0.253), ring(a, 0.417, 0.146), 0.039, cedar, 6, 0.043)
    }
    b.loop([0, 0.174, 0], 0.211, 0.016, brass, 10, 5)
    b.contact([0, 0.011, 0], 0.373, 0.33, 0.559)
  })
}

/** 用旧邮架夹住晾干的信件，后面仍是玻璃窗的暖光。 */
function drying(b: Workshop) {
  b.at([-3.633, 0, 2.151], pi, () => {
    b.box([0, 1.663, 0], [2.361, 1.466, 0.122], deep)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.431
      b.lit(() => b.box([x, 1.665, 0.079], [0.392, 1.268, 0.079], i === 3 ? 0xdd7e35 : 0xefad62))
    }
    for (const y of [1.058, 1.663, 2.271]) b.box([0, y, 0.131], [2.335, 0.066, 0.079], brown)
    b.box([0, 0.912, 0.136], [2.471, 0.139, 0.435], cedar)
    b.arc([-1.075, 2.284, 0.236], [1.075, 2.161, 0.236], 0.281, 0.015, aged, 11, 5)
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5) / 7
      const x = 2.15 * u - 1.075
      const y = 2.284 - 0.123 * u - 1.124 * u * (1 - u)
      b.at(
        [x, y, 0.238],
        0,
        () => {
          b.box([0, 0.003, 0], [0.038, 0.106, 0.039], b.pick(cypress))
          b.box([0, -0.19, 0], [0.219, 0.339, 0.011], b.pick(oldPapers))
          for (let j = 0; j < 5; j++)
            b.box([-0.014, -0.13 - 0.036 * j, 0.007], [b.rand(0.081, 0.134), 0.006, 0.003], aged)
          b.box([0.058, -0.299, 0.006], [0.056, 0.049, 0.004], i % 2 ? red : blue)
        },
        b.rand(-0.041, 0.063),
        b.rand(-0.244, 0.267)
      )
    }
    b.at([-0.337, 0.997, 0.156], 0.03, () => envelope(b, [0, 0, 0], 0.358), -pi / 2)
    flowerPot(b, [0.764, 0.981, 0.18], 0.537, false)
    b.box([0, 0.401, 0.414], [2.013, 0.115, 0.432], cedar, 0.017)
    for (const s of [-1, 1]) {
      b.box([0.767 * s, 0.201, 0.397], [0.151, 0.411, 0.321], brown)
      b.box([0, 0.491 + 0.139 * (s + 1), 0.266], [1.974, 0.107, 0.116], b.pick(cypress))
    }
  })
  b.block(-3.633, 1.833, 2.296, 0.71, 0.005, 1.463)
}

function conveyor(b: Workshop, gear: Mechanism) {
  const at: Point = [4.637, 0.883, -0.532]
  b.block(at[0], at[2], 0.994, 2.848, -0.021, 2.082)
  b.at(at, -pi / 2, () => {
    b.box([0, -0.45, 0], [2.774, 0.881, 0.868], deep, 0.043)
    b.box([0, -0.02, 0], [2.863, 0.099, 0.939], cedar, 0.013)
    b.box([0, 0.715, -0.376], [2.766, 1.397, 0.189], aqua)
    b.box([0, 1.481, -0.371], [2.881, 0.173, 0.242], brass, 0.039)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.636
      b.box([x, -0.417, 0.42], [0.556, 0.616, 0.091], blue)
      b.box([x, -0.446, 0.466], [0.479, 0.497, 0.031], ink)
      for (let i = 0; i < 6; i++) b.box([x, -0.606 + i * 0.066, 0.496], [0.379, 0.021, 0.029], aqua)
      b.box([x, -0.184, 0.489], [0.271, 0.034, 0.029], brass)
    }
    for (let i = -1; i <= 1; i++) {
      const x = 0.769 * i
      b.box([x, 0.487, -0.254], [0.719, 0.901, 0.186], ink)
      b.box([x, 0.386, -0.136], [0.642, 0.532, 0.064], brown)
      b.box([x, 0.544, -0.081], [0.571, 0.222, 0.074], deep)
      b.box([x, 0.567, -0.039], [0.517, 0.121, 0.036], coffee)
      b.rod([x, 0.914, -0.25], [x, 0.914, -0.084], 0.185, brass, 14)
      b.lit(() =>
        b.rod([x, 0.914, -0.086], [x, 0.914, -0.071], 0.142, i === -1 ? tea : i === 0 ? 0xff9358 : 0x85e2ef, 14)
      )
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.527
        const p = (r: number): Point => [x + Math.sin(a) * r, 0.914 + Math.cos(a) * r, -0.061]
        b.beam(p(0.093), p(0.134), 0.011, 0.012, ink)
      }
      b.rod([x, 0.914, -0.064], [x, 0.914, -0.038], 0.024, red)
      b.rod([x, 1.053, -0.159], [x, 1.496, -0.159], 0.065, copper, 9)
      b.rod([x, 1.263, -0.159], [x, 1.334, -0.159], 0.083, brass, 8)
      for (const sign of [-1, 1]) {
        b.rod([x + sign * 0.26, 0.302, -0.063], [x + sign * 0.26, 0.087, 0.391], 0.021, brass)
        b.beam([x + sign * 0.249, 0.297, -0.093], [x + sign * 0.249, 0.127, 0.326], 0.044, 0.034, cedar)
      }
      for (let j = 0; j < 7; j++) {
        const t = j / 6
        const y = 0.228 - 0.111 * t,
          z = -0.079 + 0.448 * t
        b.rod([x - 0.236, y, z], [x + 0.236, y, z], 0.031, j % 2 ? brass : aged, 6)
      }
      b.rope(
        [
          [x, 1.487, -0.168],
          [x, 1.668, -0.168],
          [x + 0.112, 1.781, -0.168],
          [x + 0.114, 1.954, -0.168],
          [x + 0.114, 2.088, -0.292],
        ],
        0.053,
        copper,
        6
      )
    }
    b.contact([0, -0.87, 0.095], 1.774, 0.657, 0.577)
  })
  const slides: ReturnType<Workshop['finish']>['root'][] = []
  const dials: ReturnType<Workshop['finish']>['root'][] = []
  for (let i = 0; i < 3; i++) {
    const obj = new Workshop('候潮邮局·分信槽' + (i + 1), i + 57)
    obj.at([0, 0, 0], 0, () => envelope(obj, [0, 0, 0], 0.356, [tea, paper, 0xdae2e8][i]), -pi / 2)
    const slot = gear.mount(obj)
    slides.push(slot)
    const hand = new Workshop('候潮邮局·分拣表针' + (i + 1), 167 + i)
    hand.beam([0, -0.021, 0], [0, 0.113, 0], 0.011, 0.009, red)
    const needle = gear.mount(hand)
    needle.position.set(at[0] + 0.048, at[1] + 0.914, at[2] + (i - 1) * 0.769)
    dials.push(needle)
  }
  return (t: number, power: number, u: number, received: number[]) => {
    for (let j = 0; j < 3; j++) {
      const phase = t * 0.151 + j * 0.326
      const f = phase - Math.floor(phase)
      const active = power * smooth(0.0, 0.225, f) * (1 - smooth(0.794, 1, f))
      const receive = smooth(0, 0.852, received[j])
      const collect = smooth(0.13, 0.617, u) * (1 - smooth(0.681, 1, u))
      const pull = Math.min(1, 0.17 * active + 0.716 * receive + 0.326 * collect)
      slides[j].position.set(at[0] - 0.055 - 0.229 * pull, at[1] + 0.261 - 0.072 * pull, at[2] + (j - 1) * 0.769)
      slides[j].rotation.set(0.23, -pi / 2, 0, 'YXZ')
      dials[j].rotation.set(
        0,
        -pi / 2,
        1.357 - 1.071 * power - 1.341 * pull + 0.026 * power * Math.sin(t * 7.83 + j),
        'YXZ'
      )
    }
  }
}

function parcels(b: Workshop) {
  b.block(4.427, -2.414, 1.32, 0.777, 0.006, 1.144)
  parcel(b, [4.471, 0.014, -2.424], 0.017, 1.086, 0.526, 0.652)
  parcel(b, [4.653, 0.538, -2.422], -0.133, 0.527, 0.334, 0.487)
  parcel(b, [4.661, 0.875, -2.4], 0.17, 0.392, 0.216, 0.388)
  sack(b, [4.028, 0.527, -2.379], -1.039, 0.632, true)
  b.block(4.085, 1.682, 1.994, 0.998, -0.018, 0.973)
  b.at([4.169, 0, 1.694], pi, () => {
    b.box([0, 0.177, 0], [1.743, 0.329, 0.861], brown, 0.019)
    b.box([0, 0.264, 0], [1.786, 0.079, 0.883], brass, 0.021)
    for (let i = -1; i <= 1; i++) sack(b, [i * 0.547, 0.336, -0.031], i * 0.312, 0.83, i === 1)
  })
  // 旧梯子靠在后墙上，不占用柜台与邮柜之间的通道。
  b.block(-4.763, -2.866, 0.713, 0.957, 0.008, 2.511)
  for (const sign of [-1, 1]) {
    b.beam([-4.753 + sign * 0.269, 0.023, -2.372], [-4.753 + sign * 0.269, 2.648, -3.259], 0.078, 0.081, cedar)
  }
  for (let j = 0; j < 8; j++) {
    const y = 0.261 + j * 0.303
    b.box([-4.753, y, -2.372 - y * 0.336], [0.611, 0.066, 0.103], b.pick(cypress))
  }
}

function cart(b: Workshop, signs: Signs) {
  const y = 1.932
  signs.inscribe([-3.667, y, 2.811], 0.958, 0.254, '逾潮不候', '木牌')
  b.box([-3.667, y, 2.759], [1.029, 0.314, 0.087], brass, 0.012)
  for (const sign of [-1, 1]) {
    const x = -3.667 + sign * 0.414
    b.rod([x, y + 0.124, 2.752], [x, 2.331, 2.714], 0.011, bronze, 4)
    b.rod([x, y + 0.122, 2.784], [x, y + 0.122, 2.813], 0.022, gold, 6)
  }
  const center: Point = [-3.757, 0.014, 3.187]
  b.block(center[0], center[2], 1.807, 0.919, 0, 1.321, 0.077)
  b.block(-2.586, 3.133, 0.551, 0.864, -0.022, 0.716, 0.11)
  b.at(center, 0.077, () => {
    for (const sign of [-1, 1]) {
      const z = sign * 0.377
      b.box([0.169, 0.345, z], [1.98, 0.074, 0.069], cedar)
      b.beam([0.972, 0.368, z], [1.324, 0.626, z], 0.081, 0.072, brown)
      b.rod([1.267, 0.571, z], [1.382, 0.642, z], 0.054, brass, 7)
      b.detail(() => {
        b.at([-0.098, 0.318, z], 0, () => {
          b.at([0, 0, 0], 0, () => b.loop([0, 0, 0], 0.28, 0.031, ink, 16, 5), pi / 2)
          b.at([0, 0, 0], 0, () => b.loop([0, 0, 0], 0.242, 0.023, cedar, 16, 4), pi / 2)
          for (let i = 0; i < 8; i++) {
            const a = (tau * i) / 8
            b.rod([0, 0, 0], [0.238 * Math.sin(a), 0.238 * Math.cos(a), 0], 0.014, brass, 5)
          }
          b.rod([0, 0, -0.061], [0, 0, 0.053], 0.059, blue, 8)
          b.rod([0, 0, 0.047], [0, 0, 0.074], 0.037, gold, 8)
        })
      })
      b.box([0.686, 0.177, z * 0.744], [0.064, 0.338, 0.066], brown)
    }
    b.rod([1.318, 0.619, -0.379], [1.318, 0.619, 0.379], 0.044, cedar, 7)
    b.box([0, 0.381, 0], [1.658, 0.129, 0.711], deep, 0.021)
    b.box([0, 0.431, 0], [1.662, 0.046, 0.74], brass)
    for (const x of [-0.774, -0.226, 0.267, 0.763]) {
      b.box([x, 0.531, 0.334], [0.047, 0.298, 0.078], cedar)
      b.rod([x, 0.58, 0.369], [x, 0.58, 0.391], 0.019, brass, 5)
    }
    b.box([0, 0.578, 0.355], [1.633, 0.086, 0.057], aqua)
    b.detail(() => plankScars(b, [0, 0.584, 0.386], 1.577, 0.077, 4))
    sack(b, [-0.479, 0.456, -0.066], -0.136, 0.931, true)
    parcel(b, [0.236, 0.453, -0.031], -0.022, 0.816, 0.291, 0.573)
    parcel(b, [0.246, 0.743, -0.039], 0.096, 0.633, 0.267, 0.49)
    parcel(b, [0.277, 1.013, -0.113], -0.071, 0.409, 0.132, 0.332)
    b.at([0.232, 0.855, 0.168], -0.083, () => envelope(b, [0, 0, 0], 0.363), -0.58, -0.177)
    b.contact([0, 0.006, 0], 1.321, 0.688, 0.557)
  })
}

function ceilingMail(b: Workshop) {
  for (const sign of [-1, 1]) {
    const a: Point = [sign * 4.793, 2.923, -2.613],
      c: Point = [sign * 2.489, 2.908, 2.247]
    b.arc(a, c, 0.232, 0.014, bronze, 12)
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8
      const q = add(mix(a, c, t), [0, -4 * t * (1 - t) * 0.232, 0])
      b.rod(q, add(q, [0, -0.068, 0]), 0.017, gold)
      b.at(
        add(q, [0, -0.157, 0]),
        -sign * 1.194,
        () => envelope(b, [0, 0, 0], 0.284, b.pick(oldPapers), true),
        b.rand(-0.118, 0.125),
        b.rand(-0.227, 0.215)
      )
    }
    const x = sign * 3.387
    b.rod([x, 3.087, 1.187], [x, 2.617, 1.187], 0.024, bronze, 6)
    medusa(b, [x, 2.398, 1.187], 0.586)
    b.box([x, 2.974, 1.188], [0.171, 0.051, 0.157], brass)
  }
}

export function wings(b: Workshop, signs: Signs, gear: Mechanism) {
  documentTable(b, signs)
  drying(b)
  parcels(b)
  cart(b, signs)
  ceilingMail(b)
  return conveyor(b, gear)
}
