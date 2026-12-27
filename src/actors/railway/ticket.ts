import { CanvasTexture, DoubleSide, Float32BufferAttribute, Group, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { Sculpt, cloth, joint, tau, type XYZ } from '../shape'
import { dye as c } from './colors'

const width = 8.71,
  height = 3.81
export const punchY = 0.721
export const cutRadius = 0.629
export const punchX = width

function oldPaper() {
  if (typeof document === 'undefined') return null
  const page = document.createElement('canvas')
  page.width = 1110
  page.height = 486
  const ctx = page.getContext('2d')!
  const navy = '#21444e',
    rust = '#a74235'
  let seed = 29481
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const paper = ctx.createLinearGradient(0, 0, 977, 486)
  paper.addColorStop(0, '#deb980')
  paper.addColorStop(0.24, '#f9dba4')
  paper.addColorStop(0.65, '#efd3a7')
  paper.addColorStop(1, '#e4bc88')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, page.width, page.height)
  ctx.strokeStyle = navy
  const line = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.lineWidth = w
    ctx.stroke()
  }
  ctx.lineWidth = 7
  ctx.strokeRect(26, 26, 1058, 434)
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, 1038, 414)
  for (let i = 0; i < 27; i++) {
    ctx.beginPath()
    for (let j = 40; j < 1069; j += 4) ctx.lineTo(j, 44 + i * 15.1 + Math.sin(j * 0.047 + i * 0.31) * 7.41)
    ctx.strokeStyle = 'rgba(25,65,68,.108)'
    ctx.stroke()
  }
  ctx.strokeStyle = navy
  line(229, 38, 229, 451, 4)
  line(232, 144, 1074, 144, 3)
  line(232, 333, 1074, 333, 4)
  line(232, 343, 1074, 343, 1)
  for (let i = 0; i < 29; i++) line(218, i * 16, 218, i * 16 + 6, 3)
  const text = (word: string, x: number, y: number, n: number, color = navy, weight = 600) => {
    ctx.font = weight + ' ' + n + 'px "Songti SC","STSong","Noto Serif SC","SimSun",serif'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(word, x, y)
  }
  text('归乡站', 126, 91, 36)
  text('07', 125, 198, 103, rust)
  text('车厢', 126, 279, 39)
  text('留存', 126, 397, 34)
  text('第　七　次　潮　汐', 644, 91, 44)
  text('归　乡　站', 571, 239, 99)
  text('靠窗　·　单程客票', 481, 394, 37)
  text('请妥善保管', 890, 394, 32)
  ctx.save()
  ctx.translate(943, 223)
  ctx.rotate(-0.27)
  ctx.strokeStyle = rust
  ctx.globalAlpha = 0.89
  for (const r of [89, 79]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.lineWidth = r === 89 ? 6 : 2
    ctx.stroke()
  }
  text('归　鸟', 0, -43, 26, rust)
  text('客　运', 0, 48, 25, rust)
  text('柒号', 0, 3, 42, rust)
  line(-66, -23, 66, -23, 2)
  line(-66, 26, 66, 26, 2)
  ctx.restore()
  for (let i = 0; i < 14300; i++) {
    ctx.fillStyle = i % 2 ? '#602b201c' : '#ffebc941'
    ctx.fillRect(rand() * 1110, rand() * 486, 0.71 + rand() * 2.13, 0.53 + rand() * 1.41)
  }
  const map = new CanvasTexture(page)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

/** 票边缺口与被剪下的半圆车票角共用相同的圆心和半径。 */
export function ticket(parent: Group) {
  const root = joint(parent, '归乡站七号客票')
  const stock = oldPaper()
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, map: stock })
  const cards = [false, true].map((cut) => {
    const b = new Sculpt(),
      uv: number[] = []
    const paper = stock ? 0xffffff : 0xffe6bc
    b.grid(
      14,
      32,
      (u, v) => {
        const y = (2 * v - 1) * height
        const d = Math.abs(y - punchY)
        const missing = cut && d < cutRadius ? Math.sqrt(cutRadius * cutRadius - d * d) : 0
        const x = u * (2 * width - missing) - width
        b.v(x, y, 0.069 * Math.sin(y * 0.74) * Math.cos(x * 0.43), paper, 0.987 + 0.013 * Math.cos(4 * x - 0.17 * y))
        uv.push(0.5 - x / (2 * width), v)
      },
      false,
      true
    )
    const mesh = b.finish(root, cut ? '带圆缺的车票' : '完整车票', mat)
    mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return mesh
  })
  const chip = joint(parent, '剪下的票角')
  const scrap = new Sculpt()
  scrap.grid(
    14,
    1,
    (u, t) => {
      const a = Math.PI * (u - 0.5),
        r = cutRadius * t
      scrap.v(-r * Math.cos(a), r * Math.sin(a), 0, u < 0.28 ? c.dust : 0xf7d396)
    },
    false
  )
  scrap.finish(chip, '半圆纸屑', cloth)
  chip.visible = false
  return {
    root,
    chip,
    notch(cut: boolean) {
      cards[0].visible = !cut
      cards[1].visible = cut
    },
  }
}

