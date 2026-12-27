import { Workshop, type Point, add, ring, pi, tau } from '../workshop'
import { shell, plankScars } from '../fittings'
import {
  type SetPiece,
  trackZ,
  railTop,
  gauge,
  stripe,
  label,
  printFont,
  brass,
  gold,
  dark,
  deep,
  teal,
  parchment,
  red,
  timber,
  graphite,
  rim,
  smooth,
} from './shared'

const width = 17.68
const front = -1.29
const rear = 5.58
const cobbles = [0xd9bc91, 0xcbac83, 0xd7b68d, 0xd4b68b, 0xc9a780, 0xe7c698, 0xcbb08f]
const basalt = [0x655661, 0x7a6356, 0x675960, 0xa58467, 0x9f846e, 0xb49887]
const lampFrame = 0x284146

function track(b: Workshop) {
  const ties = 161
  b.box([0, railTop - 0.428, trackZ], [262, 0.357, 3.651], 0x725d52)
  for (const sign of [-1, 1]) {
    const z = trackZ + (gauge / 2) * sign
    stripe(b, -131, 131, railTop - 0.153, z, 0.05, 0.193, graphite)
    // 枕木上的垫板、轨腰、轨头依次相接，末端仍在轨外景的原接缝处。
    stripe(b, -131, 131, railTop - 0.095, z, 0.066, 0.045, 0x755548)
    stripe(b, -131, 131, railTop - 0.0345, z, 0.055, 0.089, 0x786d67)
    stripe(b, -131, 131, railTop - 0.002, z, 0.01, 0.083, 0xf0cd91)
    const p = (x: number, y: number, edge: number): Point => [x, y, trackZ + sign * edge]
    b.quad(p(-131, -1.677, 2.474), p(131, -1.677, 2.474), p(131, -1.413, 1.797), p(-131, -1.413, 1.797), 0x79625b)
  }
  for (let i = -ties; i <= ties; i++) {
    const x = i * 0.719
    b.box([x, railTop - 0.223, trackZ], [0.246, 0.145, b.rand(2.46, 2.644)], b.pick(timber))
    if (Math.abs(x) > 31) continue
    for (const sign of [-1, 1]) {
      b.box([x, railTop - 0.151, trackZ + (sign * gauge) / 2], [0.194, 0.05, 0.363], dark)
      b.box([x, railTop - 0.122, trackZ + sign * (gauge / 2 + 0.122)], [0.062, 0.037, 0.064], rim)
    }
  }
  for (let i = 0; i < 1047; i++) {
    const x = b.rand(-51, 51),
      z = trackZ + b.rand(-1.831, 1.83)
    const y = railTop - b.rand(0.271, 0.219)
    const r = b.rand(0.032, 0.144)
    const top: Point = [x, y + r * b.rand(0.401, 0.673), z]
    const c = b.pick(basalt)
    b.tri([x - r, y, z], [x, y, z + r], top, c, 0.718, 0.771, 1.048)
    b.tri([x, y, z + r], [x + r * 1.324, y, z], top, c, 0.722, 0.84, 1.218)
    b.tri([x + r * 1.324, y, z], [x, y, z - r], top, c)
    b.tri([x, y, z - r], [x - r, y, z], top, c)
  }
}

