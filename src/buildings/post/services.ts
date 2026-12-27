import * as T from 'three'
import { Workshop, type Point, add, pi, ring, tau } from '../workshop'
import type { Mechanism } from './movement'
import { shell } from '../fittings'
import {
  type Signs,
  blue,
  deep,
  ink,
  cedar,
  brown,
  copper,
  gold,
  brass,
  paper,
  bronze,
  aqua,
  aged,
  red,
  glow,
  envelope,
  smooth,
  clamp,
  wax,
} from './common'

const names = ['潮前', '今夕', '潮后']
const colors = [0x276e6a, 0xb14430, 0x184665]
export const boxCenters = [2.19, 3.4, 4.61]

function drum(b: Workshop, i: number) {
  const color = colors[i]
  const zero: Point = [0, 0, 0]
  b.lathe(
    zero,
    [
      [-0.073, 0.365],
      [0.073, 0.391],
      [0.141, 0.387],
      [0.233, 0.316],
      [0.279, 0.339],
      [0.329, 0.332],
      [0.38, 0.316],
      [0.931, 0.316],
      [0.971, 0.348],
      [1.017, 0.349],
      [1.445, 0.322],
      [1.476, 0.382],
      [1.527, 0.378],
      [1.571, 0.299],
      [1.655, 0.208],
      [1.698, 0.091],
      [1.748, 0.068],
    ],
    [ink, brass, bronze, gold, color, brass, brass, gold, copper, brass, bronze, brass, color, color, brass, gold],
    16
  )
  b.lathe(
    [0, 1.725, 0],
    [
      [-0.027, 0.058],
      [0.028, 0.116],
      [0.046, 0.117],
    ],
    [bronze, gold],
    8
  )
  b.lathe(
    [0, 1.907, 0],
    [
      [-0.031, 0.118],
      [0.013, 0.124],
      [0.043, 0.038],
      [0.067, 0.017],
    ],
    [brass, color, bronze],
    8
  )
  for (let j = 0; j < 4; j++) {
    const a = pi * 0.25 + (j * pi) / 2
    b.rod(ring(a, 1.76, 0.103), ring(a, 1.91, 0.103), 0.009, bronze, 4)
  }
  b.rod([0.286, 1.122, 0], [0.433, 1.122, 0], 0.062, bronze, 7)
  b.rod([0.427, 1.122, 0], [0.452, 1.122, 0], 0.036, gold, 7)
  for (const sign of [-1, 1]) {
    const x = sign * 0.273
    b.rod([x, 0.337, 0.17], [x, 0.953, 0.17], 0.026, gold, 6)
    b.rod([x, 0.947, 0.17], [x, 0.978, 0.17], 0.036, bronze)
    b.rod([sign * 0.346, 1.307, 0.104], [sign * 0.346, 1.307, 0.313], 0.028, brass)
    b.box([sign * 0.341, 1.302, 0.331], [0.049, 0.276, 0.071], bronze, 0.013)
  }
  b.box([0, 0.647, 0.282], [0.452, 0.542, 0.111], bronze, 0.021)
  b.box([0, 0.657, 0.337], [0.428, 0.499, 0.047], color, 0.017)
  b.box([0, 0.654, 0.367], [0.339, 0.413, 0.023], brass, 0.012)
  b.box([0, 0.654, 0.384], [0.31, 0.393, 0.019], color)
  shell(b, [0, 0.698, 0.4], 0.168, gold)
  b.rod([0, 0.529, 0.384], [0, 0.529, 0.412], 0.052, gold, 8)
  b.rod([0, 0.534, 0.414], [0, 0.534, 0.427], 0.021, ink, 6)
  b.box([0, 1.063, 0.311], [0.559, 0.174, 0.103], bronze, 0.015)
  b.box([0, 1.055, 0.359], [0.513, 0.089, 0.057], ink, 0.014)
  b.box([0, 0.989, 0.376], [0.566, 0.044, 0.126], gold, 0.009)
  b.box([0, 1.127, 0.37], [0.587, 0.048, 0.172], color, 0.012)
  b.box([0, 1.302, 0.287], [0.709, 0.296, 0.086], bronze, 0.027)
  b.box([0, 1.302, 0.338], [0.667, 0.266, 0.056], gold, 0.018)
  b.contact([0, 0.017, 0], 0.619, 0.637, 0.681)
}

