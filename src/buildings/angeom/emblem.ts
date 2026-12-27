import { PrintAtlas, type Ink, paint, script, tide } from '../printing'
import { type Workshop, type Point, add, pi, tau } from '../workshop'
import { stands, type AnglingPlace } from './layout'

/** 旧渔具牌沿用鱼市的青海波纹，按水域区分鱼形、漆面和绳结。 */
export const marks = {
  bay: {
    name: '白沙湾',
    base: '#135c69',
    rim: '#ce8953',
    wave: '#208493',
    tag: '#bf432d',
    paint: 0x1d6e76,
    line: 0xda6b39,
    shade: 0x27484b,
  },
  lake: {
    name: '停针湖',
    base: '#235a48',
    rim: '#ca9e61',
    wave: '#377459',
    tag: '#b84626',
    paint: 0x31695a,
    line: 0xd7b565,
    shade: 0x254338,
  },
  east: {
    name: '星砂礁',
    base: '#853726',
    rim: '#dd9158',
    wave: '#ad5336',
    tag: '#276567',
    paint: 0xa5492f,
    line: 0x396f75,
    shade: 0x623125,
  },
} as const
const inscriptions = {
  bay: ['鱼可以借，记得还', '不收租，收笑话'],
  lake: ['钟停了，鱼还守时', '请勿给鱼上弦'],
  east: ['等船别等到发芽', '开船的借过'],
}

function scallop(g: Ink, x: number, y: number, r: number, c: string) {
  g.save()
  g.translate(x, y)
  g.fillStyle = c
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.303
    g.save()
    g.rotate(a)
    g.beginPath()
    g.moveTo(0, r * 0.18)
    g.lineTo(-r * 0.138, -r * (0.881 - 0.029 * i * i))
    g.quadraticCurveTo(0, -r * (1.124 - 0.03 * i * i), r * 0.138, -r * (0.881 - 0.029 * i * i))
    g.closePath()
    g.fill()
    g.restore()
  }
  g.restore()
}

/** 同一金线印章分别使用月牙鱼尾、七斑铃鳍与飞鱼的长胸鳍。 */
function badge(g: Ink, x: number, y: number, r: number, id: AnglingPlace) {
  const tone = marks[id]
  const gold = '#f5cb77'
  g.save()
  g.translate(x, y)
  g.scale(r / 100, r / 100)
  g.strokeStyle = gold
  g.lineWidth = 4
  g.beginPath()
  g.arc(0, 0, 94, 0.217, pi - 0.217)
  g.stroke()
  g.beginPath()
  g.arc(0, 0, 94, pi + 0.213, tau - 0.217)
  g.stroke()
  for (let i = -1; i <= 1; i++) {
    g.beginPath()
    const offset = i * 12
    g.moveTo(-53, 42 + offset)
    for (let k = 0; k < 4; k++) {
      const left = -53 + 27 * k
      g.quadraticCurveTo(left + 13.5, 31 + offset, left + 27, 42 + offset)
    }
    g.stroke()
  }
  g.rotate(id === 'lake' ? 0.113 : -0.149)
  g.fillStyle = gold
  g.beginPath()
  g.moveTo(-81, -9)
  g.bezierCurveTo(-63, id === 'lake' ? -61 : -42, 6, id === 'bay' ? -31 : -52, 43, -12)
  g.quadraticCurveTo(66, -28, 84, -39)
  if (id === 'bay') g.bezierCurveTo(51, -19, 52, 4, 86, 19)
  else {
    g.lineTo(72, -11)
    g.lineTo(86, 19)
  }
  g.quadraticCurveTo(65, 13, 43, -4)
  g.bezierCurveTo(17, id === 'lake' ? 37 : 21, -52, id === 'bay' ? 16 : 38, -81, -9)
  g.fill()
  g.beginPath()
  g.moveTo(-37, -28)
  if (id === 'east') {
    g.quadraticCurveTo(15, -63, 60, -66)
    g.quadraticCurveTo(43, -38, 11, -22)
  } else {
    g.quadraticCurveTo(-28, -53, 19, -54)
    g.lineTo(2, -28)
  }
  g.fill()
  g.fillStyle = tone.base
  g.beginPath()
  g.arc(-58, -13, 6.6, 0, tau)
  g.fill()
  g.strokeStyle = tone.base
  g.lineWidth = 3.8
  g.beginPath()
  g.moveTo(-44, -34)
  g.quadraticCurveTo(-24, -8, -42, 17)
  g.stroke()
  if (id === 'east') {
    g.lineWidth = 3.2
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.moveTo(-21 + i * 10, -24)
      g.lineTo(37 + i * 3, -58 + i * 7)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(-27, -11)
    g.quadraticCurveTo(-3, -8, 24, -15)
    g.stroke()
  } else if (id === 'lake') {
    for (let i = 0; i < 7; i++) {
      g.beginPath()
      g.arc(-21 + i * 8.46, -6 + (i % 2 === 0 ? -5 : 5), 4.4, 0, tau)
      g.fill()
    }
  } else {
    g.beginPath()
    g.moveTo(-34, -8)
    g.quadraticCurveTo(-1, -18, 53, -9)
    g.stroke()
  }
  g.restore()
}

