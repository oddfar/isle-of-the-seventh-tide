import { type Workshop, type Point, add, pi, tau, gold, brass, iron, timber } from '../workshop'
import { PrintAtlas, type Ink, paint, script, tide } from '../printing'
import { plankScars } from '../fittings'

const navy = 0x284456,
  red = 0xad392e,
  wood = 0x653c32,
  green = 0x2d6872,
  cream = 0xedd4a1

/** 旧画框里是远处的月台。小屋的日历仍停在六月七日。 */
function keepsake(c: Ink, w: number, h: number) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#427783')
  sky.addColorStop(0.412, '#ffc177')
  sky.addColorStop(0.609, '#f9d29b')
  sky.addColorStop(1, '#a77342')
  paint(c, w, h, '#efd5aa')
  c.fillStyle = sky
  c.fillRect(7, 7, w - 14, h - 14)
  c.beginPath()
  c.arc(w * 0.722, h * 0.476, h * 0.162, 0, tau)
  c.fillStyle = '#ffe2a5'
  c.fill()
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(7, h - 7)
    for (let j = 0; j <= 15; j++) {
      const y = h * (0.55 + i * 0.068) + 12 * Math.sin(j * 0.721 + i * 3)
      c.lineTo(7 + (j * (w - 14)) / 15, y)
    }
    c.lineTo(w - 7, h - 7)
    c.fillStyle = ['#a57450', '#75534a', '#4d3e40'][i]
    c.fill()
  }
  c.fillStyle = '#252f36'
  c.fillRect(19, h * 0.362, 5, h * 0.393)
  c.fillRect(8, h * 0.394, 78, 6)
  c.fillRect(23, h * 0.422, 45, 2)
  c.fillStyle = '#ffdd98'
  c.fillRect(55, h * 0.395, 11, 18)
  for (let i = 0; i < 4; i++) {
    const x = 8 + i * 74
    c.fillStyle = '#3f5b5c'
    c.fillRect(x, h * 0.614, 68, 31)
    c.fillStyle = '#213845'
    c.fillRect(x - 1, h * 0.597, 71, 5)
    c.fillRect(x - 1, h * 0.754, 70, 6)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#ffd38c'
      c.fillRect(x + 6 + 15 * j, h * 0.629, 9, 13)
    }
    c.fillStyle = '#be7848'
    c.fillRect(x, h * 0.716, 68, 4)
  }
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(213 + j * 26, 47 - j * 3)
    c.quadraticCurveTo(219 + j * 26, 42 - j * 3, 223 + j * 26, 49 - j * 3)
    c.quadraticCurveTo(229 + j * 26, 44 - j * 3, 233 + j * 26, 47 - j * 3)
    c.strokeStyle = '#403637'
    c.lineWidth = 2
    c.stroke()
  }
  c.fillStyle = '#f0c778'
  c.fillRect(8, h - 12, w - 16, 3)
}

function date(c: Ink, w: number, h: number) {
  paint(c, w, h, '#f2d9a8')
  c.fillStyle = '#982e28'
  c.fillRect(-3, -3, w + 6, h * 0.253)
  c.fillStyle = '#ffeabd'
  c.font = 'bold 43px ' + script
  c.fillText('六 月', w * 0.5, h * 0.133)
  c.fillStyle = '#542f2a'
  c.font = 'bold 161px ' + script
  c.fillText('七', w * 0.502, h * 0.518)
  tide(c, w, h, 34, 0.97 * h, '#467475', '#c0c6a2')
  c.lineWidth = 4
  c.strokeStyle = '#ae4537'
  c.beginPath()
  c.ellipse(w * 0.5, h * 0.509, w * 0.372, h * 0.251, -0.123, 0, pi * 1.94)
  c.stroke()
  c.strokeRect(w * 0.788, h * 0.698, 41, 43)
  c.fillStyle = '#ae4131'
  c.font = 'bold 30px ' + script
  c.fillText('晴', w * 0.788 + 21, h * 0.698 + 24)
}