function paving(b: Workshop) {
  const span = 2 * width,
    d = rear - front
  b.box([0, -0.872, front + d / 2], [span, 1.729, d], 0x68565a)
  const n = 29
  for (let j = 0; j < 8; j++) {
    const spacing = d / 8,
      length = span / n
    for (let i = 0; i <= n; i++) {
      const a = i * length - width - (j % 2 ? length * 0.5 : 0)
      const l = Math.max(a, -width),
        r = Math.min(a + length, width)
      if (r - l < 0.01) continue
      const x = (l + r) * 0.5
      const z = front + (j + 0.5) * spacing
      b.box([x, -0.058, z], [r - l - 0.011, 0.116, spacing - 0.009], b.pick(cobbles))
      if (b.random() > 0.696) {
        const u = x + b.rand(-0.334, 0.334),
          v = z + b.rand(-0.205, 0.241)
        b.tri([u - 0.091, 0.003, v], [u + 0.166, 0.003, v + 0.072], [u + 0.36, 0.003, v - 0.073], 0xc4a687)
      }
    }
  }
  const m = 37
  for (let i = 0; i < m; i++) {
    const x = (i / m - 0.5) * span + span / (2 * m)
    b.box([x, -0.094, front + 0.117], [span / m - 0.015, 0.207, 0.336], 0xe4c89e)
    b.box([x, 0.006, front + 0.446], [span / m - 0.017, 0.009, 0.139], 0xf4bc53)
    if (i % 3 === 0) b.box([x, -0.754, front + 0.013], [0.217, 1.184, 0.071], 0x6a5450)
  }
  for (const side of [-1, 1]) {
    const z = rear - 0.034
    b.box([side * 9.914, -0.084, z], [15.57, 0.181, 0.181], 0xaa9076)
    b.box([side * width, -0.081, (front + rear) / 2], [0.171, 0.173, d], 0xd8b38b)
  }
  b.box([0, -0.449, 6.477], [4.526, 0.882, 1.993], 0x7c5c4c)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      const edge = j === 0
      b.box(
        [(i - 1.5) * 1.123, -0.038, edge ? 5.894 : 5.886 + j * 0.648],
        [1.113, 0.076, edge ? 0.62 : 0.635],
        b.pick(cobbles)
      )
    }
  }
}

function lamp(b: Workshop, x: number, z: number, yaw: number, high: number, hero = false) {
  b.at([x, 0, z], yaw, () => {
    const root: Point = [0, 0, 0]
    b.lathe(
      root,
      [
        [-0.085, 0.197],
        [0.137, 0.184],
        [0.203, 0.137],
        [0.402, 0.131],
        [0.53, 0.081],
        [high - 0.627, 0.053],
        [high - 0.604, 0.083],
        [high - 0.559, 0.082],
        [high, 0.062],
        [high + 0.074, 0.041],
      ],
      [dark, lampFrame, deep, brass, lampFrame, brass, gold, dark, brass],
      8
    )
    b.lathe(
      [0, high, 0],
      [
        [0.043, 0.053],
        [0.137, 0.111],
        [0.236, 0.022],
      ],
      [brass, gold],
      7
    )
    b.rope(
      [
        [0, high - 0.481, 0],
        [0.188, high - 0.218, 0],
        [0.441, high - 0.116, 0],
        [0.664, high - 0.168, 0],
        [0.741, high - 0.262, 0],
        [0.704, high - 0.352, 0],
      ],
      0.044,
      lampFrame,
      6
    )
    b.rope(
      [
        [0, high - 0.06, 0],
        [0.176, high - 0.037, 0],
        [0.278, high - 0.116, 0],
        [0.203, high - 0.199, 0],
        [0.119, high - 0.151, 0],
        [0.146, high - 0.099, 0],
      ],
      0.016,
      brass
    )
    b.at([0.706, high - 0.717, 0], 0, () => {
      b.lathe(
        root,
        [
          [0.167, 0.297],
          [0.211, 0.296],
          [0.325, 0.058],
          [0.392, 0.032],
        ],
        [brass, lampFrame, dark],
        8
      )
      b.lit(() =>
        b.lathe(
          root,
          [
            [-0.199, 0.134],
            [-0.052, 0.218],
            [0.161, 0.228],
            [0.179, 0.224],
          ],
          [0xffaf47, 0xffe6a3, 0xffd470],
          8
        )
      )
      b.lathe(
        root,
        [
          [-0.334, 0.016],
          [-0.297, 0.063],
          [-0.252, 0.059],
          [-0.202, 0.176],
          [-0.157, 0.176],
        ],
        [brass, dark, lampFrame, brass],
        8
      )
      for (let j = 0; j < 4; j++) {
        const q = (j * pi) / 2 + pi / 4
        b.rod(
          [0.156 * Math.sin(q), -0.181, 0.156 * Math.cos(q)],
          [0.236 * Math.sin(q), 0.19, 0.236 * Math.cos(q)],
          0.016,
          dark,
          4
        )
      }
      if (hero) b.glow(root, 0xff9928, 3.31, 1.522)
    })
  })
  b.contact([x, 0.011, z], 0.551, 0.543, 0.51)
}

