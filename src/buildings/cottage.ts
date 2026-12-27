import { Workshop, type Point, pi, tau, gold, brass, iron, rim, cord, dark, timber, drift, stone } from './workshop'
import { shell, lantern, barrel, crate, ivy, flowerPot, net, fish, plankScars } from './fittings'
import { gabledRoof, leanTo, chimney } from './roof'
import { furnishings } from './room'
import { nightLights } from './lamplight'
import { household } from './home/almanac'
import { craft } from './home/craft'
import { porch } from './home/porch'

const wall = [0x917567, 0x987360, 0x987764, 0xb48868, 0x846656, 0xa68065, 0x94715c]
const framing = 0x623f34
const span = 3.9
const depth = 3
const eave = 3.213
const ridge = 5.37
const pitch = 2.45 / 4.65
const halfDoor = 1.075

function footing(b: Workshop) {
  b.box([0, -0.326, 0], [7.88, 0.665, 6.053], 0x61545b)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const w = 0.795
      b.box(
        [(i - 4.5) * w, -0.236, side * 3.02],
        [w - 0.014, b.rand(0.626, 0.689), b.rand(0.386, 0.46)],
        b.pick(stone),
        0.047
      )
    }
    for (let j = 0; j < 8; j++) {
      const d = 0.735
      b.box(
        [side * 3.93, -0.249, (j - 3.5) * d],
        [b.rand(0.373, 0.441), b.rand(0.598, 0.661), d - 0.017],
        b.pick(stone),
        0.037
      )
    }
  }
  b.box([0, 0.048, 0], [7.754, 0.076, 5.926], dark)
  for (let j = 0; j < 21; j++) {
    const z = (j - 10) * 0.28
    const cut = b.rand(-2.01, 2.12)
    for (const [a, c] of [
      [-3.85, cut - 0.006],
      [cut + 0.006, 3.85],
    ]) {
      const len = c - a
      b.box([(a + c) / 2, 0.059, z], [len, 0.082, 0.273], b.pick(timber))
      if (j % 2 === 0) {
        b.at([(a + c) / 2, 0.101, z], 0, () => plankScars(b, [0, 0, 0], len, 0.273, 4), -pi / 2)
      }
    }
  }
  for (let j = 0; j < 2; j++) {
    const z = 3.751 - j * 0.354
    const w = 2.83 - j * 0.28
    b.box([0, -0.089 + j * 0.034, z], [w, 0.24, 0.462], 0x928b8c, 0.035)
    b.box([0, 0.023 + j * 0.041, z], [w + 0.05, 0.051, 0.465], j ? 0xb7ada0 : 0xbeb3a4, 0.015)
  }
  b.box([0, 0.065, 3.111], [2.229, 0.09, 0.331], 0xad7447, 0.021)
}

function wallSection(b: Workshop, x1: number, x2: number, y1: number, y2: number) {
  const width = x2 - x1
  const height = y2 - y1
  if (width <= 0.001 || height <= 0.001) return
  const n = Math.ceil(width / 0.32)
  const w = width / n
  const cy = (y1 + y2) / 2
  b.box([(x1 + x2) / 2, cy, -0.097], [width, height, 0.082], 0x533a34)
  for (let i = 0; i < n; i++) {
    const x = x1 + w * (i + 0.5)
    b.box([x, cy, -0.034], [w - 0.011, height, 0.086], b.pick(wall), 0, y1 < 0.4 ? 0.59 : 0.87)
    if (height >= 1.14) plankScars(b, [x, cy, 0.011], height, w, 4, true)
    b.box([x, cy, -0.135], [w - 0.01, height, 0.046], b.pick(timber))
  }
}

