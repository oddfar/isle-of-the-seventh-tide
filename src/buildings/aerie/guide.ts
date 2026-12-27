import * as T from 'three'
import { coast, locations, LAKE } from '../../world/atlas'
import { kites } from '../../skyway/gliding'
import type { XZ } from '../../engine/math'
import { Workshop, type Point, add, pi, tau, brass, gold, cord } from '../workshop'
import { chartX, chartZ, ink, jade, steel, brown, pitch, honey, chalk, rose } from './shared'
import { shell } from '../fittings'

const font = '"Songti SC","STSong","Noto Serif SC","SimSun",serif'
const tableY = 0.91
const angle = 0.182
const yaw = -pi / 2

function bird(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.fillStyle = '#32454a'
  c.beginPath()
  c.moveTo(-r, 0)
  c.quadraticCurveTo(-0.52 * r, -0.56 * r, 0, -0.045 * r)
  c.quadraticCurveTo(0.52 * r, -0.56 * r, r, 0)
  c.quadraticCurveTo(0.52 * r, -0.26 * r, 0, 0.24 * r)
  c.quadraticCurveTo(-0.52 * r, -0.26 * r, -r, 0)
  c.fill()
  c.restore()
}

/** 按岛屿当前海岸描图。使用纸上的北向标识，和下方海面上真实的位置相对应。 */
function navigation(c: CanvasRenderingContext2D) {
  const bg = c.createLinearGradient(36, 4, 969, 668)
  bg.addColorStop(0, '#bf8e54')
  bg.addColorStop(0.21, '#ecd194')
  bg.addColorStop(0.62, '#f9dfad')
  bg.addColorStop(1, '#c49b58')
  c.fillStyle = bg
  c.fillRect(0, 0, 1024, 693)
  c.strokeStyle = '#764523'
  c.lineWidth = 4
  c.strokeRect(21, 17, 982, 660)
  c.lineWidth = 1.5
  c.strokeRect(28, 24, 968, 646)
  c.strokeStyle = '#5e46353b'
  c.lineWidth = 1
  for (let i = 1; i < 17; i++) {
    c.beginPath()
    c.moveTo(28 + i * 57, 24)
    c.lineTo(28 + i * 57, 670)
    c.stroke()
  }
  for (let i = 1; i < 12; i++) {
    c.beginPath()
    c.moveTo(28, 24 + i * 54)
    c.lineTo(996, 24 + i * 54)
    c.stroke()
  }
  const point = ([x, z]: XZ): [number, number] => [512 + (x - 40) * 4.86, 351 + (z + 8) * 4.86]
  c.beginPath()
  for (const p of coast) c.lineTo(...point(p))
  c.closePath()
  c.strokeStyle = '#719486a3'
  c.lineWidth = 34
  c.stroke()
  c.strokeStyle = '#789e81'
  c.lineWidth = 17
  c.stroke()
  c.fillStyle = '#a1ad72'
  c.fill()
  c.strokeStyle = '#36544b'
  c.lineWidth = 4
  c.stroke()
  c.save()
  c.clip()
  for (let j = 0; j < 93; j++) {
    const x = 542 + 262 * Math.sin(j * 1.206),
      y = 367 + 225 * Math.cos(j * 2.39)
    c.fillStyle = j % 3 ? '#46674759' : '#a48a578a'
    c.beginPath()
    c.moveTo(x - 25, y + 9)
    c.lineTo(x, y - 25)
    c.lineTo(x + 21, y + 12)
    c.lineTo(x + 1, y + 1)
    c.fill()
  }
  c.restore()
  c.fillStyle = '#43828b'
  c.beginPath()
  c.ellipse(...point([LAKE.x, LAKE.z]), 42, 34, -0.231, 0, tau)
  c.fill()
  c.strokeStyle = '#ad382d'
  c.lineWidth = 5
  c.setLineDash([12, 10])
  // 旧图上朱笔记下的七处燕迹，与游戏中七只纸燕的位置相同。
  const path = [point(locations.lighthouse), ...kites.map((k) => point(k.p))]
  c.beginPath()
  c.moveTo(...path[0])
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[Math.max(0, i - 2)],
      [x1, y1] = path[i - 1]
    const [x2, y2] = path[i],
      [x3, y3] = path[Math.min(path.length - 1, i + 1)]
    c.bezierCurveTo(x1 + (x2 - x0) / 6, y1 + (y2 - y0) / 6, x2 - (x3 - x1) / 6, y2 - (y3 - y1) / 6, x2, y2)
  }
  c.stroke()
  c.setLineDash([])
  c.font = 'bold 27px ' + font
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  const marks: [XZ, string, number, number][] = [
    [locations.lighthouse, '归鸟岬', 49, -42],
    [locations.lens, '星砂礁', 67, -38],
    [locations.stall, '旧鱼市', 91, 12],
    [locations.wreck, '折桅湾', 61, 32],
    [[LAKE.x, LAKE.z], '停针湖', -63, -3],
    [locations.jetty, '旧栈桥', -56, 35],
  ]
  for (const [site, name, dx, dy] of marks) {
    const [x, y] = point(site)
    c.strokeStyle = '#693820'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + dx, y + dy)
    c.stroke()
    c.beginPath()
    c.arc(x, y, 8, 0, tau)
    c.fillStyle = '#ad382d'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = '#ffdd91'
    c.stroke()
    const tx = dx > 0 ? x + dx + 5 : x + dx - 85
    c.strokeStyle = '#ffe1a0'
    c.lineWidth = 4
    c.strokeText(name, tx, y + dy)
    c.fillStyle = '#4b352a'
    c.fillText(name, tx, y + dy)
  }
  for (const [x, y] of path.slice(1)) {
    c.beginPath()
    c.arc(x, y, 11, 0, tau)
    c.fillStyle = '#ffdc9b'
    c.fill()
    bird(c, x, y, 18, -0.129)
  }
  c.fillStyle = '#48342b'
  c.font = 'bold 42px ' + font
  c.fillText('海鸟迁飞图', 66, 94)
  c.fillRect(67, 127, 201, 3)
  c.fillStyle = '#73432d'
  c.font = 'bold 23px ' + font
  c.fillText('六月七日', 66, 154)
  c.font = 'bold 25px ' + font
  c.fillText('燕迹', 99, 557)
  c.strokeStyle = '#ad382d'
  c.lineWidth = 5
  c.setLineDash([12, 10])
  c.beginPath()
  c.moveTo(75, 515)
  c.lineTo(175, 515)
  c.stroke()
  c.setLineDash([])
  bird(c, 125, 514, 24, -0.142)
  c.save()
  c.translate(879, 137)
  c.strokeStyle = '#575346'
  c.lineWidth = 3
  c.beginPath()
  c.arc(0, 0, 51, 0, tau)
  c.stroke()
  for (let j = 0; j < 8; j++) {
    const n = j % 2 ? 34 : 62
    c.beginPath()
    c.moveTo(-9, 0)
    c.lineTo(0, -n)
    c.lineTo(10, 0)
    c.lineTo(0, -8)
    c.fillStyle = j ? '#3e4f43' : '#af3326'
    c.fill()
    c.rotate(pi / 4)
  }
  c.restore()
  c.fillStyle = '#642e21'
  c.font = 'bold 29px ' + font
  c.fillText('北', 865, 54)
  c.strokeStyle = '#ac2f27'
  c.translate(884, 562)
  c.rotate(-0.223)
  c.lineWidth = 4
  c.strokeRect(-42, -39, 84, 78)
  c.fillStyle = '#ab3629'
  c.font = 'bold 28px ' + font
  c.fillText('归鸟', -27, -12)
  c.fillText('岬记', -27, 14)
}

