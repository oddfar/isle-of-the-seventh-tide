import { type Workshop, type Point, add, pi, tau, iron, brass, gold, cord } from './workshop'
import { PrintAtlas, type Ink, paint, script } from './printing'

const chalk = 0xffedb5
const coral = 0xb33629
const peacock = 0x287381
const walnut = 0x563127

/** 挂牌上的纸燕由一张便条折成，固定在牌的左边，不充当空中的收集物。 */
function folded(b: Workshop) {
  const nape: Point = [0, 0.036, 0.027]
  const chest: Point = [0, -0.021, 0.031]
  for (const s of [-1, 1]) {
    const shoulder: Point = [s * 0.041, 0.053, 0.019]
    const elbow: Point = [s * 0.108, 0.072, 0.036]
    const tip: Point = [s * 0.143, 0.05, 0.043]
    const edge: Point = [s * 0.047, -0.019, 0.009]
    const toe: Point = [s * 0.057, -0.104, 0.022]
    const throat: Point = [s * 0.014, 0.041, 0.018]
    b.tri(chest, nape, shoulder, chalk, 0.76, 1.14, 0.968)
    b.tri(chest, shoulder, edge, gold, 1.109, 0.828, 0.987)
    b.tri(elbow, shoulder, edge, chalk, 0.903, 1, 0.715)
    b.tri(elbow, tip, edge, peacock, 1.28, 1.119, 0.866)
    b.tri(chest, toe, edge, coral, 0.861, 0.731, 1.28)
    b.tri([0, 0.076, 0.026], throat, shoulder, 0xffcb76)
    b.tri([0, 0.076, 0.026], throat, nape, coral)
    b.rod(shoulder, elbow, 0.002, gold, 4, 0.003, false)
  }
  b.rod([0, 0.011, 0], [0, 0.011, 0.036], 0.008, brass, 5)
  b.rod([0, 0.011, 0.036], [0, 0.011, 0.041], 0.007, gold, 6, 0.004)
}

function face(c: Ink, w: number, h: number) {
  paint(c, w, h, '#325455')
  c.strokeStyle = '#e2b573'
  c.lineWidth = 3.5
  c.strokeRect(6, 6, w - 12, h - 12)
  c.strokeStyle = '#b18659'
  c.lineWidth = 1.6
  c.strokeRect(12, 12, w - 24, h - 24)
  for (let i = 0; i < 41; i++) {
    const u = 0.5 + 0.46 * Math.cos(i * 3.59)
    const v = 0.5 + 0.392 * Math.sin(i * 1.891)
    c.fillStyle = i % 3 ? '#1e2f3826' : '#f1c57b15'
    c.fillRect(u * w - 22, v * h, 23 + 41 * (1 + Math.cos(i * 1.33)), 1 + (i % 3) * 0.65)
  }
  // 两簇秸秆刻在牌角，右下留半枚褪色红印。
  c.strokeStyle = '#deb071'
  c.lineWidth = 2
  for (const s of [-1, 1]) {
    c.save()
    c.translate(s < 0 ? 14 : w - 14, h - 19)
    c.scale(-s, 1)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(32, -9, 58, -32)
    c.stroke()
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#dca460' : '#ddc38e'
      const x = 13 + 9 * i,
        y = -x * 0.421
      c.beginPath()
      c.ellipse(x, y - 5, 3.8, 9, 0.181 + i * 0.071, 0, tau)
      c.ellipse(x + 6, y + 0.94, 2.7, 7.56, -1.47, 0, tau)
      c.fill()
    }
    c.restore()
  }
  c.fillStyle = '#ffedb9'
  c.font = 'bold 83px ' + script
  for (let i = 0; i < 4; i++) c.fillText('今日休息'[i], 228 + i * 84, 96 + Math.sin(i * 3.74) * 2)
  c.save()
  c.translate(484, 157)
  c.rotate(-0.093)
  c.fillStyle = '#bc4335'
  c.fillRect(-18, -18, 36, 36)
  c.strokeStyle = '#ffb39d'
  c.lineWidth = 1.1
  c.strokeRect(-15.5, -15.5, 31, 31)
  c.fillStyle = '#ffceb3'
  c.font = 'bold 27px ' + script
  c.fillText('风', 0, 1.4)
  c.restore()
}

