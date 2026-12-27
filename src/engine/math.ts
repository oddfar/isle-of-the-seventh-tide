/** 游戏与地形共用的二维坐标。第一维是东，第二维是南。 */
export type XZ = readonly [number, number]
export const TAU = Math.PI * 2
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const damp = (a: number, b: number, k: number, dt: number) => mix(a, b, 1 - Math.exp(-k * dt))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const angle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v))
export const gap = (p: XZ, q: XZ) => Math.hypot(p[0] - q[0], p[1] - q[1])
export function rng(seed: number) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

/** 连续值噪声，用于把地形、颜色和碎石的变化固定在世界坐标上。 */
export function noise(x: number, z: number) {
  function cell(i: number, j: number) {
    let v = Math.imul(i, 1234567) ^ Math.imul(j, 362437)
    v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
    v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
    return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1
  }
  const i = Math.floor(x),
    j = Math.floor(z)
  const u = smooth(0, 1, x - i),
    v = smooth(0, 1, z - j)
  return mix(mix(cell(i, j), cell(i + 1, j), u), mix(cell(i, j + 1), cell(i + 1, j + 1), u), v)
}

export function toWorld(x: number, z: number, cx: number, cz: number, yaw: number): XZ {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return [cx + x * c + z * s, cz - x * s + z * c]
}
export const toLocal = (x: number, z: number, cx: number, cz: number, yaw: number) =>
  toWorld(x - cx, z - cz, 0, 0, -yaw)

export function edgeDistSq(x: number, z: number, a: XZ, b: XZ) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))
  const sx = x - a[0] - dx * u,
    sz = z - a[1] - dz * u
  return sx * sx + sz * sz
}

export function curve(points: XZ[], steps = 5, closed = false): XZ[] {
  const n = points.length
  const get = (i: number) => points[closed ? (i + n) % n : clamp(i, 0, n - 1)]
  const out: XZ[] = []
  for (let i = 0; i < (closed ? n : n - 1); ++i) {
    const a = get(i - 1),
      b = get(i),
      c = get(i + 1),
      d = get(i + 2)
    for (let j = 0; j < steps; ++j) {
      const t = j / steps
      const axis = (k: 0 | 1) =>
        b[k] +
        t * 0.5 * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
      out.push([axis(0), axis(1)])
    }
  }
  if (!closed) out.push(get(n - 1))
  return out
}
