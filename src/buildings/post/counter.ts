import { Workshop, type Point, add, pi, ring, tau } from '../workshop'
import type { Mechanism } from './movement'
import { shell, bottle, plankScars } from '../fittings'
import {
  type Signs,
  aqua,
  deep,
  blue,
  ink,
  cedar,
  brown,
  coffee,
  gold,
  brass,
  paper,
  cypress,
  glow,
  tea,
  red,
  wax,
  envelope,
  smooth,
  medusa,
  lampTone,
} from './common'

const papers = [0xffe6ad, 0xf0cd91, 0xfcd691, 0xede2c9, 0xd5e4d7, 0xf2bc74]

function writingDesk(b: Workshop) {
  const cz = -0.865
  b.block(0, cz, 3.824, 0.718, -0.02, 0.92)
  b.box([0, 0.431, cz], [3.637, 0.803, 0.624], deep)
  b.box([0, 0.109, cz], [3.738, 0.181, 0.669], coffee)
  b.box([0, 0.164, cz], [3.748, 0.033, 0.678], brass)
  b.box([0, 0.758, cz], [3.718, 0.153, 0.671], cedar)
  b.box([0, 0.78, cz], [3.722, 0.038, 0.682], gold)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.712
    b.box([x, 0.438, -0.547], [0.651, 0.529, 0.076], blue)
    b.box([x, 0.438, -0.513], [0.534, 0.414, 0.037], aqua)
    for (const sign of [-1, 1]) {
      b.box([x + sign * 0.284, 0.429, -0.498], [0.022, 0.417, 0.024], brass)
      b.box([x, 0.439 + sign * 0.224, -0.498], [0.568, 0.021, 0.024], brass)
    }
    for (let r = 0; r < 3; r++) {
      const y = 0.289 + r * 0.181
      b.box([x, y, -1.177], [0.669, 0.164, 0.052], b.pick(cypress))
      b.box([x, y, -1.211], [0.165, 0.042, 0.038], brass)
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.751
    b.box([x, 0.464, -0.515], [0.118, 0.671, 0.144], brown)
    b.box([x, 0.56, -0.438], [0.082, 0.371, 0.029], brass)
    for (const y of [0.23, 0.671]) b.box([x, y, -0.501], [0.163, 0.067, 0.163], brass)
  }
  b.box([0, 0.858, cz], [3.804, 0.077, 0.69], brass)
  b.box([0, 0.885, cz], [3.82, 0.07, 0.71], 0xbf7b48, 0.016)
  b.box([0, 0.922, -0.871], [0.983, 0.004, 0.652], 0x18505a)
  for (const sign of [-1, 1]) b.box([sign * 0.463, 0.9241, -0.871], [0.011, 0.0002, 0.628], gold)
  b.rod([0, 0.445, -0.53], [0, 0.445, -0.446], 0.277, brass, 16)
  b.rod([0, 0.445, -0.446], [0, 0.445, -0.427], 0.23, deep, 16)
  b.shade(1.724, () => shell(b, [0, 0.414, -0.421], 0.296))
  b.contact([0, 0.011, cz], 2.612, 0.847, 0.68)
}

function inkLamp(b: Workshop) {
  const x = 1.477
  b.at([x, 0.92, -0.882], -0.228, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.151],
        [0.033, 0.162],
        [0.072, 0.098],
        [0.083, 0.038],
        [0.414, 0.021],
        [0.47, 0.038],
      ],
      [ink, brass, blue, brass, deep],
      10
    )
    b.rod([-0.182, 0.45, 0], [0.182, 0.45, 0], 0.014, brass, 7)
    for (const sign of [-1, 1]) {
      b.rod([0.178 * sign, 0.448, 0], [0.178 * sign, 0.449, 0.156], 0.014, gold)
      b.rod([0.178 * sign, 0.449, 0.148], [0.178 * sign, 0.561, 0.148], 0.014, brass)
    }
    b.at(
      [0, 0.508, 0.139],
      0,
      () => {
        b.box([0, 0.064, 0], [0.467, 0.061, 0.152], aqua, 0.021)
        b.box([0, 0.008, 0], [0.494, 0.084, 0.178], 0x207566, 0.016)
        b.box([0, -0.038, 0], [0.515, 0.025, 0.201], brass, 0.008)
        b.lit(() => b.box([0, -0.057, 0], [0.46, 0.019, 0.167], lampTone))
        b.glow([0, -0.091, 0], 0xff932d, 1.614, 1.172)
      },
      0.258
    )
    b.contact([0, 0.004, 0], 0.221, 0.218, 0.647)
  })
  b.at([0.753, 0.921, -1.092], 0.05, () => {
    bottle(b, [0, 0, 0], 0.34, 0x325865)
    b.rod([0, 0.121, 0], [0.071, 0.317, -0.021], 0.008, brown, 5)
    b.tri([0.039, 0.212, -0.014], [0.12, 0.376, -0.032], [0.141, 0.288, -0.026], tea)
    b.tri([0.039, 0.212, -0.014], [0.046, 0.316, -0.019], [0.12, 0.376, -0.032], paper)
  })
}

