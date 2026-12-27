import * as T from 'three'
import { pigment, type Sculpt, type XYZ } from '../../actors/shape'
import { clamp, TAU } from '../../engine/math'
import { HartSkin, palette as c } from './skin'

export const knot: XYZ = [13.42, 28.76, -7.41]
const center = -9.95
const radiusX = 2.61,
  radiusY = 3.17

/** 牌面不用图片或字体。两行刀刻沿铜牌正面从上往下读，留出提手旁、口和月的笔锋。 */
function initials(b: Sculpt) {
  function stroke(dots: number[], weight = 1) {
    for (let i = 0; i < dots.length - 2; i += 2) {
      const x = dots[i],
        y = dots[i + 1],
        u = dots[i + 2],
        v = dots[i + 3]
      const length = Math.hypot(u - x, v - y)
      const dx = (v - y) / length,
        dy = (x - u) / length
      for (const shade of [true, false]) {
        const k = weight * (shade ? 0.79 : 0.52)
        const z = shade ? -0.478 : -0.498
        const base = b.count
        const dot = (x: number, y: number, d: number) =>
          b.v((8 - x - d * dx) * 0.153, center + (16.43 - y - d * dy) * 0.138, z, shade ? 0x66371f : 0xffdd8b)
        dot(x + 0.21 * dy, y - 0.21 * dx, k)
        dot(x + 0.21 * dy, y - 0.21 * dx, -k)
        dot(u - 0.22 * dy, v + 0.22 * dx, 0.89 * k)
        dot(u - 0.22 * dy, v + 0.22 * dx, -0.89 * k)
        b.face(base, base + 1, base + 2)
        b.face(base + 1, base + 3, base + 2)
      }
    }
  }
  stroke([0.73, 5.83, 6.11, 5.44])
  stroke([3.56, 2, 3.54, 14.01, 2.24, 13.47], 1.22)
  stroke([0.76, 10.81, 5.53, 8.68], 1.04)
  stroke([10.36, 2.11, 8.36, 5.54, 6.27, 7.07], 1.08)
  stroke([10.22, 2.28, 12.77, 5.52, 15.29, 7.09])
  stroke([7.98, 7.31, 13.01, 7.06], 0.92)
  stroke([7.19, 9.33, 7.5, 14.45], 1.12)
  stroke([7.14, 9.47, 13.88, 9.11, 13.47, 14.43], 1.13)
  stroke([7.54, 13.55, 13.49, 13.21])
  stroke([4.3, 17.42, 4.32, 22.17, 4.04, 26.83, 2.69, 29.52], 1.32)
  stroke([4.19, 17.61, 12.84, 17.42, 12.54, 30.03, 10.47, 29.04], 1.18)
  stroke([4.63, 21.21, 12.52, 21.09])
  stroke([4.29, 25.08, 12.38, 24.76])
}

/** 背面的蹄印有两瓣，中间一弯缝隙与额头的月纹呼应。 */
function crescent(b: Sculpt) {
  for (const s of [-1, 1]) {
    b.grid(
      4,
      13,
      (u, t) => {
        const w = Math.sin(Math.PI * t) ** 0.68
        const x = (0.22 + w * (1.17 - 0.37 * t) * u + 0.27 * Math.sin(t * 2.7)) * s
        const y = 1.89 - t * 3.13 - 0.44 * w * (1 - u) + 0.16 * s
        b.v(x, center + y, 0.484 + 0.06 * w * Math.sin(u * Math.PI), u > 0.85 ? c.nugget : 0xffd57a, 0.77 + 0.28 * t)
      },
      false
    )
    b.oval(c.glass, s * 0.61, center - 1.81, 0.499, 0.29, 0.26, 0.12, 8, 4)
  }
}

