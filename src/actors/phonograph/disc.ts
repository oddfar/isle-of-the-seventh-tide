import * as T from 'three'
import { Sculpt, joint, smooth, tau, type XYZ } from '../shape'
import { alloy as c, button, gleam, ring, turn, type Finish } from './workshop'

export const center = new T.Vector3(-2.3, 28.2, 1.7)
export const radius = 24.4
const labels = [0x187577, 0xaf3528, 0x324671, 0x8e475f, 0x276a49, 0x785134, 0x683c7c, 0x1e4b66, 0x9a2929]

/** 沟槽是单列的径向亮度纹，分段处留一线静音带。小尺寸显示依赖多级过滤，避免转动时闪烁。 */
function grooves(parent: T.Group) {
  const size = 1024,
    pixels = new Uint8Array(size * 4)
  for (let i = 0; i < size; i++) {
    const t = i / (size - 1)
    const cut = Math.cos((t * 102 + Math.sin(25 * t) * 0.44) * tau)
    const gap = [0.071, 0.198, 0.39, 0.61, 0.858, 0.976].some((v) => Math.abs(t - v) < 0.0044)
    const shine = gap ? 0.41 : 0.62 + 0.21 * cut + 0.052 * Math.cos(t * 212) + 0.09 * Math.sin(t * 46)
    const shade = Math.round(shine * 251)
    pixels.set([shade, shade, shade, 255], i * 4)
  }
  const lines = new T.DataTexture(pixels, 1, size)
  lines.name = '黑胶音轨与留白槽'
  lines.generateMipmaps = true
  lines.magFilter = T.LinearFilter
  lines.minFilter = T.LinearMipmapLinearFilter
  lines.needsUpdate = true
  const b = new Sculpt(),
    uv: number[] = []
  const color = new T.Color(),
    hi = new T.Color(0x56748c),
    base = new T.Color(0x171728)
  // 反射扇面留在光源方向，盘芯、印花、压印与外沿随转盘转动。
  b.grid(
    128,
    4,
    (s, t) => {
      const a = s * tau,
        r = 7.95 + t * (radius - 8.05)
      const shade = Math.cos(a * 2 + 1.93)
      const wedge = Math.max(0, shade) ** 11
      const echo = Math.max(0, Math.sin(a * 2 - 0.25)) ** 23
      const w = 0.08 + 0.64 * wedge + 0.22 * echo + 0.053 * Math.cos(a * 5 - 0.37) + 0.016 * Math.sin(a * 81)
      color.copy(base).lerp(hi, w)
      b.v(r * Math.sin(a), 0, r * Math.cos(a), color, 0.91 + 0.11 * t)
      uv.push(0.5, t)
    },
    true,
    true
  )
  const material = new T.MeshPhongMaterial({ map: lines, vertexColors: true, specular: 0x151b27, shininess: 47 })
  const mesh = b.finish(parent, '环形密纹与唱盘反光', material)
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
}

function koi(b: Sculpt, rotation: number) {
  const local = (u: number, v: number, h = 0.202): XYZ => {
    const a = rotation + 1.76 * (u - 0.5),
      r = 4.26 + v + 0.31 * Math.sin(u * 6.28 + 0.5)
    return [r * Math.sin(a), h, r * Math.cos(a)]
  }
  b.grid(
    18,
    6,
    (s, t) => {
      const w =
        (0.14 + 1.27 * Math.sin(s * Math.PI) ** 0.62) * (0.57 + 0.57 * s) * (1 - 0.91 * Math.max(0, 1 - (1 - s) * 14))
      b.v(...local(s, (t * 2 - 1) * w, 0.205 + 0.12 * Math.sin(t * Math.PI)), c.pale, 0.68 + 0.35 * t)
    },
    false,
    true
  )
  for (const sign of [-1, 1]) {
    b.grid(
      5,
      3,
      (u, v) => {
        const h = sign * ((v - 0.11) * 1.17 * u + 0.135 + 0.52 * u * u)
        b.v(...local(-0.24 * u + 0.086 * u * v, h, 0.235), c.gold, 0.94 - v * 0.28)
      },
      false,
      sign < 0
    )
    b.line(
      c.copper,
      0.061,
      [local(0.52, 0.01, 0.34), local(0.52, sign * 0.71, 0.33), local(0.42, sign * 1.12, 0.286)],
      4,
      2
    )
  }
  b.oval(c.dark, ...local(0.812, 0.31, 0.352), 0.19, 0.041, 0.19, 9, 4)
  b.line(
    c.bronze,
    0.061,
    [local(0.68, -0.93, 0.268), local(0.62, -0.52, 0.332), local(0.61, 0, 0.352), local(0.64, 0.77, 0.319)],
    5,
    2
  )
}