/** 柜台右侧是阿沅翻过的邮资簿。“活人”一栏划掉，页角盖着退件红印。 */
export function ledger(b: Workshop, signs: Signs) {
  const place: Point = [0.937, 0.923, -0.791]
  const yaw = 0.135
  b.at(place, yaw, () => {
    b.box([0, 0.012, 0], [0.568, 0.024, 0.354], coffee, 0.008)
    b.box([0, 0.031, 0], [0.552, 0.026, 0.338], 0xd3a873, 0.007)
    b.box([0, 0.045, 0], [0.547, 0.01, 0.332], paper)
    b.box([0, 0.047, 0.165], [0.029, 0.026, 0.063], red, 0.004)
  })
  signs.surface(
    add(place, [0, 0.0521, 0]),
    0.535,
    0.322,
    yaw,
    162,
    (c, w, h) => {
      c.fillStyle = '#ffe2a5'
      c.fillRect(-3, -3, w + 6, h + 6)
      const middle = w / 2
      c.fillStyle = '#a95332'
      c.fillRect(middle - 2, 0, 4, h)
      c.fillStyle = '#59331e'
      c.font = 'bold 19px "Songti SC","SimSun",serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('邮资簿', w * 0.25, 21)
      c.fillText('寄件须知', w * 0.75, 21)
      c.lineWidth = 1.5
      c.strokeStyle = '#99542d'
      c.strokeRect(7, 7, w - 14, h - 14)
      c.font = 'bold 13px "Songti SC","SimSun",serif'
      for (let i = 0; i < 4; i++) {
        const y = 34 + i * 28
        c.fillStyle = '#a96542'
        c.fillRect(7, y, w - 14, 1.3)
        c.fillStyle = '#613e2c'
        c.fillText(['平信', '包裹', '退信', '活人'][i], 32, y + 15)
        for (let j = 0; j < 3; j++) {
          c.fillRect(63, y + 7 + j * 6, 39 + 12 * Math.sin(i + j), 1.6)
          c.fillRect(middle + 14, y + 7 + j * 6, 81 + 12 * Math.cos(i * j), 1.6)
        }
      }
      c.strokeStyle = '#b72922'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(12, 143)
      c.lineTo(middle - 11, 123)
      c.stroke()
      c.save()
      c.translate(w - 46, h - 44)
      c.rotate(-0.317)
      c.strokeRect(-29, -25, 59, 51)
      c.fillStyle = '#b72922'
      c.font = 'bold 19px "Songti SC","SimSun",serif'
      c.fillText('不收', 0, 1)
      c.restore()
    },
    -pi / 2
  )
}