function wallPictures(b: Workshop, ink: PrintAtlas) {
  const x = -0.977,
    y = 2.052
  b.box([x, y, -2.813], [0.761, 0.579, 0.071], wood, 0.019)
  b.box([x, y, -2.773], [0.678, 0.512, 0.027], brass, 0.012)
  b.box([x, y, -2.758], [0.626, 0.465, 0.025], cream)
  ink.front(ink.stamp(354, 253, keepsake), [x, y, -2.742], 0.597, 0.43)
  b.rod([x, y + 0.458, -2.838], [x, y + 0.458, -2.774], 0.023, brass, 6)
  b.rope(
    [
      [x - 0.242, y + 0.253, -2.819],
      [x, y + 0.457, -2.8],
      [x + 0.242, y + 0.253, -2.819],
    ],
    0.009,
    0xc0a37c,
    4
  )
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      b.box([x + s * 0.339, y + v * 0.241, -2.758], [0.064, 0.063, 0.029], 0xc99551, 0.008)
      b.rod([x + s * 0.339, y + v * 0.241, -2.751], [x + s * 0.339, y + v * 0.241, -2.732], 0.01, iron, 5)
    }
  const cal: Point = [0.958, 2.082, -2.778]
  b.box(cal, [0.588, 0.751, 0.038], red, 0.009)
  b.box(add(cal, [0, -0.013, 0.028]), [0.549, 0.703, 0.039], cream)
  b.box(add(cal, [0, 0.352, 0.008]), [0.623, 0.051, 0.056], wood, 0.006)
  ink.front(ink.stamp(264, 328, date), add(cal, [0, -0.012, 0.052]), 0.539, 0.691)
  for (const s of [-1, 1])
    b.at(
      add(cal, [s * 0.161, 0.343, 0.031]),
      pi / 2,
      () => {
        b.loop([0, 0, 0], 0.038, 0.006, brass, 8, 4)
      },
      pi / 2
    )
  b.tri([1.101, 1.722, -2.722], [1.231, 1.722, -2.721], [1.226, 1.846, -2.72], 0xc19c64)
  b.tri([1.101, 1.722, -2.722], [1.112, 1.807, -2.67], [1.226, 1.846, -2.72], 0xf7e4c4)
}

/** 分针和时针停住，只有摆锤和细红秒针一圈圈走。 */
function regulator(b: Workshop) {
  b.box([0, 1.537, -2.787], [0.443, 0.686, 0.096], wood, 0.026)
  b.box([0, 1.524, -2.735], [0.368, 0.607, 0.031], navy, 0.011)
  for (const s of [-1, 1]) b.box([s * 0.186, 1.523, -2.715], [0.023, 0.599, 0.016], brass)
  b.box([0, 1.191, -2.759], [0.484, 0.072, 0.163], wood, 0.014)
  b.box([0, 1.235, -2.739], [0.451, 0.014, 0.134], brass)
  b.at([0, 2.235, -2.753], 0, () => {
    b.moving(
      '潮药小屋·走动的旧钟',
      () => {
        b.rod([0, -0.386, 0.079], [0, -0.879, 0.079], 0.012, brass, 5)
        b.rod([0, -0.883, 0.062], [0, -0.883, 0.084], 0.079, brass, 12)
        b.rod([0, -0.883, 0.084], [0, -0.883, 0.102], 0.073, gold, 12, 0.062)
        b.rod([0, -0.883, 0.099], [0, -0.883, 0.108], 0.026, brass, 8)
        b.beam([0, -0.079, 0.044], [0, 0.308, 0.044], 0.012, 0.008, 0xde6338)
        b.rod([0, -0.061, 0.043], [0, -0.061, 0.051], 0.021, red, 7)
      },
      (t, rest, out) => {
        const swing = 0.172 * Math.sin(3.683 * t)
        const seconds = (-tau * (Math.floor(t) + Math.min(1, (t % 1) * 9))) / 60
        const u = Math.cos(swing),
          v = Math.sin(swing),
          c = Math.cos(seconds),
          s = Math.sin(seconds)
        for (let j = 0; j < rest.length; j += 3) {
          const x = rest[j],
            y = rest[j + 1]
          const pivot = y < -0.352 ? -0.386 : 0
          const ca = pivot ? u : c,
            sa = pivot ? v : s
          out[j] = x * ca - (y - pivot) * sa
          out[j + 1] = pivot + x * sa + (y - pivot) * ca
        }
      }
    )
  })
}

function miniature(b: Workshop) {
  // 用半片椰壳雕出的小船，桅顶系了一截旧红线。
  b.at([0.465, 1.039, -2.737], 0, () => {
    const p = (s: number, z: number, y: number): Point => [s * (0.116 + 0.412 * y), y, z]
    for (const s of [-1, 1]) {
      b.quad(
        p(-1, -0.027, 0),
        p(1, -0.027, 0),
        p(1, 0.052 * s, 0.079),
        p(-1, 0.052 * s, 0.079),
        s === 1 ? green : wood
      )
      b.quad(p(-1, 0.058 * s, 0.072), p(1, 0.058 * s, 0.072), p(1, 0.058 * s, 0.083), p(-1, 0.058 * s, 0.083), gold)
    }
    b.box([0, 0.076, 0], [0.294, 0.014, 0.103], 0xe8a854)
    b.rod([0.028, 0.077, 0], [0.028, 0.382, 0], 0.009, wood, 5, 0.004)
    b.tri([0.017, 0.328, 0], [-0.142, 0.106, 0], [0.018, 0.116, 0.032], cream)
    b.tri([0.037, 0.317, 0.011], [0.136, 0.122, 0.019], [0.038, 0.118, 0.026], 0xd3994c)
    b.tri([0.031, 0.382, 0], [0.031, 0.338, 0], [-0.069, 0.364, 0.014], red)
  })
}