function signalLenses(b: Workshop) {
  const lights = new Workshop('候潮邮局·收件灯', 310)
  for (const x of boxCenters) {
    lights.lathe(
      [x, 1.492, 3.12],
      [
        [0, 0.384],
        [0.029, 0.384],
      ],
      glow,
      16
    )
    lights.lathe(
      [x, 1.763, 3.12],
      [
        [0, 0.096],
        [0.091, 0.108],
        [0.142, 0.091],
      ],
      0xffe189,
      10
    )
    lights.box([x, 1.008, 3.559], [0.467, 0.013, 0.008], 0xffcf6e)
  }
  const mesh = lights.finish().root.children[0] as T.Mesh<T.BufferGeometry, T.Material>
  mesh.name = '候潮邮局·收件灯'
  mesh.material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  mesh.castShadow = mesh.receiveShadow = false
  const pos = mesh.geometry.getAttribute('position')
  const colors = mesh.geometry.getAttribute('color') as T.BufferAttribute
  colors.setUsage(T.DynamicDrawUsage)
  const baseline = colors.array.slice()
  const owner = Uint8Array.from({ length: pos.count }, (_, i) => Math.round((pos.getX(i) - boxCenters[0]) / 1.21))
  const values = [0, 0, 0]
  for (let i = 0; i < boxCenters.length; i++) {
    const halo = b.glow([boxCenters[i], 1.836, 3.12], 0xffaf42, 2.214, 1.701)
    b.animate(() => {
      halo.material.opacity *= values[i]
    })
  }
  b.root.add(mesh)
  return (gains: number[]) => {
    for (let i = 0; i < 3; i++) values[i] = gains[i]
    for (let i = 0; i < pos.count; i++) {
      const offset = 3 * i,
        value = 0.053 + values[owner[i]]
      colors.setXYZ(i, baseline[offset] * value, baseline[offset + 1] * value, baseline[offset + 2] * value)
    }
    colors.needsUpdate = true
  }
}

function pressedFlower(b: Workshop, p: Point, r: number, reply = false) {
  b.at(
    p,
    0,
    () => {
      const point = (a: number, l: number, z = 0): Point => [Math.sin(a) * l, Math.cos(a) * l, z]
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8
        b.quad(
          point(a, 0.196),
          point(a - 0.337, 0.789, 0.089),
          point(a, 1, 0.119),
          point(a + 0.337, 0.794, 0.081),
          i % 2 ? 0xffd24f : 0xffbe39,
          0.756,
          1.411
        )
      }
      b.rod([0, 0, -0.071], [0, 0, 0.138], 0.342, 0xe68c2c, 9, 0.284)
      const stem: Point[] = [
        [0.073, -0.073, -0.023],
        [0.236, -0.923, -0.016],
        [0.881, -1.414, 0],
      ]
      b.rope(stem, 0.038, 0x679141, 4)
      b.quad(stem[1], [0.688, -0.613, -0.036], [1.267, -0.708, -0.042], [0.697, -0.969, -0.032], 0x82a646)
      if (reply) {
        b.rod([0, 0, -0.082], [0, 0, -0.132], 0.516, 0xffdb69, 10)
        // 翻转落地时能看到花背铅笔写下的“好”字。
        const pencil = (pts: [number, number][]) =>
          b.rope(
            pts.map(([x, y]) => [x, -y, -0.145]),
            0.021,
            brown,
            4
          )
        pencil([
          [-0.162, 0.29],
          [-0.26, -0.013],
          [-0.083, -0.184],
        ])
        pencil([
          [-0.081, 0.132],
          [-0.114, -0.106],
          [-0.281, -0.266],
        ])
        pencil([
          [-0.327, 0.074],
          [-0.023, 0.074],
        ])
        pencil([
          [0.031, 0.227],
          [0.257, 0.227],
          [0.138, 0.108],
          [0.16, -0.224],
          [0.088, -0.281],
        ])
        pencil([
          [0.009, -0.018],
          [0.316, -0.018],
        ])
      }
    },
    0,
    0,
    r
  )
}

