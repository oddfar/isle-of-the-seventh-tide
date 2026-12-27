import { Workshop, type Point, add, pi } from '../workshop'
import { PrintAtlas, paint, script, tide } from '../printing'
import { brass, gold, dark, deep, cream, parchment, red, smooth } from '../rail/shared'
import { bouquet } from '../rail/platform'
import { type Souvenirs, clamp, maple, walnut } from './shared'

const anchor: Point = [-2.674, 0.006, 2.645]
const yaw = -0.086
const origin: Point = [0, 0, 0]

// 站牌、行李和椅背是不同朝向的实物。文字随各自的螺钉和木纹旋转。
const at = (p: Point, angle: number, [x, y, z]: Point): Point =>
  add(p, [Math.cos(angle) * x + Math.sin(angle) * z, y, -Math.sin(angle) * x + Math.cos(angle) * z])

function marks(b: Workshop, ink: PrintAtlas) {
  const center: Point = [3.665, 0, 0.917],
    a = -0.125
  b.at(center, a, () => {
    b.box([-1.299, 0.887, -0.072], [0.153, 1.336, 0.068], walnut, 0.011)
    b.box([0, 1.062, -0.058], [1.823, 0.191, 0.064], maple, 0.009)
    for (const s of [-1, 1]) {
      const x = 0.821 * s
      b.box([x, 1.146, -0.054], [0.054, 0.227, 0.072], brass, 0.009)
      b.rod([x, 1.067, -0.084], [x, 1.067, -0.116], 0.019, dark, 6)
    }
  })
  const rule = ink.stamp(88, 758, (c, w, h) => {
    paint(c, w, h, '#81502e')
    c.fillStyle = '#ffdc96'
    for (let i = 0; i < 80; i++) {
      const n = i % 10 === 0 ? 32 : i % 5 === 0 ? 18 : 8
      c.fillRect(w - n, h - 8 - i * 9, n, 2.3)
    }
    for (const [i, t] of [160, 211, 247, 299, 409, 468, 513, 619, 669].entries()) {
      c.save()
      c.translate(0, t)
      c.rotate(Math.sin(i * 4.45) * 0.078)
      c.fillStyle = i % 3 ? '#ffeac4' : '#e2743c'
      c.fillRect(7, 0, w - 17, 7.3)
      if (i === 2 || i === 5 || i === 8) {
        c.font = 'bold 31px ' + script
        c.fillText('汐', 28, -21)
      }
      c.restore()
    }
  })
  ink.front(rule, at(center, a, [-1.299, 0.887, -0.111]), 0.144, 1.317, pi + a)
  const memory = ink.stamp(722, 91, (c, w, h) => {
    paint(c, w, h, '#edd1a0')
    c.fillStyle = '#642b1d'
    c.font = 'bold 37px ' + script
    c.fillText('这次长高了三厘米。下回不许踮脚。', w * 0.495, h * 0.536)
  })
  ink.front(memory, at(center, a, [0, 1.063, -0.094]), 1.526, 0.16, pi + a)
  const wood = ink.stamp(553, 112, (c) => {
    c.font = 'bold 66px ' + script
    for (const [i, ch] of Array.from('许汐坐过这里').entries()) {
      c.save()
      c.translate(61 + 67 * i, 57 + 6 * Math.cos(3.21 * i))
      c.rotate(0.071 * Math.sin(i * 4.87))
      c.fillStyle = '#f6cc92'
      c.fillText(ch, 1, 2)
      c.fillStyle = '#522516'
      c.fillText(ch, 0, -1)
      c.restore()
    }
    c.fillStyle = '#ffdda5'
    c.save()
    c.translate(481, 63)
    c.rotate(0.183)
    c.font = 'bold 84px ' + script
    c.fillText('汐', 0, 0)
    c.restore()
  })
  ink.front(wood, [-9.078, 0.804, 4.031], 0.704, 0.141, pi, -0.214)
}

