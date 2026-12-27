import * as T from 'three'
import { type Building, type Workshop, pi } from './workshop'

/** 与 world/water.ts 的海面顶点波一致。湖水没有停船，不取湖面的衰减系数。 */
export function waveAt(x: number, z: number, t: number) {
  return (
    0.012 +
    0.041 * Math.sin(x * 0.72 + z * 0.19 + t * 1.35) +
    0.021 * Math.sin(x * -0.45 + z * 1.9 - t * 1.65) +
    0.054 * Math.sin(x * 0.16 + z * 0.42 + t * 0.72)
  )
}

/** 以五个浮力采样点拟合支撑平面。仅摇动内层船壳，根节点保留给场景和交互。 */
export function boatTide(boat: Building) {
  const { root, update } = boat
  const hull = root.getObjectByName(root.name + '·构件')
  if (!hull) return
  boat.update = (t, night) => {
    update?.(t, night)
    const { x, z } = root.position
    const s = Math.sin(root.rotation.y)
    const c = Math.cos(root.rotation.y)
    const center = waveAt(x, z, t)
    const bow = waveAt(x - 1.21 * s, z - 1.21 * c, t)
    const aft = waveAt(x + 1.21 * s, z + 1.21 * c, t)
    const starboard = waveAt(x + 0.575 * c, z - 0.575 * s, t)
    const port = waveAt(x - 0.575 * c, z + 0.575 * s, t)
    hull.position.y =
      0.46 * center + 0.21 * (bow + aft) + 0.06 * (starboard + port) + 0.005 * Math.sin(1.89 * t + 0.31)
    hull.rotation.x = Math.atan((bow - aft) / 2.42) * 0.85
    hull.rotation.z = Math.atan((starboard - port) / 1.15) * 0.85
  }
}

type Point = readonly [number, number]
export interface Ripple {
  path: Point[]
  outward: Point
}

/** 船舷和浸水木桩激起断续的细波。每条水纹在自己的相位向外推开，消失后再起下一圈。 */
export function ripples(b: Workshop, trails: Ripple[], level: number) {
  const count = trails.reduce((n, r) => n + r.path.length, 0)
  const coordinates = new Float32Array(count * 6)
  const colors = new Float32Array(count * 8)
  const faces: number[] = []
  for (let j = 0, index = 0; j < trails.length; j++) {
    for (let i = 0; i < trails[j].path.length; i++, index += 2) {
      // 两端的宽度恒为零，各留一片尖角，免得每条水纹重复提交两个折叠面。
      if (i > 1) faces.push(index - 2, index - 1, index)
      if (i > 0 && i < trails[j].path.length - 1) faces.push(index, index - 1, index + 1)
      const t = i / (trails[j].path.length - 1)
      const opacity = 0.134 + 0.866 * Math.sin(pi * t)
      colors.set([0.646, 0.954, 1, opacity, 0.962, 1, 1, opacity], index * 4)
    }
  }
  const g = new T.BufferGeometry()
  const position = new T.BufferAttribute(coordinates, 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', position)
  g.setAttribute('color', new T.BufferAttribute(colors, 4))
  g.setIndex(faces)
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const wake = new T.Mesh(g, mat)
  wake.name = '浮沫'
  b.root.add(wake)
  let prev = -1
  b.animate((t, night) => {
    if (Math.abs(t - prev) < 1 / 32) return
    prev = t
    mat.opacity = 0.681 - 0.467 * night
    const root = b.root
    const c = Math.cos(root.rotation.y),
      s = Math.sin(root.rotation.y)
    // 同一座栈桥在东岸沿 X 缩短，甲板也略低。用实放坐标求波高，再换回局部高度。
    const sea = level < 0 && root.position.y > 0 ? -root.position.y / root.scale.y : level
    let k = 0
    for (let j = 0; j < trails.length; j++) {
      const { path, outward } = trails[j]
      const age = (47 + t * (0.437 + 0.043 * Math.sin(j * 3.71)) + j * 0.617) % 1
      const power = Math.sin(pi * age)
      for (let i = 0; i < path.length; i++) {
        const [u, v] = path[i]
        const q = Math.sin(i * 3.11 + 0.642 * j + t * 1.95)
        const f = Math.sin((pi * i) / (path.length - 1))
        const d = 0.058 + 0.221 * age + q * 0.022
        const width = (0.021 + 0.009 * q) * f * power
        const x = u + outward[0] * d,
          z = v + outward[1] * d
        const uWorld = x * root.scale.x,
          vWorld = z * root.scale.z
        const y =
          sea +
          (waveAt(root.position.x + c * uWorld + s * vWorld, root.position.z - s * uWorld + c * vWorld, t) + 0.014) /
            root.scale.y
        coordinates[k++] = x - width * outward[0]
        coordinates[k++] = y
        coordinates[k++] = z - width * outward[1]
        coordinates[k++] = x + width * outward[0]
        coordinates[k++] = y
        coordinates[k++] = z + width * outward[1]
      }
    }
    position.needsUpdate = true
    if (!g.boundingSphere) {
      g.computeBoundingSphere()
      g.boundingSphere!.radius += 0.52
    }
  })
}
