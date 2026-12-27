import { type Workshop, type Point, add, ring, pi, tau, gold, brass, iron, cord } from '../workshop'
import { plankScars, shell } from '../fittings'
import { type Market, blue, warm, wood, ochre, tar, lantern, marker, creel } from './objects'
import { hanging, header, school } from './print'
import { paint, tide } from '../printing'

function marketSign({ b, cloth }: Market) {
  const size = 1.872
  b.box([0, 2.849, 1.342], [size + 0.135, 0.572, 0.106], wood, 0.034)
  b.box([0, 2.853, 1.398], [size + 0.063, 0.509, 0.054], ochre, 0.021)
  b.box([0, 2.849, 1.428], [size, 0.461, 0.012], blue)
  for (const s of [-1, 1]) {
    b.box([0.756 * s, 2.608, 1.227], [0.071, 0.724, 0.139], tar)
    b.beam([0.756 * s, 2.436, 0.437], [0.756 * s, 2.919, 1.251], 0.067, 0.082, wood)
    for (const y of [2.651, 3.051]) b.rod([s * 0.892, y, 1.401], [s * 0.892, y, 1.454], 0.017, brass, 5)
    b.box([0.928 * s, 2.565, 1.35], [0.121, 0.048, 0.14], brass, 0.012)
  }
  b.box([0, 3.142, 1.333], [size + 0.216, 0.04, 0.176], tar, 0.014)
  b.box([0, 3.163, 1.339], [size + 0.234, 0.021, 0.19], brass)
  const sign = cloth.stamp(586, 144, header)
  cloth.front(sign, [0, 2.849, 1.437], size, 0.46)
  b.detail(() => {
    b.at([0, 2.849, 1.286], pi, () => plankScars(b, [0, 0, 0], 1.732, 0.371, 17))
    for (const x of [-0.754, 0.754]) {
      for (const y of [2.77, 2.955]) b.rod([x, y, 1.216], [x, y, 1.133], 0.023, brass, 5)
    }
  })
}

/** 方秤杆、滑动秤砣和三根等长秤绳。秤盘正下方是备好的砧板。 */
function balance(b: Workshop) {
  const at: Point = [0.801, 2.024, 0.789]
  b.at(at, 0, () => {
    b.rod([0, 0.034, 0], [0, 0.417, 0], 0.014, iron, 5)
    b.rod([-0.469, -0.022, 0], [0.38, 0.021, 0], 0.023, wood, 7, 0.029)
    b.at([0, 0.027, 0], 0, () => b.loop([0, 0, 0], 0.047, 0.011, brass, 8, 4), pi / 2)
    for (let i = 0; i < 8; i++) {
      const x = -0.422 + 0.05 * i
      b.rod([x, x * 0.049, 0], [x + 0.009, x * 0.049, 0], 0.024, i % 2 ? gold : brass, 6)
    }
    b.rod([-0.308, -0.03, 0], [-0.308, -0.158, 0], 0.009, cord, 4)
    b.lathe(
      [-0.308, -0.168, 0],
      [
        [-0.124, 0.069],
        [-0.101, 0.068],
        [-0.017, 0.043],
        [0.024, 0.027],
      ],
      [brass, iron, brass],
      7
    )
    const pan: Point = [0.322, -0.534, 0]
    b.lathe(
      pan,
      [
        [0, 0.087],
        [0.011, 0.126],
        [0.06, 0.213],
        [0.077, 0.211],
        [0.077, 0.201],
        [0.026, 0.117],
      ],
      [iron, brass, ochre, gold, brass],
      12
    )
    for (let j = 0; j < 3; j++) {
      const q = add(pan, ring((j * tau) / 3, 0.071, 0.203))
      b.rod([0.322, 0.023, 0], q, 0.007, cord, 4)
    }
    b.lathe(
      [0.322, 0.01, 0],
      [
        [-0.044, 0.023],
        [0.022, 0.032],
        [0.052, 0.019],
      ],
      gold,
      6
    )
  })
}

function tea(b: Workshop) {
  b.at([-1.71, 0.901, -0.536], -0.19, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.169],
        [0.015, 0.181],
        [0.037, 0.181],
        [0.038, 0.169],
        [0.027, 0.158],
      ],
      [tar, brass, wood, tar],
      10
    )
    b.lathe(
      [-0.042, 0.026, -0.036],
      [
        [0, 0.049],
        [0.02, 0.08],
        [0.086, 0.096],
        [0.131, 0.064],
        [0.145, 0.077],
        [0.16, 0.048],
        [0.19, 0.028],
      ],
      [wood, 0x596856, blue, warm, blue, brass],
      10
    )
    b.rod([0.011, 0.084, -0.037], [0.065, 0.125, -0.038], 0.038, blue, 6, 0.026)
    b.rod([0.065, 0.124, -0.038], [0.116, 0.143, -0.035], 0.026, blue, 6, 0.019)
    b.rope(
      [
        [-0.101, 0.065, -0.034],
        [-0.154, 0.071, -0.034],
        [-0.17, 0.109, -0.036],
        [-0.158, 0.144, -0.036],
        [-0.095, 0.141, -0.035],
      ],
      0.012,
      wood,
      5
    )
    b.lathe(
      [0.087, 0.029, 0.065],
      [
        [0, 0.032],
        [0.044, 0.049],
        [0.058, 0.048],
        [0.061, 0.042],
        [0.054, 0.042],
      ],
      [blue, warm, 0xe6a24d, warm, tar],
      8
    )
  })
}