function messageStyle(b: Workshop, i: number) {
  if (i === 0) {
    pressedFlower(b, [-0.112, 0.047, 0.021], 0.059)
  } else if (i === 1) {
    // 鲸油浸过的纸角与碗口形封蜡。
    b.tri([-0.171, 0.124, 0.015], [-0.198, 0.066, 0.015], [-0.096, 0.124, 0.015], 0xc48e4c)
    b.rope(
      [
        [-0.027, -0.016, 0.031],
        [-0.017, -0.036, 0.031],
        [0.013, -0.036, 0.031],
        [0.026, -0.016, 0.031],
      ],
      0.0036,
      gold,
      4
    )
    b.rod([-0.03, -0.013, 0.032], [0.03, -0.013, 0.032], 0.0037, gold, 4)
  } else {
    for (let j = 0; j < 7; j++) {
      const y = 0.101 - j * 0.031
      b.rod([0.166, y, 0.016], [0.199, y - 0.018, 0.016], 0.004, wax, 4)
    }
    b.rope(
      [
        [0.184, -0.091, 0.02],
        [0.133, -0.106, 0.02],
        [0.126, -0.063, 0.02],
        [0.084, -0.072, 0.02],
      ],
      0.004,
      red,
      4
    )
  }
}

/** 每个邮筒只有从“未投”变成“已投”时收一次信。读档、回溯和重新上电均可复位。 */
export function mailboxes(b: Workshop, signs: Signs, gear: Mechanism) {
  b.root.userData.received = [false, false, false]
  const lamps = signalLenses(b)
  const gains = [0, 0, 0]
  const receipts = [0, 0, 0]
  const note = new Workshop('小满·花背的回信', 891)
  pressedFlower(note, [0, 0, 0], 0.111, true)
  const flower = gear.mount(note)
  const apertures = boxCenters.map((x, i) => {
    b.block(x, 3.124, 0.752, 0.789, -0.019, 1.759)
    b.at([x, 0, 3.12], 0, () => drum(b, i))
    signs.inscribe([x, 1.302, 3.49], 0.634, 0.233, names[i], '铜框')
    const p: Point = [x, 1.078, 3.504]
    const slot = new Workshop(names[i] + '·回信口', i + 61)
    slot.box([0, -0.027, 0], [0.487, 0.068, 0.018], colors[i], 0.006)
    slot.box([0, -0.053, 0.009], [0.488, 0.013, 0.012], gold)
    const door = gear.mount(slot)
    door.position.set(...p)
    const mail = new Workshop(names[i] + '·邮简', 102 + i)
    envelope(mail, [0, 0, 0], 0.399, paper)
    messageStyle(mail, i)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = side * (0.056 + j * 0.037)
        mail.beam([x, -0.121, 0.012], [x + 0.013, -0.092, 0.012], 0.012, 0.003, j % 2 ? blue : red)
      }
    }
    const letter = gear.mount(mail)
    const lever = new Workshop(names[i] + '·收件旗', 201 + i)
    lever.rod([0, -0.013, 0], [0, 0.58, 0], 0.019, brass, 6)
    lever.box([0.065, 0.51, 0], [0.175, 0.152, 0.042], red, 0.009)
    lever.rod([0, 0.592, 0], [0, 0.628, 0], 0.032, gold, 6, 0.019)
    envelope(lever, [0.069, 0.52, 0.025], 0.118, paper, false)
    const flag = gear.mount(lever)
    flag.position.set(x + 0.411, 1.122, 3.12)
    b.rope(
      [
        [x, 0.783, 2.868],
        [x, 0.779, 2.613],
        [x, 1.027, 2.512],
        [x, 2.451, 2.512],
        [x, 2.619, 2.421],
        [x, 2.684, 2.24],
      ],
      0.048,
      copper,
      7
    )
    for (const y of [1.163, 1.775, 2.246]) b.rod([x, y, 2.513], [x, y + 0.067, 2.513], 0.062, brass, 8)
    return { door, letter, flag, received: false, start: -100 }
  })
  signs.inscribe([3.412, 2.214, 2.731], 1.631, 0.305, '投信处', '红签')
  b.box([3.412, 2.214, 2.641], [1.728, 0.387, 0.162], gold, 0.022)
  b.block(3.412, 2.622, 1.742, 0.267, 2.014, 2.415)
  return (time: number, power: number) => {
    const received = b.root.userData.received as boolean[]
    for (let i = 0; i < apertures.length; i++) {
      const item = apertures[i]
      const { door, letter, flag } = item
      const has = !!received?.[i]
      if (has !== item.received || time < item.start) {
        item.received = has
        item.start = has ? time : -100
      }
      const dt = time - item.start
      const t = has ? clamp(dt / 1.524) : 0
      const hinge = smooth(0.008, 0.194, t) - (i === 0 ? smooth(0.813, 0.956, t) : smooth(0.653, 0.799, t))
      door.rotation.x = 1.537 * hinge
      // 让信在靠近投信口前先放平，避免蜡印穿过黄铜挡板。
      const flatten = smooth(0.029, 0.278, t),
        send = smooth(0.243, 0.654, t)
      const show = smooth(0, 0.117, t) * (1 - smooth(0.6, 0.654, t))
      letter.visible = show > 0.001
      letter.scale.setScalar(show)
      letter.position.set(
        boxCenters[i] + 0.107 * (1 - flatten),
        1.052 + 0.224 * (1 - flatten),
        show > 0.001 ? 3.955 - 0.748 * send : 3.102
      )
      letter.rotation.set(-0.577 - 0.994 * flatten, 0.106 * (1 - flatten), -0.138 * (1 - flatten), 'YXZ')
      const rise = smooth(0.604, 0.839, t)
      flag.rotation.x =
        -1.477 * (1 - rise) + 0.116 * Math.sin(35 * (t - 0.834)) * smooth(0.789, 0.85, t) * (1 - smooth(0.85, 1, t))
      const flash = 0.742 * Math.exp(-133 * (t - 0.782) ** 2)
      gains[i] = has ? (0.235 + 0.765 * power) * rise * (0.975 + 0.028 * Math.sin(time * 5.438 + i) + flash) : 0
      receipts[i] = has ? clamp((dt - 0.823) / 0.591) : 0
      if (i === 0) {
        const emerge = has ? smooth(0.942, 1.245, dt) : 0
        const fall = has ? clamp((dt - 1.157) / 0.775) : 0
        const bounce = dt < 1.932 ? 0 : 0.045 * Math.exp(-13 * (dt - 1.932)) * Math.abs(Math.sin((dt - 1.932) * 22))
        flower.position.set(
          boxCenters[0] - 0.231 * fall,
          1.054 + 0.123 * fall - 1.146 * fall * fall + bounce,
          3.127 + 0.57 * emerge + 0.095 * fall
        )
        flower.rotation.set(-pi / 2 + pi * fall, 0.31 * Math.sin(fall * pi), -0.436 + 0.708 * fall, 'YXZ')
        flower.visible = emerge > 0.001
        flower.scale.setScalar(Math.min(1, emerge * 3))
      }
    }
    lamps(gains)
    return receipts
  }
}

