import * as T from 'three'
import { clamp, gap, noise, rng, smooth, TAU, type XZ } from '../engine/math'
import type { Collision } from '../engine/collision'
import { Carving, color, type P3 } from '../world/shapes'
import { ContactShadows } from '../world/occlusion'
import {
  bankDistance,
  bound,
  floorCoord,
  floorY,
  grid,
  gridSize,
  locker,
  marks,
  post,
  prepareFloor,
  rough,
} from './layout'

const wall = ['#485771', '#344b65', '#475976', '#384765', '#3d5e6e']
const granite = ['#6c7382', '#54707c', '#667981', '#647182', '#646989']
const green = ['#5f9a7a', '#4d8268', '#27786a', '#326f60']
const inlays = ['#e2cb94', '#bc996e', '#b29178', '#d3ac78']
const moss = ['#337968', '#42715d', '#467567']
const crystal = ['#86f5df', '#87ebff', '#b3dcff', '#55dacf', '#84f1de']
export const skylights: [number, number, number][] = [
  [32.4, -3.18, 7.36],
  [11.3, -10.65, 4.78],
  [50.2, -19.5, 4.48],
  [47, 9.33, 3.05],
]
const groups = Object.values(marks) as XZ[]
const distant = (x: number, z: number, r: number) => groups.every((p) => gap([x, z], p) > r)
const safeZone = (x: number, z: number) =>
  (Math.abs(x - 32) < 7.81 && Math.abs(z + 24) < 6.31) || (Math.abs(x - 32) < 3.74 && z > 16)
