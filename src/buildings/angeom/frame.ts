import { Workshop, type Point, add, mix, ring, pi, gold, iron, brass, cord, drift, timber, dark } from '../workshop'
import { nightLights } from '../lamplight'
import { lantern, lampShells, plankScars, shell } from '../fittings'
import { marks, paintMarks } from './emblem'
import { crest } from './crest'
import { basketOfLilies, bobber, creel, flaxCoil, handNet, hook, pail, reel, starfish, tin, whelk } from './gear'
import { stands, type AnglingPlace } from './layout'

const peg = 0x61392d
const honey = 0xc58b49
const salt = 0xffefcd
const coral = 0xda4c2b
const kelp = 0x33675b
const baseZ = -0.057

/** 台面取局部水平高度，左右柱脚深度按实地截面制作，避免湖坡顶角冒进花筐。 */
const profiles = {
  bay: { deck: 0.158, middle: 0.922, width: 0.801, high: 1.308, seed: 720002 },
  lake: { deck: 0.337, middle: 0.978, width: 0.745, high: 1.36, seed: 720100 },
  east: { deck: 0.173, middle: 0.887, width: 0.694, high: 1.246, seed: 720820 },
} as const

// 每侧依次为立柱、前脚、后脚。苔石的表面和沙面高度场不同，记录实测高度与横纵坡度。
const feet = {
  bay: [
    [-0.071, 0.164, -0.016],
    [-0.071, 0.148, -0.049],
    [-0.064, 0.172, -0.016],
    [-0.028, -0.148, -0.082],
    [-0.051, -0.156, -0.107],
    [-0.026, -0.148, 0.057],
  ],
  lake: [
    [0.154, -0.418, 0.254],
    [0.21, -0.426, 0.262],
    [0.106, -0.385, 0.238],
    [-0.172, -0.377, 0.246],
    [-0.096, -0.369, 0.27],
    [-0.201, -0.393, 0.262],
  ],
  east: [
    [0.046, -0.139, 0.098],
    [0.065, -0.131, 0.098],
    [0.031, -0.131, 0.09],
    [-0.056, -0.131, 0.094],
    [-0.035, -0.131, 0.094],
    [-0.065, -0.131, 0.094],
  ],
}
function pillarFoot(b: Workshop, id: AnglingPlace, x: number, z: number, index: number, top: number, low: boolean) {
  const [h, dx, dz] = feet[id][x < 0 ? index : index + 3]
  const pitch = -Math.atan(dz),
    roll = Math.atan(dx / Math.cos(pitch))
  const main = index === 0
  const depth = main ? 0.055 : 0.044
  b.rod(
    [x, h - depth, z],
    [x, top, z],
    main ? 0.044 : 0.042,
    main ? b.pick(timber) : peg,
    main ? 9 : 7,
    main ? 0.037 : 0.042
  )
  b.at([x, h + 0.0047, z], 0, () => b.contact([0, 0, 0], 0.144, 0.156, 0.512, low ? 7 : 10), pitch, roll)
  if (top - h > 0.107)
    b.detail(() => {
      b.rod(
        [x, h - 0.017, z],
        [x, h + 0.046, z],
        0.045,
        id === 'east' ? 0x61513b : id === 'lake' ? 0x626538 : 0x626344,
        7,
        0.046,
        false
      )
      if (main) b.rod([x, h + 0.037, z], [x, h + 0.056, z], 0.047, iron, 9, 0.046, false)
    })
}

function seasoned(b: Workshop, x: number, z: number, h: number, low: boolean) {
  if (low) return
  b.detail(() => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.35,
        t = b.rand(0.14, 0.91),
        y = h + t * 0.409
      const point = (dy: number, da: number) => add([x, y, z], ring(a + da, dy, 0.043))
      b.tri(
        point(-b.rand(0.06, 0.117), 0.03),
        point(0.017, -0.015),
        point(0.035, 0.12),
        b.pick([0x693e2a, 0xc98d5a, 0x76513a])
      )
    }
  })
}