function spool(b: Workshop, pos: Point) {
  b.at(pos, 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.166],
        [0.087, 0.172],
        [0.104, 0.142],
        [0.423, 0.141],
        [0.451, 0.17],
        [0.521, 0.167],
      ],
      [deep, brass, copper, gold, deep],
      10
    )
    for (let i = 0; i < 8; i++) b.loop([0, 0.131 + i * 0.039, 0], 0.143, 0.016, i % 2 ? copper : bronze, 10, 4)
    b.lit(() =>
      b.lathe(
        [0, 0.53, 0],
        [
          [0, 0.092],
          [0.047, 0.098],
          [0.118, 0.064],
        ],
        glow,
        8
      )
    )
  })
}

/** 六枚旧轮记号依次是潮、月、铃、星、帆、贝，与机房的刻度一致。 */
function etching(b: Workshop, at: Point, kind: number) {
  b.at(at, 0, () => {
    b.rod([0, 0, -0.013], [0, 0, 0.019], 0.096, brass, 10)
    b.rod([0, 0, 0.015], [0, 0, 0.031], 0.081, deep, 10)
    const line = (points: [number, number][]) =>
      b.rope(
        points.map(([x, y]) => [0.064 * x, 0.064 * y, 0.037]),
        0.006,
        gold,
        4
      )
    const p = (x: number, y: number): Point => [x * 0.064, y * 0.064, 0.04]
    if (kind === 0) {
      for (const y of [-0.333, 0.29])
        line([
          [-0.884, y],
          [-0.562, y + 0.218],
          [0, y - 0.143],
          [0.471, y + 0.18],
          [0.917, y - 0.018],
        ])
    } else if (kind === 1) {
      const arc = (i: number, r: number, dx: number): Point => {
        const a = pi * 0.486 - (pi * i) / 8
        return p(dx - r * Math.cos(a), r * Math.sin(a))
      }
      for (let i = 0; i < 8; i++)
        b.quad(arc(i, 0.882, 0.306), arc(i + 1, 0.882, 0.306), arc(i + 1, 0.763, 0.67), arc(i, 0.763, 0.67), paper)
    } else if (kind === 2) {
      b.quad(p(-0.832, -0.557), p(0.832, -0.557), p(0.46, 0.456), p(-0.46, 0.456), gold)
      b.tri(p(-0.54, 0.401), p(0.54, 0.401), p(0, 0.944), gold)
      b.rod(p(0, -0.862), p(0, -0.619), 0.009, paper, 5)
    } else if (kind === 3) {
      const star = (i: number, r: number) => p(Math.sin((i * pi) / 5) * r, Math.cos((i * pi) / 5) * r)
      for (let j = 0; j < 10; j++) b.tri(p(0, 0), star(j, j % 2 ? 0.466 : 1), star(j + 1, j % 2 ? 1 : 0.466), gold)
    } else if (kind === 4) {
      b.tri(p(0, 1.016), p(0, -0.377), p(0.862, -0.368), paper)
      b.tri(p(-0.193, 0.679), p(-0.877, -0.394), p(-0.193, -0.394), paper)
      b.quad(p(-0.844, -0.582), p(0.851, -0.582), p(0.484, -0.931), p(-0.522, -0.931), gold)
    } else shell(b, [0, -0.013, 0.033], 0.091, gold)
  })
}