const rings = (a: number, n: number) => (TAU * a) / n
export function geology(solids: Collision, low: boolean) {
  prepareFloor()
  const rand = rng(28262)
  const choose = (list: string[]) => list[Math.floor(rand() * list.length)]
  const root = new T.Group(),
    strata = new Carving(),
    ornaments = new Carving()
  const emitting = new Carving(),
    shade = new ContactShadows(floorY)
  const geometry = new T.BufferGeometry(),
    vertices: number[] = [],
    triangles: number[] = [],
    colors: number[] = []
  const a = new T.Color(),
    b = new T.Color()
  // 路面变成潮湿的钴蓝色。边缘冷，鞋底磨过的地段偏暖。
  for (let i = 0; i < grid.length; i++) {
    const [x, z] = floorCoord(i),
      y = grid[i],
      d = bankDistance(x, z)
    const n = noise(x * 0.73, z * 0.73),
      u = noise(x * 0.21, z * 0.21)
    a.set('#3f606d').lerp(b.set('#8b8b92'), clamp(0.43 + 0.28 * u + 0.38 * n))
    a.lerp(b.set('#386551'), smooth(0.07, 0.82, u + n * 0.13) * smooth(1, 2.4, d) * 0.72)
    const wear = 1 - smooth(0.73, 1.52, d + 0.22 * n)
    a.lerp(b.set('#b19a80'), 0.77 * wear)
    a.lerp(b.set('#3c7881'), smooth(1.47, 0.05, y) * 0.56)
    a.lerp(b.set('#215a67'), smooth(0.14, -1.7, y))
    const near = Math.max(Math.abs(x - 32) - 7.2, Math.abs(z + 24) - 5.25)
    a.lerp(b.set('#6c6060'), smooth(2.4, 0.15, near))
    if (near < 4) a.lerp(b.set('#db9151'), 0.91 * smooth(4.5, 0.4, Math.hypot(x - 32, z + 19.7)))
    const lum = 0.87 + 0.19 * n + 0.075 * u + 0.12 * noise(x * 5, z * 5)
    a.multiplyScalar(lum)
    vertices.push(x, y, z)
    colors.push(a.r, a.g, a.b)
    if (i % gridSize === gridSize - 1 || i >= grid.length - gridSize || y < -2.72) continue
    const j = i + gridSize
    if ((i + (i % gridSize)) % 3 === 1) triangles.push(i, j, j + 1, i, j + 1, i + 1)
    else triangles.push(i, j, i + 1, i + 1, j, j + 1)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const floor = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  floor.name = '听潮窟 · 断层和栈道'
  floor.receiveShadow = true
  root.add(floor)

  // 石壁延伸到地面以下。保留三处天光孔，洞顶由钟乳石和矿脉衔接。
  const n = 96,
    drift = Array.from({ length: n }, () => rand())
  const caveP = (j: number, r: number, y: number): P3 => {
    const t = rings(j, n)
    const dist = r + Math.sin(4 * t) * 0.85 + 1.02 * Math.sin(t * 7.4) + drift[j] * 1.3
    return [bound[0] + Math.cos(t) * dist * 1.04, y, bound[1] + Math.sin(t) * dist]
  }
  let prev: P3[] = []
  for (const [h, r] of [
    [-5, 33.6],
    [2.5, 32.8],
    [5.3, 34.8],
    [9.4, 34.15],
    [13.17, 33.31],
    [17.3, 30.28],
    [21.4, 22.75],
    [24.5, 14.4],
    [25.3, 8.35],
    [26.8, 7.18],
  ]) {
    const row: P3[] = []
    for (let i = 0; i < n; ++i) row.push(caveP(i, r + rand() * 1.08, h + rand() * 1.8 - 1))
    if (prev.length)
      for (let i = 0; i < n; ++i) {
        const j = (i + 1) % n
        const pigment = color(choose(wall), (0.61 + rand() * 0.41) * (h > 18 ? 0.49 : h > 4 ? 0.71 : 1))
        strata.quad(prev[j], prev[i], row[i], row[j], pigment, pigment.clone().multiplyScalar(0.69 + 0.19 * rand()))
        if (h >= 9 && rand() < 0.36) {
          const [x, y, z] = row[i]
          const length = 1.5 + rand() ** 1.95 * (h > 20 ? 7.46 : 4.32),
            r = 0.14 + rand() * 0.65
          strata.rod([x, y + 0.28, z], [x + 0.25, y - length * 0.66, z - 0.27], r, r * 0.53, pigment, 6, false)
          strata.rod(
            [x + 0.25, y - length * 0.66, z - 0.27],
            [x + 0.27, y - length, z - 0.28],
            r * 0.53,
            0.063,
            pigment,
            6,
            false,
            color('#35566b')
          )
        }
      }
    prev = row
  }
  const ceiling = new T.Mesh(
    new T.CircleGeometry(14, 32),
    new T.MeshBasicMaterial({ color: '#a9eaff', fog: false, side: T.DoubleSide })
  )
  ceiling.position.set(32, 29.3, -7)
  ceiling.rotation.x = Math.PI / 2
  root.add(ceiling)
  // 斑驳的柱状岩，粗大的斜棱在近水处断为浅色石笋。
  const spire = (x: number, z: number, base: number, h: number, r: number, lean: number, tall = false) => {
    const sides = 6 + Math.floor(rand() * 3),
      phase = rand() * 6.2
    const rw = Array.from({ length: sides }, () => 0.89 + rand() * 0.26)
    const tone = color(choose(tall ? wall : granite), 0.7 + rand() * 0.45)
    let old: P3[] = []
    for (const [section, w] of tall
      ? [
          [-0.11, 1.26],
          [0.18, 1.09],
          [0.53, 0.81],
          [0.84, 0.77],
          [0.98, 0.61],
          [1, 0.31],
        ]
      : [
          [-0.18, 0.98],
          [0.4, 0.86],
          [0.79, 0.41],
          [1, 0.036],
        ]) {
      const row: P3[] = []
      for (let j = 0; j < sides; j++) {
        const d = r * w * rw[j] * (0.96 + 0.12 * rand()),
          turn = phase + rings(j, sides)
        row.push([
          x + lean * section + d * Math.cos(turn),
          base + h * (section + (rand() - 0.5) * 0.064),
          z + d * Math.sin(turn),
        ])
      }
      if (old.length)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          const stripe = tone.clone().multiplyScalar((0.66 + rw[j] * 0.25) * (0.8 + rand() * 0.33))
          strata.quad(old[j], old[k], row[k], row[j], stripe, stripe.clone().multiplyScalar(0.72 + 0.42 * section))
        }
      old = row
    }
    for (let j = 1; j < old.length - 1; j++) strata.tri(old[0], old[j + 1], old[j], tone)
  }
  for (let j = 0; j < 110; j++) {
    const t = rings(j, 110)
    const d = 31.64 + rand() * 3.24,
      x = bound[0] + d * Math.cos(t),
      z = bound[1] + d * Math.sin(t)
    let r = 0.53 + rand() * 2.38
    if (safeZone(x, z) || (z > 18 && Math.abs(x - 32) < 5.4)) continue
    if (bankDistance(x, z) < r + 1.9) r *= 0.52
    if (bankDistance(x, z) < r + 1.12) continue
    const high = 5 + rand() ** 0.88 * 16
    spire(x, z, -1, high, r, (rand() - 0.5) * 1.22, true)
    solids.circle({ x, z, radius: r * 1.03, base: -3, top: high }, '岩壁')
  }
  for (const [x, z, r, h] of [
    [19, 1, 1.72, 17.92],
    [47.6, 1.92, 1.35, 15.2],
    [15.4, -26.4, 1.68, 22.24],
    [43.5, -25.1, 1.95, 19.65],
    [25.7, -9.6, 1.23, 9.4],
    [51.8, -28, 3, 22.72],
    [57.5, -15.4, 1.33, 14.55],
    [10.78, 12.77, 2.2, 20.33],
  ]) {
    spire(x, z, -2.16, h, r, -0.84, true)
    if (h > 15.9) spire(x - 0.75, z, 14, 10, r * 0.79, 0.2, true)
    if (h >= 18) {
      strata.gem([x, 19, z], [r * 2.08, 4.26, r * 2.16], choose(wall), rand() * 5043, 0.27, 7, 5)
    }
    solids.circle({ x, z, radius: r * 1.14, base: -2, top: h }, '石柱')
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU
      spire(x + Math.sin(a) * r * 1.18, z + Math.cos(a) * r * 1.18, -2, 2.3 + rand() * 3.23, r * 0.52, 0.24)
    }
  }

  /** 矿晶尖端用自发光三角面，底部藏进暗色的矿床。 */
  function cluster(x: number, y: number, z: number, scale: number) {
    const pigment = choose(crystal)
    strata.gem([x, y - 0.012, z], [0.62 * scale, 0.24 * scale, 0.58 * scale], choose(granite), rand() * 77, 0.2, 6, 3)
    const count = 3 + Math.floor(rand() * 4)
    for (let j = 0; j < count; j++) {
      const angle = rand() * TAU
      const lx = Math.cos(angle),
        lz = Math.sin(angle)
      const h = scale * (j === 0 ? 1.32 : 0.36 + 0.67 * rand()),
        r = (0.11 + rand() * 0.08) * scale
      const lean = j === 0 ? 0.14 : 0.18 + 0.39 * rand()
      const a: P3 = [x + lx * scale * 0.23, y - 0.071, z + lz * scale * 0.23]
      const b: P3 = [a[0] + lx * lean * h, a[1] + h * 0.74, a[2] + lz * lean * h]
      const c: P3 = [a[0] + lx * lean * h * 1.19, a[1] + h, a[2] + lz * lean * h * 1.19]
      const tip = color(pigment, 1.09)
      for (let i = 0; i < 5; i++) {
        const emit = i === 2 || i === 3
        const point = (p: P3, k: number, s = 1): P3 => [
          p[0] + r * Math.sin(rings(k, 5)) * s,
          p[1],
          p[2] + r * Math.cos(rings(k, 5)) * s,
        ]
        const low = color('#27466c', 0.48),
          high = color(pigment, 0.52 + 0.49 * rand())
        const batch = emit ? emitting : ornaments
        batch.quad(point(a, i), point(a, i + 1), point(b, i + 1, 0.78), point(b, i, 0.78), low, high)
        emitting.tri(point(b, i, 0.78), point(b, i + 1, 0.78), c, high, high, tip)
      }
    }
  }
  // 低矮的荧光菌丛与棱晶穿插，在岸边给出一条不依赖界面的发光轮廓。
  function mushroom(x: number, y: number, z: number, h: number) {
    const color0 = rand() > 0.42 ? '#89dfd2' : '#9ba6ee'
    for (let n = 0; n < 3; n++) {
      const k = n === 0 ? h : h * (0.45 + 0.36 * rand())
      const a: P3 = [x + (rand() - 0.5) * h, y - 0.091, z + (rand() - 0.5) * h]
      const b: P3 = [a[0] + k * 0.19, y + k, a[2] + k * 0.11]
      ornaments.rod(a, b, k * 0.091, k * 0.064, '#9b95b5', 5, false)
      emitting.rod([b[0], b[1] - 0.027, b[2]], b, k * 0.21, k * 0.36, color0, 8, false)
      ornaments.rod(b, [b[0], b[1] + k * 0.2, b[2]], k * 0.37, k * 0.14, '#5e8eac', 8, true, color0)
    }
  }

  for (let i = 0; i < 4200; i++) {
    const x = 1 + rand() * 62,
      z = -34 + rand() * 55,
      d = bankDistance(x, z),
      y = floorY(x, z)
    if (y < -0.54 || d < 1.38 || safeZone(x, z) || !distant(x, z, 1.7) || rough(x, z) > 1.81) continue
    const a = rand(),
      r = 0.14 + rand() ** 2 * 0.78
    if (a < 0.06 && d > 2.36) {
      cluster(x, y, z, 0.39 + rand() * 0.91)
    } else if (a < 0.112 && d > 1.8) {
      mushroom(x, y, z, 0.16 + rand() * 0.38)
    } else if (a < 0.51 && d > r + 1.4) {
      ornaments.gem([x, y - r * 0.27, z], [r, r * 0.86, r], choose(granite), i * 175, 0.29, 5, 3)
      if (r > 0.59) {
        solids.circle({ x, z, radius: r * 0.83, base: y - r * 0.58, top: y + r * 0.72 }, '碎石')
        shade.add(x, z, r * 1.47, r * 1.36, 0.63, 7)
      }
    } else if (rand() > 0.26) {
      const h = 0.13 + radial(i) * 0.27,
        leaves = low ? 3 : 6
      for (let l = 0; l < leaves; l++) {
        const a = (TAU * l) / leaves,
          r = h * (0.41 + rand() * 0.72),
          dx = Math.sin(a),
          dz = Math.cos(a)
        ornaments.tri(
          [x - 0.056 * dz, y - 0.048, z + 0.056 * dx],
          [x + 0.056 * dz, y - 0.048, z - 0.056 * dx],
          [x + dx * r, y + h * (0.25 + 0.74 * rand()), z + dz * r],
          '#2a4a51',
          choose(moss),
          choose(green)
        )
      }
    }
  }
  for (let i = 0; i < 1750; i++) {
    const x = 3 + rand() * 60,
      z = -26 + rand() * 48
    if (bankDistance(x, z) > 1.72 || safeZone(x, z)) continue
    const y = floorY(x, z)
    const r = 0.024 + 0.167 * rand() ** 3
    ornaments.gem([x, y, z], [r, 0.12 * r, r * 0.83], choose(inlays), i * 113, 0.19, 4, 2)
  }
  // 钟乳石顶端嵌进洞顶，垂下的草根随层高自然改变长度。
  for (let i = 0; i < 210; i++) {
    const t = rand() * TAU,
      d = 9.9 + rand() * 19.2
    const x = bound[0] + Math.sin(t) * d,
      z = bound[1] + Math.cos(t) * d
    const roof = 27.55 - 6.57 * (d / 30) ** 2
    const length = 1.8 + rand() ** 2 * 8.14
    const r = 0.16 + rand() * 0.89
    strata.rod([x, roof, z], [x + 0.21, roof - length, z - 0.16], r, 0.038, choose(wall), 6, false, '#374f5d')
    if (rand() > 0.42) continue
    let prev: P3 = [x, roof - length * 0.52, z]
    for (let j = 1; j < 13; j++) {
      const p: P3 = [x + 0.23 * Math.sin(0.63 * j), roof - length * 0.52 - j * 0.52, z + 0.25 * Math.cos(0.26 * j)]
      strata.rod(prev, p, 0.043, 0.039, '#21453d', 4, false)
      if (rand() > 0.31)
        strata.gem([p[0] + (j % 2 ? 0.13 : -0.13), p[1], p[2]], [0.17, 0.29, 0.118], choose(green), i * j, 0.24, 4, 2)
      prev = p
    }
  }
  shade.add(post[0], post[1], 8.36, 6.37, 0.82, 30)
  shade.add(locker[0], locker[1], 2.7, 1.3, 0.73, 15)
  const bare = strata.mesh(false, true),
    pieces = ornaments.mesh(false, true)
  const crystals = emitting.mesh(false, false, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  bare.name = '听潮窟 · 石钟乳'
  pieces.name = '晶簇与荧光菌'
  crystals.name = '光脉'
  root.add(bare, pieces, crystals, shade.finish())
  return root
}
const radial = (n: number) => 0.5 + 0.5 * Math.sin(n * 2.23607)