function drawing(b: Workshop) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 904
  const c = canvas.getContext('2d')
  if (!c) return
  c.save()
  navigation(c)
  c.restore()
  const back = c.createLinearGradient(0, 701, 0, 904)
  back.addColorStop(0, '#956931')
  back.addColorStop(0.24, '#daa15b')
  back.addColorStop(0.47, '#ffe19b')
  back.addColorStop(0.86, '#da9a4f')
  back.addColorStop(1, '#93612c')
  c.fillStyle = back
  c.fillRect(0, 698, 1024, 206)
  c.strokeStyle = '#754126'
  c.fillStyle = '#35312a'
  c.lineWidth = 5
  c.strokeRect(11, 711, 1002, 179)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = 'bold 119px ' + font
  const title = '归鸟岬观测台'
  for (let j = 0; j < title.length; j++) c.fillText(title[j], 151 + 144.4 * j, 809)
  for (const x of [51, 973]) {
    c.beginPath()
    c.arc(x, 800, 11, 0, tau)
    c.fill()
  }
  const p: number[] = [],
    uv: number[] = []
  const at = (v: Point) =>
    new T.Vector3(...v).applyEuler(new T.Euler(angle, yaw, 0, 'YXZ')).add(new T.Vector3(chartX, tableY, chartZ))
  const emit = (u: number, v: number, print: boolean) => {
    if (print) {
      const q = at([(u - 0.5) * 1.12, 0.227 + (v - 0.5) * 0.198, -0.325])
      p.push(q.x, q.y, q.z)
      uv.push((4 + u * 1016) / 1024, 1 - (702 + (1 - v) * 198) / 904)
    } else {
      const q = at([-0.031 + (u - 0.5) * 0.961, 0.067, (0.5 - v) * 0.641])
      p.push(q.x, q.y, q.z)
      uv.push((5 + u * 1014) / 1024, 1 - (4 + (1 - v) * 685) / 904)
    }
  }
  for (const sign of [false, true]) {
    emit(0, 0, sign)
    emit(1, 0, sign)
    emit(1, 1, sign)
    emit(0, 0, sign)
    emit(1, 1, sign)
    emit(0, 1, sign)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  const plaque = new T.Mesh(g, new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0x171006 }))
  plaque.receiveShadow = true
  plaque.name = '归鸟岬·旧观测图与铜牌'
  b.mount(plaque)
}

