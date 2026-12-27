import * as T from 'three'
import { Workshop, type Point } from './workshop'

type Surface = CanvasRenderingContext2D
type Book = '处方' | '日记'
const brush = '"Kaiti SC", "STKaiti", "楷体", "Songti SC", "SimSun", serif'

/** 远景只需辨认纸张，凑近后可以读到与对白相同的短句。 */
function print(b: Workshop, geo: T.BufferGeometry, name: string, w: number, h: number, draw: (ctx: Surface) => void) {
  if (typeof document === 'undefined') return
  const paper = document.createElement('canvas')
  paper.width = w
  paper.height = h
  const ctx = paper.getContext('2d')
  if (!ctx) return
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  draw(ctx)
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const warm = name === '修灯木牌'
  const material = new T.MeshLambertMaterial({ map, emissiveMap: map, side: T.DoubleSide })
  const mesh = new T.Mesh(geo, material)
  // 门廊灯烘暖木牌，日记略带湿纸返出的月光，药方仍由烛火照亮。
  if (name !== '处方·手迹')
    b.animate((_time, night) => {
      if (warm) material.emissive.setRGB(0.204 * night, 0.122 * night, 0.063 * night)
      else material.emissive.setRGB(0.064 * night, 0.073 * night, 0.092 * night)
    })
  mesh.name = name
  mesh.receiveShadow = true
  b.mount(mesh)
}

