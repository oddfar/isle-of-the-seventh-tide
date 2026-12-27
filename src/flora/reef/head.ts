import * as T from 'three'
import { pigment, type Strand } from '../../actors/shape'
import { mix, smooth, TAU } from '../../engine/math'
import { mark, type Link, type ReefRig } from './skin'

const ink = 0x14182b,
  pearl = 0xfffaeb
const jawWeight = (z: number, h: number) => smooth(-40.73, -48.12, z) * smooth(0.21, -0.21, h)
const lightAt = (a: number, h: number) => (h > 0 ? 0.94 + 0.061 * h : 1) * (0.918 + 0.071 * Math.sin(2 * a + 0.37))

/** 同一条连续围线从吻部收至尾柄。下颌的活动范围逐渐过渡到鳃盖之前。 */
function body(r: ReefRig, jaw: number) {
  const b = r.body,
    a = r.anatomy
  const caudal = r.form.tail[0]
  b.grid(
    r.low ? 26 : 48,
    r.low ? 48 : 88,
    (u, t) => {
      const z = mix(a.start, a.end, 0.14 * t + 0.43 * (1 - Math.cos(t * Math.PI)))
      const angle = u * TAU,
        h = Math.cos(angle)
      const p = a.point(z, angle)
      const light = lightAt(angle, h) * (1 - 0.18 * smooth(caudal, a.end, z))
      const i = b.v(p.x, p.y, z, a.pigment(z, h), light)
      const hinge = jawWeight(z, h)
      const bind: Link = hinge > 0.001 ? [r.head, jaw, hinge] : r.along(z)
      b.skin(i, bind, mark.body, h)
    },
    true,
    true
  )
}