function windowFrame(b: Workshop, x: number, y: number, w: number, h: number, shutters: boolean) {
  b.at([x, y, 0], 0, () => {
    for (const side of [-1, 1]) {
      b.box([0, (side * h) / 2, -0.046], [w + 0.316, 0.121, 0.322], framing)
      b.box([(side * w) / 2, 0, -0.046], [0.128, h + 0.06, 0.323], 0x76513e)
      b.box([side * (w / 2 - 0.096), 0, 0.003], [0.066, h - 0.088, 0.072], 0xc4814c)
      b.box([0, side * (h / 2 - 0.093), 0.004], [w - 0.139, 0.071, 0.077], 0xb17b53)
      if (shutters) {
        b.at([side * (w / 2 + 0.372), 0, 0.081], side * -0.13, () => {
          for (let i = 0; i < 3; i++) {
            b.box([(i - 1) * 0.181, 0, 0], [0.172, h + 0.038, 0.071], b.pick([0x326875, 0x396b73, 0x447780]))
          }
          for (const k of [-1, 1]) {
            b.box([0, k * h * 0.325, 0.052], [0.552, 0.062, 0.041], 0x275666)
            b.box([-0.221 * side, k * h * 0.325, 0.081], [0.149, 0.053, 0.023], iron)
          }
        })
      }
    }
    b.box([0, 0, -0.01], [0.059, h - 0.163, 0.088], 0xca8352)
    b.box([0, 0.039, -0.015], [w - 0.134, 0.059, 0.084], 0xc27b49)
    b.box([0, -h / 2 - 0.045, 0.091], [w + 0.324, 0.088, 0.364], 0x9b6244, 0.014)
    // 对开棉帘用交错折面和收紧的帘腰构造，不挡住房内外视线。
    for (const side of [-1, 1]) {
      const q = (i: number, j: number): Point => [
        side * (w / 2 - 0.044 - i * [0.047, 0.021, 0.061][j]),
        [-h / 2, -0.152, h / 2][j],
        -0.13 + (i % 2 ? -0.071 : 0) - 0.031 * j,
      ]
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 6; i++) b.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), 0xf3dbb3, 0.72, 0.94)
      }
      b.box([side * (w / 2 - 0.121), -0.152, -0.173], [0.184, 0.054, 0.096], 0xae7937)
    }
  })
}

type Opening = { x: number; width: number; door?: boolean; shutters?: boolean }
function wallFace(b: Workshop, half: number, openings: Opening[]) {
  let prev = -half
  for (const hole of openings) {
    const a = hole.x - hole.width / 2,
      c = hole.x + hole.width / 2
    wallSection(b, prev, a, 0.063, eave)
    if (hole.door) wallSection(b, a, c, 2.694, eave)
    else {
      wallSection(b, a, c, 0.063, 1.084)
      wallSection(b, a, c, 2.315, eave)
      windowFrame(b, hole.x, 1.699, hole.width, 1.231, hole.shutters ?? false)
    }
    prev = c
  }
  wallSection(b, prev, half, 0.063, eave)
  b.box([0, 3.162, -0.066], [half * 2 + 0.274, 0.249, 0.281], framing)
  if (openings.some((h) => h.door)) {
    for (const side of [-1, 1]) {
      b.box([side * ((half + halfDoor) / 2), 0.22, -0.026], [half - halfDoor, 0.198, 0.253], 0x6a483d)
      b.box([side * ((half + halfDoor) / 2), 0.385, -0.012], [half - halfDoor, 0.096, 0.158], 0x825741)
    }
  } else {
    b.box([0, 0.22, -0.026], [half * 2 + 0.05, 0.198, 0.243], 0x6a483d)
    b.box([0, 0.385, -0.012], [half * 2 + 0.05, 0.096, 0.178], 0x825741)
  }
}

function gable(b: Workshop) {
  const peak = ridge - 0.073
  for (const side of [0.0, -0.121]) b.tri([-span, 3.113, side], [span, 3.113, side], [0, peak, side], 0x604639)
  for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 0.299
    const y = peak - Math.abs(x) * pitch
    b.box([x, (y + 3.11) / 2, -0.02], [0.286, y - 3.11, 0.063], b.pick(wall))
  }
  for (const i of [-1, 1]) {
    b.beam([0, peak - 0.143, 0.117], [4.043 * i, peak - 0.143 - 4.043 * pitch, 0.117], 0.23, 0.185, framing)
    b.beam([i * 3.305, 3.109, 0.058], [i * 0.861, 4.678, 0.058], 0.184, 0.168, 0x604334)
    b.box([i * 0.87, 3.938, 0.051], [0.134, 1.421, 0.18], framing)
  }
  // 舷窗的轮辐与贝壳和七格潮钟呼应。
  b.rod([0, 3.979, 0.033], [0, 3.979, 0.171], 0.564, framing, 12)
  b.rod([0, 3.979, 0.167], [0, 3.979, 0.195], 0.478, 0xa36e41, 12)
  b.rod([0, 3.979, 0.191], [0, 3.979, 0.209], 0.413, 0x25445e, 12)
  for (let i = 0; i < 7; i++) {
    const t = (i * tau) / 7
    b.beam([0, 3.979, 0.224], [Math.sin(t) * 0.421, 3.979 + Math.cos(t) * 0.421, 0.224], 0.036, 0.036, 0xd79c56)
  }
  b.rod([0, 3.979, 0.209], [0, 3.979, 0.258], 0.124, brass, 8)
  b.rod([0, 3.979, 0.254], [0, 3.979, 0.269], 0.078, gold, 8)
}

