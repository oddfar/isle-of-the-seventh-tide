import * as T from 'three'
import type { Collision } from '../engine/collision'
import { clamp, mix, noise, rng, smooth, TAU, type XZ } from '../engine/math'
import { LAKE, terrainSites, routes } from './atlas'
import {
  NX,
  NZ,
  X0,
  Z0,
  STEP,
  field,
  height,
  pathDistance,
  coastDistance,
  lakeRadius,
  padDistance,
  slope,
} from './terrain'
import { Carving, color, type P3 } from './shapes'

/** 淡金路面在潮水中转成深沙色，内陆按坡度和湿润度换成岩层或草坡。 */
export function groundMesh() {
  const pos = new Float32Array(NX * NZ * 3),
    colors = new Float32Array(pos.length)
  const g = new T.BufferGeometry(),
    indices: number[] = []
  const a = new T.Color(),
    b = new T.Color()
  for (let iz = 0; iz < NZ; ++iz)
    for (let ix = 0; ix < NX; ++ix) {
      const i = iz * NX + ix,
        x = X0 + ix * STEP,
        z = Z0 + iz * STEP,
        y = field.ground[i]
      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = z
      const shore = field.shore[i]
      if (iz < NZ - 1 && ix < NX - 1 && shore > -4.7) indices.push(i, i + NX, i + 1, i + NX, i + NX + 1, i + 1)
      if (shore < -6) continue
      const path = field.path[i],
        hill = slope(x, z)
      const fine = noise(x * 1.1, z * 1.1),
        med = noise(x * 0.4, z * 0.4)
      const cloud = noise(x * 0.122, z * 0.122),
        moss = noise(x * 0.053 + 43, z * 0.06)
      const value = 0.46 + 0.29 * med + 0.26 * cloud + 0.22 * moss + 0.14 * fine
      const lake = Math.abs(x - LAKE.x) < 15 && Math.abs(z - LAKE.z) < 14 ? lakeRadius(x, z) : 9
      const wet = lake < 1.17 ? y - LAKE.y : y
      const dark = smooth(-34, -52, z) * smooth(40, 56, x)
      a.set('#67904a').lerp(b.set('#c8dc5b'), clamp(value + 0.11))
      a.lerp(b.set('#42845d'), dark * 0.35 + 0.49 * smooth(0.28, 0.92, -moss))
      a.lerp(b.set('#779597'), smooth(0.5, 1.3, hill))
      a.lerp(b.set('#718769'), smooth(1.34, 0.83, lake) * 0.8)
      const sand = smooth(4.65, 2.4, shore + med * 0.96 + cloud * 0.74) * smooth(0.92, 0.44, hill)
      a.lerp(b.set('#ffe0a6'), sand)
      a.lerp(b.set('#f1c690'), smooth(1.23, 0.99, lake) * 0.8)
      const wear = 1 - smooth(-0.24, 0.19, path + 0.18 * fine + 0.09 * med)
      b.set('#f5ca91').lerp(color('#bd926a'), 0.26 * dark + 0.34 * hill + 0.095 * med)
      a.lerp(b, wear)
      a.lerp(b.set('#d2b185'), smooth(0.42, -0.01, wet) * 0.93)
      a.lerp(b.set('#338795'), smooth(0.02, -0.8, wet))
      a.multiplyScalar(clamp(1.02 + fine * 0.125 + med * 0.09 + cloud * 0.03 - dark * 0.27, 0.45, 1.24))
      a.toArray(colors, 3 * i)
    }
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  mesh.receiveShadow = true
  mesh.name = '海岸与林间小径'
  return mesh
}

