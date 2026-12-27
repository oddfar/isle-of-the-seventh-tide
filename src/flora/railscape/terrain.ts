import * as T from 'three'
import { Workshop, type Point } from '../../buildings/workshop'
import { trackZ } from '../../buildings/rail/shared'
import { clamp, mix, noise, smooth } from '../../engine/math'
import { random } from '../model'
import type { RideWorld } from './world'

export const minX = -238,
  maxX = 1418,
  minZ = -162,
  maxZ = 156
export const sea = -19.64
export const paddy = -2.76
const nearStart = -486
const nearEnd = 1566
export const worldStart = nearStart - 432
export const worldEnd = nearEnd + 432
export const edge = (x: number, z: number) => Math.max(Math.abs(x) - 31, -25 - z, z - 28)
const wave = (x: number, z: number) =>
  Math.sin(0.113 * x + 0.057 * z) + 0.61 * Math.cos(0.094 * z - 0.042 * x) + 0.381 * Math.sin(0.275 * z + 0.161 * x)
const hollow = (x: number) => smooth(422, 457, x) * smooth(942, 904, x)
export const river = (z: number) => 537 + Math.sin(z * 0.038) * 9.13 + Math.sin(0.015 * z + 1.4) * 14.4
export const bay = (x: number) =>
  144.7 + 0.051 * (x - 1109) - 0.0058 * (x - 1109) ** 2 + 5.22 * Math.sin(0.067 * x + 0.32)
export const fields = (x: number, d: number) =>
  smooth(213, 239, x) * (1 - smooth(385, 416, x)) * smooth(6.7, 10, d) * (1 - smooth(52, 65, d))

/** 同一高度场供路基、逐棵树木与镇上民居使用。站内保留独立近景，只在其下方铺底。 */
export function land(x: number, z: number) {
  const d = Math.abs(z - trackZ)
  const station = smooth(0, 6.8, edge(x, z))
  if (station <= 0) return -1.763
  const undulation = wave(x, z)
  const bank = smooth(2.42, 8.44, d)
  const hill = smooth(12, 65, d)
  const swell = smooth(32, 109, d)
  let y =
    -1.85 +
    bank * (0.28 * undulation - 0.31) +
    hill * (2.14 + 1.32 * undulation) +
    swell * (3.46 + 2.32 * Math.sin(0.052 * x + 0.023 * z) + 0.84 * undulation)
  y += smooth(79, 180, d) * (4.3 + 2.6 * undulation)
  y = mix(y, paddy - 0.36, fields(x, d))

  // 山谷两岸向一条贯穿山间的溪流倾斜。桥下不保留站内的平路基。
  const cut = hollow(x)
  if (x > 402 && x < 702) {
    const channel = Math.abs(x - river(z))
    const width = 15.3 + 3.16 * Math.sin(0.091 * z) + 5.24 * smooth(0, 86, d)
    const valley = smooth(width - 7, width + 9, channel)
    const crags = (15.4 + 5.2 * Math.sin(0.061 * x + 0.081 * z) + 5.08 * undulation) * smooth(11, 63, d)
    const shoulder = smooth(width, width + 61, channel)
    const floor = sea - 3.68 + valley * 6.66 + shoulder * (13.58 + crags)
    const blend = smooth(414, 480, x) * (1 - smooth(622, 697, x))
    y = mix(y, floor, blend)
  }
  if (x > 597) {
    const water = sea - 4.1 + 0.71 * undulation
    const seaEdge = smooth(614, 674, x)
    const shore = bay(x)
    const fromBay = z - shore
    const town = smooth(935, 985, x)
    const swellTown = smooth(0, 69, fromBay) * (23.6 + 4.9 * Math.sin(x * 0.044) + 1.61 * undulation)
    const coastline = water + smooth(-5.4, 1.3, fromBay) * 5.11 + swellTown
    const rear = smooth(748, 872, x)
    const upland = sea - 4.1 + rear * (21.97 + hill * (8.41 + 4.48 * undulation) + swell * (16.37 + 3.1 * undulation))
    const reach = 2.8 + 10.3 * smooth(1224, 1330, x)
    const promontory = mix(-1.88 - 0.16 * undulation, water, smooth(reach, reach + 19.2, d))
    const cape = Math.max(mix(water, coastline, town), mix(water, promontory, smooth(864, 938, x)))
    let far = mix(upland, cape, smooth(-23.2, 10.6, z))
    if (x > 1230) far = mix(far, 2.4 + hill * (8 + 3 * undulation), smooth(1229, 1311, x))
    y = mix(y, far, seaEdge)
  }
  // 路堤面高于道床下缘 1.45 厘米。仅在桥台内侧降坡，给桁架和拱圈留净空。
  const bankTop = mix(-1.749, y, smooth(2.51, 7.81, d))
  const valleyFloor = y - smooth(27.4, 3.8, d) * Math.max(0, y + 7.64)
  return mix(-1.763, mix(bankTop, valleyFloor, cut), station)
}

const tones = new Map<number, T.Color>()