function flywheel() {
  const b = new Workshop('候潮邮局·黄铜飞轮', 483)
  b.at(
    [0, 0, 0],
    0,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [-0.063, 0.444],
          [-0.034, 0.511],
          [0.029, 0.507],
          [0.071, 0.462],
          [0.061, 0.402],
          [0.032, 0.376],
          [-0.041, 0.381],
          [-0.063, 0.444],
        ],
        [bronze, brass, gold, copper, bronze, brass, brass],
        24,
        0,
        false
      )
    },
    pi / 2
  )
  for (let j = 0; j < 6; j++) {
    const a = pi * 0.5 - (j * tau) / 6
    const p = (r: number, z: number): Point => [r * Math.cos(a), r * Math.sin(a), z]
    b.beam(p(0.071, 0), p(0.422, 0), 0.058, 0.064, brass, 0.009)
    etching(b, p(0.402, 0.061), j)
  }
  b.rod([0, 0, -0.116], [0, 0, 0.074], 0.131, deep, 12)
  b.rod([0, 0, 0.072], [0, 0, 0.113], 0.099, brass, 12)
  b.box([0.154, 0, 0.117], [0.433, 0.072, 0.054], red, 0.012)
  b.rod([0, 0, 0.123], [0, 0, 0.156], 0.072, deep, 8)
  b.rod([0, 0, 0.153], [0, 0, 0.168], 0.041, gold, 6)
  b.rod([0.347, 0, 0.13], [0.347, 0, 0.275], 0.034, brown, 8, 0.048)
  b.rod([0.347, 0, 0.271], [0.347, 0, 0.295], 0.051, gold, 8)
  return b
}