/** 检票钳以铜铰钉为轴。两颚相向闭合，钢制冲头从上颚伸进下颚的圆孔。 */
export function shears(parent: Group) {
  const root = joint(parent, '铜铰检票钳')
  const lever = [-1, 1].map((s) => {
    const arm = joint(root, s > 0 ? '检票钳上颚' : '检票钳下颚', 3.76, 0, 0)
    const b = new Sculpt()
    b.stroke(
      s < 0 ? c.steelDeep : c.steel,
      [
        [-4.94, 0, s * 0.69, 0.87, 0.39],
        [-4.53, 0, s * 0.73, 1.18, 0.54],
        [-3.61, 0, s * 0.77, 1.31, 0.53],
        [-1.76, 0, s * 0.68, 1.16, 0.54],
        [0.06, 0, s * 0.13, 1.26, 0.61],
        [2.13, 0, -s * 0.64, 0.77, 0.53],
        [4.67, 0, -s * 0.71, 0.71, 0.43],
        [8.93, 0, -s * 0.67, 0.51, 0.31],
        [10.61, 0, -s * 0.61, 0.17, 0.13],
      ],
      [0, 1, 0],
      9,
      2,
      (a, t) => 0.81 + 0.21 * Math.sin(a) + 0.11 * t
    )
    b.stroke(
      c.edge,
      [
        [3.48, 0, -s * 0.61, 0.64, 0.34],
        [3.91, 0, -s * 0.69, 1.039, 0.71],
        [6.36, 0, -s * 0.7, 1.13, 0.84],
        [9.74, 0, -s * 0.61, 1.16, 0.76],
        [10.77, 0, -s * 0.61, 0.74, 0.57],
        [11.14, 0, -s * 0.61, 0.01, 0.01],
      ],
      [0, 1, 0],
      10
    )
    b.stroke(
      c.hide,
      [
        [3.91, 0, -s * 0.911, 0.19, 0.09],
        [5.16, 0, -s * 1.41, 0.63, 0.24],
        [8.14, 0, -s * 1.38, 0.66, 0.27],
        [10.71, 0, -s * 1.07, 0.59, 0.19],
      ],
      [0, 1, 0],
      8
    )
    b.oval(c.gold, 3.8, 0, -s * 0.73, 0.273, 1.01, 0.71, 10, 7)
    const edge: XYZ[] = []
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * tau
      edge.push([-3.76 + cutRadius * Math.cos(a), cutRadius * Math.sin(a), s * 1.28])
    }
    b.line(c.silver, 0.144, edge, 6)
    b.oval(s > 0 ? c.steelDeep : c.trim, -3.76, 0, s * 1.234, 0.59, 0.59, 0.117, 10, 5)
    if (s > 0) b.oval(c.steel, -3.76, 0, 0.291, 0.629, 0.629, 0.34, 12, 7)
    b.line(
      c.silver,
      0.074,
      [
        [-4.47, -1.07, s * 0.69],
        [-3.67, -1.26, s * 0.71],
        [-1.42, -1.16, s * 0.51],
        [-0.41, -1.03, s * 0.37],
      ],
      6,
      2
    )
    b.finish(arm, s > 0 ? '压杆和冲头' : '托杆和底孔', cloth)
    return arm
  })
  const pivot = new Sculpt()
  pivot.oval(c.copper, 3.76, 0, 0, 1.16, 1.46, 1.03, 12, 9)
  for (const s of [-1, 1]) {
    pivot.oval(c.gold, 3.76, 1.33 * s, 0, 0.86, 0.27, 0.87, 10, 6)
    pivot.line(
      c.metal,
      0.083,
      [
        [3.4, 1.57 * s, -0.41],
        [3.79, 1.61 * s, 0],
        [4.12, 1.58 * s, 0.41],
      ],
      5
    )
  }
  pivot.finish(root, '黄铜铰钉')
  return {
    root,
    squeeze: (amount: number) => {
      const angle = 0.077 - 0.082 * amount
      lever[0].rotation.y = -angle
      lever[1].rotation.y = angle
    },
  }
}
