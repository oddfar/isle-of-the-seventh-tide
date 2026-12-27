import * as T from 'three'
import { Workshop, type Point, add, brass, gold, cord, iron, pi, tau } from './workshop'

export const mastX = 0.313
export const mastZ = -0.738
const boomY = 1.832
const mastTop = 4.014
const wood = 0x9e5935
const teal = 0x18485e
const red = 0xbf3e32
const hem = 0xffe6b7

/** 由船帆本身的经纬坐标绘制帆布、分幅缝线、金线贝壳和海浪。 */
function wovenSail() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1152
  const c = canvas.getContext('2d')
  if (!c) return null
  const sand = c.createLinearGradient(0, 0, 0, 1152)
  sand.addColorStop(0, '#ffefc0')
  sand.addColorStop(0.35, '#fff3d4')
  sand.addColorStop(0.79, '#f2d6a5')
  sand.addColorStop(1, '#eab073')
  c.fillStyle = sand
  c.fillRect(0, 0, 1024, 1152)
  const stroke = (color: string, width: number) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const dot = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  const wave = (height: number) => {
    c.beginPath()
    c.moveTo(-12, height)
    c.bezierCurveTo(239, height + 206, 715, height - 126, 1040, height + 16)
  }
  wave(823)
  c.lineTo(1040, 1164)
  c.lineTo(-12, 1164)
  c.closePath()
  c.fillStyle = '#16495d'
  c.fill()
  for (const [dy, color, width] of [
    [-11, '#c74932', 19],
    [6, '#ffd576', 9],
    [41, '#2e7483', 32],
    [66, '#e9b86a', 5],
  ] as const) {
    wave(823 + dy)
    stroke(color, width)
  }
  for (let j = 0; j < 5; j++) {
    c.fillStyle = j % 2 ? '#f4973712' : '#ffe5ae0a'
    c.fillRect(0, j * 230, 1024, 230)
    c.beginPath()
    c.moveTo(0, (j + 1) * 230)
    c.lineTo(1024, (j + 1) * 230)
    stroke('#592c213d', 4)
    c.setLineDash([5, 5])
    stroke('#ffffd9b8', 2)
    c.setLineDash([])
  }
  c.strokeStyle = '#c74634'
  c.lineWidth = 28
  c.strokeRect(15, 15, 994, 1122)
  c.lineWidth = 6
  c.strokeRect(41, 41, 942, 1070)
  c.strokeStyle = '#ffdb8d'
  c.setLineDash([9, 6])
  c.lineWidth = 4
  c.strokeRect(18, 18, 988, 1116)
  c.setLineDash([])
  for (const [x, y, rotation] of [
    [0, 0, 0],
    [1024, 0, pi / 2],
    [1024, 1152, pi],
    [0, 1152, -pi / 2],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(rotation)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(148, 0)
    c.lineTo(0, 148)
    c.closePath()
    c.fillStyle = '#b3472d'
    c.fill()
    dot(37, 37, 21, '#55352a')
    dot(37, 37, 16, '#ebbb62')
    dot(37, 37, 10, '#51362e')
    c.restore()
  }
  // 以帆宽为基准，弧面鼓起时纹章和面料一起变形。
  c.save()
  c.translate(532, 451)
  c.scale(1.038, 0.973)
  dot(0, 0, 242, '#cc542e')
  dot(0, 0, 231, '#f7d084')
  dot(0, 0, 217, '#1b5670')
  dot(0, 0, 201, '#12394e')
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28
    dot(Math.sin(a) * 211, Math.cos(a) * 211, j % 7 === 0 ? 8 : 3.75, '#ffd78c')
  }
  c.translate(0, 103)
  for (let i = -3; i <= 3; i++) {
    c.save()
    c.rotate(i * 0.322)
    const length = 256 - 7.95 * i * i
    c.beginPath()
    c.moveTo(-1.3, -7)
    c.lineTo(-length * 0.143, -length * 0.932)
    c.quadraticCurveTo(-3, -length * 1.114, length * 0.143, -length * 0.932)
    c.lineTo(1.3, -7)
    c.fillStyle = '#ffd578'
    c.fill()
    c.beginPath()
    c.moveTo(2.5, -12)
    c.lineTo(4, -length)
    c.lineTo(length * 0.137, -length * 0.928)
    c.fillStyle = '#d79243'
    c.fill()
    c.restore()
  }
  c.beginPath()
  c.moveTo(-66, 34)
  c.lineTo(0, -6)
  c.lineTo(66, 34)
  c.lineTo(0, 27)
  c.closePath()
  c.fillStyle = '#ffdc88'
  c.fill()
  dot(0, 5, 15, '#fde3ac')
  dot(0, 5, 9.5, '#b93d30')
  c.restore()
  for (let i = 0; i < 7; i++) {
    const x = 225 + i * 95,
      y = 986 + 19 * Math.cos(0.72 * i)
    c.beginPath()
    c.moveTo(x, y - 22)
    c.lineTo(x + 9, y)
    c.lineTo(x, y + 22)
    c.lineTo(x - 9, y)
    c.fillStyle = '#e9bc6d'
    c.fill()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function cloth() {
  const horizontal = 18,
    vertical = 20
  const n = (horizontal + 1) * (vertical + 1)
  const g = new T.BufferGeometry()
  const uv = new T.BufferAttribute(new Float32Array(2 * n), 2)
  const pos = new T.BufferAttribute(new Float32Array(3 * n), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(3 * n), 3)
  const blocks: number[] = []
  for (let j = 0; j <= vertical; j++) {
    for (let i = 0; i <= horizontal; i++) {
      const k = j * (horizontal + 1) + i,
        a = k + horizontal + 1
      const u = i / horizontal,
        v = j / vertical
      uv.setXY(k, u, v)
      const gain = 0.799 + 0.181 * Math.sin(pi * u) + 0.181 * v - (j % 4 === 0 ? 0.074 : 0)
      color.setXYZ(k, gain, gain, gain)
      if (j < vertical && i < horizontal) blocks.push(k, k + 1, a, a, k + 1, a + 1)
    }
  }
  g.setIndex(blocks)
  g.setAttribute('uv', uv)
  g.setAttribute('color', color)
  g.setAttribute('position', pos)
  const material = new T.MeshLambertMaterial({ map: wovenSail(), side: T.DoubleSide, vertexColors: true })
  const mesh = new T.Mesh(g, material)
  mesh.name = '寻灯号·金贝云帆'
  mesh.castShadow = mesh.receiveShadow = true
  const deform = (t: number, drive: number, turn: number, night: number) => {
    const breeze = Math.sin(t * 1.73) * 0.023 + Math.sin(t * 2.71) * 0.011
    const belly = 0.109 + drive * 0.253 + breeze + 0.028 * turn
    const ripple = t * 5.749 + drive * 1.597
    for (let i = 0; i < n; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const free = Math.sin(v * pi)
      const swell = u * (1 - u) * 4
      const roll = Math.sin(ripple - 6.738 * u - 3.14 * v + 0.162 * Math.sin(t * 3.4))
      const hemWave = free * u * u * (0.067 - 0.042 * drive) * Math.sin(2 * ripple - v * 9.271 - u * 5.2)
      const x = 0.079 + (1.694 - 0.297 * v + 0.084 * free) * u - free * u * belly * 0.18
      const y = 0.051 + 0.138 * u + v * (1.611 + 0.462 * u) - 0.026 * free * swell
      const z = -belly * free * swell + hemWave + free * swell * 0.021 * roll
      pos.setXYZ(i, x, y, z)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    if (!g.boundingSphere) {
      g.computeBoundingSphere()
      g.boundingSphere!.radius += 0.442
    }
    material.emissive.setRGB(0.018 + 0.009 * night, 0.016 + 0.008 * night, 0.012 + 0.017 * night)
  }
  return { mesh, deform }
}

function pennant() {
  const b = new Workshop('寻灯号·引路红绸', 43)
  const n = 16
  const p = (i: number, j: number): Point => {
    const s = i / n
    const tail = Math.max(0, (s - 0.666) * 3)
    const fork = 1 - Math.abs(2 * j - 1)
    return [s - fork * tail * 0.23, (j - 0.5) * (0.237 - s * 0.051), 0]
  }
  for (let i = 0; i < n; i++) {
    for (const [a, c, color] of [
      [0, 0.084, gold],
      [0.084, 0.5, red],
      [0.5, 0.916, 0xde4736],
      [0.916, 1, gold],
    ]) {
      b.quad(p(i, a), p(i + 1, a), p(i + 1, c), p(i, c), color)
    }
  }
  const root = b.finish().root
  root.position.set(mastX - 0.028, mastTop - 0.157, mastZ)
  const mesh = root.children[0] as T.Mesh
  const pos = mesh.geometry.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const initial = pos.array.slice()
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.268)
  function update(time: number, drive: number, turn: number) {
    const direction = 0.36 + 0.748 * drive - 0.176 * turn + 0.121 * Math.sin(time * 1.32)
    const wave = 7.21 * time
    for (let i = 0; i < pos.count; i++) {
      const u = initial[i * 3],
        y = initial[i * 3 + 1]
      const a = Math.sin(wave - u * 9.389 + y * 2.137)
      const len = u * (0.826 + 0.226 * drive)
      const across = (0.061 + 0.027 * drive) * u * a
      const x = -len * Math.cos(direction) + Math.sin(direction) * across
      const z = len * Math.sin(direction) + Math.cos(direction) * across
      const drop = u * u * (0.216 - 0.17 * drive)
      pos.setXYZ(i, x, y - drop + u * (0.044 * a + Math.sin(time * 2.936) * 0.041), z)
    }
    pos.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
  return { root, update }
}

const cleat: Point = [0.903, 0.612, 0.288]

function mast(b: Workshop) {
  b.at([mastX, 0, mastZ], 0, () => {
    b.box([0, 0.396, 0], [0.376, 0.172, 0.357], 0x754533, 0.037)
    b.lathe(
      [0, 0, 0],
      [
        [0.432, 0.146],
        [0.506, 0.144],
        [0.561, 0.099],
        [0.664, 0.091],
        [0.716, 0.09],
        [1.777, 0.071],
        [2.251, 0.068],
        [3.18, 0.055],
        [3.622, 0.047],
        [4.035, 0.044],
      ],
      [teal, brass, wood, red, wood, wood, 0xab673a, 0x965934, wood],
      10
    )
    for (const y of [0.532, 0.676, 1.136, 1.773, 1.894, 3.448, 3.549, 3.697, 3.994]) {
      const r = 0.099 - 0.01 * y
      b.lathe(
        [0, y, 0],
        [
          [-0.017, r],
          [0.016, r],
        ],
        y === 1.894 || y === 1.773 ? iron : brass,
        8
      )
    }
    b.lathe(
      [0, mastTop, 0],
      [
        [-0.029, 0.063],
        [0.033, 0.081],
        [0.118, 0.019],
      ],
      [teal, gold],
      8
    )
    for (let i = 0; i < 6; i++) b.loop([0, 0.823 + i * 0.031, 0], 0.091, 0.017, i % 2 ? cord : hem, 8, 4)
    b.rod([-0.098, 1.171, 0], [0.119, 1.171, 0], 0.029, brass)
    b.rod([0.081, 1.339, 0], [0.081, 1.028, 0], 0.021, wood)
    b.arc([0.077, 1.267, 0], [0.119, 1.156, 0], 0.291, 0.017, cord)
  })
  const high: Point = [mastX, 3.665, mastZ]
  for (const end of [
    [0, 0.924, -2.569],
    [-0.866, 0.623, -1.117],
    [0.823, 0.651, -1.215],
  ] as Point[]) {
    b.rod(high, end, 0.011, 0xc98e58, 4)
    const a = add(end, [(mastX - end[0]) * 0.072, (high[1] - end[1]) * 0.072, (mastZ - end[2]) * 0.072])
    b.rod(end, a, 0.027, cord, 5)
    b.rod(end, add(end, [0, 0.064, 0]), 0.053, brass, 7, 0.044)
  }
  b.rod(cleat, add(cleat, [0, -0.097, 0]), 0.047, brass, 7)
  b.rod(add(cleat, [0, 0, -0.072]), add(cleat, [0, 0, 0.072]), 0.022, iron)
}

/** 船桅偏向右舷，帆篷从右边迎风。左侧与船心始终保留看向前方的通道。 */
export function mountSail(b: Workshop) {
  mast(b)
  const group = new Workshop('寻灯号·斜桁', 39218)
  const lower: Point = [1.829, 0.141, 0]
  const upper: Point = [1.561, 2.361, 0]
  group.rod([0, 0, 0], lower, 0.049, wood, 8, 0.035)
  group.rod([-0.223, 1.643, 0], upper, 0.034, wood, 7, 0.042)
  for (const [x, y] of [
    [0.137, 0.011],
    [1.677, 0.129],
    [0.163, 1.802],
    [1.43, 2.309],
  ]) {
    const slope = y > 1 ? 0.403 : 0.077
    group.rod([x - 0.034, y - 0.034 * slope, 0], [x + 0.034, y + 0.034 * slope, 0], 0.053, brass, 7)
  }
  // 系结压住上下帆缘，起风时中部先鼓起，后缘再起小褶。
  for (let i = 0; i < 7; i++) {
    const u = i / 6
    const p: Point = [0.077 + u * 1.694, 0.011 + u * 0.136, 0]
    const q: Point = [0.077 + u * 1.397, 1.762 + u * 0.561, 0]
    for (const [v, dy] of [
      [p, 0.087],
      [q, -0.147],
    ] as [Point, number][]) {
      group.rope(
        [
          add(v, [-0.013, dy, 0.008]),
          add(v, [-0.013, 0, 0.052]),
          add(v, [0, -0.026 * Math.sign(dy), 0]),
          add(v, [0.013, 0, -0.052]),
          add(v, [0.013, dy, -0.008]),
        ],
        0.009,
        cord,
        4
      )
    }
  }
  for (const y of [0.158, 0.541, 0.925, 1.31, 1.643]) {
    group.loop([0.014, y, 0], 0.08, 0.011, brass, 8, 4)
  }
  group.rod([0.011, 1.841, 0], upper, 0.012, cord, 4)
  group.lathe(
    lower,
    [
      [-0.133, 0.023],
      [-0.081, 0.062],
      [-0.046, 0.064],
      [0.031, 0.046],
    ],
    [brass, teal, brass],
    8
  )
  const spar = group.finish().root
  const fabric = cloth()
  spar.add(fabric.mesh)
  spar.position.set(mastX, boomY, mastZ)
  const tie = new Workshop('寻灯号·控帆索', 2396)
  for (const sign of [-1, 1]) tie.rod([0.013 * sign, 0, 0], [0.013 * sign, 1, 0], 0.009, cord, 4, 0.009, false)
  const sheet = tie.finish().root
  sheet.position.set(...cleat)
  const up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3()
  const flag = pennant()
  b.root.add(spar, sheet, flag.root)
  return (time: number, night: number, drive: number, turn: number) => {
    spar.rotation.y = -0.624 - 0.247 * (1 - drive) - 0.212 * turn + 0.048 * Math.sin(time * 1.283)
    direction
      .set(lower[0], lower[1] - 0.119, 0)
      .applyQuaternion(spar.quaternion)
      .add(spar.position)
      .sub(sheet.position)
    sheet.scale.y = direction.length()
    sheet.quaternion.setFromUnitVectors(up, direction.normalize())
    fabric.deform(time, drive, turn, night)
    flag.update(time, drive, turn)
  }
}