function calendars(b: Workshop, ink: PrintAtlas) {
  const page = ink.stamp(279, 343, (c, w, h) => {
    paint(c, w, h, '#f9e3b2')
    c.fillStyle = '#af3e25'
    c.fillRect(0, 0, w, 76)
    c.fillStyle = '#ffe9b6'
    c.font = 'bold 51px ' + script
    c.fillText('六  月', w * 0.49, 44)
    c.fillStyle = '#743719'
    c.font = 'bold 139px ' + script
    c.fillText('七', w * 0.5, h * 0.491)
    c.font = 'bold 28px ' + script
    c.fillText('宜   归   家', w * 0.5, h * 0.752)
    tide(c, w, h, 34, h * 0.99, '#f0d7a9', '#bd7352')
  })
  for (let j = 0; j < 3; j++) {
    const offset: Point = [(j - 1) * 0.233, 0.377 + j * 0.009, 0.019]
    const a = [0.019, -0.104, 0.126][j]
    b.at(offset, a, () => {
      b.box(origin, [0.187, 0.051, 0.237], j === 2 ? cream : parchment, 0.006)
      for (let d = -1; d <= 1; d++) {
        b.box([0, d * 0.011, 0], [0.19, 0.004, 0.241], 0xd4a37a)
      }
      for (const s of [-1, 1]) {
        b.box([s * 0.056, 0.026, -0.099], [0.009, 0.008, 0.031], brass)
      }
    })
    ink.front(page, at(anchor, yaw, add(offset, [0, 0.029, 0])), 0.182, 0.229, yaw + a, -pi / 2)
  }
}

/** 皮箱盖以两只黄铜铰链为轴。日历压在内衬下，开盖后才看得见。 */
function keepsake(b: Workshop, ink: PrintAtlas) {
  b.at(anchor, yaw, () => {
    b.box([0, 0.177, 0], [0.792, 0.346, 0.352], 0x94502b, 0.027)
    b.box([0, 0.354, 0], [0.748, 0.018, 0.331], 0x60392a)
    for (const s of [-1, 1]) {
      b.box([0.383 * s, 0.381, 0], [0.033, 0.089, 0.341], 0x96512f)
      b.box([0, 0.379, s * 0.165], [0.783, 0.093, 0.027], 0x9e5632)
      b.box([0.228 * s, 0.2145, 0], [0.056, 0.427, 0.381], 0x57312b)
      b.box([0.229 * s, 0.409, 0.192], [0.104, 0.066, 0.027], brass, 0.006)
      b.box([0.229 * s, 0.438, -0.174], [0.128, 0.068, 0.071], brass, 0.01)
      for (const y of [0.042, 0.343]) b.box([0.359 * s, y, 0.167], [0.069, 0.071, 0.032], brass, 0.008)
    }
    b.box([0, 0.42, 0.18], [0.794, 0.028, 0.021], 0x653323)
    b.box([-0.164, 0.276, 0.211], [0.194, 0.197, 0.023], parchment, 0.007)
    b.box([-0.163, 0.364, 0.214], [0.198, 0.029, 0.03], 0xb4472d)
    b.rod([-0.164, 0.363, 0.222], [-0.164, 0.363, 0.236], 0.016, brass, 6)
    b.rope(
      [
        [-0.165, 0.365, 0.233],
        [-0.228, 0.386, 0.239],
        [-0.214, 0.427, 0.214],
        [-0.259, 0.426, 0.207],
      ],
      0.008,
      red,
      4
    )
    calendars(b, ink)
    b.contact([0, 0.014, 0], 0.587, 0.367, 0.531)
  })
  const slip = ink.stamp(266, 222, (c, w, h) => {
    paint(c, w, h, '#f4d8a3')
    c.strokeStyle = '#965d35'
    c.lineWidth = 4
    c.strokeRect(7, 7, w - 14, h - 14)
    c.fillStyle = '#68361e'
    c.font = 'bold 39px ' + script
    c.fillText('拾得　海面', w * 0.5, 48)
    c.fillText('失主　许汐', w * 0.5, 112)
    c.fillStyle = '#ad3826'
    c.fillText('件数　六十', w * 0.5, 171)
  })
  ink.front(slip, at(anchor, yaw, [-0.164, 0.26, 0.226]), 0.181, 0.155, yaw)
  const lid = new Workshop('六月七日·皮箱盖', 820)
  lid.at([0, -0.428, 0.173], 0, () => {
    lid.box([0, 0.494, 0], [0.795, 0.131, 0.357], 0x985032, 0.026)
    lid.box([0, 0.428, 0], [0.722, 0.014, 0.301], 0x783c28)
    lid.box([0, 0.424, 0], [0.68, 0.016, 0.277], 0x965e3b)
    for (const i of [-1, 1]) {
      lid.box([0.228 * i, 0.495, 0], [0.056, 0.139, 0.373], 0x57312b)
      lid.box([0.228 * i, 0.464, 0.207], [0.064, 0.099, 0.017], gold, 0.006)
      lid.box([0.228 * i, 0.463, 0.223], [0.037, 0.049, 0.016], dark)
      lid.box([0.353 * i, 0.519, 0.167], [0.071, 0.063, 0.029], brass, 0.009)
    }
    lid.rope(
      [
        [-0.124, 0.552, 0],
        [-0.104, 0.628, 0],
        [0.111, 0.628, 0],
        [0.136, 0.556, 0],
      ],
      0.019,
      dark
    )
    lid.at([0.075, 0.142, -0.068], -0.278, () => bouquet(lid), -0.104, 0, 0.94)
  })
  const pivot = lid.finish().root
  pivot.position.set(...at(anchor, yaw, [0, 0.428, -0.173]))
  pivot.rotation.order = 'YXZ'
  pivot.rotation.y = yaw
  b.root.add(pivot)
  let amount = 0
  return (open: boolean, dt: number) => {
    const goal = open ? 1 : 0
    amount = dt <= 0 ? goal : clamp(amount + (open ? 1 : -1) * Math.min(0.13, dt) * 1.48)
    pivot.rotation.x = -1.447 * smooth(0, 0.914, amount) - 0.062 * Math.sin(smooth(0.638, 1, amount) * pi)
  }
}