function medal(b: Sculpt, low: boolean) {
  // 牌边有一道磨亮的倒角。铜绿集中在绳孔和下半圈容易挂水的地方。
  const layers = [
    [0.001, 0.464, 0x975127],
    [0.742, 0.464, 0xc68038],
    [0.803, 0.488, 0x995024],
    [0.849, 0.564, 0xe39c49],
    [0.913, 0.553, 0xffd575],
    [0.974, 0.48, 0xb47027],
    [1, 0.26, 0x975025],
    [1, 0, 0x6f3a24],
  ]
  const color = new T.Color()
  const n = low ? 20 : 32
  for (const side of [-1, 1]) {
    b.grid(
      n,
      layers.length - 1,
      (u, _t, _i, j) => {
        const [r, d, tint] = layers[j]
        const a = TAU * u
        const aging =
          0.47 * Math.sin(5.1 * a + j * 0.61) + 0.31 * Math.sin(a * 7.7 - side * j * 0.47) + 0.39 * Math.cos(a * 2)
        const patina = clamp(aging * 1.23 - 0.13) * (j === 0 || j === 3 || j === 4 ? 0.09 : 0.91)
        color.copy(pigment(tint)).lerp(pigment(0x337f6b), patina)
        const x = radiusX * r * Math.sin(a),
          y = radiusY * r * Math.cos(a)
        b.v(x, center + y, side * d, color, 0.91 + 0.11 * Math.cos(a) + 0.11 * aging)
      },
      true,
      side < 0
    )
    for (let i = 0; i < 9 && !low; i++) {
      const a = 0.27 + i * 2.29
      const r = 0.71 + 0.039 * Math.cos(i)
      b.oval(
        i % 3 === 0 ? 0x528c71 : 0x995024,
        Math.sin(a) * radiusX * r,
        center + Math.cos(a) * radiusY * r,
        side * 0.472,
        0.053 + 0.043 * Math.sin(i),
        0.079 + 0.04 * Math.cos(i),
        0.032,
        5,
        3
      )
    }
  }
  initials(b)
  crescent(b)
}

export function charm(skin: HartSkin, head: T.Bone) {
  skin.part(
    head,
    (b) => {
      const tangent = new T.Vector3(0.13, 0.76, -0.63).normalize()
      const right = new T.Vector3(1, -0.17, 0).normalize()
      const front = new T.Vector3().crossVectors(tangent, right).normalize()
      const anchor = new T.Vector3(12.203, 28.72, -7.38)
      const p = new T.Vector3()
      for (let i = 0; i < 3; i++) {
        const loop: XYZ[] = []
        for (let j = 0; j <= 18; j++) {
          const a = (TAU * j) / 18,
            r = 1.18 + 0.063 * Math.sin(3 * a)
          p.copy(anchor)
            .addScaledVector(tangent, 0.486 * (i - 1))
            .addScaledVector(right, Math.cos(a) * r)
            .addScaledVector(front, Math.sin(a) * r)
          loop.push([p.x, p.y, p.z])
        }
        b.line(i === 1 ? 0x24b8a5 : c.jadeDark, 0.305, loop, 5)
      }
      b.oval(c.jade, knot[0], knot[1], knot[2], 0.673, 0.82, 0.71, 9, 5)
      b.oval(c.nugget, 13.78, 28.66, -7.62, 0.36, 0.41, 0.42, 8, 5)
    },
    0.11
  )
  const hook = skin.bone(head, '拾月 · 青绳铜牌', ...knot)
  skin.part(
    hook,
    (b) => {
      for (const k of [-1, 1]) {
        b.stroke(
          k === 1 ? 0x15c1b2 : 0x14736e,
          [
            [0, 0.013, 0, 0.261],
            [0.34 * k, -1.47, 0.077, 0.245],
            [0.54 * k, -3.32, 0.014, 0.241],
            [0.41 * k, -5.61, 0.011, 0.26],
            [0, -6.14, 0, 0.209],
          ],
          [1, 0, 0],
          7,
          2
        )
      }
      b.oval(c.nugget, 0, -1.17, 0, 0.537, 0.58, 0.52, 8, 5)
      b.oval(c.jade, 0, -5.09, 0, 0.74, 0.72, 0.68, 9, 6)
      b.oval(c.nugget, 0, -5.38, 0, 0.768, 0.134, 0.72, 9, 5)
      b.oval(c.jadeDark, 0, -5.94, 0, 0.46, 0.54, 0.43, 8, 5)
    },
    0.149
  )
  skin.part(hook, (b) => {
    const ring: XYZ[] = []
    for (let i = 0; i <= 14; i++) {
      const a = (TAU * i) / 14
      ring.push([0, -6.56 + 0.86 * Math.cos(a), 0.56 * Math.sin(a)])
    }
    b.line(c.nugget, 0.18, ring, 6)
    medal(b, skin.low)
  })
  return hook
}
