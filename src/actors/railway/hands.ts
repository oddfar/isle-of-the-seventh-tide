import { Quaternion, Vector3, type Float32BufferAttribute, type Group, type Mesh } from 'three'
import { smooth, type Sculpt, type Section } from '../shape'

/** 近景里掌骨沿四根手指分开，腕根由手背向制服袖口逐环过渡。 */
const palm: Section[] = [
  [-8.284, 0.39, 2.91, 0, -0.15],
  [-8.096, 0.76, 3.221, 0, -0.111],
  [-7.781, 1.094, 3.416, 0, -0.087],
  [-7.36, 1.456, 3.638, 0, -0.057],
  [-6.211, 1.823, 3.813, 0, -0.051],
  [-5.133, 1.891, 3.78, 0, -0.134],
  [-4.37, 1.872, 3.59, 0, -0.151],
  [-3.23, 1.813, 3.37, 0, -0.13],
  [-2.63, 1.82, 3.116, 0, -0.108],
  [-1.76, 1.897, 2.776, 0, -0.059],
  [-1.147, 1.987, 2.626],
  [-0.561, 2.064, 2.574],
  [0, 2.138, 2.493],
  [0.611, 2.194, 2.473],
  [1.087, 2.243, 2.521],
  [1.714, 2.283, 2.582],
  [2.41, 2.329, 2.661],
  [3.82, 2.347, 2.696],
  [4.32, 2.216, 2.412],
]
export const palmSides = 20

export function workingPalm(b: Sculpt, color: number, sign: number) {
  b.loft(color, palm, palmSides, 1, (_a, _t, p) => {
    const bridge = smooth((p.y + 8.66) / 1.21) * smooth((-1.14 - p.y) / 3.18)
    const tendons = Math.cos((p.z + 0.139) * 3.95 + Math.PI)
    p.x += sign * (0.086 * tendons * bridge - 0.261 * smooth((-p.y - 6.06) / 2.13))
    p.y += smooth((-p.y - 6.21) / 2.43) * (0.059 - 0.114 * tendons + 0.031 * p.z)
    return 0.973 + 0.027 * bridge * tendons - 0.057 * smooth((p.y + 1) / 2.16)
  })
}

/** 指甲沿实际指节曲面采样，直指和握钳时共用拓扑，避免亮片在指头外悬空。 */
export function fingernail(b: Sculpt, side: number, sides: number, thumb = false) {
  const first = b.count - sides * 16
  const p = new Vector3(),
    v = new Vector3(),
    center = new Vector3()
  const direction = thumb ? sides * (0.75 + 0.047 * side) : side > 0 ? 0 : sides * 0.5
  const get = (ring: number, column: number) =>
    v.fromArray(b.xyz, (first + sides * ring + ((column + sides) % sides)) * 3)
  b.grid(
    6,
    7,
    (s, t) => {
      const span = 0.79 + 0.21 * Math.sin((t * 0.89 + 0.04) * Math.PI)
      const col = direction + (s - 0.5) * span * 2.013
      const row = 7.49 + t * 4.446 + (0.5 - t) * 0.78 * (2 * s - 1) ** 2
      const i = Math.floor(col),
        j = Math.floor(row),
        u = col - i,
        w = row - j
      p.copy(get(j, i)).multiplyScalar((1 - u) * (1 - w))
      p.addScaledVector(get(j, i + 1), u * (1 - w))
      p.addScaledVector(get(j + 1, i), (1 - u) * w)
      p.addScaledVector(get(j + 1, i + 1), u * w)
      center
        .copy(get(j, i))
        .add(get(j, i + sides / 2))
        .multiplyScalar(1 - w)
      center.addScaledVector(get(j + 1, i), w).addScaledVector(get(j + 1, i + sides / 2), w)
      center.multiplyScalar(0.5)
      const lift = 0.034 + 0.036 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t)
      p.addScaledVector(center.sub(p).normalize(), -lift)
      const color = t > 0.914 ? 0xffecd4 : t < 0.13 ? 0xd39b83 : t < 0.21 ? 0xedc4a9 : 0xefad92
      b.v(p.x, p.y, p.z, color, 0.903 + 0.111 * Math.sin(Math.PI * s) + 0.031 * t)
    },
    false
  )
}

/** 手腕只对齐前臂的弯曲方向，保留前臂长轴的扭转，交界处不再穿出第二层皮肤。 */
export function wristJoin(mesh: Mesh, wrist: Group) {
  const first = palmSides * 9
  const end = palmSides * palm.length
  const attr = mesh.geometry.getAttribute('position') as Float32BufferAttribute
  const normal = mesh.geometry.getAttribute('normal') as Float32BufferAttribute
  const basis = attr.array.slice(first * 3, end * 3),
    light = normal.array.slice(first * 3, end * 3)
  const p = new Vector3(),
    y = new Vector3(0, 1, 0)
  const q = new Quaternion(),
    arc = new Quaternion()
  return () => {
    q.copy(wrist.quaternion).invert()
    p.copy(y).applyQuaternion(q)
    arc.setFromUnitVectors(y, p)
    for (let i = first, j = 0; i < end; i++, j += 3) {
      if (i % palmSides === 0) q.identity().slerp(arc, smooth((basis[j + 1] + 2.18) / 3.72))
      p.fromArray(basis, j)
        .applyQuaternion(q)
        .toArray(attr.array, i * 3)
      p.fromArray(light, j)
        .applyQuaternion(q)
        .toArray(normal.array, i * 3)
    }
    attr.needsUpdate = normal.needsUpdate = true
  }
}