function plateInk(c: Ink, w: number, h: number, id: AnglingPlace) {
  const spec = marks[id]
  paint(c, w, h, spec.base)
  const k = w / 612
  c.save()
  c.scale(k, k)
  c.strokeStyle = '#e7b665'
  c.lineWidth = 5
  c.strokeRect(7, 7, 598, 226)
  c.strokeStyle = spec.rim
  c.lineWidth = 1.5
  c.strokeRect(16, 16, 580, 207)
  for (const x of [18, 594])
    for (const y of [16, 222]) {
      c.fillStyle = '#ffe4a0'
      c.beginPath()
      c.arc(x, y, 5, 0, tau)
      c.fill()
    }
  c.save()
  c.beginPath()
  c.rect(23, 165, 566, 52)
  c.clip()
  tide(c, 612, 240, 41, 230, spec.wave, spec.rim)
  c.restore()
  badge(c, 105, 110, 82, id)
  c.fillStyle = '#fff0c2'
  c.font = 'bold 99px ' + script
  c.strokeStyle = '#ffedb9'
  c.lineWidth = 1.5
  c.strokeText(spec.name, 385, 76)
  c.fillText(spec.name, 385, 76)
  c.fillStyle = '#f6d68d'
  c.font = 'bold 41px ' + script
  c.fillText('逐 浪 垂 钓', 384, 162)
  for (const x of [224, 545]) {
    c.fillStyle = '#e4b262'
    c.fillRect(x - 25, 159, 50, 3)
    c.beginPath()
    c.moveTo(x, 151)
    c.lineTo(x + 10, 160)
    c.lineTo(x, 169)
    c.lineTo(x - 10, 160)
    c.fill()
  }
  c.restore()
}

function motto(g: Ink, w: number, h: number, text: string, id: AnglingPlace) {
  paint(g, w, h, marks[id].base)
  g.strokeStyle = '#ebb977'
  g.fillStyle = '#ffefc2'
  g.lineWidth = h * 0.035
  g.strokeRect(h * 0.075, h * 0.075, w - h * 0.15, h * 0.85)
  g.font = 'bold ' + Math.round(h * 0.695) + 'px ' + script
  g.fillText(text, w * 0.5, h * 0.516)
  for (const x of [h * 0.64, w - h * 0.64]) scallop(g, x, h * 0.603, h * 0.31, '#ebc780')
}