function stationName(b: Workshop) {
  b.at([3.665, 0, 0.917], -0.125, () => {
    for (const sign of [-1, 1]) {
      const x = sign * 1.299
      b.lathe(
        [x, 0, 0],
        [
          [-0.091, 0.14],
          [0.084, 0.162],
          [0.182, 0.119],
          [0.212, 0.076],
          [2.351, 0.063],
          [2.376, 0.089],
          [2.449, 0.092],
          [2.503, 0.057],
          [2.563, 0.027],
        ],
        [dark, deep, brass, deep, brass, gold, deep, brass],
        8
      )
      for (const y of [0.263, 0.918, 1.162, 2.219]) {
        b.lathe(
          [x, y, 0],
          [
            [-0.035, 0.087],
            [0.036, 0.091],
          ],
          brass,
          8
        )
      }
      b.rope(
        [
          [x, 1.004, 0],
          [x - sign * 0.183, 1.123, 0],
          [x - sign * 0.242, 1.283, 0],
          [x - sign * 0.252, 1.428, 0],
        ],
        0.026,
        lampFrame
      )
      b.contact([x, 0.01, 0], 0.419, 0.408, 0.492)
    }
    b.box([0, 1.765, 0], [2.466, 1.147, 0.127], 0x633f31, 0.039)
    b.box([0, 2.327, 0.036], [2.666, 0.086, 0.217], deep, 0.022)
    b.box([0, 1.206, 0.025], [2.529, 0.051, 0.18], brass)
    label(
      b,
      [0, 1.759, 0.125],
      0,
      2.297,
      0.986,
      '站名·归乡',
      (ctx, w, h) => {
        const bg = ctx.createLinearGradient(0, 0, 0, h)
        bg.addColorStop(0, '#f2d69a')
        bg.addColorStop(1, '#c99560')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = ctx.fillStyle = '#163f40'
        ctx.lineWidth = 6
        ctx.strokeRect(16, 16, w - 32, h - 32)
        ctx.font = 'bold ' + Math.floor(h * 0.594) + 'px ' + printFont
        ctx.fillText('归', w * 0.319, h * 0.477)
        ctx.fillText('乡', w * 0.674, h * 0.477)
        ctx.fillRect(w * 0.109, h * 0.818, w * 0.337, 5)
        ctx.fillRect(w * 0.554, h * 0.818, w * 0.337, 5)
        ctx.fillStyle = '#af4229'
        ctx.beginPath()
        ctx.moveTo(w * 0.469, h * 0.821)
        ctx.lineTo(w * 0.5, h * 0.787)
        ctx.lineTo(w * 0.531, h * 0.821)
        ctx.lineTo(w * 0.5, h * 0.859)
        ctx.closePath()
        ctx.fill()
      },
      true,
      0.25
    )
    for (const direction of [0, pi]) {
      b.at([0, 0, 0], direction, () => {
        b.box([0, 1.765, 0.064], [2.406, 1.094, 0.078], brass, 0.018)
        b.box([0, 1.765, 0.101], [2.352, 1.039, 0.04], deep, 0.014)
        for (const y of [1.323, 2.195])
          for (const sign of [-1, 1]) {
            b.rod([sign * 1.072, y, 0.121], [sign * 1.072, y, 0.139], 0.022, brass, 6)
          }
        b.rod([0, 2.367, -0.044], [0, 2.367, 0.144], 0.219, brass, 12)
        b.rod([0, 2.367, 0.144], [0, 2.367, 0.165], 0.19, deep, 12)
        b.shade(1.751, () => shell(b, [0, 2.344, 0.17], 0.252))
      })
    }
  })
}