/** 按最终绘制尺寸直接写入。每个切面保留自己的色阶和法线，颜色和单位法线用归一化的字节。 */
function terrainTile(count: number, material: T.MeshLambertMaterial) {
  const g = new T.BufferGeometry()
  const p = new Float32Array(count * 3),
    normal = new Int8Array(count * 3),
    color = new Uint8Array(count * 3)
  const uv = new Uint16Array(count * 2)
  const direction = new T.Vector3(),
    edge = new T.Vector3()
  let cursor = 0
  function vertex(point: Point, tint: T.Color, light: number) {
    const i = cursor * 3
    p[i] = point[0]
    p[i + 1] = point[1]
    p[i + 2] = point[2]
    normal[i] = Math.round(127 * direction.x)
    normal[i + 1] = Math.round(127 * direction.y)
    normal[i + 2] = Math.round(127 * direction.z)
    const value = (light * 255) / 1.09
    color[i] = Math.min(255, Math.round(tint.r * value))
    color[i + 1] = Math.min(255, Math.round(tint.g * value))
    color[i + 2] = Math.min(255, Math.round(tint.b * value))
    uv[cursor * 2] = Math.round(65535 * clamp((point[0] - minX) / (maxX - minX)))
    uv[cursor * 2 + 1] = Math.round(65535 * clamp((point[2] - minZ) / (maxZ - minZ)))
    cursor++
  }
  function tri(a: Point, b: Point, c: Point, hue: number, x: number, y: number, z: number) {
    let tint = tones.get(hue)
    if (!tint) {
      tint = new T.Color(hue)
      tones.set(hue, tint)
    }
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    edge.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    direction.cross(edge).normalize()
    vertex(a, tint, x)
    vertex(b, tint, y)
    vertex(c, tint, z)
  }
  function finish() {
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
    g.setAttribute('color', new T.BufferAttribute(color, 3, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, material)
    mesh.name = '窗外 · 麦丘与河谷·构件'
    mesh.receiveShadow = true
    return mesh
  }
  return { tri, finish }
}

const bush = [0x9eb04e, 0x829543, 0x849e4a, 0x9f9e48, 0xb7b958]
const verge = [0x966d42, 0x9b773f, 0x978041, 0xa27b4f, 0xa48851]
const field = [0xd79342, 0xe6a348, 0xdd9c44, 0xd18d37, 0xf1ba57]
const heath = [0x5d804d, 0x68935b, 0x78914d, 0x82974d, 0x5b8252]
const stone = [0x756760, 0x6a6365, 0xa38c71, 0x826957, 0x97806a]
function terrain(w: RideWorld) {
  const edgeList = [
    0, 2.41, 3.8, 5.14, 6.7, 8.4, 10, 12.8, 16.3, 20, 23.2, 26.8, 28.2, 31, 34.8, 38.3, 43, 47.7, 52, 58, 65, 72, 81,
    91, 103, 116, 129, 141, 152, 168, 190, 224, 269, 339, 421, 893,
  ]
  const strip = [
    ...edgeList
      .slice(1)
      .reverse()
      .map((v) => trackZ - v),
    ...edgeList.map((v) => trackZ + v),
  ]
  const length = 108
  const near = w.low ? 28 : 48
  w.soil.grid(nearStart, nearEnd, length / near, strip)
  for (let k = worldStart; k < worldEnd; k += length) {
    const res = k < nearStart || k >= nearEnd ? 6 : near
    const rand = random(92171 + k)
    // 远侧海床跨度很大，单独提交，避免主窗背后的近地形也落进大包围球。
    const across = edgeList.indexOf(103) * 2
    const inner = terrainTile(res * across * 6, w.soil.material)
    const outer = terrainTile(res * (strip.length - 1 - across) * 6, w.soil.material)
    const cache = k >= nearStart && k < nearEnd
    const row = (x: number) =>
      strip.map((z, i): Point => {
        // 路堤和站口仍用精确网格。山野内部错开三角形的角点，避免坡面铺成方格。
        const amount = smooth(3.9, 10.2, Math.abs(z - trackZ)) * smooth(0.2, 4, edge(x, z))
        const scale = Math.min(strip[i + 1] - z || 0, z - strip[i - 1] || 0)
        const u = x + (0.331 * amount * noise(0.317 * x, 0.766 * z) * length) / near
        const v = z + 0.331 * amount * noise(-0.52 * x, 0.36 * z) * scale
        return [u, land(u, v), v]
      })
    let previous = row(k)
    if (cache) w.soil.row(k, previous)
    for (let i = 1; i <= res; i++) {
      const x = k + (i / res) * length,
        next = row(x)
      if (cache) w.soil.row(x, next)
      for (let j = 1; j < strip.length; j++) {
        const b = Math.abs((strip[j - 1] + strip[j]) * 0.5 - trackZ) < 103 ? inner : outer
        const a = previous[j - 1],
          c = next[j - 1],
          d = next[j],
          e = previous[j]
        const y = (a[1] + d[1]) * 0.5
        const z = (a[2] + d[2]) * 0.5
        const span = Math.abs(z - trackZ)
        const steep = Math.hypot(((c[1] - a[1]) * res) / length, (e[1] - a[1]) / (e[2] - a[2]))
        const grain = noise(0.042 * x, 0.064 * z)
        const p = clamp(Math.floor(2.51 + grain * 1.72 + rand() * 0.526 - 0.263), 0, 4)
        const tint =
          span < 2.43 && hollow(x) < 0.14
            ? 0x675955
            : steep > 1.18
              ? stone[p]
              : y < sea + 1.74
                ? 0xd9ac84
                : x < 217 && span < 7.64
                  ? verge[p]
                  : x < 209 && span < 66
                    ? field[p]
                    : x > 405
                      ? heath[p]
                      : bush[p]
        const tone = 0.91 + 0.156 * grain + rand() * 0.038 - 0.019
        b.tri(a, e, c, tint, tone, tone + 0.063, tone - 0.028)
        b.tri(c, e, d, tint, tone - 0.016, tone + 0.075, tone)
      }
      previous = next
    }
    w.place(inner.finish(), k, k + length, 573)
    w.place(outer.finish(), k, k + length, 709)
  }
}

/** 分离的四层山脊有前坡、分水岭与背坡。海面方向压低山口，留出月亮。 */
function ridges(w: RideWorld) {
  const tones = [
    [0x6c7849, 0x818452, 0x6b744b, 0x7d8049, 0x9c8c53],
    [0x5f705d, 0x768269, 0x697766, 0x79745b],
    [0x5c6476, 0x78667a, 0x645e75, 0x797489],
    [0x716985, 0x786d8b, 0x816f86, 0x696d88],
  ]
  for (const side of [-1, 1])
    for (let layer = 0; layer < (w.low ? 3 : 4); layer++) {
      const [range, tall] = [
        [85, 11],
        [139, 23],
        [231, 46],
        [342, 73],
      ][layer]
      const b = new Workshop('暮山 · ' + (layer + 1), 31796 + side * 742 + layer * 91)
      const step = (w.low ? 9.4 : 5.86) + range * 0.021
      let prev: Point[] = []
      for (let x = nearStart - 9; x <= nearEnd + 21; x += step) {
        const shape =
          1 +
          0.214 * Math.sin(0.031 * x + side + layer) +
          0.126 * Math.cos(0.059 * x + layer * 11) +
          0.18 * noise(0.043 * x, layer + 0.75) +
          b.rand(-0.046, 0.048)
        const coastal = smooth(604, 696, x) * (1 - smooth(1150, 1240, x)) * (side > 0 ? 1 : 0.45)
        const opening =
          side === 1
            ? smooth(596 + layer * 7, 659 + layer * 11, x) * (1 - smooth(918 + layer * 12, 996 + layer * 17, x))
            : 0
        const cove = side === 1 && layer < 2 ? smooth(625, 663, x) * (1 - smooth(1241, 1297, x)) : 0
        const pass = (1 - smooth(18, 73, Math.abs(x - river(side * range)))) * 0.67
        const harbor = side === 1 && layer === 2 ? smooth(949, 1018, x) * smooth(1284, 1218, x) : 0
        const peak = 44.81 + 5.61 * Math.cos(0.045 * x) + 4.49 * Math.sin(0.093 * x) + 7.53 * shape
        const crest = mix(tall * shape * (1 - 0.48 * coastal) * (1 - pass) - cove * 72, peak, harbor)
        const z =
          trackZ +
          side * range * (1 + 0.064 * Math.sin(0.047 * x + layer * 2.18)) +
          (side === 1 && layer === 2 ? 54 * smooth(923, 1047, x) + 13 * harbor : 0)
        const q = step * b.rand(-0.31, 0.31)
        const front = range * (1 - 0.36 * harbor)
        const row: Point[] = [
          [x, sea - 8, z - side * front * 0.37],
          [x + q, crest * 0.34 - 3.59, z - side * front * b.rand(0.19, 0.28)],
          [x - q * 0.92, crest * 0.71 - 1.6, z - side * front * b.rand(0.05, 0.12)],
          [x + q, crest, z],
          [x, sea - 6, z + side * range * 0.22],
        ]
        for (const p of row) {
          p[1] = mix(p[1], sea - 12, Math.max(opening, layer < 2 ? smooth(94, 24, Math.abs(x - river(p[2]))) : 0))
          if (cove > 0.74) p[1] = Math.min(p[1], sea - 3)
        }
        if (prev.length)
          for (let j = 0; j < 4; j++) {
            const gain = 0.62 + 0.136 * j
            const tone = b.pick(tones[layer])
            b.tri(prev[j], row[j], prev[j + 1], tone, gain, gain + 0.04, gain + 0.24)
            b.tri(prev[j + 1], row[j], row[j + 1], tone, gain + 0.21, gain + 0.09, gain + 0.29)
          }
        prev = row
      }
      w.batch(b, worldStart, worldEnd, 530)
    }
}
export function buildLand(w: RideWorld) {
  terrain(w)
  ridges(w)
}