/** 让埋入泥地的碎石、草籽和灰白色碎贝打断路径的平直边缘。 */
export function pebbles() {
  const batch = new Carving(),
    rand = rng(45495)
  const stone = (x: number, z: number, r: number, c: string) => {
    const y = height(x, z)
    if (y < 0.04 || padDistance(x, z) < 0 || slope(x, z) > 0.8) return
    const f = rand() * TAU
    const points: P3[] = []
    for (let j = 0; j < 5; j++) {
      const t = f + (j * TAU) / 5
      const u = x + r * Math.sin(t) * (0.68 + rand() * 0.45)
      const v = z + r * Math.cos(t) * (0.48 + rand() * 0.36)
      points.push([u, height(u, v) + 0.008, v])
    }
    const mid: P3 = [x, y + 0.01 + 0.19 * r, z]
    const tint = color(c, 0.88 + rand() * 0.18)
    for (let j = 0; j < 5; ++j) batch.tri(points[j], points[(j + 1) % 5], mid, tint)
  }
  for (const route of routes)
    for (let k = 1; k < route.line.length; k++) {
      const [x0, z0] = route.line[k - 1],
        [x1, z1] = route.line[k]
      const dx = x1 - x0,
        dz = z1 - z0,
        length = Math.hypot(dx, dz)
      for (let j = 0; j < length * 1.25; j++) {
        const v = rand(),
          shift = (rand() - 0.5) * route.width * 2.35
        const x = mix(x0, x1, v) + (shift * dz) / length,
          z = mix(z0, z1, v) - (shift * dx) / length
        for (let i = 0; i < 3; i++) {
          const c = rand() < 0.35 ? '#fff1c8' : rand() < 0.4 ? '#dca971' : '#eed6b1'
          stone(x + rand() * 0.55 - 0.28, z + rand() * 0.55 - 0.28, 0.024 + rand() ** 3 * 0.14, c)
        }
      }
    }
  for (let i = 0; i < 6100; i++) {
    const x = rand() * 107 - 12,
      z = rand() * 122 - 68
    if (coastDistance(x, z) < 3.6 && pathDistance(x, z) > -0.1)
      stone(x, z, 0.04 + rand() ** 2 * 0.14, rand() < 0.56 ? '#fff4d5' : '#eac58c')
  }
  return batch.mesh(false, true)
}

export type Rock = { x: number; z: number; radius: number; top: number; base: number }
export function boulders(rocks: Rock[]) {
  const batch = new Carving(),
    rand = rng(13654)
  const sites = Object.values(terrainSites) as XZ[]
  function add(x: number, z: number, r: number, high: number, blocking = true) {
    const y = height(x, z)
    const shade = rand(),
      sy = high * r,
      k = rand() * 0.35 + 0.68
    const tint = color(
      shade < 0.2 ? '#809291' : shade < 0.5 ? '#8a949e' : shade < 0.85 ? '#a1a39f' : '#a3abb3',
      0.9 + rand() * 0.26
    )
    batch.gem([x, y - 0.19 * sy, z], [r, sy, k * r], tint, rand() * 1e6, 0.23, 7, 4, 0.54)
    if (sy > 0.47 && y > -0.45 && rand() < 0.44) {
      batch.gem(
        [x - 0.05 * r, y + sy * 0.54, z - 0.12 * r],
        [0.84 * r, 0.31 * sy, k * r * 0.77],
        rand() < 0.65 ? '#9db446' : '#81a451',
        rand() * 1e6,
        0.21,
        7,
        3
      )
    }
    if (blocking && sy > 0.53 && y > -0.5)
      rocks.push({ x, z, radius: r * 0.82, top: y + sy * 0.8, base: y - 0.48 * sy })
  }
  for (let i = 0; i < 4800; i++) {
    const x = -12 + rand() * 108,
      z = -67 + rand() * 117
    const shore = coastDistance(x, z),
      grade = slope(x, z)
    if (shore < -2.7 || (shore > 4 && grade < 0.52 && rand() < 0.97) || (grade < 0.35 && rand() < 0.64)) continue
    const r = 0.3 + rand() ** 2 * (1.15 + 1.1 * smooth(0.32, 1, grade))
    if (padDistance(x, z) < r + 0.45 || pathDistance(x, z) < r + 0.57) continue
    if (sites.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < (r + 1.9) ** 2)) continue
    if (x < 2 && z < 4 && z > -14.7 && shore > 1.1) continue
    if (z < -13 && x > -18 && x < -4 && z > -15) continue
    if (x > 79 && z > 1.45 && z < 6.12) continue
    add(x, z, r, 0.61 + rand() * 0.75)
    for (let j = 0; j < 3; j++) {
      const t = rand() * TAU,
        a = x + Math.cos(t) * r,
        b = z + Math.sin(t) * r
      add(a, b, r * (0.2 + rand() * 0.38), 0.53 + rand() * 0.45)
    }
  }
  // 近景手摆的崖石给镜头留下跨过水面的视线。
  for (const [x, z, r, h] of [
    [-2.7, -1.2, 0.53, 0.76],
    [-3.15, -3.15, 0.84, 0.83],
    [-3.6, -4.5, 0.38, 0.72],
    [-2.75, -7.07, 0.62, 0.97],
    [-2.9, -8.6, 0.89, 0.82],
    [3.1, -0.12, 0.65, 0.82],
    [4.15, -0.7, 0.74, 0.92],
    [3.64, -3.46, 0.48, 0.86],
    [1.73, -17.3, 1.3, 1.15],
    [0.3, -17, 1.02, 1.31],
    [-0.65, -19, 1.22, 1.14],
    [-1.75, -20.3, 1.35, 1.24],
    [-2, -21.5, 1.6, 1.13],
    [-3, -20.8, 0.85, 1.13],
    [-4.8, -19, 0.72, 1.32],
    [-3.5, -18.7, 0.98, 1.41],
  ])
    add(x, z, r, h)
  return batch.mesh(true, true)
}