function doorPlate(b: Workshop) {
  const atlas = new PrintAtlas('磨坊·今日休息', 576, 208)
  const ink = atlas.stamp(558, 193, face)
  b.at(
    [-0.11, 1.316, 0.28],
    0,
    () => {
      b.box([0, 0, 0], [0.917, 0.339, 0.062], 0x865b37, 0.011)
      b.box([0, 0, 0.026], [0.892, 0.32, 0.021], 0xb9874e)
      atlas.front(ink, [0, 0, 0.039], 0.884, 0.307)
      atlas.mount(b)
      b.at([-0.288, 0.003, 0.041], 0, () => folded(b), 0, -0.266, 0.855)
      for (const s of [-1, 1]) {
        const x = s * 0.367
        b.rod([x, 0.137, 0.025], [x, 0.137, 0.051], 0.012, brass, 6)
        const peg: Point = [0.039, 0.372, 0.042]
        b.arc([x, 0.136, 0.047], peg, 0.011, 0.006, cord, 4, 4)
      }
      b.rod([0.039, 0.372, -0.032], [0.039, 0.372, 0.052], 0.014, iron, 6)
      b.rod([0.039, 0.372, 0.042], [0.039, 0.372, 0.061], 0.021, brass, 7)
    },
    0,
    -0.045
  )
}

/** 铁铰叶跟着原有的两道横档。晒白的刨痕只保留在门环与门槛附近。 */
function hinge(b: Workshop) {
  for (const level of [0.361, 1.695]) {
    b.box([-0.716, level, 0.294], [0.064, 0.176, 0.057], iron, 0.007)
    b.rod([-0.741, level - 0.099, 0.335], [-0.741, level + 0.099, 0.335], 0.019, brass, 7)
    b.box([-0.517, level, 0.285], [0.381, 0.058, 0.024], 0x3e4544, 0.004)
    b.tri([-0.341, level - 0.051, 0.298], [-0.341, level + 0.051, 0.298], [-0.234, level, 0.296], iron)
    for (const x of [-0.614, -0.417, 0.548]) {
      const z = x < 0 ? 0.295 : 0.274
      b.rod([x, level, z - 0.005], [x, level, z + 0.011], 0.013, brass, 6)
    }
  }
  for (const sign of [-1, 1]) {
    b.box([sign * 0.749, 0.227, 0.294], [0.154, 0.025, 0.02], 0x80562e)
    b.box([sign * 0.749, 0.113, 0.296], [0.153, 0.192, 0.023], 0x514b44)
  }
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.192,
      r = 0.026 * Math.sin(i * 1.313)
    b.tri(
      [x - 0.053, 0.059, 0.231],
      [x + r, 0.222 + 0.137 * Math.sin(i * 2.7), 0.232],
      [x - 0.026, 0.055, 0.231],
      0xb48659,
      0.793,
      0.424,
      0.934
    )
    b.tri(
      [x + 0.065, 0.054, 0.231],
      [x + 0.064, 0.134 + 0.047 * Math.cos(i * 2.26), 0.231],
      [x + 0.051, 0.066, 0.231],
      walnut
    )
  }
  const hub: Point = [0.392, 1.023, 0.229]
  b.rod(hub, add(hub, [0, 0, 0.018]), 0.114, 0x4d392f, 9)
  b.rod(add(hub, [0, 0, 0.017]), add(hub, [0, 0, 0.028]), 0.092, brass, 9)
  b.rod(add(hub, [0, 0, 0.027]), add(hub, [0, 0, 0.033]), 0.073, iron, 9)
  for (let i = 0; i < 7; i++) {
    const a = pi * 0.5 + (i * tau) / 7
    const base = add(hub, [0.084 * Math.cos(a), 0.084 * Math.sin(a), 0.021])
    b.rod(base, add(base, [0, 0, 0.012]), 0.007, gold, 4)
  }
  b.rod([0.392, 0.794, 0.227], [0.392, 0.794, 0.238], 0.041, brass, 8)
  b.rod([0.392, 0.795, 0.236], [0.392, 0.795, 0.241], 0.014, walnut, 6)
  b.tri([0.392, 0.798, 0.242], [0.38, 0.773, 0.24], [0.404, 0.773, 0.24], walnut)
}
export function millwork(b: Workshop) {
  b.at([0, 0.053, 2.099], 0, () => {
    doorPlate(b)
    hinge(b)
  })
}
