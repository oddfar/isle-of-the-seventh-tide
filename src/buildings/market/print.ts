import { pi, tau } from '../workshop'
import { type Ink, paint, script, tide } from '../printing'

const white = '#fae8c1',
  deep = '#145267',
  honey = '#efb562',
  rust = '#b6422f'

export function school(c: Ink, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.beginPath()
  c.moveTo(0.98, 0)
  c.bezierCurveTo(0.59, -0.44, -0.06, -0.53, -0.547, -0.029)
  c.lineTo(-0.966, -0.28)
  c.lineTo(-0.841, 0)
  c.lineTo(-0.966, 0.29)
  c.lineTo(-0.544, 0.047)
  c.bezierCurveTo(-0.14, 0.443, 0.438, 0.455, 0.98, 0)
  c.fillStyle = color
  c.fill()
  c.fillStyle = deep
  c.beginPath()
  c.arc(0.585, -0.088, 0.057, 0, tau)
  c.fill()
  c.lineWidth = 0.024
  c.strokeStyle = deep
  c.beginPath()
  c.arc(0.651, -0.01, 0.332, 0.77 * pi, 1.278 * pi)
  c.stroke()
  c.restore()
}

export function header(c: Ink, w: number, h: number) {
  paint(c, w, h, '#145865')
  const paper = c.createLinearGradient(0, 0, w, h)
  paper.addColorStop(0, '#1c5160')
  paper.addColorStop(0.42, '#23616a')
  paper.addColorStop(0.76, '#135264')
  paper.addColorStop(1, '#193d4a')
  c.fillStyle = paper
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 68; j++) {
    c.fillStyle = j % 3 ? '#1e2b331d' : '#fde99414'
    c.fillRect(w * (Math.sin(0.75 * j) * 0.46 + 0.47), (j * h) / 69, 38 * Math.cos(j) + 11, j % 3 ? 1 : 2.5)
  }
  c.strokeStyle = '#e6ac64'
  c.lineWidth = 4
  c.strokeRect(7, 8, w - 14, h - 16)
  c.lineWidth = 1.5
  c.strokeRect(15, 15, w - 30, h - 30)
  c.font = 'bold ' + Math.round(0.697 * h) + 'px ' + script
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(w * (0.28 + 0.22 * i), h * (0.525 - 0.03 * Math.sin(i)))
    c.rotate(0.018 - 0.032 * i)
    c.fillStyle = white
    c.fillText('旧鱼市'[i], 0, 0)
    c.restore()
  }
  school(c, 0.103 * w, 0.52 * h, 0.061 * w, honey)
  c.save()
  c.translate(w, 0)
  c.scale(-1, 1)
  school(c, 0.103 * w, 0.52 * h, 0.061 * w, honey)
  c.restore()
}

export function hanging(c: Ink, w: number, h: number) {
  paint(c, w, h, deep)
  tide(c, w, h, 0.23 * w, h * 0.91, '#196576', '#e9c381')
  c.fillStyle = rust
  c.beginPath()
  c.arc(0.5 * w, 0.105 * h, 0.293 * w, 0, tau)
  c.fill()
  school(c, 0.5 * w, 0.104 * h, 0.37 * w, white)
  c.font = 'bold ' + Math.round(w * 0.77) + 'px ' + script
  c.fillStyle = white
  for (let i = 0; i < 4; i++) c.fillText('周记鱼行'[i], w * 0.5, h * (0.252 + i * 0.152))
  c.strokeStyle = honey
  c.lineWidth = 3
  for (const x of [6, w - 6]) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, h)
    c.stroke()
  }
}

export function priceCard(c: Ink, w: number, h: number, title: string, tag: string) {
  paint(c, w, h, '#efca8e')
  c.strokeStyle = '#995335'
  c.lineWidth = 3
  c.strokeRect(5, 5, w - 10, h - 10)
  c.fillStyle = '#452e29'
  c.font = 'bold ' + Math.round(h * 0.48) + 'px ' + script
  c.fillText(title, w * 0.5, h * 0.328)
  c.fillStyle = '#8c3424'
  c.font = 'bold ' + Math.round(h * 0.309) + 'px ' + script
  c.fillText(tag, w * 0.5, h * 0.741)
}