function door(b: Workshop) {
  for (const i of [-1, 1]) {
    b.box([i * 1.129, 1.43, 3.012], [0.218, 2.758, 0.348], framing, 0.026, 0.69)
    b.box([i * 1.051, 1.403, 3.135], [0.078, 2.635, 0.15], 0xa26542)
    b.box([i * 1.115, 0.281, 3.052], [0.231, 0.358, 0.313], 0x5d4344)
  }
  b.box([0, 2.732, 3.037], [2.893, 0.237, 0.411], 0x714734, 0.022)
  b.box([0, 2.597, 3.053], [2.225, 0.074, 0.208], 0xbe8351)
  b.box([0, 2.943, 3.177], [1.315, 0.361, 0.111], 0x3e6573, 0.035)
  for (const i of [-1, 1]) {
    b.box([i * 0.406, 2.944, 3.242], [0.284, 0.015, 0.018], gold)
    b.rod([i * 0.553, 2.945, 3.25], [i * 0.553, 2.945, 3.273], 0.029, brass, 6)
  }
  shell(b, [0, 2.917, 3.238], 0.298)
  const swing = -2.539
  b.at([-1.064, 0.127, 3.157], swing, () => {
    b.box([1.019, 1.211, 0], [2.04, 2.437, 0.083], dark)
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * 0.254
      b.box([x, 1.211, 0], [0.241, 2.415, 0.118], b.pick(drift), 0, 0.62)
      b.at([x, 1.211, -0.061], pi, () => plankScars(b, [0, 0, 0], 2.314, 0.231, 5, true))
    }
    for (const side of [-1, 1]) {
      for (const y of [0.302, 2.087]) {
        b.box([1.015, y, side * 0.08], [2.075, 0.168, 0.076], 0x7d5139)
        b.box([0.457, y, side * 0.132], [0.955, 0.095, 0.034], iron)
        for (let j = 0; j < 3; j++)
          b.rod([0.12 + j * 0.327, y, side * 0.149], [0.12 + j * 0.327, y, side * 0.163], 0.026, rim, 6)
      }
      b.box([1.731, 1.086, 0.083 * side], [0.193, 0.31, 0.067], iron, 0.012)
      b.rod([1.73, 1.157, 0.116 * side], [1.73, 1.157, 0.214 * side], 0.043, brass, 8, 0.049)
      b.at([1.73, 1.051, 0.215 * side], 0, () => b.loop([0, 0, 0], 0.112, 0.019, gold, 11), pi / 2)
    }
    b.beam([0.145, 0.39, 0.095], [1.895, 2.024, 0.095], 0.145, 0.068, 0x805034)
  })
  b.block(-1.064 + Math.cos(swing) * 1.017, 3.157 - Math.sin(swing) * 1.017, 2.068, 0.179, 0.11, 2.569, swing)
  b.box([1.433, 2.49, 3.044], [0.143, 0.589, 0.112], iron, 0.014)
  b.rod([1.433, 2.544, 3.078], [1.433, 2.544, 3.571], 0.031, iron)
  b.rod([1.433, 2.304, 3.078], [1.433, 2.544, 3.353], 0.024, iron)
  b.rod([1.433, 2.544, 3.538], [1.433, 2.386, 3.538], 0.017, brass)
  lantern(b, [1.433, 2.098, 3.538], 1.173)
}