function wrappings(b: Workshop, p: Point, r: number, low: boolean) {
  if (low) b.rod(add(p, [0, -0.021, 0]), add(p, [0, 0.023, 0]), r + 0.005, cord, 8, r + 0.005, false)
  else {
    b.rod(add(p, [0, -0.024, 0]), add(p, [0, 0.023, 0]), r + 0.004, honey, 8, r + 0.004, false)
    b.detail(() => {
      for (const d of [-0.016, 0.002, 0.019]) b.loop(add(p, [0, d, 0]), r, 0.008, cord, 9, 4)
      b.rod(add(p, [-r, -0.022, r * 0.542]), add(p, [r, 0.023, r * 0.522]), 0.006, cord, 5)
    })
  }
}
function rack(b: Workshop, id: AnglingPlace, low: boolean) {
  const tone = marks[id]
  const { deck, width, high, middle } = profiles[id]
  const { depth: d, width: w } = stands[id]
  const span = w - 0.023,
    step = (d - 0.027) / 4
  const side = width * 0.505 + 0.039
  const upper = middle + (width * 120) / 612 + 0.045
  const lower = middle - (width * 120) / 612 - 0.019
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * step
    b.box(
      [b.rand(-0.005, 0.005), deck - 0.023, z],
      [span - b.rand(0, 0.019), 0.046, step - 0.003],
      b.pick(drift),
      0.004
    )
    if (!low)
      b.detail(() => {
        b.at([0, deck + 0.001, z], 0, () => plankScars(b, [0, 0, 0], span - 0.091, step - 0.016, 5), -pi / 2)
        for (const s of [-1, 1]) {
          const v = side * s - 0.019 * s
          b.rod([v, deck - 0.004, z], [v, deck + 0.004, z], 0.007, dark, 5)
        }
      })
  }
  for (const s of [-1, 1]) {
    const x = s * side
    const cap = s < 0 ? high : upper + 0.054
    pillarFoot(b, id, x, baseZ, 0, cap + 0.025, low)
    seasoned(b, x, baseZ, deck, low)
    b.rod([x, cap - 0.016, baseZ], [x, cap + 0.039, baseZ], 0.043, tone.paint, 9, 0.039, false)
    b.detail(() => b.rod([x, cap + 0.025, baseZ], [x, cap + 0.041, baseZ], 0.045, brass, 9, 0.039))
    b.rod([x, cap + 0.039, baseZ], [x, cap + 0.06, baseZ], 0.038, gold, 9, 0.009)
    if (s < 0) b.rod([x, cap - 0.018, baseZ], [x, cap - 0.018, 0], 0.014, brass, 6)
    wrappings(b, [x, cap - 0.052, baseZ], 0.042, low)
    wrappings(b, [x, lower - 0.033, baseZ], 0.045, low)
    b.detail(() => {
      b.rod([x, deck - 0.016, baseZ], [x, deck + 0.059, baseZ], 0.049, tone.paint, 9, 0.049, false)
      b.rod([x, deck + 0.051, baseZ], [x, deck + 0.066, baseZ], 0.052, brass, 9)
    })
    b.box([x * 0.936, deck - 0.072, 0], [0.083, 0.078, d - 0.046], peg, 0.002)
    const lean: Point = [x, deck + 0.407, baseZ],
      sole: Point = [x, deck - 0.044, d * 0.406]
    b.beam(lean, sole, 0.041, 0.051, b.pick(drift))
    b.detail(() => {
      const outside = add(mix(lean, sole, 0.127), [0, 0, 0.023])
      b.beam(mix(lean, sole, 0.796), mix(lean, sole, 0.891), 0.052, 0.059, tone.paint)
      b.beam(mix(lean, sole, 0.754), mix(lean, sole, 0.79), 0.053, 0.06, brass)
      b.rod(add(outside, [0, 0.017, 0]), add(outside, [0, 0.023, 0.023]), 0.011, brass, 6)
    })
    b.beam([x, deck + 0.25, baseZ], [x, deck - 0.043, -d * 0.391], 0.046, 0.044, tone.paint)
    const v = x * 0.936
    pillarFoot(b, id, v, d * 0.334, 1, deck - 0.049, low)
    pillarFoot(b, id, v, -d * 0.353, 2, deck - 0.049, low)
    b.detail(() => {
      for (const z of [-d * 0.345, d * 0.326]) {
        b.rod([v, deck - 0.109, z], [v, deck - 0.076, z], 0.047, iron, 7, 0.047, false)
        b.rod([x - s * 0.01, deck - 0.069, z], [s * (span * 0.499), deck - 0.069, z], 0.013, brass, 6)
      }
    })
  }

  // 青漆木框把潮水隔在两面铜牌之间，牌面与板芯留缝防止远望时闪烁。
  const h = (width * 240) / 612
  const p: Point = [0, middle, baseZ]
  b.box(p, [width + 0.028, h + 0.034, 0.122], tone.shade, 0.008)
  for (const s of [-1, 1]) {
    const y = middle + (h * 0.5 + 0.018) * s
    b.box([0, y, baseZ], [width + 0.067, 0.032, 0.141], tone.paint, 0.006)
    b.box([0, y + s * 0.017, baseZ], [width + 0.092, 0.009, 0.15], honey)
    b.detail(() => {
      for (const dir of [-1, 1]) {
        const z = baseZ + 0.071 * dir
        b.box([0, y, z], [width + 0.062, 0.009, 0.006], brass)
        const x = s * (width * 0.5 + 0.012)
        b.box([x, middle, z], [0.015, h, 0.013], honey, 0.003)
        for (const t of [-1, 1]) {
          const head: Point = [x, middle + t * h * 0.395, z]
          b.rod(head, add(head, [0, 0, 0.013 * dir]), 0.01, gold, 6)
        }
      }
    })
  }
  paintMarks(b, id, low, p, width, deck)
  b.shade(1.122, () => crest(b, id, upper - 0.009, baseZ, low))
  return lower
}