function terminal(b: Workshop, signs: Signs) {
  // 旧检修盖、陶瓷绝缘子和背面的走线，绕到机器后方仍有供电结构可看。
  const c: Point = [-0.117, 0.945, -0.416]
  b.box(c, [1.368, 0.878, 0.056], aged, 0.015)
  b.box(add(c, [0, 0, -0.038]), [1.296, 0.824, 0.044], blue, 0.016)
  b.box(add(c, [0, 0.171, -0.061]), [1.117, 0.321, 0.046], brass, 0.019)
  signs.inscribe(add(c, [0, 0.171, -0.088]), 1.051, 0.244, '候潮邮局', '深蓝', pi)
  b.box(add(c, [0, -0.203, -0.053]), [1.062, 0.297, 0.043], ink)
  for (let i = 0; i < 5; i++) {
    b.at(add(c, [0, -0.306 + i * 0.055, -0.075]), 0, () => b.box([0, 0, 0], [1, 0.041, 0.039], aqua), 0.319)
  }
  for (const sign of [-1, 1]) {
    for (const j of [-1, 1]) {
      const back = add(c, [sign * 0.584, j * 0.338, -0.051])
      b.rod(back, add(back, [0, 0, -0.023]), 0.031, brass, 6)
    }
    b.box([sign * 0.902, 0.866, -0.149], [0.094, 0.852, 0.33], bronze, 0.019)
    b.box([sign * 0.941, 0.866, -0.149], [0.054, 0.764, 0.272], blue, 0.013)
    for (let i = 0; i < 4; i++) b.box([sign * 0.972, 0.759 + i * 0.081, -0.151], [0.038, 0.052, 0.283], ink)
    b.rod([sign * 0.956, 1.116, -0.151], [sign * 0.991, 1.116, -0.151], 0.079, brass, 10)
    b.rod([sign * 0.989, 1.116, -0.151], [sign * 1.005, 1.116, -0.151], 0.054, deep, 8)
    b.rope(
      [
        [sign * 0.837, 0.319, 0.161],
        [sign * 0.986, 0.352, 0.163],
        [sign * 0.997, 0.517, 0.047],
        [sign * 0.975, 0.644, -0.166],
        [sign * 0.938, 0.712, -0.151],
      ],
      0.024,
      copper,
      6
    )
    b.box([sign * 0.878, 0.154, 0.466], [0.19, 0.176, 0.113], bronze, 0.018)
    b.rod([sign * 0.878, 0.154, 0.518], [sign * 0.878, 0.154, 0.536], 0.048, gold, 7)
    b.rod([sign * 0.771, 0.372, 0.374], [sign * 0.771, 0.372, 0.431], 0.032, brass, 6)
  }
  for (let i = 0; i < 2; i++) {
    const x = -0.149 + 0.327 * i
    b.lathe(
      [x, 1.566, -0.13],
      [
        [0, 0.087],
        [0.049, 0.081],
        [0.072, 0.047],
        [0.152, 0.049],
        [0.182, 0.031],
      ],
      [bronze, brass, paper, copper],
      8
    )
    for (let j = 0; j < 2; j++) {
      b.lathe(
        [x, 1.661 + j * 0.048, -0.13],
        [
          [-0.021, 0.067],
          [0.001, 0.078],
          [0.017, 0.051],
        ],
        [paper, 0xd78f49],
        7
      )
    }
    b.rope(
      [
        [x, 1.738, -0.13],
        [x, 1.819, -0.171],
        [x + 0.024, 1.81, -0.377],
        [x + 0.056, 1.692, -0.438],
        [x + 0.039, 1.573, -0.461],
        [x + 0.031, 1.37, -0.449],
      ],
      0.014,
      i ? red : ink,
      5
    )
  }
  b.rope(
    [
      [0.691, 0.39, -0.347],
      [0.733, 0.379, -0.447],
      [0.793, 0.508, -0.473],
      [0.775, 1.217, -0.47],
      [0.691, 1.363, -0.469],
      [0.637, 1.399, -0.356],
    ],
    0.059,
    copper,
    7
  )
  b.rod([0.787, 0.674, -0.472], [0.786, 0.733, -0.472], 0.071, brass, 8)
  b.rod([0.776, 1.074, -0.472], [0.776, 1.129, -0.472], 0.071, brass, 8)
}