function bench(b: Workshop, p: Point, yaw: number) {
  b.at(p, yaw, () => {
    for (const x of [-0.899, 0.899]) {
      b.rope(
        [
          [x, 0.025, -0.252],
          [x, 0.221, -0.244],
          [x, 0.407, -0.152],
          [x, 0.413, 0.165],
          [x, 0.191, 0.228],
          [x, 0.029, 0.242],
        ],
        0.054,
        lampFrame,
        6
      )
      b.beam([x, 0.375, -0.223], [x, 1.107, -0.39], 0.077, 0.068, lampFrame)
      b.rope(
        [
          [x, 0.474, 0.223],
          [x, 0.631, 0.195],
          [x, 0.703, 0.102],
          [x, 0.69, -0.304],
        ],
        0.033,
        brass,
        6
      )
      for (const sign of [-1, 1]) b.box([x, 0.039, 0.246 * sign], [0.176, 0.064, 0.158], dark)
    }
    for (const j of [-1, 0, 1]) {
      b.box([0, 0.46, j * 0.167], [2.587, 0.064, 0.153], b.pick(timber), 0.018)
      b.at(
        [0, 0.804 + j * 0.175, -0.325 - j * 0.041],
        0,
        () => {
          b.box([0, 0, 0], [2.587, 0.151, 0.076], b.pick(timber), 0.013)
          for (const x of [-0.887, 0.887]) b.rod([x, 0, -0.049], [x, 0, 0.05], 0.019, brass, 6)
          for (const sign of [-1, 1]) plankScars(b, [0, 0, 0.04 * sign], 2.482, 0.136, 4)
        },
        -0.214
      )
    }
    b.contact([0, 0.011, -0.022], 1.728, 0.59, 0.436)
  })
}

function clock(b: Workshop) {
  const pos: Point = [-5.612, 2.889, 1.059]
  const angle = 0.109
  b.at(pos, angle, () => {
    b.beam([-1.716, 0.866, 0], [0.174, 0.866, 0], 0.097, 0.092, deep)
    b.beam([-1.459, 0.263, 0], [-0.712, 0.856, 0], 0.077, 0.069, brass)
    b.box([-1.486, 0.251, -0.074], [0.124, 0.116, 0.289], brass)
    b.rod([0, 0.572, 0], [0, 0.838, 0], 0.037, dark)
    b.rod([0, 0, -0.171], [0, 0, 0.171], 0.626, dark, 32)
    b.rod([0, 0, -0.062], [0, 0, 0.062], 0.637, brass, 32)
    for (const turn of [0, pi]) {
      b.at([0, 0, 0], turn, () => {
        b.rod([0, 0, 0.158], [0, 0, 0.206], 0.608, brass, 32)
        b.lit(() => b.rod([0, 0, 0.207], [0, 0, 0.219], 0.546, 0xffdfa1, 32))
        for (let j = 0; j < 60; j++) {
          const a = (j * tau) / 60
          const offset = (r: number): Point => [r * Math.sin(a), r * Math.cos(a), 0.225]
          b.beam(offset(j % 5 === 0 ? 0.399 : 0.468), offset(0.513), j % 5 === 0 ? 0.032 : 0.011, 0.005, dark)
        }
        b.beam([0, -0.079, 0.237], [0, 0.441, 0.237], 0.033, 0.017, dark)
        b.beam([0.039, 0.069, 0.244], [-0.168, -0.288, 0.244], 0.052, 0.018, graphite)
        b.rod([0, 0, 0.225], [0, 0, 0.282], 0.057, red, 7)
      })
    }
  })
  const needle = new Workshop('七时秒针', 7728)
  needle.box([0, 0.15, 0.264], [0.014, 0.586, 0.013], red)
  needle.rod([0, -0.146, 0.257], [0, -0.146, 0.268], 0.036, red, 7)
  const up = needle.finish().root
  const down = up.clone()
  up.position.set(...pos)
  down.position.set(...pos)
  b.root.add(up, down)
  return (t: number) => {
    const whole = Math.floor(t)
    const z = ((7 - whole - smooth(0, 0.09, t - whole)) * tau) / 60
    up.rotation.set(0, angle, z, 'YXZ')
    down.rotation.set(0, angle + pi, z, 'YXZ')
  }
}

