import { coast, locations, HOUSE } from '../../world/atlas'
import { type XZ } from '../../engine/math'

/** 旧图按真实岛岸描画，褪色红线串起邮差走过的五处投递站。 */
export function routeChart(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const scale = height / 402
  ctx.scale(scale, scale)
  const w = width / scale,
    h = height / scale
  const chartBg = ctx.createLinearGradient(0, 0, w, h)
  chartBg.addColorStop(0, '#d7aa69')
  chartBg.addColorStop(0.384, '#ffe7b0')
  chartBg.addColorStop(0.785, '#f2cf89')
  chartBg.addColorStop(1, '#c7985d')
  ctx.fillStyle = chartBg
  ctx.fillRect(-6, -6, w + 12, h + 12)
  ctx.strokeStyle = '#714d35'
  for (const inset of [9, 15]) {
    ctx.lineWidth = inset === 9 ? 3 : 1.5
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
  }
  ctx.strokeStyle = '#71533435'
  ctx.lineWidth = 1.1
  for (let i = 44; i < w - 17; i += 31) {
    ctx.beginPath()
    ctx.moveTo(i, 18)
    ctx.lineTo(i, h - 18)
    ctx.stroke()
  }
  for (let j = 49; j < h - 17; j += 31) {
    ctx.beginPath()
    ctx.moveTo(18, j)
    ctx.lineTo(w - 18, j)
    ctx.stroke()
  }
  const point = ([x, z]: XZ): [number, number] => [w * 0.538 + (x - 40) * 2.773, h * 0.493 + (z + 8) * 2.773]
  function outline(shift: number) {
    ctx.beginPath()
    const first = point(coast[0])
    ctx.moveTo(first[0], first[1] + shift)
    for (const q of coast.slice(1)) {
      const [x, y] = point(q)
      ctx.lineTo(x, y + shift)
    }
    ctx.closePath()
  }
  outline(3)
  ctx.strokeStyle = '#779381'
  ctx.lineWidth = 15
  ctx.stroke()
  outline(0)
  ctx.fillStyle = '#98a574'
  ctx.fill()
  ctx.strokeStyle = '#405649'
  ctx.lineWidth = 3.75
  ctx.stroke()
  ctx.save()
  ctx.clip()
  for (let j = 0; j < 39; j++) {
    const x = w * 0.508 + 139 * Math.sin(j * 2.88)
    const y = h * 0.501 + 117 * Math.cos(j * 2.87)
    ctx.beginPath()
    ctx.moveTo(x - 17, y + 9)
    ctx.lineTo(x, y - 16)
    ctx.lineTo(x + 17, y + 9)
    ctx.lineTo(x, y + 2)
    ctx.fillStyle = j % 3 ? '#50734e69' : '#5c793f96'
    ctx.fill()
  }
  ctx.restore()
  const oldRoad: [XZ, string, number, number][] = [
    [locations.lighthouse, '归鸟岬', 49, 0],
    [[HOUSE.x, HOUSE.z], '药舍', -72, -31],
    [locations.jetty, '旧栈桥', -48, 32],
    [locations.wreck, '折桅湾', -59, 13],
    [locations.fisher, '旧鱼市', 66, -4],
  ]
  ctx.strokeStyle = '#a33d29'
  ctx.setLineDash([6, 3])
  ctx.lineWidth = 3.7
  ctx.beginPath()
  for (const [q] of oldRoad) ctx.lineTo(...point(q))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.font = 'bold 17px "Songti SC","SimSun",serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  for (const [q, caption, dx, dy] of oldRoad) {
    const [x, y] = point(q)
    ctx.strokeStyle = '#683f24'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, 6.6, 0, Math.PI * 2)
    ctx.fillStyle = '#b74228'
    ctx.fill()
    ctx.strokeStyle = '#ffedae'
    ctx.lineWidth = 2.1
    ctx.stroke()
    const tx = dx > 0 ? x + dx + 5 : x + dx - caption.length * 17 - 4
    ctx.strokeStyle = '#ffe2a5'
    ctx.lineWidth = 4
    ctx.strokeText(caption, tx, y + dy)
    ctx.fillStyle = '#513329'
    ctx.fillText(caption, tx, y + dy)
  }
  ctx.fillStyle = '#4f3729'
  ctx.font = 'bold 32px "Songti SC","SimSun",serif'
  ctx.fillText('旧邮路图', 58, 74)
  ctx.fillRect(61, 101, 123, 2)
  ctx.save()
  ctx.translate(w - 76, 81)
  for (let i = 0; i < 8; i++) {
    const l = i % 2 ? 21 : 34
    ctx.beginPath()
    ctx.moveTo(-5, 0)
    ctx.lineTo(0, -l)
    ctx.lineTo(5, 0)
    ctx.lineTo(0, -4)
    ctx.fillStyle = i === 0 ? '#ab4625' : '#474331'
    ctx.fill()
    ctx.rotate(Math.PI / 4)
  }
  ctx.restore()
  ctx.strokeStyle = '#a34131'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(w - 101, 316, 37, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = 'bold 17px "Songti SC","SimSun",serif'
  ctx.fillStyle = '#a34131'
  ctx.fillText('候潮', w - 118, 305)
  ctx.fillText('邮局', w - 118, 326)
  for (let i = 0; i < 3; i++) {
    const x = 70 + i * 21,
      y = 333
    ctx.fillStyle = i % 2 ? '#60372a' : '#ab4b34'
    ctx.fillRect(x, y, 17, 5)
  }
  for (let j = 0; j < 9; j++) {
    const x = w * 0.327 + Math.cos(j * 1.41) * w * 0.283 + 61
    const y = 230 + Math.sin(j * 0.814) * 118
    ctx.strokeStyle = '#67837887'
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 8, y + 7, x + 16, y)
    ctx.quadraticCurveTo(x + 24, y + 7, x + 32, y)
    ctx.stroke()
  }
}