/** 黄铜钩的耳环直接穿过麻绳，收线后挂在两枚木销之间。 */
function hangingHook(b: Workshop, width: number, level: number, z: number, drop: number) {
  const side = width * 0.505 + 0.039
  for (const s of [-1, 1]) {
    const x = side * s
    b.rod([x, level, baseZ], [x - s * 0.024, level, z], 0.011, brass, 6)
    b.rod([x - s * 0.024, level - 0.018, z], [x - s * 0.024, level + 0.012, z], 0.014, peg, 5)
  }
  b.arc([-side + 0.024, level, z], [side - 0.024, level, z], drop, 0.0055, cord, 8, 4)
  hook(b, [-0.026, level - drop - 0.058, z], 0.536)
}

function bayTools(b: Workshop, y: number, low: boolean) {
  creel(b, [-0.195, y, 0.012], 0.238, 1, low)
  reel(b, [0.084, y, 0.084], 0xb88852, low)
  b.detail(() => {
    tin(b, [0.285, y, -0.031], kelp)
    starfish(b, [0.312, y + 0.003, 0.159], 1.031)
    b.at([-0.039, y + 0.009, 0.199], -0.454, () => shell(b, [0, 0, 0], 0.104, 0xffdb94), -pi / 2)
    b.at([-0.213, y + 0.009, 0.194], 0.471, () => shell(b, [0, 0, 0], 0.096, 0xffe6c6), -pi / 2)
    flaxCoil(b, [0.052, y + 0.003, -0.113], 0.097, low)
    b.rope(
      [
        [0.13, y + 0.047, 0.101],
        [0.169, y + 0.018, 0.11],
        [0.196, y + 0.008, 0.131],
        [0.218, y + 0.005, 0.173],
        [0.234, y + 0.005, 0.19],
      ],
      0.0035,
      salt,
      3
    )
    for (const s of [-1, 1])
      bobber(
        b,
        [-0.188 + s * 0.041, y + 0.368, s < 0 ? -0.042 : 0.022],
        s > 0 ? coral : kelp,
        1.076,
        0.276 * s,
        -0.184 * s
      )
    hangingHook(b, profiles.bay.width, y + 0.498, -0.156, 0.063)
    if (!low) {
      whelk(b, [-0.294, -0.069, 0.347], 1.031, 0.733)
      whelk(b, [-0.359, -0.075, 0.315], 0.663, 0.466)
      b.at([0.221, -0.048, 0.335], 0, () => starfish(b, [0, 0, 0], 0.724), 0.158, -0.087)
    }
  })
}
function lakeTools(b: Workshop, y: number, low: boolean) {
  creel(b, [-0.168, y, -0.042], -0.257, 0.855, low)
  basketOfLilies(b, [0.133, y, 0.117], low)
  b.detail(() => {
    tin(b, [0.214, y, -0.136], coral)
    bobber(b, [-0.136, y + 0.323, -0.07], kelp, 0.897, -0.271, -0.383)
    for (const i of [0, 1]) {
      b.at([-0.18 - i * 0.016, y + 0.036, 0.167 + i * 0.063], 0.035 + i * 0.093, () => {
        bobber(b, [0, 0, 0], i === 0 ? kelp : coral, 0.922, 0, pi * 0.5)
      })
    }
    flaxCoil(b, [-0.018, y + 0.004, -0.178], 0.098, low)
    hangingHook(b, profiles.lake.width, y + 0.383, -0.172, 0.043)
    // 一对湖底打捞的小铜铃，竹竿收起时就悬在花筐旁边。
    for (const s of [-1, 1]) {
      const x = 0.313 + s * 0.029
      const top = y + 0.365 - 0.019 * s
      b.rod([x, 0.787, -0.105], [x, top, -0.105], 0.004, cord, 4)
      b.lathe(
        [x, top, -0.105],
        [
          [0, 0.009],
          [-0.016, 0.021],
          [-0.05, 0.024],
          [-0.062, 0.032],
        ],
        [honey, brass, gold],
        8
      )
      b.rod([x, top - 0.058, -0.105], [x, top - 0.077, -0.105], 0.008, peg, 5)
    }
  })
}
function eastTools(b: Workshop, y: number, low: boolean) {
  pail(b, [-0.171, y, 0.047], 'east', low)
  b.detail(() => {
    flaxCoil(b, [0.148, y + 0.003, 0.083], 0.132, low)
    tin(b, [0.089, y, -0.138], 0xb95532)
    bobber(b, [-0.134, y + 0.294, 0.087], coral, 1.109, 0.347, -0.359)
    bobber(b, [0.141, y + 0.048, 0.117], kelp, 0.944, 0.067, -pi * 0.494)
    b.arc([-0.219, y + 0.566, -0.119], [0.051, y + 0.566, -0.119], 0.074, 0.006, cord)
    handNet(b, [-0.111, y + 0.358, -0.125], low)
    b.box([0.302, y + 0.021, -0.131], [0.069, 0.043, 0.096], peg, 0.006)
    b.at([0.296, y + 0.056, -0.125], 0, () => b.loop([0, 0, 0], 0.026, 0.006, brass, 10, 4), 0, 0.934)
    b.rod([0.293, y + 0.522, -0.11], [0.295, y + 0.312, -0.096], 0.004, cord, 4)
    hook(b, [0.268, y + 0.251, -0.096], 0.561)
  })
}