function canopy(b: Workshop) {
  const x = -10.943
  for (const u of [-3.822, 0, 3.822]) {
    for (const z of [1.081, 4.533]) {
      b.lathe(
        [x + u, 0, z],
        [
          [-0.044, 0.146],
          [0.21, 0.167],
          [0.301, 0.114],
          [3.273, 0.097],
          [3.411, 0.166],
          [3.579, 0.151],
        ],
        [deep, brass, deep, brass, deep],
        8
      )
      for (const k of [-1, 1]) {
        if (Math.abs(u + k) > 4.255) continue
        b.beam([x + u, 2.622, z], [x + u + k * 0.958, 3.562, z], 0.098, 0.106, deep)
      }
    }
    b.box([x + u, 3.578, 2.809], [0.144, 0.163, 4.761], deep)
  }
  for (const sign of [-1, 1]) {
    const tilt = sign * 0.283
    b.box([x, 3.621, 2.809 + sign * 1.739], [8.52, 0.189, 0.186], 0x574032)
    b.at(
      [x, 3.941, 2.809 + sign * 1.151],
      0,
      () => {
        b.box([0, 0, 0], [8.903, 0.192, 2.485], 0x714936)
        for (let j = 0; j < 24; j++) {
          const u = (j - 11.5) * 0.371
          b.box([u, 0.112, 0], [0.375, 0.039, 2.508], b.pick([0x3e7676, 0x457470, 0x42696b, 0x416d6a]))
          b.box([u + 0.174, 0.141, 0], [0.037, 0.056, 2.518], deep)
        }
        b.box([0, 0.043, sign * 1.227], [9.018, 0.23, 0.088], deep)
        b.box([0, -0.016, sign * 1.274], [8.991, 0.046, 0.026], brass)
      },
      tilt
    )
  }
  b.rod([x - 4.572, 4.392, 2.81], [x + 4.572, 4.392, 2.81], 0.142, deep, 8)
  for (const i of [-1, 1]) {
    const u = x + 1.865 * i
    b.rod([u, 3.209, 2.843], [u, 4.213, 2.843], 0.025, dark)
    b.lathe(
      [u, 3.104, 2.843],
      [
        [0.037, 0.286],
        [0.132, 0.129],
        [0.18, 0.089],
      ],
      [teal, brass],
      10
    )
    b.lit(() =>
      b.lathe(
        [u, 3.028, 2.843],
        [
          [-0.041, 0.081],
          [0.061, 0.173],
          [0.114, 0.162],
        ],
        0xffd372,
        10
      )
    )
    b.glow([u, 3.032, 2.843], 0xffa73a, 2.061, 1.37)
    bench(b, [u, 0, 3.751], pi)
  }
}

function railing(b: Workshop) {
  for (const sign of [-1, 1]) {
    const z = rear - 0.141
    for (let i = 0; i <= 6; i++) {
      const x = sign * (4.693 + i * 2.101)
      b.lathe(
        [x, 0, z],
        [
          [-0.032, 0.082],
          [0.105, 0.086],
          [0.143, 0.046],
          [0.812, 0.046],
          [0.827, 0.062],
          [0.898, 0.05],
          [0.927, 0.021],
        ],
        [dark, brass, deep, brass, teal, brass],
        6
      )
      if (i === 6) continue
      b.box([x + sign * 1.05, 0.743, z], [2.096, 0.053, 0.071], deep)
      b.box([x + sign * 1.05, 0.7835, z], [2.096, 0.028, 0.069], brass)
      b.box([x + sign * 1.05, 0.16, z], [2.096, 0.044, 0.058], lampFrame)
      for (let j = 0; j < 3; j++) {
        const u = x + sign * (j + 0.5) * 0.7
        b.beam([u, 0.169, z], [u, 0.733, z], 0.031, 0.033, deep)
        if (j === 1) {
          b.rope(
            [
              [u, 0.197, z],
              [u + 0.264, 0.466, z],
              [u, 0.693, z],
              [u - 0.264, 0.466, z],
            ],
            0.017,
            lampFrame,
            4,
            true
          )
        }
      }
    }
  }
}