/** 眼窝、金虹膜和玻璃体各自贴着头骨曲面生成，保留正面看鱼时眼睛的侧向突度。 */
function eye(r: ReefRig, s: number) {
  const b = r.body,
    a = r.anatomy,
    f = r.form
  const [z, y, size] = f.eye
  const [deep, light] = f.iris
  const tint = new T.Color()
  const n = r.low ? 22 : 42
  const angle = (q: number) => TAU * q
  const xAt = (z: number, y: number, d: number) => a.side(z, y, s, d * size)
  const orbit = r.bone(r.head, s > 0 ? '右眼' : '左眼', xAt(z, y, 0.191), y, z)
  const socket = r.bones[orbit],
    origin = socket.position.clone()
  r.actions.push((frame) => {
    const action = 0.5 + 0.5 * Math.sin(frame.time * 0.97 + f.code * 1.63)
    const target = smooth(0.691, 0.988, action)
    const search = 0.47 * Math.sin(frame.time * 2.39 + 0.813 * s) + 0.53 * Math.cos(frame.time * 0.61)
    const upward = f.kind === 'coral' ? 1.16 : 0.61
    socket.position.copy(origin)
    socket.position.y += size * (0.143 * upward * target + 0.023 * search - 0.024)
    socket.position.z += size * (0.059 * search - 0.039 * target + 0.037 * frame.effort * Math.sin(frame.phase))
    const dilation = 1 + 0.088 * frame.night - 0.039 * frame.effort
    socket.scale.set(1, dilation, dilation)
  })
  const rings = [
    [1.209, -0.083],
    [1.121, 0.057],
    [1.012, 0.133],
    [0.969, 0.161],
    [0.877, 0.187],
    [0.813, 0.218],
    [0.677, 0.284],
    [0.61, 0.317],
    [0.568, 0.327],
    [0.519, 0.341],
    [0.261, 0.394],
    [0.036, 0.417],
  ]
  b.grid(
    n,
    rings.length - 1,
    (u, _v, _i, j) => {
      const h = Math.sin(angle(u)),
        v = Math.cos(angle(u))
      const [radius, d] = rings[j]
      const ey = y + radius * h * size * 0.981
      const ez = z + radius * v * size
      const x = xAt(ez, ey, d)
      const glaze = smooth(-0.21, -0.94, h)
      if (j < 2) tint.copy(a.pigment(ez, (ey - a.at(ez, 1)) / a.at(ez, 3))).multiplyScalar(j === 1 ? 0.7 : 0.94)
      else if (j <= 3) tint.copy(pigment(ink))
      else if (j === 4) tint.copy(pigment(light)).lerp(pigment(pearl), 0.16 + 0.37 * glaze)
      else if (j < 8) tint.copy(pigment(deep)).lerp(pigment(light), 0.31 + 0.62 * glaze)
      else if (j === 8) tint.copy(pigment(ink)).lerp(pigment(deep), 0.16)
      else tint.copy(pigment(0x090d20)).lerp(pigment(0x294068), smooth(0.14, 0.81, h) * 0.47)
      const stria = j > 4 && j < 8 ? 0.81 + 0.19 * Math.cos(angle(u) * 13) : 1
      const i = b.v(x, ey, ez, tint, stria)
      b.skin(
        i,
        [r.head, orbit, smooth(4, 8, j)],
        j >= 8 ? mark.glass : mark.iris,
        0,
        f.kind === 'moon' && j >= 4 && j < 8 ? 0.39 : 0
      )
    },
    true,
    s > 0
  )
  const center = b.v(xAt(z, y, 0.418), y, z, 0x0b1026, 0.936)
  b.skin(center, orbit, mark.glass)
  for (let i = 0; i < n; i++) b.face(center, center - n + i, center - n + ((i + 1) % n), s > 0)
  const fleck = (dz: number, dy: number, w: number, h: number, level: number) => {
    const first = b.count
    const n = r.low ? 9 : 17
    for (let i = -1; i < n; i++) {
      const radius = i < 0 ? 0 : 1,
        u = (TAU * i) / n
      const x = dz + w * radius * Math.cos(u),
        v = dy + h * radius * Math.sin(u)
      const ey = y + v * size,
        ez = z + x * size
      const d = 0.438 - 0.26 * (x * x + v * v)
      b.v(xAt(ez, ey, d), ey, ez, pearl, level)
    }
    for (let i = 0; i < n; i++) b.face(first, first + 1 + i, first + 1 + ((i + 1) % n), s > 0)
    b.bindFrom(first, orbit, mark.glint)
  }
  fleck(-0.214, 0.274, 0.125, 0.133, 1.31)
  fleck(0.274, -0.11, 0.059, 0.063, 0.87)
  if (!r.low) {
    const first = b.count
    const striations: Strand[] = []
    for (let i = 0; i < 9; i++) {
      const u = -0.34 + i * 0.114,
        t = Math.sqrt(1 - u * u)
      const ez = z + size * u * 0.751,
        ey = y - size * 0.706 * t
      striations.push([xAt(ez, ey, 0.302), ey, ez, size * (0.023 + 0.019 * Math.sin(i * 0.427))])
    }
    b.stroke(light, striations, [0, 1, 0], 4, 1)
    b.bindFrom(first, [r.head, orbit, 0.52], mark.metal, 0.16)
  }
  const port = z - (z + 49.21) * 0.661
  const height = a.at(port, 1) + 0.42 * a.at(port, 3)
  const first = b.count
  b.oval(deep, a.side(port, height, s, 0.037), height, port, 0.18, 0.269, 0.41, 7, 5, 0.31 * s)
  b.oval(ink, a.side(port, height, s, 0.167), height + 0.041, port - 0.036, 0.13, 0.183, 0.263, 7, 4, 0.27 * s)
  b.bindFrom(first, r.head)
}

