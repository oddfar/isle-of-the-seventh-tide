import { clamp, edgeDistSq, mix, noise, smooth, toLocal, type XZ } from '../engine/math'
import { coast, HOUSE, LAKE, PIER, PIER_YAW, locations, routes } from './atlas'

export const STEP = 0.5
export const X0 = -25,
  Z0 = -80,
  NX = 265,
  NZ = 289
const n = NX * NZ
const ground = new Float32Array(n)
const shore = new Float32Array(n)
const path = new Float32Array(n)
const quiet = new Float32Array(n)
const waves = new Float32Array(n)

export function signedShore(x: number, z: number) {
  let inside = false,
    min = 1e5
  for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
    const a = coast[j],
      b = coast[i]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
    min = Math.min(min, edgeDistSq(x, z, a, b))
  }
  return (inside ? 1 : -1) * Math.sqrt(min)
}

const relief = [
  // 山峰用宽度、高度和朝向区分。低谷留给路径。
  [24, -56, 16, 19, 8.5],
  [12, -42, 9, 10, 3.8],
  [5, -29, 9, 8, 2.4],
  [39, -53, 8, 10, 4.2],
  [48, -34, 11, 11, 3.3],
  [60, -55, 18, 14, 3.5],
  [76, -55, 11, 12, 4.8],
  [62, -17, 13, 16, 6.1],
  [87, -16, 11, 8, 3.6],
  [24, -5.7, 10, 8, 2.2],
  [38, 6, 9, 10, 2.1],
  [51, 4, 10, 10, 2.5],
  [21, 14, 8, 10, 3.65],
  [9, 20, 7.5, 9.5, 1.9],
  [46, 32, 14, 10, 3.6],
  [61, 32, 14, 11, 5.4],
  [76, 27, 9, 9, 3.85],
  [4.5, -18.5, 9, 10, 1.3],
  [31, 23, 14, 8, 1.2],
]

/** 地面平整区和过渡。地标周边能自由走动，门槛和甲板由碰撞模块补高度。 */
const pads: [XZ, number, number, number, number, number][] = [
  [[HOUSE.x, HOUSE.z], 5.65, 4.38, HOUSE.y, HOUSE.yaw, 3.9],
  [locations.lighthouse, 3.9, 3.85, 10.5, 0, 6.6],
  [locations.shrine, 2.9, 2.5, 5.02, 0, 4.4],
  [locations.stall, 3.65, 2.6, 1.95, 0.15, 4.4],
  [locations.wreck, 2.55, 5.3, 0.65, -0.27, 4.2],
  [locations.fire, 1.86, 1.5, 1.39, 0, 3.2],
  [locations.note, 2.1, 2.1, 3.95, 0, 4.2],
  [[62.1, -17.1], 2.65, 2.65, 8.225, 0, 3.1],
  [[15.3, -20.3], 1.46, 1.07, 3.28, 0, 1.23],
  [locations.grave, 1.48, 1.45, 3.76, 0, 2.8],
]
export function lakeRadius(x: number, z: number) {
  const x1 = x - LAKE.x,
    z1 = z - LAKE.z
  return Math.sqrt((x1 / LAKE.rx) ** 2 + (z1 / LAKE.rz) ** 2) + 0.062 * noise(x * 0.22, z * 0.22)
}