function press(b: Workshop, gear: Mechanism) {
  const at: Point = [-1.199, 0.92, -0.833]
  const x = at[0],
    z = at[2]
  b.block(x, z, 0.425, 0.423, 0.92, 1.517)
  b.at(at, 0, () => {
    b.box([0, 0.041, 0], [0.462, 0.079, 0.436], deep, 0.021)
    b.box([0, 0.084, 0.017], [0.428, 0.034, 0.394], brass, 0.012)
    b.box([0, 0.104, 0.04], [0.382, 0.02, 0.326], brown)
    b.at([0, 0.128, 0.045], 0, () => envelope(b, [0, 0, 0], 0.321, paper, false), -pi / 2)
    b.rod([0, 0.079, -0.139], [0, 0.512, -0.139], 0.054, blue, 8)
    b.box([0, 0.478, -0.048], [0.146, 0.092, 0.331], brass, 0.016)
    b.lathe(
      [0, 0.411, 0.059],
      [
        [0, 0.079],
        [0.147, 0.069],
        [0.162, 0.084],
      ],
      [ink, brass],
      9
    )
    b.rod([0, 0.48, -0.119], [-0.256, 0.633, -0.044], 0.018, brass)
    b.rod([-0.203, 0.606, -0.063], [-0.308, 0.675, -0.022], 0.043, wax, 8)
  })
  const head = new Workshop('候潮邮局·落戳', 388)
  head.lathe(
    [0, 0, 0],
    [
      [0, 0.071],
      [0.014, 0.081],
      [0.042, 0.079],
      [0.071, 0.034],
      [0.471, 0.026],
      [0.501, 0.061],
      [0.551, 0.048],
    ],
    [red, ink, brass, brass, red, wax],
    9
  )
  const part = gear.mount(head)
  const mark = new Workshop('候潮邮局·朱印', 871)
  mark.lathe(
    [0, 0, 0],
    [
      [0, 0.042],
      [0.004, 0.042],
    ],
    wax,
    9
  )
  const seal = gear.mount(mark)
  return (u: number) => {
    const strike = smooth(0.194, 0.36, u) - smooth(0.418, 0.587, u)
    part.position.set(x, 1.167 - 0.102 * strike, z + 0.059)
    seal.position.set(x, 0.982 + 0.078 * smooth(0.337, 0.369, u), z + 0.059)
  }
}

function supper(gear: Mechanism) {
  const bowl = new Workshop('今夕·阿沅的值夜面', 690)
  const china = 0xffe6c6
  bowl.lathe(
    [0, 0, 0],
    [
      [0, 0.068],
      [0.017, 0.074],
      [0.023, 0.081],
      [0.06, 0.124],
      [0.102, 0.151],
      [0.111, 0.153],
      [0.121, 0.158],
      [0.124, 0.142],
      [0.095, 0.135],
      [0.071, 0.12],
      [0.037, 0.076],
    ],
    [blue, china, china, china, aqua, blue, china, china, china, china],
    14
  )
  bowl.lathe(
    [0, 0.057, 0],
    [
      [0, 0.091],
      [0.016, 0.12],
    ],
    0xc57f39,
    14
  )
  for (let i = 0; i < 4; i++) {
    const points = Array.from({ length: 6 }, (_, j) =>
      ring(j * 0.714 + i * 1.751, 0.074 + i * 0.003, 0.024 + 0.018 * i)
    )
    bowl.rope(points, 0.005, paper, 4)
  }
  for (let i = 0; i < 5; i++) bowl.box(ring(i * 1.759, 0.082, 0.084), [0.019, 0.005, 0.014], 0x769638)
  for (const s of [-1, 1]) {
    bowl.rod([-0.184, 0.131, -0.057 + s * 0.009], [0.174, 0.131, 0.034 + s * 0.015], 0.005, brown, 6, 0.007)
    bowl.rod([0.13, 0.131, 0.023 + s * 0.014], [0.174, 0.131, 0.034 + s * 0.015], 0.007, red, 6, 0.008)
  }
  const meal = gear.mount(bowl)
  return (visible: number) => {
    const f = smooth(0.024, 0.76, visible)
    meal.position.set(-0.728, 0.771 + 0.151 * f, -0.998)
    meal.rotation.y = 0.126 + 0.293 * f
    meal.visible = f > 0.001
    meal.scale.setScalar(f)
  }
}