/** 鳃裂内的暗红色薄层固定于鱼体。外面的鳃盖以靠近眼后的前缘为轴开合。 */
function operculum(r: ReefRig, s: number) {
  const b = r.body,
    f = r.form,
    a = r.anatomy
  const [left, right] = f.cheek
  const gill = r.bone(r.head, s > 0 ? '右鳃盖' : '左鳃盖', a.side(left, 0.31, s), 0.31, left)
  const n = r.low ? 12 : 24
  const shade = new T.Color(),
    tip = f.kind === 'moon' || f.kind === 'mist' ? 0xb6ffff : f.kind === 'coral' ? 0xffdda3 : 0xffdf7c
  const degrees = (q: number) => s * (0.634 + 1.972 * q)
  const edge = (t: number) => mix(left, right, 0.327 + 0.67 * Math.sin(t * Math.PI) ** 0.82)
  const spread = (t: number) => Math.sin(Math.PI * t) ** 0.73
  const freedom = (t: number) => smooth(0.028, 0.37, t) * smooth(0.967, 0.662, t)
  b.grid(
    4,
    n,
    (u, t) => {
      const angle = degrees(t)
      const z = edge(t) + (-1.21 + u * 1.72) * spread(t)
      const p = a.point(z, angle, 0.157 * spread(t) - 0.043)
      const i = b.v(p.x, p.y, p.z, u > 0.61 ? 0x321f33 : 0x912e30, 0.73 + 0.14 * Math.cos(t * 28))
      b.skin(i, r.along(z), mark.plain)
    },
    false,
    s > 0
  )
  b.grid(
    r.low ? 6 : 12,
    n,
    (u, t) => {
      const angle = degrees(t),
        h = Math.cos(angle)
      const z = mix(left + 0.27 + 1.36 * Math.cos(4.3 * t), edge(t), u)
      const d = -0.171 + 0.861 * Math.sin(u * 1.387) * spread(t)
      const p = a.point(z, angle, d)
      const bright = smooth(0.42, 0.93, u) * (0.33 + 0.56 * Math.sin(Math.PI * t))
      shade.copy(a.pigment(z, h)).lerp(pigment(f.fins[0]), bright * 0.45)
      shade.lerp(pigment(tip), smooth(0.917, 1, u) * 0.73)
      const i = b.v(p.x, p.y, p.z, shade, lightAt(angle, h) * (0.982 + 0.062 * u))
      b.skin(i, [r.head, gill, smooth(0.0, 0.83, u) * freedom(t)], mark.gill, h, smooth(0.29, 0.83, u))
    },
    false,
    s < 0
  )
  b.grid(
    2,
    n,
    (u, t) => {
      const angle = degrees(t)
      const z = edge(t) + (u * 0.31 - 0.12) * spread(t)
      const p = a.point(z, angle, -0.121 + 0.849 * spread(t))
      const i = b.v(p.x, p.y, p.z, u > 0.51 ? f.body[0] : tip)
      b.skin(i, [r.head, gill, freedom(t)], mark.metal, 0, f.kind === 'moon' ? 0.23 : 0)
    },
    false,
    s < 0
  )
  if (!r.low) {
    for (let j = 0; j < 4; j++) {
      const t = 0.309 + j * 0.119,
        a0 = degrees(t),
        z = edge(t) - 1.22 - 0.63 * Math.sin(t * 5.91)
      const p = a.point(z, a0, -0.091 + 0.842 * spread(t))
      const first = b.count
      b.oval(j % 2 ? tip : f.fins[2], p.x, p.y, p.z, 0.197, 0.297 - 0.025 * j, 0.251 - 0.023 * j, 8, 4)
      b.bindFrom(first, [r.head, gill, freedom(t)], mark.metal, f.kind === 'moon' ? 0.49 : 0.047)
    }
  }
  r.actions.push((frame) => {
    const open = frame.vent * (0.91 + 0.26 * frame.effort)
    r.bones[gill].rotation.set(0.009 * open, s * (0.011 + 0.096 * open), s * 0.013 * open, 'YXZ')
  })
}

function whiskers(r: ReefRig, jaw: number, s: number) {
  const f = r.form,
    b = r.body
  const [y, w] = f.nose
  const veil = f.kind === 'veil'
  const color = veil ? 0xffead9 : 0xefad4a
  const root = r.bone(jaw, s > 0 ? '右口须' : '左口须', w * 0.93 * s, y - 0.39, -48.64)
  for (let i = 0; i < 2; i++) {
    const first = b.count
    const size = i === 0 ? 1 : 0.61
    const end = veil ? 0.77 : 1
    const x = (k: number) => s * (k * end + 0.66)
    b.stroke(
      color,
      [
        [s * w * 0.84, y - 0.13, -48.74, 0.201 * size],
        [x(5.42), y - 0.71, -48.63, 0.213 * size],
        [x(8.7), y - 1.74 - i * 0.81, -46.41, 0.173 * size],
        [x(10.61), y - 2.41 - i * 1.66, -42.73, 0.133 * size],
        [x(i === 0 ? 12.86 : 10.91), y - 3.74 - i * 2.39, i === 0 ? -36.54 : -40.61, 0.029],
      ],
      [0, 1, 0],
      r.low ? 4 : 6,
      r.low ? 1 : 3
    )
    b.bindFrom(first, root, mark.metal)
  }
  r.actions.push((frame) => {
    const flutter = 0.12 * Math.sin(frame.fan + 0.72 * s)
    r.bones[root].rotation.set(flutter * 0.37, s * (0.069 + 0.041 * Math.cos(frame.phase)), s * flutter, 'YXZ')
  })
}