export function records(parent: T.Group, paint: Finish, b: Sculpt) {
  const tray = joint(parent, '留声座与上弦转盘', ...center.toArray())
  const start = b.count
  turn(
    b,
    c.black,
    [0, 0, 0],
    [
      [-2.72, 25.9],
      [-2.23, 26.15],
      [-1.95, 26.15],
      [-1.51, 25.71],
      [-1.36, 0],
    ],
    'y',
    84
  )
  ring(b, c.gold, [0, -2.14, 0], 26.09, 0.22, 'y', 88)
  turn(
    b,
    c.gold,
    [0, 0, 0],
    [
      [-1.51, 25.58],
      [-1.19, 25.64],
      [-0.81, 25.57],
      [-0.62, 25.2],
      [-0.62, 0],
    ],
    'y',
    88
  )
  button(b, c.dark, [0, -0.61, 0], 25.07, 0.25, 'y', 88)
  b.transform(start, (p) => p.add(center))
  const platter = joint(tray, '齿纹托盘')
  const teeth = new Sculpt()
  teeth.grid(256, 1, (s, t, i) => {
    const a = s * tau,
      r = 25.724 + Math.sin((i * Math.PI) / 2) * 0.048
    teeth.v(r * Math.sin(a), -1.42 + 0.52 * t, r * Math.cos(a), i % 4 < 2 ? c.pale : c.bronze)
  })
  turn(
    teeth,
    c.gold,
    [0, 0, 0],
    [
      [-0.45, 0.81],
      [-0.18, 0.92],
      [0.13, 0.77],
      [0.36, 0.63],
      [1.29, 0.62],
      [1.61, 0.39],
      [1.67, 0],
    ]
  )
  teeth.finish(platter, '主轴与齿圈', paint.metal)

  const moving = joint(tray, '换片升降')
  grooves(moving)
  const record = joint(moving, '铜鱼黑胶唱片')
  const top = new Sculpt()
  turn(
    top,
    0x131221,
    [0, 0, 0],
    [
      [-0.12, 0.96],
      [-0.36, 0.96],
      [-0.36, 24.27],
      [-0.24, radius],
      [-0.08, radius],
      [0, radius - 0.08],
    ],
    'y',
    96
  )
  ring(top, 0x313247, [0, -0.036, 0], 24.27, 0.086, 'y', 96, 5)
  ring(top, c.bronze, [0, 0.044, 0], 8.31, 0.102, 'y', 72)
  const first = top.count
  turn(
    top,
    0xffffff,
    [0, 0, 0],
    [
      [-0.12, 8.13],
      [0.102, 8.12],
      [0.16, 8.08],
      [0.16, 0.96],
      [-0.12, 0.96],
    ],
    'y',
    68
  )
  const last = top.count
  for (const r of [7.23, 7.71]) ring(top, c.pale, [0, 0.182, 0], r, 0.065, 'y', 68, 5)
  for (const a of [-0.31, Math.PI - 0.31]) koi(top, a)
  for (const sign of [-1, 1]) {
    gleam(top, c.edge, [sign * 5.87, 0.2, sign * 1.78], 0.82, 'y')
    for (let i = 0; i < 3; i++)
      top.oval(c.pale, sign * (5.72 - 0.65 * i), 0.204, sign * (2.92 + 0.83 * i), 0.126, 0.041, 0.126, 6, 3)
  }
  ring(top, c.gold, [0, 0.184, 0], 1.53, 0.1, 'y', 36)
  const markers: number[] = []
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.166 + 0.08,
      x = Math.sin(a) * 9.11,
      z = Math.cos(a) * 9.11
    markers.push(top.count)
    top.oval(c.gold, x, 0.07, z, 0.23, 0.056, 0.23, 7, 3)
  }
  markers.push(top.count)
  const mesh = top.finish(record, '铜鱼纹章、音序珠与压片边缘', paint.enamel)
  const colors = mesh.geometry.getAttribute('color')
  let number = -1
  const dye = new T.Color()
  function changeTrack(index: number) {
    if (index === number) return
    number = index
    dye.setHex(labels[index])
    for (let j = first; j < last; j++) colors.setXYZ(j, dye.r, dye.g, dye.b)
    for (let i = 0; i < 9; i++) {
      dye.setHex(i === index ? c.edge : i < index ? c.gold : 0x3c4653)
      for (let j = markers[i]; j < markers[i + 1]; j++) colors.setXYZ(j, dye.r, dye.g, dye.b)
    }
    colors.needsUpdate = true
  }
  return (angle: number, change: number, track: number) => {
    const k = change
    // 唱片完全脱离主轴后再向听者倾斜，归位时同样先对准中心孔。
    const tilt = smooth((k - 0.18) / 0.82)
    moving.position.set(0.9 * tilt, 12.25 * k, 2.38 * tilt)
    moving.rotation.set(0.147 * tilt, 0, -0.037 * tilt)
    record.rotation.y = platter.rotation.y = -angle
    changeTrack(track)
    return moving.position
  }
}
