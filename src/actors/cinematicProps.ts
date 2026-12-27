import { Group, Matrix4, Mesh, Vector3 } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, joint, mix, smooth, tau, type XYZ } from './shape'
import { grilledFish } from './props'

/** 角色手里的鱼有两套咬痕状态。缺口和鱼肉仅在靠近嘴唇后出现。 */
export function carriedFish(parent: Group) {
  const prop = joint(parent, '手中烤鱼')
  const b = new Sculpt()
  grilledFish(b)
  b.transform(0, (p) => {
    p.y -= 3.66
    p.z -= 0.36
  })
  const main = b.finish(prop, '焦脆鱼皮', cloth)
  const { live, rest, positions } = clothBuffer(main, 3)
  const flesh = new Sculpt()
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.94
    flesh.oval(
      i % 2 ? 0xf9d9a5 : 0xffe6bc,
      x,
      1.08 + Math.sin(i * 2.7) * 0.23,
      1.54 + 0.19 * x * x,
      0.77,
      0.94,
      0.76,
      8,
      5,
      -0.4 + x * 0.09
    )
  }
  const flakes = flesh.finish(prop, '露出的白肉')
  flakes.visible = prop.visible = false
  return {
    prop,
    bite: (eaten: boolean) => {
      if (eaten === flakes.visible) return
      flakes.visible = eaten
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2]
        const f = eaten ? smooth((z - 0.31) / 2.11) * smooth((3.42 - Math.abs(x)) / 1.51) : 0
        live[i + 1] = mix(y, y * 0.41 - 0.67, f)
        live[i + 2] = mix(z, z * 0.23 + 0.48 + 0.12 * x * x, f)
      }
      positions.needsUpdate = true
      main.geometry.computeVertexNormals()
    },
  }
}

export function woodRadius(x: number, a: number) {
  const f = Math.sin(5 * a + 0.016 * x) + 0.66 * Math.sin(9 * a - 0.026 * x + 1.13)
  return 13.93 + 0.37 * f + 0.46 * Math.cos(x * 0.071 + 1.29)
}

/** 将贴着圆木的薄布推回树皮外，和原木建模共用不规则表面函数。 */
export function drapeAroundLog(mesh: Mesh) {
  const intoLog = new Matrix4(),
    back = new Matrix4(),
    p = new Vector3()
  const array = mesh.geometry.getAttribute('position').array
  return (log: Group) => {
    mesh.updateWorldMatrix(true, false)
    log.updateWorldMatrix(true, false)
    intoLog.copy(log.matrixWorld).invert().multiply(mesh.matrixWorld)
    back.copy(intoLog).invert()
    for (let i = 0; i < array.length; i += 3) {
      p.fromArray(array, i).applyMatrix4(intoLog)
      const length = p.y * p.y + p.z * p.z
      if (length > 17 ** 2 || length < 0.001) continue
      const extra = (woodRadius(p.x, Math.atan2(p.z, p.y)) + 0.51) / Math.sqrt(length)
      if (extra <= 1) continue
      p.y *= extra
      p.z *= extra
      p.applyMatrix4(back)
      p.toArray(array, i)
    }
  }
}