function stain(c: Surface, x: number, y: number, r: number, ink = '#754927') {
  const bloom = c.createRadialGradient(x, y, r * 0.21, x, y, r)
  bloom.addColorStop(0, ink + '0b')
  bloom.addColorStop(0.7, ink + '13')
  bloom.addColorStop(0.921, ink + '25')
  bloom.addColorStop(1, ink + '00')
  c.fillStyle = bloom
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function column(c: Surface, s: string, x: number, y: number, r: number, color = '#4c3628') {
  c.fillStyle = color
  c.font = 'bold ' + r + 'px ' + brush
  Array.from(s).forEach((letter, j) => {
    c.save()
    c.translate(x + 2.95 * Math.sin(2.94 * j + x), y + r * 1.125 * j)
    c.rotate(0.049 * Math.cos(j * 3.779 + x * 0.76))
    c.fillText(letter, 0, 0)
    c.restore()
  })
}

function sheet(c: Surface, book: Book) {
  const page = c.createLinearGradient(0, 0, 768, 0)
  page.addColorStop(0, '#dbb888')
  page.addColorStop(0.069, '#f4deb2')
  page.addColorStop(0.37, '#f7e4bf')
  page.addColorStop(0.494, '#d4ae7d')
  page.addColorStop(0.5, '#a48163')
  page.addColorStop(0.527, '#efcca0')
  page.addColorStop(0.707, '#fae8c1')
  page.addColorStop(0.914, '#f3ddb5')
  page.addColorStop(1, '#e0bf90')
  c.fillStyle = page
  c.fillRect(0, 0, 768, 544)
  for (let j = 0; j < 31; j++) {
    c.fillStyle = j % 3 ? '#bf986f23' : '#f6eccb2b'
    c.fillRect(Math.sin(j * 9.17) * 302 + 306, 281 + Math.cos(j * 8.561) * 263, 21 + j * 2.9, 1.57)
  }
  for (const margin of [25, 409]) {
    c.strokeStyle = book === '处方' ? '#a84e333e' : '#61472e55'
    c.lineWidth = 3
    c.strokeRect(margin, 28, 334, 489)
    for (let i = 1; i < 5; i++) {
      if (book === '日记' && margin > 25) continue
      c.fillStyle = book === '处方' ? '#ae452c28' : '#72563523'
      c.fillRect(margin + i * 66.8, 29, 1.5, 487)
    }
  }
  if (book === '处方') {
    column(c, '苦眠草', 709, 87, 60, '#8e3924')
    column(c, '鱼腹用', 579, 91, 56)
    column(c, '每条三钱', 511, 92, 54)
    column(c, '服后无梦', 323, 84, 55)
    column(c, '可得安睡', 259, 84, 54)
    column(c, '今日又洒错了', 127, 124, 49, '#775237')
    stain(c, 263, 211, 64, '#4b3b33')
    stain(c, 247, 257, 48, '#65452b')
    c.fillStyle = '#53342660'
    c.fillRect(260, 231, 6, 39)
    c.strokeStyle = c.fillStyle = '#ad3a28'
    c.lineWidth = 5
    c.strokeRect(39, 434, 57, 57)
    c.font = 'bold 52px ' + brush
    c.fillText('药', 67, 465)
  } else {
    column(c, '六月七日', 320, 84, 54, '#7f4630')
    column(c, '又从午后醒来', 256, 91, 48)
    column(c, '只有我记得', 188, 87, 49)
    column(c, '船上的人', 123, 86, 51)
    // 失事前的航线，末端被一滩海水晕开。
    const path = [
      [485, 131],
      [562, 65],
      [677, 118],
      [693, 226],
      [673, 319],
      [713, 379],
      [577, 464],
      [498, 397],
      [487, 315],
      [444, 269],
      [472, 209],
    ]
    c.beginPath()
    for (const [x, y] of path) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = '#71978092'
    c.strokeStyle = '#4a7565'
    c.lineWidth = 5
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(668, 447)
    c.bezierCurveTo(544, 420, 466, 390, 497, 293)
    c.bezierCurveTo(518, 218, 636, 199, 689, 99)
    c.strokeStyle = '#a73d2a'
    c.lineWidth = 8
    c.setLineDash([17, 7])
    c.stroke()
    c.setLineDash([])
    stain(c, 523, 389, 192)
    stain(c, 651, 108, 104)
    stain(c, 259, 410, 113)
  }
  stain(c, 7, 199, 89)
  stain(c, 729, 493, 65)
}

/** 两个内页共用纹理，书脊按纸张的折角贴合，避免读字时左右翻转。 */
export function bookPages(b: Workshop, which: Book) {
  const med = which === '处方'
  const [offset, roll, y, w, h] = med ? [0.164, 0.081, 0.043, 0.316, 0.459] : [0.154, -0.116, 0.059, 0.293, 0.414]
  const vertices: number[] = [],
    uv: number[] = []
  for (const sign of [-1, 1]) {
    const point = (s: number, t: number) => {
      const px = (s - 0.5) * w
      vertices.push(sign * offset + px * Math.cos(roll), y + sign * px * Math.sin(roll), (0.5 - t) * h)
      uv.push(s * 0.5 + (sign > 0 ? 0.5 : 0), t)
    }
    point(0, 0)
    point(1, 0)
    point(1, 1)
    point(1, 1)
    point(0, 1)
    point(0, 0)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  print(b, geo, which + '·手迹', 768, 544, (ctx) => sheet(ctx, which))
}

export function carePlaque(b: Workshop) {
  const at: Point = [-1.424, 1.416, 1.892]
  b.at(
    at,
    -0.652,
    () => {
      b.box([0, 0, 0], [1.052, 0.507, 0.088], 0x7d4827, 0.022)
      b.rod([-0.369, 0.23, -0.016], [0, 0.468, 0.016], 0.015, 0xd5a061, 4)
      b.rod([0.369, 0.23, -0.016], [0, 0.468, 0.016], 0.015, 0xd5a061, 4)
      b.rod([0, 0.452, -0.264], [0, 0.472, 0.078], 0.027, 0x593e37, 6)
      for (const x of [-0.456, 0.456])
        for (const y of [-0.183, 0.183]) {
          b.rod([x, y, 0.043], [x, y, 0.054], 0.012, 0x684029, 6)
          b.rod([x, y, 0.054], [x, y, 0.058], 0.008, 0xe4b463, 5)
        }
      b.at([0, 0, 0.047], 0, () =>
        print(b, new T.PlaneGeometry(0.996, 0.449), '修灯木牌', 624, 282, (c) => {
          c.fillStyle = '#a06842'
          c.fillRect(0, 0, 624, 282)
          c.strokeStyle = '#e9c191'
          c.lineWidth = 4
          c.strokeRect(9, 9, 606, 264)
          for (let i = 0; i < 9; i++) {
            c.fillStyle = '#5c31182d'
            c.fillRect(70 + 54 * Math.sin(i * 7.09), 16 + 32 * i, 193 + 16 * i, 3)
          }
          c.fillStyle = '#ffefc3'
          c.font = 'bold 59px ' + brush
          c.fillText('修灯请找旧鱼市老周', 312, 93)
          c.font = 'bold 58px ' + brush
          c.fillText('赊账请找别人', 312, 199)
        })
      )
    },
    0,
    -0.061
  )
}