function shelf(b: Workshop) {
  b.box([-0.013, 1.005, -2.762], [2.637, 0.067, 0.201], wood, 0.009)
  b.box([-0.013, 1.024, -2.661], [2.611, 0.014, 0.011], 0xd6985c)
  for (const x of [-1.141, 1.143]) {
    b.beam([x, 0.787, -2.845], [x, 0.987, -2.682], 0.046, 0.043, 0x684433)
    b.rod([x, 0.977, -2.691], [x, 0.977, -2.645], 0.017, brass, 6)
  }
  for (let i = 0; i < 7; i++) {
    const x = -1.173 + i * 0.092,
      h = 0.307 + 0.042 * Math.sin(i * 12.335)
    b.box([x, 1.041 + h * 0.5, -2.758], [0.083, h, 0.143], [navy, red, 0x825342, green, 0x897761, 0x844437, navy][i])
    b.box([x, 1.134, -2.683], [0.066, 0.016, 0.009], brass)
    b.box([x, 1.014 + h, -2.683], [0.066, 0.017, 0.007], cream)
    b.box([x, 1.052 + h * 0.5, -2.68], [0.031, 0.059, 0.006], 0xefd5a2)
  }
  for (let j = 0; j < 3; j++) {
    const y = 1.069 + j * 0.061
    b.at([-0.372, y, -2.759], 0.063 * Math.cos(j), () => {
      b.box([0, 0, 0], [0.306, 0.057, 0.168], j === 2 ? red : green)
      b.box([0, 0, 0.002], [0.303, 0.042, 0.173], 0xbea177)
    })
  }
  b.lathe(
    [0.943, 1.033, -2.748],
    [
      [0, 0.047],
      [0.038, 0.081],
      [0.141, 0.089],
      [0.192, 0.042],
      [0.243, 0.046],
      [0.247, 0.037],
    ],
    [wood, green, navy, cream, green],
    9,
    0,
    true,
    0.818
  )
  for (let i = 0; i < 9; i++) {
    const p: Point = [0.943, 1.242, -2.748]
    const q: Point = [
      0.943 + 0.203 * Math.cos(2.4 * i),
      1.473 + 0.087 * Math.sin(1.7 * i),
      -2.736 + 0.032 * Math.sin(2.381 * i),
    ]
    b.rod(p, q, 0.005, 0x647336, 4, 0.004, false)
    const col = i % 3 === 0 ? 0xdb7948 : 0xe9b052
    b.lathe(
      q,
      [
        [-0.024, 0.012],
        [0.006, 0.026],
        [0.033, 0.01],
      ],
      col,
      5
    )
  }
  miniature(b)
  for (const j of [0, 1, 2]) plankScars(b, [-0.856 + j * 0.863, 0.989, -2.658], 0.854, 0.04, 3)
}

function drawers(b: Workshop, ink: PrintAtlas) {
  const words = [
    '花茶',
    '松脂',
    '贝粉',
    '灯芯',
    '细针',
    '红绳',
    '碎纸',
    '青梅',
    '旧扣',
    '鱼线',
    '陈皮',
    '花籽',
    '棉纱',
    '海盐',
    '白蜡',
    '干花',
    '桂枝',
    '墨锭',
    '银线',
    '丁香',
    '铜钉',
    '苇叶',
    '姜片',
    '海藻',
    '旧信',
    '茉莉',
    '灯油',
    '金线',
  ]
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 4; j++) {
      const depth = i === 2 && j === 1 ? 0.27 : 0.177
      const row = 1.231 + j * 0.25
      const z = 0.32 + i * 0.319
      const name = words[(3 - j) * 7 + i + 3]
      const plate = ink.stamp(78, 39, (c, w, h) => {
        paint(c, w, h, '#e7c582')
        c.fillStyle = '#542920'
        c.font = 'bold 31px ' + script
        c.fillText(name, w * 0.501, h * 0.526)
        c.lineWidth = 1.4
        c.strokeStyle = '#945831'
        c.strokeRect(2, 2, w - 4, h - 4)
      })
      ink.front(plate, [3.62 - depth - 0.036, row + 0.032, z], 0.146, 0.074, -pi / 2)
      b.at(
        [3.62 - depth - 0.068, row - 0.069, z],
        -pi / 2,
        () => {
          b.loop([0, 0, 0], 0.028, 0.005, brass, 7, 3)
        },
        pi / 2
      )
    }
  for (let i = 0; i < 3; i++) {
    const x = 2.699 - 0.653,
      y = 0.829
    b.rod([x, y, 0.43 + 0.579 * (i - 1)], [x - 0.03, y, 0.43 + 0.579 * (i - 1)], 0.014, b.pick(timber), 6)
  }
}

export function household(b: Workshop) {
  const ink = new PrintAtlas('潮药小屋·旧挂历与药签', 1024, 768)
  wallPictures(b, ink)
  regulator(b)
  shelf(b)
  drawers(b, ink)
  ink.mount(b)
}