function postcard(b: Workshop, ink: PrintAtlas) {
  const base: Point = [-3.029, 1.002, 9.239]
  b.at(base, 0, () => {
    b.box([0, 0, 0], [0.408, 0.063, 0.332], maple, 0.011)
    b.box([0.151, -0.032, 0], [0.047, 0.042, 0.341], brass)
    b.beam([-0.232, -0.227, 0.079], [0.096, -0.022, 0.073], 0.043, 0.038, deep)
    b.beam([-0.232, -0.227, -0.108], [0.09, -0.022, -0.107], 0.043, 0.038, deep)
    b.box([0.011, 0.036, 0.014], [0.27, 0.011, 0.183], cream)
    b.box([0.006, 0.052, 0.11], [0.343, 0.034, 0.031], brass)
    b.rod([-0.136, 0.061, -0.099], [0.118, 0.063, -0.123], 0.012, red, 6, 0.01)
  })
  b.block(base[0], base[2], 0.401, 0.326, 0.766, 1.083)
  const card = ink.stamp(326, 221, (c, w, h) => {
    paint(c, w, h, '#fae3b4')
    c.fillStyle = '#b44f34'
    c.strokeStyle = '#95512e'
    c.lineWidth = 3
    c.font = 'bold 31px ' + script
    c.fillText('候潮邮局', w * 0.282, h * 0.19)
    for (let i = 0; i < 3; i++) c.fillRect(27, 94 + i * 44, 150, 2)
    c.fillRect(202, 21, 3, 179)
    c.strokeRect(229, 24, 61, 72)
    c.fillStyle = '#315556'
    c.font = 'bold 36px ' + script
    c.fillText('潮', 258, 62)
    c.fillRect(217, 150, 86, 2)
    c.fillRect(217, 183, 86, 2)
  })
  ink.front(card, add(base, [0.011, 0.044, 0.014]), 0.264, 0.173, pi, -pi / 2)
  const ticket = new Workshop('寄回昨天的邮戳', 611)
  // 旧存档重新进入车站时，寄出的明信片已经在昨天盖过戳。
  const postmark = new PrintAtlas('昨天的邮戳', 192, 192)
  const mark = postmark.stamp(167, 167, (c, w, h) => {
    c.strokeStyle = c.fillStyle = '#a43726'
    c.lineWidth = 6
    c.beginPath()
    c.arc(w * 0.5, h * 0.5, 73, 0, pi * 2)
    c.stroke()
    c.fillRect(8, 56, w - 16, 4)
    c.fillRect(8, 111, w - 16, 4)
    c.font = 'bold 42px ' + script
    c.fillText('昨天', w * 0.5, h * 0.517)
    c.font = 'bold 24px ' + script
    c.fillText('归乡站', w * 0.5, 37)
  })
  postmark.front(mark, add(base, [0.052, 0.049, -0.003]), 0.123, 0.123, pi - 0.189, -pi / 2)
  ticket.box(add(base, [-0.096, 0.045, 0.086]), [0.032, 0.003, 0.027], red)
  postmark.mount(ticket)
  const paper = ticket.finish()
  b.root.add(paper.root)
  return (sent: boolean, time: number, night: number) => {
    paper.root.visible = sent
    if (sent) paper.update?.(time, night)
  }
}

export function mementos() {
  const b = new Workshop('归乡站·纪念物', 494649)
  const atlas = new PrintAtlas('身高线、椅背、行李条和日历', 1536, 1024)
  marks(b, atlas)
  const open = keepsake(b, atlas)
  const send = postcard(b, atlas)
  atlas.mount(b)
  const story = b.finish()
  return {
    root: story.root,
    blocks: story.blocks,
    update(data: Souvenirs, time: number, dt: number, night: number) {
      story.update?.(time, night)
      open(!!data.caseOpened, dt)
      send(!!data.reply, time, night)
    },
  }
}