export function verge(collision?: Collision) {
  const b = new Carving(),
    rand = rng(400)
  const post = (x: number, z: number, h: number) => {
    const y = height(x, z)
    const p: P3 = [x + rand() * 0.064, y + h, z + rand() * 0.06]
    b.rod([x, y - 0.18, z], p, 0.072, 0.062, '#935932', 6)
    b.rod([p[0], p[1] - 0.015, p[2]], p, 0.061, 0.061, '#e1ac79', 6)
    for (let k = 0; k < 3; k++) {
      const v = p[1] - 0.094 - k * 0.024
      b.rod([p[0], v - 0.021, p[2]], [p[0], v, p[2]], 0.078, 0.078, '#e7bb78', 8)
    }
    collision?.circle({ x, z, base: y - 0.21, top: y + h, radius: 0.074 }, '绳栏木桩')
    return [p[0], p[1] - 0.12, p[2]] as P3
  }
  for (const line of [
    [
      [-1.6, -1.62],
      [-1.1, -3.52],
      [-0.54, -5.37],
      [-0.21, -7.09],
    ],
    [
      [-0.33, -14.12],
      [1.04, -15.08],
      [2.12, -16.55],
      [2.22, -18.23],
      [2.12, -19.87],
    ],
    [
      [6.4, -12.24],
      [7.94, -11.63],
      [9.35, -11.05],
    ],
    [
      [5.47, -5.35],
      [5.29, -6.97],
      [5.67, -8.6],
    ],
    [
      [20.4, -48.3],
      [21.5, -50.34],
      [22.08, -51.8],
      [22, -53.71],
    ],
    [
      [77.6, 10.48],
      [79.6, 11.06],
      [81.3, 11.75],
      [83.3, 12.4],
    ],
  ]) {
    let last: P3 | undefined
    for (const [x, z] of line) {
      const p = post(x, z, 0.58 + rand() * 0.18)
      if (last) {
        b.rope(last, p, 0.13 + rand() * 0.08, 0.027, '#ecbe80', 10)
        const x = (last[0] + p[0]) * 0.5,
          z = (last[2] + p[2]) * 0.5
        const dx = p[0] - last[0],
          dz = p[2] - last[2]
        // 绳索可用跳跃翻过。拦住身体，避免脚步在木桩中穿行。
        collision?.box(
          {
            x,
            z,
            w: Math.hypot(dx, dz),
            d: 0.052,
            yaw: -Math.atan2(dz, dx),
            from: height(x, z) - 0.35,
            to: (last[1] + p[1]) * 0.5 - 0.064,
          },
          '低绳栏'
        )
      }
      last = p
    }
  }
  return b.mesh()
}