function outside(b: Workshop) {
  barrel(b, [-3.497, 0, 3.568], 1.055)
  crate(b, [-4.399, -0.015, 2.245], -0.177, 0.97)
  crate(b, [-4.443, 0.613, 2.203], 0.044, 0.839)
  barrel(b, [-4.387, -0.042, 1.205], 0.974, false)
  b.block(-3.497, 3.568, 0.828, 0.827, -0.067, 1.023)
  b.block(-4.419, 1.775, 0.886, 1.813, -0.068, 1.169)
  b.at([-4.159, 1.751, -1.368], -pi / 2, () => {
    b.arc([-0.964, 0.174, 0], [0.969, 0.179, 0], 0.137, 0.019, cord)
    for (let i = -2; i < 3; i++) {
      const x = i * 0.364
      const y = 0.032 + x * x * 0.145
      b.rod([x, y, 0], [x, y - 0.179, 0], 0.011, cord, 4)
      fish(b, [x, y - 0.442, 0], b.rand(-0.45, 0.32), b.rand(1.05, 1.245), true, 0, -pi / 2)
    }
  })
  b.box([4.324, 0.419, 1.585], [0.614, 0.104, 2.396], 0xaa754e, 0.021)
  for (let j = 0; j < 2; j++) b.box([4.331, 0.071, 0.634 + j * 1.902], [0.429, 0.653, 0.128], 0x724735)
  b.block(4.327, 1.589, 0.649, 2.415, -0.086, 0.477)
  b.detail(() => net(b, [4.022, 2.199, 1.63], 2.359, 0.894, pi / 2))
  b.at([3.92, 0.972, -1.599], pi / 2, () => flowerPot(b, [-0.224, 0.011, 0.171], 0.524))
  for (const [x, z, s] of [
    [1.808, 3.581, 0.939],
    [2.388, 3.714, 0.679],
    [3.615, 3.522, 1.054],
    [-4.088, 3.1, 0.667],
  ]) {
    flowerPot(b, [x, -0.021, z], s)
    b.block(x, z, 0.498 * s, 0.465 * s, -0.028, 0.473 * s)
  }
  ivy(b, [3.783, 3.372, 3.204], 2.769, 0.644)
  ivy(b, [4.123, 3.268, 2.913], 1.411, 0.923, pi / 2)
  ivy(b, [-3.857, 3.338, -3.221], 2.004, 0.532, pi)
  ivy(b, [-4.024, 3.177, -2.793], 1.681, 0.842, -pi / 2)
  ivy(b, [-1.322, 4.733, 3.77], 1.159, 0.516)
  ivy(b, [3.075, 3.835, 3.754], 1.234, 0.78)
  ivy(b, [3.93, 3.102, -1.766], 0.541, 0.781, pi / 2)
}

export function cottage() {
  const b = new Workshop('潮药小屋', 7213)
  footing(b)
  b.at([0, 0, depth], 0, () => {
    wallFace(b, span, [
      { x: 0, width: 2 * halfDoor, door: true },
      { x: 2.563, width: 1.352 },
    ])
    gable(b)
  })
  b.at([0, 0, -depth], pi, () => {
    wallFace(b, span, [{ x: 2.293, width: 1.469, shutters: true }])
    gable(b)
  })
  for (const side of [-1, 1]) {
    b.at([side * span, 0, 0], (side * pi) / 2, () => {
      wallFace(b, depth, [{ x: side > 0 ? 1.507 : 0.217, width: 1.379 }])
    })
    for (const j of [-1, 1]) {
      b.box([side * span, 1.549, depth * j], [0.263, 3.198, 0.277], 0x70483b, 0.021, 0.62)
      b.box([side * span, 0.387, depth * j], [0.283, 0.117, 0.309], iron)
    }
    b.block(side * 3.838, 0, 0.299, 6.219, -0.631, 3.368)
    b.block(side * 2.485, 2.976, 2.888, 0.303, -0.603, 3.377)
    b.box([side * 3.375, 3.124, 0], [0.213, 0.213, 6.678], 0x56372e)
  }
  for (const z of [-2.734, -0.35, 2.697]) {
    b.box([0, 3.377, z], [6.8, 0.17, 0.162], 0x734832)
    b.box([0, 4.288, z], [0.137, 1.725, 0.144], 0x664334)
    b.beam([-1.776, 3.465, z], [0, 4.695, z], 0.156, 0.123, 0x69412e)
    b.beam([1.776, 3.465, z], [0, 4.695, z], 0.156, 0.123, 0x714632)
  }
  b.block(0, -2.944, 7.886, 0.28, -0.617, 3.313)
  b.block(0, 2.98, 2.195, 0.369, 2.566, 3.419)
  b.block(0, 0, 7.873, 6.212, 3.361, 5.332)
  for (const side of [-1, 1]) {
    b.block(side * 4.184, 0, 1.023, 7.461, 2.775, 3.461)
    b.block(0, side * 3.364, 7.593, 0.774, 3.054, 5.434)
  }
  door(b)
  gabledRoof(b, [0, ridge, 0], 9.3, 7.472, 2.45)
  leanTo(b)
  chimney(b)
  b.detail(() => furnishings(b))
  outside(b)
  b.detail(() => {
    household(b)
    craft(b)
    porch(b)
  })
  return nightLights(b.finish(37), [
    [1.433, 2.098, 3.538, 2.42, 1.035],
    [2.609, 1.793, 3.132, 1.845, 0.391],
    [0, 3.1, -0.35, 4.963, 0.538],
    [2.42, 1.229, 1.144, 1.507, 1.513],
    [2.36, 0.536, -1.964, 2.411, 2.343],
    [2.36, 1.543, -1.837, 1.512, 0.394],
    [-3.272, 1.147, 0.653, 2.254, 0.623],
  ])
}