export function buildStand(id: AnglingPlace, low: boolean) {
  const profile = profiles[id]
  const b = new Workshop('逐浪垂钓·' + marks[id].name, profile.seed)
  const lower = rack(b, id, low)
  const y = profile.deck
  if (id === 'bay') bayTools(b, y, low)
  if (id === 'lake') lakeTools(b, y, low)
  if (id === 'east') eastTools(b, y, low)
  const light: Point = [profile.width * 0.303, lower - 0.152, 0.051]
  const scale = 0.393
  b.box([light[0], lower - 0.009, -0.017], [0.038, 0.034, 0.174], peg, 0.004)
  b.rod(add(light, [0, 0.132, 0]), add(light, [0, 0.156, 0]), 0.009, brass, 5)
  lantern(b, light, scale, id === 'lake' ? 0xffedb5 : 0xffdd85)
  if (!low)
    b.detail(() => {
      lampShells(b, light, scale)
      const z = baseZ - 0.129
      b.arc([-0.314, lower, z + 0.046], [0.312, lower, z + 0.046], 0.067, 0.008, 0xe3bc7d)
      for (let i = 0; i < 5; i++) {
        const x = -0.267 + i * 0.132
        const t = (x + 0.314) / 0.626
        const h = lower - 0.067 * t * (1 - t) * 4
        const a: Point = [x, h, z + 0.046]
        const e = add(a, [0.004, -0.018, 0.001])
        b.rod(a, e, 0.011, peg, 6)
        b.rod(e, add(e, [0, -0.034, 0]), 0.024, i % 2 === 0 ? marks[id].line : salt, 7)
        b.rod(add(e, [0, -0.034, 0]), add(e, [0, -0.041, 0]), 0.022, brass, 6, 0.01)
      }
    })
  return nightLights(b.finish(low ? 10.6 : 17.2), [[...light, 0.914, 0.934]])
}