export function machine(b: Workshop, signs: Signs, gear: Mechanism) {
  b.root.userData.starts = 0
  b.block(0, 0.039, 1.993, 1.132, -0.074, 1.901)
  b.block(-0.312, 0.494, 1.012, 0.416, 0.381, 1.463)
  b.box([0, 0.123, 0], [1.993, 0.304, 0.982], deep, 0.041)
  b.box([0, 0.271, 0], [1.949, 0.101, 0.868], brass, 0.013)
  b.box([0, 0.423, 0], [1.879, 0.279, 0.829], cedar, 0.023)
  b.box([0, 0.957, -0.17], [1.861, 0.981, 0.467], deep, 0.043)
  b.box([-0.243, 0.951, 0.062], [1.263, 0.937, 0.127], blue, 0.027)
  b.box([-0.291, 1.476, -0.136], [1.392, 0.137, 0.577], copper, 0.024)
  b.box([-0.248, 1.552, -0.136], [1.471, 0.053, 0.614], gold)
  terminal(b, signs)
  b.box([-0.314, 0.921, 0.203], [0.483, 0.193, 0.324], ink)
  b.rod([-0.314, 0.921, 0.149], [-0.314, 0.921, 0.463], 0.168, brass, 12)
  b.rod([-0.803, 0.583, 0.104], [-0.803, 0.583, 0.329], 0.089, blue, 10)
  b.rod([-0.803, 0.583, 0.264], [-0.803, 0.583, 0.335], 0.115, bronze, 12)
  b.rod([-0.803, 0.583, 0.332], [-0.803, 0.583, 0.351], 0.048, gold, 9)
  for (const s of [-1, 1]) {
    b.beam(
      [-0.803 - 0.061 * s, 0.583 + 0.091 * s, 0.29],
      [-0.314 - 0.09 * s, 0.921 + 0.141 * s, 0.29],
      0.034,
      0.061,
      0x97392a
    )
  }
  for (const sign of [-1, 1]) {
    b.box([sign * 0.886, 0.874, 0.092], [0.071, 1.167, 0.271], brass, 0.014)
    b.box([sign * 0.892, 0.353, 0.374], [0.134, 0.163, 0.132], ink, 0.009)
    for (const x of [-0.751, 0.754]) b.box([x, 0.104, sign * 0.354], [0.269, 0.283, 0.199], brown, 0.013)
  }
  for (let j = 0; j < 9; j++) b.box([-0.781 + j * 0.119, 1.181, 0.149], [0.041, 0.373, 0.039], ink)
  spool(b, [0.662, 0.519, 0.146])
  b.rod([0.648, 1.317, -0.086], [0.648, 1.317, 0.173], 0.218, brass, 16)
  b.lit(() => b.rod([0.648, 1.317, 0.17], [0.648, 1.317, 0.208], 0.174, paper, 16))
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.43
    b.beam(
      [0.648 + 0.123 * Math.sin(a), 1.317 + 0.123 * Math.cos(a), 0.219],
      [0.648 + 0.159 * Math.sin(a), 1.317 + 0.159 * Math.cos(a), 0.219],
      0.012,
      0.011,
      deep
    )
  }
  b.rod([0.648, 1.317, 0.21], [0.648, 1.317, 0.236], 0.031, red)
  b.box([-0.195, 1.538, 0.177], [0.974, 0.206, 0.067], bronze, 0.019)
  signs.inscribe([-0.195, 1.538, 0.215], 0.899, 0.167, '转轮发电机', '铜框')
  b.rope(
    [
      [0.606, 0.769, -0.213],
      [0.906, 0.804, -0.288],
      [0.963, 1.451, -0.211],
      [0.851, 1.706, -0.211],
      [0.482, 1.692, -0.229],
      [0.257, 1.567, -0.228],
    ],
    0.032,
    copper,
    6
  )
  b.rope(
    [
      [0.577, 0.581, 0.164],
      [0.418, 0.511, 0.172],
      [0.321, 0.537, 0.168],
      [0.316, 1.178, 0.147],
      [0.374, 1.287, 0.138],
      [0.497, 1.312, 0.128],
    ],
    0.021,
    red,
    5
  )
  b.rope(
    [
      [0.477, 0.624, 0.153],
      [0.31, 0.573, 0.174],
      [0.257, 0.658, 0.171],
      [0.262, 1.174, 0.149],
      [0.331, 1.335, 0.14],
      [0.476, 1.354, 0.147],
    ],
    0.018,
    ink,
    5
  )
  b.lathe(
    [-0.721, 1.573, -0.062],
    [
      [0, 0.153],
      [0.084, 0.124],
      [0.091, 0.089],
      [0.29, 0.063],
      [0.327, 0.021],
    ],
    [deep, brass, bronze, brass],
    8
  )
  b.lit(() =>
    b.lathe(
      [-0.721, 1.573, -0.062],
      [
        [0.084, 0.113],
        [0.189, 0.127],
        [0.281, 0.079],
      ],
      0xffaf52,
      9
    )
  )
  const socket: Point = [-0.721, 1.573, -0.062]
  for (let i = 0; i < 4; i++) {
    const a = pi * 0.25 + (i * pi) / 2
    b.rope(
      [add(socket, ring(a, 0.066, 0.132)), add(socket, ring(a, 0.197, 0.133)), add(socket, ring(a, 0.284, 0.082))],
      0.011,
      bronze,
      4
    )
  }
  b.lathe(
    socket,
    [
      [0.269, 0.099],
      [0.294, 0.112],
      [0.326, 0.051],
    ],
    [brass, blue],
    8
  )
  b.glow([-0.721, 1.756, -0.062], 0xff832e, 2.612, 1.69)
  b.at([0.588, 0.489, 0.468], 0, () => envelope(b, [0, 0, 0], 0.492, paper), -0.257, 0.148)
  b.rod([0.522, 0.612, 0.396], [0.523, 0.619, 0.471], 0.027, red, 8)
  b.box([0.528, 0.568, 0.468], [0.029, 0.073, 0.021], brass)
  b.rod([0.524, 0.608, 0.464], [0.524, 0.608, 0.48], 0.026, gold, 7)
  b.rod([0.524, 0.608, 0.48], [0.524, 0.608, 0.489], 0.013, red, 6)
  b.contact([0, 0.009, 0], 1.412, 0.689, 0.72)
  b.box([0.335, 0.744, 0.201], [0.231, 0.491, 0.093], brass, 0.012)
  b.box([0.335, 0.749, 0.246], [0.188, 0.426, 0.041], ink)
  b.rod([0.219, 0.752, 0.291], [0.457, 0.752, 0.291], 0.052, bronze, 8)
  const lever = new Workshop('候潮邮局·合闸柄', 1288)
  lever.rod([0, 0, 0], [0, 0.237, 0], 0.028, brass, 8)
  lever.rod([-0.107, 0.242, 0], [0.107, 0.242, 0], 0.043, red, 8)
  for (const s of [-1, 1]) lever.rod([s * 0.081, 0.242, 0], [s * 0.104, 0.242, 0], 0.049, gold, 7)
  const breaker = gear.mount(lever)
  breaker.position.set(0.335, 0.752, 0.291)
  const wheel = gear.mount(flywheel())
  wheel.position.set(-0.314, 0.921, 0.418)
  const gauge = new Workshop('候潮邮局·电表指针', 417)
  gauge.beam([0, -0.024, 0], [0, 0.136, 0], 0.014, 0.011, red)
  const needle = gear.mount(gauge)
  needle.position.set(0.648, 1.317, 0.227)
  let last = 0,
    angle = 0,
    started = -50,
    previous = 0,
    on = false
  return (t: number, p: number) => {
    const token = Number(b.root.userData.starts || 0)
    if (t < last) {
      angle = 0
      started = -50
    }
    if ((token > 0 && token !== previous) || (!on && p > 0.04)) started = t
    if (p < 0.01 && previous > 0 && token === 0) started = -50
    on = p > 0.04
    previous = token
    const dt = t - started
    const kick = dt >= 0 ? Math.exp(-2.31 * dt) : 0
    const surge = kick * (0.483 + 0.517 * smooth(0, 0.15, dt))
    angle = (angle + Math.min(0.16, Math.max(0, t - last)) * (2.522 * p + 12.56 * surge)) % tau
    last = t
    wheel.rotation.z = -angle
    needle.rotation.z = 1.397 - 2.502 * p + 0.021 * p * Math.sin(13.927 * t) - 0.683 * kick * Math.sin(dt * 24.451)
    breaker.rotation.x = 2.673 - 2.276 * clamp(p + surge * 0.169) - kick * 0.091 * Math.sin(dt * 18.322)
    return 0.773 * Math.exp(-62 * (dt - 0.248) ** 2) + 0.133 * kick
  }
}