/** 上唇保持鱼线挂点，下颌铰链带动唇肉和口腔内壁。 */
function lips(r: ReefRig, jaw: number) {
  const b = r.body,
    f = r.form
  const [y, w] = f.nose
  const a = r.anatomy
  const upper = f.kind === 'veil' ? 0xffa790 : f.kind === 'chime' ? 0xdd9561 : f.body[1]
  const lower = f.kind === 'coral' ? 0xfd8c63 : f.kind === 'moon' ? 0x928ad1 : 0xefaf7a
  const rings = [
    [a.start, 0.923, 0.829],
    [-49.68, 0.971, 0.676],
    [-49.91, 0.944, 0.501],
    [-50, 0.91, 0.316],
    [-49.97, 0.849, 0.182],
    [-49.69, 0.783, 0.109],
    [-49.47, 0.471, 0.073],
    [-49.41, 0.016, 0.027],
  ]
  const color = new T.Color(),
    n = r.low ? 26 : 48
  b.grid(
    n,
    rings.length - 1,
    (u, _v, _i, j) => {
      const angle = u * TAU,
        h = Math.cos(angle),
        q = Math.sin(angle)
      const [z0, spread, height] = rings[j]
      const x = q * w * spread,
        z = z0 + 0.276 * q * q * smooth(0, 3, j)
      const v = y + height * h - 0.073 * q * q * smooth(0, 3, j)
      const tint = h > 0 ? upper : lower
      color.copy(a.pigment(a.start, h)).lerp(pigment(tint), smooth(0, 3, j))
      if (j >= 4) color.lerp(pigment(0x441d29), j === 4 ? 0.71 : 1)
      const i = b.v(x, v, z, color, j < 4 ? lightAt(angle, h) : 0.93)
      const k = mix(jawWeight(a.start, h), 0.5, smooth(5, 7, j))
      b.skin(i, [r.head, jaw, k])
    },
    true
  )
  const center = b.v(0, y, -49.409, 0x301c27)
  b.skin(center, [r.head, jaw, 0.5])
  for (let i = 0; i < n; i++) b.face(center, center - n + i, center - n + ((i + 1) % n))
  for (const s of [-1, 1]) {
    b.grid(
      3,
      14,
      (u, t) => {
        const z = a.start - 0.067 + 4.896 * t
        const width = 0.153 * smooth(1, 0.681, t)
        const d = -0.19 * Math.sin(Math.PI * t) + 0.112 * t
        const v = a.at(z, 1) + d + width * (2 * u - 1)
        const x = a.side(z, v, s, 0.047)
        const i = b.v(x, v, z, u > 0.91 ? 0x834445 : 0x2d2332)
        b.skin(i, [r.head, jaw, jawWeight(z, (v - a.at(z, 1)) / a.at(z, 3))])
      },
      false,
      s > 0
    )
    if (f.kind === 'chime' || f.kind === 'veil') whiskers(r, jaw, s)
  }
  r.attach(r.head, r.mouth, 0, y + 0.316, -50)
  r.actions.push((frame) => {
    const inhale = frame.vent
    const pulse = 0.5 + 0.5 * Math.cos(frame.phase * 2)
    r.bones[jaw].rotation.x = -0.013 - 0.07 * inhale - 0.083 * frame.effort * pulse
  })
}

export function buildBody(r: ReefRig) {
  const jaw = r.bone(r.head, '下颌', 0, r.form.nose[0] + 0.31, -40.73)
  body(r, jaw)
  for (const s of [-1, 1]) {
    eye(r, s)
    operculum(r, s)
  }
  lips(r, jaw)
}
