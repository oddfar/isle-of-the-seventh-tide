import * as T from 'three'
import { rng, TAU } from './math'

/** 旧船的寄运行李票。票根与犬类验讫章是背包里没有记下的那半个笑话。 */
export function luggageTicket() {
  const source = document.createElement('canvas')
  source.width = 1260
  source.height = 555
  const c = source.getContext('2d')!
  const random = rng(707)
  const ink = '#205655',
    red = '#a24227'
  const text = (s: string, x: number, y: number, n: number, color = ink, weight = 600) => {
    c.font = weight + ' ' + n + 'px "Songti SC","STSong","Noto Serif SC","SimSun",serif'
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  const line = (x: number, y: number, x2: number, y2: number, k = 2, col = ink) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.lineWidth = k
    c.strokeStyle = col
    c.stroke()
  }
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  const paper = c.createLinearGradient(0, 0, 1190, 546)
  paper.addColorStop(0, '#cfa772')
  paper.addColorStop(0.21, '#f3d9a1')
  paper.addColorStop(0.38, '#f9dfae')
  paper.addColorStop(0.63, '#e0c58d')
  paper.addColorStop(0.94, '#efd093')
  paper.addColorStop(1, '#c1904c')
  c.fillStyle = paper
  c.fillRect(0, 0, 1260, 555)
  c.strokeStyle = ink
  c.lineWidth = 7
  c.strokeRect(36, 38, 1188, 480)
  c.lineWidth = 2
  c.strokeRect(47, 49, 1166, 458)
  for (let i = 0; i < 33; i++) {
    c.strokeStyle = '#44614d20'
    c.beginPath()
    for (let j = 49; j < 1211; j += 4) c.lineTo(j, 58 + i * 13.8 + Math.sin(j * 0.027 + i * 0.27) * 6)
    c.stroke()
  }
  line(956, 48, 956, 507, 4)
  line(52, 192, 953, 192, 4)
  line(52, 202, 953, 202, 1)
  line(51, 408, 953, 408, 3)
  line(478, 207, 478, 404, 2)
  c.save()
  c.translate(142, 119)
  c.strokeStyle = ink
  c.lineWidth = 4
  c.beginPath()
  c.arc(0, 0, 51, 0, TAU)
  c.stroke()
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(-37, 12 + j * 8)
    c.bezierCurveTo(-9, -5 + j * 8, 6, 26 + j * 8, 37, 8 + j * 8)
    c.stroke()
  }
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(-34, 3)
  c.lineTo(1, -38)
  c.lineTo(1, 1)
  c.closePath()
  c.fill()
  c.beginPath()
  c.moveTo(6, -32)
  c.lineTo(26, 3)
  c.lineTo(6, 0)
  c.fill()
  c.restore()
  text('归　鸟　航　运', 388, 122, 42)
  text('寄  运  行  李  票', 738, 118, 49)
  text('物　件', 145, 254, 32)
  text('犬　壹头', 272, 336, 64, '#3f3726')
  text('毛　重', 559, 255, 32)
  text('贰斤半', 688, 336, 66, '#3f3726')
  text('随客　方小满', 223, 459, 35)
  text('六月初七　开航前交付', 688, 455, 33)
  text('凭票', 1082, 115, 40)
  text('认领', 1082, 175, 40)
  text('第', 1082, 257, 31)
  text('〇', 1082, 350, 104, red)
  text('号', 1082, 450, 31)
  c.save()
  c.translate(851, 387)
  c.rotate(-0.255)
  c.strokeStyle = red
  c.globalAlpha = 0.87
  for (const r of [109, 99]) {
    c.lineWidth = r > 100 ? 7 : 2
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  text('验　讫', 0, 4, 43, red)
  line(-81, 37, 81, 37, 4, red)
  line(-81, -33, 81, -33, 4, red)
  text('故乡港', 0, -59, 25, red)
  text('陆　柒', 0, 65, 21, red)
  c.restore()
  for (let i = 0; i < 21500; i++) {
    c.fillStyle = i % 2 ? '#5e3a2218' : '#fff6bf42'
    c.fillRect(random() * 1260, random() * 555, random() * 2.75, 0.46 + random() * 1.27)
  }
  for (const [x, y, r] of [
    [97, 494, 130],
    [1236, 47, 194],
    [386, -48, 118],
    [965, 386, 37],
    [113, 420, 32],
  ]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#79522e36')
    g.addColorStop(0.77, '#8e653419')
    g.addColorStop(0.84, '#72482442')
    g.addColorStop(0.93, '#9b682735')
    g.addColorStop(1, '#99632400')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#fff'
  for (let x = 14; x < 1260; x += 28)
    for (const y of [0, 555]) {
      c.beginPath()
      c.arc(x, y, 9 + random() * 4, 0, TAU)
      c.fill()
    }
  for (let y = 13; y < 555; y += 21) c.fillRect(951, y, 8, 12)
  for (const x of [0, 1260]) {
    c.beginPath()
    c.arc(x, 276, 24, 0, TAU)
    c.fill()
  }
  const texture = new T.CanvasTexture(source)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const geometry = new T.PlaneGeometry(0.267, 0.1176, 42, 10)
  const v = geometry.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i)
    v.setZ(i, 0.004 * Math.cos(x * 13) + 0.0016 * Math.abs(Math.sin(x * 32)) + 0.0015 * Math.sin(y * 31 + x * 41))
  }
  geometry.computeVertexNormals()
  const card = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture, alphaTest: 0.47, side: T.DoubleSide }))
  card.name = '第零号行李票'
  card.visible = false
  return card
}