function pigeonholes(b: Workshop, x: number, kind: number) {
  const z = -3.231
  b.block(x, z, 2.788, 0.653, -0.018, 2.81)
  b.at([x, 0, z], 0, () => {
    b.box([0, 1.37, -0.177], [2.771, 2.708, 0.231], coffee)
    b.box([0, 0.489, 0], [2.766, 0.883, 0.523], brown)
    for (const sign of [-1, 1]) {
      b.box([sign * 1.333, 1.397, 0.011], [0.136, 2.748, 0.592], cedar)
      b.box([sign * 1.334, 1.582, 0.314], [0.038, 2.191, 0.026], brass)
    }
    b.box([0, 2.736, 0.021], [2.871, 0.141, 0.628], blue, 0.027)
    b.box([0, 2.794, 0.021], [2.911, 0.052, 0.654], brass, 0.013)
    b.box([0, 0.937, 0.039], [2.832, 0.092, 0.693], cedar, 0.014)
    for (let i = 0; i < 3; i++) {
      const cx = (i - 1) * 0.824
      b.box([cx, 0.479, 0.278], [0.816, 0.766, 0.064], b.pick(cypress))
      b.box([cx, 0.479, 0.314], [0.674, 0.642, 0.043], brown)
      b.box([cx, 0.732, 0.347], [0.223, 0.071, 0.036], brass)
    }
    const rows = 5,
      cols = 6
    for (let j = 0; j <= rows; j++) {
      const y = 0.998 + j * 0.333
      b.box([0, y, 0.098], [2.557, 0.038, 0.395], b.pick(cypress))
      if (j === rows) continue
      for (let i = 0; i < cols; i++) {
        const u = (i - 2.5) * 0.422
        if (j === 0 && i !== 0) b.box([u - 0.211, 1.836, 0.103], [0.028, 1.682, 0.383], cedar)
        if ((i * 3 + j * 5 + kind) % 7 === 0) {
          b.box([u, y + 0.163, 0.14], [0.374, 0.284, 0.307], aqua)
          b.box([u, y + 0.173, 0.299], [0.194, 0.086, 0.029], brass)
          b.box([u, y + 0.176, 0.317], [0.166, 0.061, 0.013], paper)
        } else if (b.random() > 0.249) {
          const n = Math.floor(b.rand(1, 4))
          for (let k = 0; k < n; k++) {
            const w = b.rand(0.195, 0.319)
            b.box(
              [u + b.rand(-0.048, 0.033), y + 0.046 + k * 0.046, b.rand(0.097, 0.181)],
              [w, 0.047, 0.234],
              b.pick(papers)
            )
          }
          if (b.random() > 0.442)
            b.at(
              [u, y + 0.154, 0.193],
              b.rand(-0.297, 0.214),
              () => envelope(b, [0, 0, 0], 0.283, b.pick(papers), false),
              -0.317,
              b.rand(-0.282, 0.162)
            )
        }
      }
    }
    b.contact([0, 0.009, 0.147], 1.731, 0.622, 0.575)
  })
}

function deskWall(b: Workshop, signs: Signs) {
  pigeonholes(b, -2.899, 0)
  pigeonholes(b, 2.899, 1)
  b.box([0, 1.388, -3.39], [2.973, 2.714, 0.31], deep)
  for (let j = 0; j < 13; j++) {
    const x = (j - 6) * 0.214
    b.box([x, 1.421, -3.179], [0.205, 2.122, 0.096], b.pick([0x32656b, 0x34716d, 0x376b69, 0x43736c]))
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.22
    b.rod([x, 0.12, -3.057], [x, 2.842, -3.057], 0.041, brass, 8)
    b.lit(() => b.box([sign * 1.072, 1.415, -3.101], [0.041, 1.844, 0.04], glow))
    b.rod([x, 2.213, -3.029], [x, 2.213, -2.746], 0.034, brass)
    medusa(b, [x, 1.97, -2.746], 0.643)
  }
  b.box([0, 2.481, -3.014], [2.171, 0.472, 0.128], brass, 0.032)
  b.box([0, 2.481, -2.946], [2.122, 0.413, 0.041], blue, 0.014)
  signs.inscribe([0, 2.481, -2.922], 2.038, 0.365, '收寄处', '木牌')
  b.block(0, -3.287, 3.126, 0.641, -0.018, 2.86)
  b.box([0, 0.348, -3.124], [2.791, 0.439, 0.132], cedar)
  b.box([0, 0.595, -3.124], [2.791, 0.052, 0.166], gold)
}

export function counter(b: Workshop, signs: Signs, gear: Mechanism) {
  deskWall(b, signs)
  writingDesk(b)
  inkLamp(b)
  const stamp = press(b, gear)
  const meal = supper(gear)
  for (const x of [-1.716, 1.696]) {
    b.at([x, 0.496, -0.429], 0, () => {
      b.rod([0, 0, 0], [0, 0, 0.026], 0.033, gold)
    })
  }
  b.detail(() => {
    b.at([-0.896, 0.921, -0.871], 0, () => plankScars(b, [0, 0, 0], 0.354, 0.628, 5), -pi / 2)
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14
      const p: Point = [0.251 * Math.sin(a), 0.445 + 0.251 * Math.cos(a), -0.46]
      b.rod(p, add(p, [0, 0, 0.024]), 0.009, gold, 5)
    }
  })
  return (u: number, received: number[]) => {
    stamp(u)
    meal(received[1])
  }
}