function initField() {
  path.fill(12)
  quiet.fill(10)
  // 先把路线按小段写入距离场，后续只需常量次内存访问。
  for (const { line, width } of routes) {
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j]
      const x1 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - X0 - 3.1) / STEP))
      const x2 = Math.min(NX - 1, Math.ceil((Math.max(a[0], b[0]) - X0 + 3.1) / STEP))
      const z1 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - Z0 - 3.1) / STEP))
      const z2 = Math.min(NZ - 1, Math.ceil((Math.max(a[1], b[1]) - Z0 + 3.1) / STEP))
      for (let iz = z1; iz <= z2; ++iz)
        for (let ix = x1; ix <= x2; ++ix) {
          const i = iz * NX + ix
          const d = Math.sqrt(edgeDistSq(X0 + ix * STEP, Z0 + iz * STEP, a, b)) - width
          if (d < path[i]) path[i] = d
        }
    }
  }
  for (let iz = 0; iz < NZ; iz++)
    for (let ix = 0; ix < NX; ix++) {
      const x = ix * STEP + X0,
        z = iz * STEP + Z0,
        i = iz * NX + ix
      const sand = signedShore(x, z) + noise(x * 0.48 + 72, z * 0.48) * 0.28 + noise(x * 0.225, z * 0.225) * 0.5
      shore[i] = sand
      if (sand < -4) {
        ground[i] = Math.max(-6, sand * 0.31)
        continue
      }
      let h = 2.4 + noise(0.059 * x, 0.059 * z + 2) * 0.82 + noise(0.116 * x, 0.116 * z) * 0.23
      for (const [px, pz, rx, rz, rise] of relief) {
        const d = ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2
        if (d < 4) h += rise * Math.exp(-1.65 * d)
      }
      const road = smooth(1.33, -0.28, path[i])
      h += (noise(x * 0.42, z * 0.42) * 0.14 + noise(x * 1.1, z * 1.1) * 0.059) * (1 - road * 0.83)
      const cliff = Math.max(
        smooth(-15, -25, z) * smooth(81, 56, x),
        smooth(22, 34, z) * smooth(25, 49, x),
        smooth(77, 88, x) * smooth(1, -19, z) * smooth(-34, -20, z)
      )
      const beachHeight = sand * (0.147 + smooth(-11, -18, z) * 0.072)
      h = mix(beachHeight, h, smooth(1.35, mix(16, 5.4, cliff), sand))
      if (sand > 0) h += 0.035 * (1 - road)
      if (sand < 0) h = Math.max(-6, sand * 0.31)
      if (x > 18 && x < 55 && z > -33 && z < 1) {
        const r = lakeRadius(x, z)
        const lip = LAKE.y + clamp((r - 1) * 3.9, -1.65, 0.8) + 0.052 * noise(x * 0.91, z * 0.91)
        h = mix(h, lip, smooth(1.82, 1.18, r))
      }
      for (const [[cx, cz], w, d, y, yaw, fall] of pads) {
        if (Math.abs(x - cx) > w + d + fall || Math.abs(z - cz) > w + d + fall) continue
        const [lx, lz] = toLocal(x, z, cx, cz, yaw)
        const dist = Math.max(Math.abs(lx) - w, Math.abs(lz) - d)
        quiet[i] = Math.min(quiet[i], dist)
        h = mix(h, y, smooth(fall, 0, dist))
      }
      // 船坞通路单独放坡，保留沙面和水线之间的木桩。
      const dist = Math.max(Math.abs(x + 4.4) - 0.68, Math.abs(z + 12.7) - 1.12)
      h = mix(h, 0.76, smooth(1.92, 0, dist))
      const east = Math.max(Math.abs(x - 81.68) - 0.51, Math.abs(z - 3.8) - 1.12)
      h = mix(h, 0.61, smooth(1.27, 0, east))
      ground[i] = h
      waves[i] = smooth(-0.75, 0.12, h) * smooth(0.6, 0, h)
    }
}
initField()

/** 采用和索引网格一致的对角线插值，角色不会在陡坡上穿进三角形。 */
function get(field: Float32Array, x: number, z: number, fallback: number) {
  const u = (x - X0) / STEP,
    v = (z - Z0) / STEP
  if (u < 0 || u >= NX - 1 || v < 0 || v >= NZ - 1) return fallback
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j
  const k = j * NX + i
  return a + b < 1
    ? field[k] * (1 - a - b) + field[k + 1] * a + field[k + NX] * b
    : field[k + 1 + NX] * (a + b - 1) + field[k + 1] * (1 - b) + field[k + NX] * (1 - a)
}
export const height = (x: number, z: number) => get(ground, x, z, -7)
export const coastDistance = (x: number, z: number) => get(shore, x, z, -20)
export const pathDistance = (x: number, z: number) => get(path, x, z, 12)
export const padDistance = (x: number, z: number) => get(quiet, x, z, 10)
export const slope = (x: number, z: number) =>
  Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5))
export const waterLevel = (x: number, z: number) =>
  x > 23 && x < 50 && z > -28 && z < -4 && lakeRadius(x, z) < 1.28 ? LAKE.y : 0
export const depth = (x: number, z: number) => waterLevel(x, z) - height(x, z)
export function surface(x: number, z: number) {
  if (x >= 81.62 && x <= 88.54 && Math.abs(z - 3.8) < 1.15) return 0.61
  if (x < -3.76 && x >= -14.1 && z < -11.2 && z > -19.5) {
    const [u, v] = toLocal(x, z, PIER[0], PIER[1], PIER_YAW)
    if (u < 0.11 && u >= -10.08 && Math.abs(v) <= 1.147) return 0.76
  }
  if (Math.abs(x - HOUSE.x) < 6 && Math.abs(z - HOUSE.z) < 6) {
    const [u, v] = toLocal(x, z, HOUSE.x, HOUSE.z, HOUSE.yaw)
    if (Math.abs(u) < 3.9 && Math.abs(v) < 3.11) return HOUSE.y + 0.103
  }
  return height(x, z)
}

export const field = { ground, shore, path, quiet, waves }