export function paintMarks(b: Workshop, id: AnglingPlace, low: boolean, at: Point, width: number, deck: number) {
  const spec = marks[id]
  const ratio = low ? 0.745 : 1
  const ink = new PrintAtlas(spec.name + '·垂钓印纹', low ? 608 : 800, low ? 320 : 424)
  const mark = ink.stamp(Math.round(612 * ratio), Math.round(240 * ratio), (g, w, h) => plateInk(g, w, h, id))
  for (const s of [-1, 1]) ink.front(mark, add(at, [0, 0, 0.068 * s]), width, (width * 240) / 612, s < 0 ? pi : 0)

  const p = ink.stamp(Math.round(149 * ratio), Math.round(296 * ratio), (c, w, h) => {
    paint(c, w, h, spec.tag)
    c.strokeStyle = '#ffe5ad'
    c.lineWidth = w * 0.034
    c.strokeRect(w * 0.076, h * 0.038, w * 0.848, h * 0.924)
    scallop(c, w * 0.5, h * 0.373, w * 0.329, '#ffeabd')
    // 七颗星随潮线起落。精简背面的定向图形，背光时仍能辨认贝纹。
    const stars = [
      [0.217, 0.599],
      [0.318, 0.554],
      [0.437, 0.589],
      [0.521, 0.654],
      [0.625, 0.671],
      [0.696, 0.608],
      [0.787, 0.542],
    ]
    c.beginPath()
    c.strokeStyle = '#edb36f'
    c.lineWidth = w * 0.015
    for (const [x, y] of stars) c.lineTo(w * x, h * y)
    c.stroke()
    c.fillStyle = '#ffdaa0'
    for (const [x, y] of stars) {
      c.beginPath()
      c.arc(w * x, h * y, w * 0.042, 0, tau)
      c.fill()
    }
    tide(c, w, h, w * 0.146, h * 0.952, spec.tag, '#ffecbe')
  })
  // 侧面的双色布尾以同一根竹桩为轴，只有下缘被风抬起。
  const direction = -1
  const cx = direction * (width * 0.505 + 0.039)
  const high = id === 'bay' ? 1.308 : id === 'lake' ? 1.36 : 1.246
  ink.grid(
    p,
    5,
    9,
    (u, v) => {
      const x = cx + direction * (0.142 + 0.02 * (1 - v)) + (u - 0.5) * 0.181
      return [x, high - 0.036 - 0.367 * (1 - v), 0.026 * Math.cos(u * 8.784) + 0.002] as Point
    },
    (u, v) => (1 - v) * (0.084 - 0.006 * u)
  )
  b.rod([cx, high - 0.018, 0], [cx + 0.246 * direction, high - 0.018, 0], 0.013, 0xb6753d, 6, 0.01)
  for (const x of [0.084, 0.216]) {
    const u = cx + x * direction
    b.rod([u, high - 0.071, 0.014], [u, high - 0.017, 0.003], 0.007, 0xf4cb82, 5)
  }
  // 水上能看见背面的小字。正面的嘱咐会在入场时由岸边提示复述。
  for (const s of [-1, 1]) {
    const text = inscriptions[id][s === 1 ? 0 : 1]
    const stamp = ink.stamp(Math.round(536 * ratio), Math.round(68 * ratio), (g, w, h) => motto(g, w, h, text, id))
    const h = 0.077
    const d = (stands[id].depth * 0.5 - 0.008) * s
    const w = (h * 536) / 68
    b.box([0, deck - 0.047, d], [w + 0.025, h + 0.012, 0.027], 0x773f29, 0.004)
    ink.front(stamp, [0, deck - 0.047, d + 0.015 * s], w, h, s > 0 ? 0 : pi)
    b.detail(() => {
      for (const dir of [-1, 1]) {
        const x = dir * (w * 0.5 + 0.003)
        b.rod([x, deck - 0.047, d], [x, deck - 0.047, d + 0.017 * s], 0.006, 0xefbc70, 6)
      }
    })
  }
  ink.mount(b)
}