export function chartTable(b: Workshop) {
  b.at([chartX, 0, chartZ], yaw, () => {
    b.contact([0, 0.011, 0], 0.999, 0.525, 0.506)
    for (const s of [-1, 1]) {
      const x = 0.534 * s
      for (const front of [-1, 1]) {
        const v = front * 0.233
        const base: Point = [x, 0.019, v]
        const top: Point = [x, 0.879 - 0.037 * front, v]
        b.beam(base, top, 0.078, 0.073, brown)
        b.box([x, 0.088, v], [0.085, 0.127, 0.097], steel)
      }
      b.beam([x, 0.214, 0.237], [x, 0.671, -0.238], 0.049, 0.044, jade)
    }
    b.box([0, 0.364, -0.231], [1.13, 0.061, 0.071], pitch)
    b.box([0, 0.753, 0], [1.24, 0.146, 0.581], jade, 0.014)
  })
  b.at(
    [chartX, tableY, chartZ],
    yaw,
    () => {
      b.box([0, 0, 0], [1.476, 0.112, 0.831], brown, 0.023)
      b.box([0, 0.043, 0], [1.456, 0.029, 0.805], honey, 0.011)
      b.box([-0.031, 0.062, 0], [0.965, 0.008, 0.648], 0xe8c386)
      b.box([0, 0.227, -0.357], [1.249, 0.257, 0.06], jade, 0.013)
      b.detail(() => {
        // 护板背面的黄铜燕徽和铆钉从塔外也能看见。
        for (const s of [-1, 1]) {
          b.box([s * 0.369, 0.216, -0.389], [0.342, 0.009, 0.009], brass)
          b.tri([0, 0.239, -0.394], [s * 0.077, 0.273, -0.394], [s * 0.194, 0.244, -0.394], gold)
          b.tri([0, 0.239, -0.394], [s * 0.194, 0.244, -0.394], [s * 0.036, 0.197, -0.394], brass)
          b.tri([0, 0.243, -0.396], [s * 0.048, 0.152, -0.396], [0, 0.209, -0.396], gold)
          for (const y of [0.147, 0.297]) b.rod([s * 0.542, y, -0.379], [s * 0.542, y, -0.396], 0.014, brass, 7)
        }
      })
      b.box([0, 0.077, 0.397], [1.458, 0.033, 0.031], brass, 0.012)
      for (const s of [-1, 1]) {
        b.box([s * 0.591, 0.183, -0.353], [0.047, 0.339, 0.062], brass, 0.009)
        b.rod([s * 0.589, 0.347, -0.353], [s * 0.589, 0.379, -0.353], 0.031, brass, 7, 0.011)
        for (const j of [-1, 1]) {
          const p: Point = [s * 0.456 - 0.031, 0.069, j * 0.293]
          b.rod(p, add(p, [0, 0.011, 0]), 0.017, brass, 6)
        }
      }
      b.rod([-0.609, 0.104, -0.252], [-0.609, 0.104, 0.281], 0.046, chalk, 9)
      for (const z of [-0.106, 0.084]) b.rod([-0.609, 0.104, z], [-0.609, 0.104, z + 0.023], 0.052, cord, 8)
      b.rod([0.574, 0.068, -0.221], [0.613, 0.068, 0.186], 0.011, redPencil, 6)
      b.rod([0.572, 0.069, -0.261], [0.574, 0.069, -0.221], 0.001, pitch, 6, 0.011)
      b.box([0.54, 0.088, 0.234], [0.169, 0.058, 0.176], ink, 0.014)
      b.at([0.54, 0.121, 0.234], 0, () => shell(b, [0, 0, 0], 0.094, gold), -pi / 2)
    },
    angle
  )
  drawing(b)
}
const redPencil = rose