/** 放下行李的人在扣带下夹了一小束干花与两穗麦子。 */
export function bouquet(b: Workshop) {
  const start: Point = [-0.243, 0.371, 0.193]
  for (let i = 0; i < 7; i++) {
    const x = -0.397 + i * 0.037
    const y = 0.636 + Math.sin(i * 1.251) * 0.076
    const q: Point = [x, y, 0.232 + 0.046 * Math.sin(i * 2.372)]
    b.rod(start, q, 0.006, 0x95873e, 4)
    if (i === 2 || i === 4) {
      const top = add(q, [i === 2 ? -0.044 : 0.041, 0.138, 0.018])
      b.rod(q, top, 0.026, gold, 6, 0.012)
      b.rod(top, add(top, [-0.021, 0.067, -0.01]), 0.007, parchment, 4, 0.002)
    } else {
      b.at(
        q,
        -0.332 + i * 0.098,
        () => {
          const color = i % 2 ? 0xf3daac : 0xfff0d7
          for (let j = 0; j < 6; j++) {
            const a = (j * pi) / 3
            b.quad(
              [0, 0, 0],
              ring(a - 0.391, 0.013, 0.04),
              ring(a, 0.017, 0.057),
              ring(a + 0.391, 0.013, 0.04),
              color
            )
          }
          b.rod([0, 0.006, 0], [0, 0.026, 0], 0.022, gold, 6, 0.015)
        },
        1.102
      )
    }
  }
  b.rope(
    [
      [-0.253, 0.444, 0.218],
      [-0.309, 0.462, 0.239],
      [-0.338, 0.42, 0.227],
      [-0.253, 0.444, 0.218],
      [-0.191, 0.481, 0.236],
      [-0.158, 0.458, 0.239],
      [-0.251, 0.442, 0.218],
    ],
    0.011,
    red,
    4
  )
}

function caseOnGround(b: Workshop) {
  b.at([-2.983, 0.006, 2.611], -0.162, () => {
    b.contact([0, 0.007, 0], 0.632, 0.384, 0.612)
    b.box([0, 0.283, 0], [0.806, 0.556, 0.361], 0x95512e, 0.044)
    b.box([0, 0.427, 0], [0.824, 0.041, 0.373], 0x603728)
    for (const i of [-1, 1]) {
      b.box([i * 0.233, 0.292, 0], [0.061, 0.56, 0.388], 0x5d3527)
      b.box([i * 0.232, 0.443, 0.206], [0.082, 0.098, 0.025], brass)
    }
    b.rope(
      [
        [-0.124, 0.552, 0],
        [-0.104, 0.628, 0],
        [0.111, 0.628, 0],
        [0.136, 0.556, 0],
      ],
      0.019,
      dark
    )
    b.rope(
      [
        [0.107, 0.621, 0],
        [0.206, 0.564, 0.093],
        [0.182, 0.504, 0.223],
        [0.074, 0.312, 0.226],
      ],
      0.019,
      red
    )
    b.at([0.107, 0.283, 0.245], 0, () => b.box([0, 0, 0], [0.137, 0.204, 0.017], parchment), 0, -0.31)
    bouquet(b)
  })
}

export function platform(interactive = false): SetPiece {
  const b = new Workshop('归乡月台', 49702)
  track(b)
  paving(b)
  stationName(b)
  bench(b, [-4.396, 0, 2.168], pi + 0.093)
  bench(b, [8.523, 0, 3.201], pi - 0.11)
  // 番外的皮箱独立开合，原分镜保留静态箱体及全部随机序列。
  if (!interactive) caseOnGround(b)
  lamp(b, -2.662, 0.851, pi, 4.061, true)
  lamp(b, 5.969, 1.365, 0, 3.748, true)
  lamp(b, 12.893, 1.482, pi, 4.138, true)
  lamp(b, -16.824, 0.781, 0, 4.06)
  canopy(b)
  railing(b)
  const tick = clock(b)
  const asset = b.finish()
  return {
    root: asset.root,
    update(elapsed, t) {
      tick(elapsed)
      asset.update?.(t, 0.716)
    },
  }
}
