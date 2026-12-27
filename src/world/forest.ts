import { createFlora, type PlantKind } from '../flora'
import { noise, rng, TAU, type XZ } from '../engine/math'
import { terrainSites, TREE } from './atlas'
import { coastDistance, height, lakeRadius, padDistance, pathDistance, slope } from './terrain'

export type Trunk = { x: number; z: number; radius: number; base: number; top: number }
export function growIsland(trunks: Trunk[], low = false) {
  const flora = createFlora(low),
    rand = rng(787009)
  const sites = Object.values(terrainSites) as XZ[]
  const tooClose = (x: number, z: number, r: number) => sites.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < r * r)
  const byGate = (x: number, z: number) => Math.abs(x - 23.65) < 3.15 && z > -6.2 && z < -0.91
  const treeR = { ancient: 0.82, oak: 0.26, pine: 0.22, palm: 0.21, dead: 0.23 }
  const tree = (kind: keyof typeof treeR, x: number, z: number, scale: number, yaw: number) => {
    if (byGate(x, z)) {
      rand()
      return
    }
    const y = height(x, z)
    const bury = kind === 'ancient' ? 0.235 : Math.min(0.18, slope(x, z) * 0.25)
    flora.plant(kind, x, y - bury, z, scale, yaw, rand() * 10000)
    const dx = (kind === 'ancient' ? 0.19 : kind === 'palm' ? 0.12 : 0) * scale
    trunks.push({
      x: x + Math.cos(yaw) * dx,
      z: z - Math.sin(yaw) * dx,
      radius: treeR[kind] * scale,
      base: y - 0.34,
      top: y + 4.16 * scale,
    })
  }
  tree('ancient', TREE[0], TREE[1], 1, 0)
  tree('oak', 3.65, -26.3, 0.92, 1.3)
  tree('oak', 8.63, -28.08, 0.88, -1.7)
  tree('palm', -4.33, 4.76, 0.98, -2.36)
  tree('palm', -4.8, 5.51, 0.79, 0.43)
  tree('palm', 3.11, 21.13, 0.91, -0.9)
  tree('palm', 3.87, 22.17, 0.77, 2.4)
  tree('oak', 11.92, 16.3, 1.17, 0.45)
  tree('dead', 60.82, -41.42, 1.13, 0.61)
  tree('dead', 53.88, -50.03, 1.21, 0.2)
  tree('dead', 69.95, -50.37, 1.2, -0.54)
  tree('oak', 32.21, -8.12, 0.93, 2.81)
  for (let i = 0; i < 2250 && trunks.length < 166; i++) {
    const x = -9 + rand() * 99,
      z = -63 + rand() * 109
    const shore = coastDistance(x, z),
      rd = pathDistance(x, z)
    if (Math.abs(x - 65.4) < 2.78 && Math.abs(z + 17.1) < 6.31) continue
    if ((x < 12 && z > -29 && z < 6) || (x < 18 && z > -25 && z < -7)) continue
    if (shore < 2.23 || lakeRadius(x, z) < 1.17 || rd < 0.76 || padDistance(x, z) < 2.33 || slope(x, z) > 0.62)
      continue
    if (tooClose(x, z, 2.53)) continue
    const density = noise(x * 0.065, z * 0.065 + 36)
    const r = 4.5 - 1.6 * density
    if (trunks.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < r * r)) continue
    const u = rand()
    const kind =
      z < -36 && x > 35
        ? u < 0.36
          ? 'dead'
          : 'pine'
        : shore < 6 && z > 0
          ? 'palm'
          : z < -28 || (x > 51 && z < 0)
            ? u < 0.81
              ? 'pine'
              : 'oak'
            : u < 0.1
              ? 'palm'
              : 'oak'
    tree(kind, x, z, 0.69 + rand() * 0.63, rand() * TAU)
  }
  const scatter = (kind: PlantKind, x: number, z: number, s: number) => {
    const y = height(x, z)
    const yaw = rand() * TAU,
      seed = rand() * 100000
    // 给湖岸怀表留出视线，只修剪钓牌身后的两株灌木，不改变后续植被的种子序列。
    if (kind === 'bush' && Math.hypot(x - 41.705, z + 24.024) < 0.397) s *= 0.3
    if (!byGate(x, z)) flora.plant(kind, x, y - 0.016, z, s, yaw, seed)
  }
  const clear = (x: number, z: number, r: number) =>
    padDistance(x, z) > r &&
    pathDistance(x, z) > r &&
    lakeRadius(x, z) > 1.012 &&
    coastDistance(x, z) > 2.43 &&
    slope(x, z) < 0.68
  const bunch = (x: number, z: number, kind: PlantKind, count: number, r: number, scale: number = 1) => {
    for (let i = 0; i < count; i++) {
      const a = rand() * TAU,
        d = r * Math.sqrt(rand())
      const u = x + d * Math.cos(a),
        v = z + d * Math.sin(a)
      if (clear(u, v, -0.24)) scatter(kind, u, v, scale * (0.67 + rand() * 0.61))
    }
  }
  for (let i = 0; i < 2200; i++) {
    const x = -7 + rand() * 97,
      z = -62 + rand() * 110
    if (!clear(x, z, 0.49) || tooClose(x, z, 1.2) || (x < 2 && x > -4 && z < 2 && z > -14)) continue
    if (noise(x * 0.178, z * 0.178) > 0.11) scatter('bush', x, z, 0.56 + rand() * 0.78)
    else if (rand() < 0.61) scatter('fern', x, z, 0.69 + 0.61 * rand())
  }
  for (let i = 0; i < 3260; i++) {
    const x = -6 + rand() * 93,
      z = -61 + rand() * 106
    const d = pathDistance(x, z)
    if (!clear(x, z, -0.11) || (d > 1.8 && rand() < 0.41) || tooClose(x, z, 0.52)) continue
    const k = rand()
    const kind =
      z < -34 || (x > 32 && z < 2) ? (k < 0.58 ? 'blue' : 'daisy') : k < 0.58 ? 'daisy' : k < 0.85 ? 'lily' : 'blue'
    bunch(x, z, kind, 3 + Math.floor(rand() * 5), 0.69, 0.62 + rand() * 0.43)
  }
  for (let i = 0; i < 47000; i++) {
    const x = -8 + rand() * 99,
      z = -62 + rand() * 108
    const d = pathDistance(x, z)
    if (!clear(x, z, -0.12) || (d > 1.2 && noise(x * 0.4, z * 0.4) < -0.3)) continue
    const s = 0.45 + rand() * 0.9
    scatter('grass', x, z, s)
  }
  // 近景花群沿绳栏和树根种下，留出脚下的沙石和视线。
  for (const [x, z, r, n] of [
    [-1.86, 0.75, 0.66, 9],
    [-1.71, -0.26, 0.66, 7],
    [-2.15, -1.74, 0.52, 8],
    [-1.16, -3.17, 0.69, 9],
    [-1.01, -5.61, 0.91, 9],
    [1.73, 0.39, 0.7, 9],
    [2.46, -0.33, 0.81, 12],
    [2.62, -2.79, 0.65, 9],
    [3.3, -4.68, 0.74, 12],
    [3.35, -7.11, 0.6, 6],
    [4.1, -13.6, 0.64, 9],
    [6.79, -13.14, 0.86, 13],
    [0.16, -9.6, 0.46, 5],
  ]) {
    bunch(x, z, 'daisy', n, r, 1)
    bunch(x + 0.18, z - 0.27, 'lily', Math.ceil(n / 3), r * 0.82, 0.98)
    bunch(x, z, 'grass', 12, r * 1.35, 1.08)
  }
  for (let i = 0; i < 1460; i++) {
    const x = rand() * 15 - 5,
      z = rand() * 20 - 16
    if (clear(x, z, -0.16)) scatter('grass', x, z, 0.46 + rand() * 0.79)
  }
  for (let i = 0; i < 1700; i++) {
    const x = 24 + rand() * 24,
      z = -27 + rand() * 22
    const r = lakeRadius(x, z)
    if (
      r < 1.083 &&
      r > 0.94 &&
      pathDistance(x, z) > 0.14 &&
      !tooClose(x, z, 1.5) &&
      noise(x * 0.48, z * 0.48) > 0.02
    )
      scatter('reed', x, z, 0.6 + rand() * 0.81)
  }
  tree('oak', 12.75, -30.89, 2.035, 0.28)
  flora.finish()
  return flora
}