/** 漂木的轴向是 X，中央七十厘米留给手臂。树皮分层与端面年轮全部为实际曲面。 */
export function driftwood(parent: Group) {
  const root = joint(parent, '救命浮木')
  const b = new Sculpt()
  const grain = (x: number, a: number, r = 0): XYZ => {
    const end = smooth((Math.abs(x) - 65) / 35)
    const radius = woodRadius(x, a) + r
    return [
      x + end * (0.91 * Math.sin(4 * a + 1.1) + 0.57 * Math.cos(7 * a - x * 0.079)),
      Math.cos(a) * radius + end * 0.36,
      Math.sin(a) * radius + end * 1.14 * Math.sin(x * 0.024),
    ]
  }
  b.grid(28, 16, (u, t) => {
    const a = u * tau,
      x = t * 200 - 100
    const light = 0.84 + 0.18 * Math.cos(8 * a + x * 0.033) + 0.073 * Math.sin(4 * a + x * 0.31)
    b.v(...grain(x, a), 0x935936, light)
  })
  // 斑驳的湿木皮，长条轮廓沿轴向错开。接近断面处有浅色磨痕。
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * tau + 0.13 * Math.cos(i * 2.4)
    const mid = Math.sin(i * 12.13) * 69.34
    const size = 19.14 + 17.71 * (1 + Math.cos(i * 4.62))
    const color = [0xc58955, 0x68402c, 0x744429, 0xad6d43, 0xe3ad70][i % 5]
    b.grid(
      3,
      8,
      (u, v) => {
        const x = clamp(mid + size * (2 * v - 1), -99.45, 99.45)
        const width = (0.021 + 0.042 * (i % 3)) * Math.sin(v * Math.PI)
        const angle = a + 0.036 * Math.cos(x * 0.084 + i) + (u - 0.5) * width
        b.v(...grain(x, angle, 0.132 + 0.11 * Math.sin(u * Math.PI)), color, 0.82 + 0.23 * Math.cos(v * 3 + i))
      },
      false
    )
  }
  for (const side of [-1, 1]) {
    const x = 100 * side
    b.grid(
      28,
      9,
      (s, t) => {
        const p = grain(x, s * tau)
        const q = 1 - t
        const color = t < 0.09 ? 0x704128 : t < 0.21 ? 0xc79059 : 0xd9a66a
        b.v(
          x + (p[0] - x) * q + 0.09 * side,
          p[1] * q + 0.41 * t,
          p[2] * q + side * t,
          color,
          0.85 + 0.097 * Math.sin(5 * s + iNoise(t))
        )
      },
      true,
      side < 0
    )
    for (const radius of [3.21, 6.41, 9.21, 11.31]) {
      const points: XYZ[] = []
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * tau,
          p = grain(x, a),
          q = radius / 14
        points.push([x + (p[0] - x) * q + side * 0.21, p[1] * q + 0.41 * (1 - q), p[2] * q + side * (1 - q)])
      }
      b.line(0x9d603d, 0.14, points, 5)
    }
    b.stroke(
      0x593321,
      [
        [x + side * 0.17, 1.41, 0.7, 0.08, 0.08],
        [x + side * 0.23, 5.19, 1.39, 0.18, 0.11],
        [x + side * 0.48, 8.42, 3.98, 0.26, 0.12],
        [x + side * 0.49, 12.41, 4.52, 0.38, 0.16],
      ],
      [0, 0, 1],
      6
    )
    // 远离身体的绳圈和折枝让静止镜头下也能辨认木头的滚动方向。
    if (side < 0) {
      for (let i = 0; i < 4; i++) {
        const center = -72 + i * 1.46,
          points: XYZ[] = []
        for (let k = 0; k <= 24; k++) {
          const a = (k * tau) / 24
          points.push(grain(center + Math.cos(a + 0.4) * 1.31, a, 0.69))
        }
        b.line(i % 2 ? 0xd4ac6c : 0xb5824f, 0.78, points, 6)
      }
      b.stroke(
        0xb38251,
        [
          [-72, 14.4, -2.61, 0.91],
          [-75.2, 12.87, -7.2, 0.83],
          [-73.76, 8.54, -13.89, 0.77],
          [-74.23, 2.4, -16.43, 0.67],
          [-76, -0.77, -16.83, 0.21],
        ],
        [1, 0, 0],
        7
      )
    } else {
      b.stroke(
        0x8e5732,
        [
          [67.61, 8.72, -2.46, 5.51, 4.41],
          [70.37, 13.27, -4.78, 4.32, 3.96],
          [73.1, 17.19, -6.32, 3.02, 2.61],
          [74.63, 19.37, -7.15, 2.42, 2.44],
        ],
        [1, 0, 0],
        9
      )
      b.oval(0xd6a368, 74.62, 19.42, -7.21, 2.54, 0.56, 2.51, 10, 5, -0.46)
    }
  }
  b.finish(root, '湿木、断面与缠绳', cloth)
  root.visible = false
  return root
}

function iNoise(t: number) {
  return 7.31 * Math.sin(t * 5.7)
}

/** 故意保留未点燃的棉芯。这里没有火焰和点光源。 */
export function candle(socket: Group) {
  const prop = joint(socket, '未点燃的蜡烛')
  prop.scale.setScalar(0.01)
  prop.rotation.x = -Math.PI * 0.5
  const b = new Sculpt()
  b.loft(
    0xffedc4,
    [
      [-5.11, 0.02, 0.02],
      [-5.02, 1.61, 1.61],
      [-4.71, 1.88, 1.88],
      [16.89, 1.77, 1.77],
      [18.31, 1.79, 1.79],
      [18.88, 1.51, 1.5],
      [18.16, 0.71, 0.71],
      [18.13, 0.01, 0.01],
    ],
    14,
    1,
    (a, t, p) => {
      p.y += 0.46 * Math.cos(a * 4 + 0.61) * smooth((t - 0.52) / 0.19)
      return 0.81 + 0.22 * t
    }
  )
  b.loft(
    0x9c3540,
    [
      [3.41, 1.91, 1.91],
      [4.32, 1.95, 1.95],
      [5.16, 1.91, 1.91],
    ],
    12
  )
  b.loft(
    0xe4aa56,
    [
      [4.16, 1.97, 1.97],
      [4.41, 1.97, 1.97],
    ],
    12
  )
  b.stroke(
    0x382935,
    [
      [0, 18, 0, 0.24, 0.21],
      [0.14, 19.65, 0.21, 0.19, 0.16],
      [0.52, 20.87, 0.46, 0.12, 0.1],
    ],
    [1, 0, 0],
    7
  )
  for (const a of [-1.34, 0.86, 2.1, 3.8]) {
    const x = Math.sin(a),
      z = Math.cos(a),
      end = 14.16 + 1.67 * Math.sin(3.21 * a)
    b.stroke(
      0xfff2d1,
      [
        [x * 1.41, 18.64, z * 1.41, 0.4, 0.41],
        [x * 1.79, 17.92, z * 1.79, 0.44, 0.47],
        [x * 1.77, end + 0.33, z * 1.77, 0.27, 0.25],
        [x * 1.77, end, z * 1.77, 0.02, 0.02],
      ],
      [1, 0, 0],
      6
    )
  }
  b.finish(prop, '蜡油与棉芯')
  prop.visible = false
  return prop
}