/** 老周摊前保留一只小瓷碗，空碗边是一条手绘小鱼。 */
function catBowl(b: Workshop) {
  b.at([-1.591, 0.465, 0.186], -0.24, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.088],
        [0.021, 0.096],
        [0.093, 0.165],
        [0.117, 0.169],
        [0.126, 0.165],
        [0.124, 0.154],
        [0.048, 0.116],
      ],
      [wood, 0xf8dba4, blue, warm, blue, warm],
      12
    )
    b.rod([0, 0.048, 0], [0, 0.051, 0], 0.116, warm, 12)
    b.tri([-0.073, 0.053, 0], [0.061, 0.053, 0.031], [0.061, 0.053, -0.031], blue)
    b.tri([0.051, 0.053, 0], [0.084, 0.053, 0.036], [0.084, 0.053, -0.036], blue)
  })
}

function waveRail({ b, cloth }: Market) {
  const band = cloth.stamp(476, 56, (c, w, h) => {
    paint(c, w, h, '#317074')
    tide(c, w, h, 34, 41, '#2b676b', '#70aca0')
    c.fillStyle = '#be904b'
    c.fillRect(0, h - 4, w, 4)
    c.fillRect(0, 0, w, 4)
  })
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.286
    b.box([x, 0.196, 1.463], [1.281, 0.151, 0.019], blue)
    cloth.front(band, [x, 0.196, 1.475], 1.271, 0.144)
  }
  for (const x of [-1.943, -0.632, 0.632, 1.943]) {
    b.box([x, 0.367, 1.421], [0.076, 0.657, 0.071], wood)
    for (const y of [0.196, 0.616]) b.rod([x, y, 1.425], [x, y, 1.487], 0.018, brass, 6)
  }
  b.box([0, 0.739, 1.464], [4.074, 0.039, 0.037], ochre)
}

function pennant({ b, cloth }: Market) {
  const stamp = cloth.stamp(137, 483, hanging)
  const reverse = cloth.stamp(94, 291, (c, w, h) => {
    paint(c, w, h, '#326269')
    tide(c, w, h, 0.23 * w, h * 0.881, '#256575', '#d7c78c')
    school(c, w * 0.5, h * 0.283, w * 0.426, '#f7d99e')
  })
  b.beam([-2.208, 2.604, -0.983], [-2.208, 2.604, -0.042], 0.041, 0.039, wood)
  b.block(-2.187, -0.579, 0.168, 0.653, 1.038, 2.628)
  for (const z of [-0.894, -0.198]) {
    b.rod([-2.055, 2.553, z], [-2.231, 2.604, z], 0.024, brass, 5)
  }
  for (const sheet of [stamp, reverse]) {
    cloth.grid(
      sheet,
      7,
      9,
      (u, v) => [
        (sheet === reverse ? -2.183 : -2.191) - 0.036 * Math.sin(u * 3.1 * pi + 0.233 * v) - 0.049 * (1 - v),
        2.598 - (1 - v) * (1.487 + 0.04 * Math.sin(6 * u)),
        -0.871 + 0.564 * u + 0.052 * (1 - v),
      ],
      (u, v) => (1 - v) ** 1.39 * (0.133 + 0.041 * u)
    )
  }
  const red = cloth.stamp(256, 96, (c, w, h) => {
    paint(c, w, h, '#bd4832')
    c.fillStyle = '#f9c774'
    c.fillRect(0, 4, w, 3)
    c.fillRect(0, h - 7, w, 3)
    school(c, w * 0.469, h * 0.521, w * 0.301, '#ffecb8')
  })
  b.rod([-2.06, 3.061, -1.127], [-2.06, 4.036, -1.127], 0.033, wood, 6, 0.026)
  b.lathe(
    [-2.06, 4.031, -1.127],
    [
      [-0.021, 0.034],
      [0.018, 0.064],
      [0.097, 0.013],
    ],
    [brass, gold],
    6
  )
  cloth.grid(
    red,
    10,
    3,
    (u, v) => [
      -2.032 + u * (1.17 - 0.193 * Math.sin(v * pi)),
      3.553 + 0.397 * v - 0.112 * u,
      -1.127 + 0.068 * Math.sin(u * 2 * pi) + 0.32 * u,
    ],
    (u) => 0.209 * u
  )
}

export function portico(m: Market) {
  const { b, lamps } = m
  marketSign(m)
  waveRail(m)
  pennant(m)
  lamps.push([1.768, 1.779, 1.28, 2.238, 1.29])
  lamps.push([0.239, 1.238, 1.452, 1.843, 0.641], [-1.184, 2.474, 1.452, 2.486, 0.425])
  b.rod([-2.071, 2.425, 1.212], [-2.077, 2.425, 1.582], 0.036, wood, 6)
  lantern(m, [-2.077, 2.424, 1.517], 1.043, true, 0.269)
  b.rod([-2.063, 2.718, -1.101], [-2.063, 2.718, -1.614], 0.027, tar, 6)
  lantern(m, [-2.063, 2.718, -1.546], 0.833, false, 0.18)
  b.detail(() => {
    marker(m, -1.285, 0.961, 1.442, '银鲳', '三文', -0.015)
    marker(m, -0.151, 0.948, 1.434, '鱼干', '五文', 0.027)
    marker(m, 1.091, 0.921, 1.426, '代切', '不收钱', -0.096)
    balance(b)
    tea(b)
    catBowl(b)
    creel(b, [1.529, 1.207, -0.717], 0.719, '杨梅', 0.1)
    for (const s of [-1, 1]) shell(b, [s * 1.784, 0.454, 1.421], 0.184, gold)
    b.contact([0, 0.016, 0.987], 2.672, 0.791, 0.492)
    b.contact([-1.62, 0.016, -0.323], 0.822, 1.141, 0.522)
  })
}
