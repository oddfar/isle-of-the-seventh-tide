import * as T from 'three'
import { pigment, type Strand } from '../../actors/shape'
import { clamp, mix, smooth, TAU } from '../../engine/math'
import { mark, type JointMix, type Link, type ReefRig } from './skin'
import type { Form } from './forms'
import { banners, flowing, laceTail } from './streamers'

type Location = 'tail' | 'dorsal' | 'anal' | 'wing' | 'lower'
type Sample = { p: T.Vector3; bind: JointMix }
type Surface = (u: number, t: number, rib: number) => Sample
type Color = T.Color

function finTone(f: Form, part: Location, u: number, t: number, rib: number, out: Color) {
  const [base, mid, rim, ray] = f.fins
  const spread = Math.sin(Math.PI * u)
  const paired = part === 'wing' || part === 'lower'
  const root = paired ? 0.026 : 0.067
  out.copy(pigment(base)).lerp(pigment(mid), smooth(root, 0.611, t))
  let alpha = 0.94 - 0.31 * t + 0.147 * rib,
    glow = 0
  if (f.kind === 'silver') {
    if (paired) out.copy(pigment(0x107087)).lerp(pigment(0x81d8dc), t)
    const dark = smooth(0.14, 0.013, spread) * (0.23 + 0.53 * t)
    out.lerp(pigment(0x117586), dark)
    out.lerp(pigment(rim), smooth(0.873, 0.996, t) * 0.86)
  } else if (f.kind === 'coral') {
    const band = smooth(0.56, 0.623, t) * smooth(0.821, 0.716, t)
    out.lerp(pigment(0xff9a53), 0.53 * band)
    out.lerp(pigment(0xa12641), 0.61 * smooth(0.718, 0.91, t))
    out.lerp(pigment(rim), smooth(0.861, 0.988, t))
    alpha += 0.05
  } else if (f.kind === 'chime') {
    const ribbon = smooth(0.417, 0.64, t) * smooth(0.79, 0.65, t)
    out.lerp(pigment(0x0f3f53), 0.81 * ribbon)
    const gold = 0.961 * smooth(0.672, 0.858, t) + 0.27 * smooth(0.19, 0.0, spread)
    out.lerp(pigment(rim), clamp(gold))
    const bright = smooth(0.32, 0.08, Math.abs((u - 0.5) * 8)) * smooth(0.121, 0.026, Math.abs(t - 0.76))
    out.lerp(pigment(0xfffee2), bright)
    glow = 0.083 * (gold + bright)
  } else if (f.kind === 'veil') {
    const stain = smooth(0.42, 0.03, t) * smooth(0.84, 0.24, u)
    out.lerp(pigment(0xdf4223), 0.43 * stain)
    out.lerp(pigment(rim), smooth(0.47, 1, t) * 0.71)
    const shade = smooth(0.41, 0.69, t) * smooth(0.811, 0.63, t)
    out.lerp(pigment(0x82bdcc), 0.23 * shade)
    alpha = 0.84 - 0.53 * t + 0.191 * rib
    out.lerp(pigment(0xffc481), 0.34 * smooth(0.951, 1, t))
    glow = 0.081 * (rib + 0.21)
  } else if (f.kind === 'mist') {
    const cloud = 0.5 + 0.5 * Math.cos(u * 32.1 - 3.71 * t)
    out.lerp(pigment(0x7384ef), smooth(0.29, 0.81, t) * cloud * 0.74)
    out.lerp(pigment(0x272e75), smooth(0.626, 0.74, t) * smooth(0.96, 0.84, t) * 0.82)
    const speck = smooth(0.753, 0.851, cloud) * smooth(0.061, 0.019, Math.abs(t - 0.755))
    out.lerp(pigment(0xefffff), speck)
    out.lerp(pigment(rim), smooth(0.841, 1, t))
    alpha = 0.88 - 0.416 * t + 0.22 * rib
    glow = (0.06 + 0.19 * t) * rib + speck * 0.35
  } else {
    const ripple = 0.5 + 0.5 * Math.sin(13.71 * u + 5.73 * t)
    out.lerp(pigment(0x197c93), ripple * 0.571 * smooth(0.173, 0.93, t))
    out.lerp(pigment(0x142552), 0.63 * smooth(0.56, 0.76, t))
    const moon = smooth(0.773, 0.921, t)
    out.lerp(pigment(rim), moon)
    out.lerp(pigment(0xffe6a3), smooth(0.941, 0.991, t) * 0.53)
    alpha = 0.91 - 0.43 * t + 0.181 * rib
    glow = 0.091 * moon + 0.341 * rib * moon + 0.083 * rib
  }
  out.lerp(pigment(ray), rib * (0.147 + 0.176 * t))
  out.multiplyScalar(0.84 + 0.23 * rib + 0.14 * t)
  return [clamp(alpha, 0.19, 0.976), glow] as const
}

/** 鳍条隆起，鳍膜在相邻鳍条间内凹，末缘再留出轻微裂隙。 */
function fan(r: ReefRig, part: Location, rays: number, sample: Surface, reverse = false) {
  const b = r.fins,
    shade = new T.Color(),
    f = r.form
  const n = r.low ? 2 : 4
  const m = r.low ? 6 : 13
  const depth =
    f.kind === 'mist'
      ? 0.011
      : part === 'tail'
        ? 0.017
        : f.kind === 'coral' && part === 'dorsal'
          ? 0.194
          : f.kind === 'veil'
            ? 0.031
            : 0.023
  const tag = mark.fin + { wing: 0, lower: 1, tail: 2, dorsal: 3, anal: 4 }[part]
  b.grid(
    n * rays,
    m,
    (u, v) => {
      const rib = (0.5 + 0.5 * Math.cos(TAU * u * rays)) ** 2.21
      const t = v - depth * (1 - rib) * v ** 4
      const { p, bind } = sample(u, t, rib)
      const [opacity, glow] = finTone(f, part, u, t, rib, shade)
      const i = b.v(p.x, p.y, p.z, shade)
      b.skin(i, bind, tag, t, glow, opacity, u)
    },
    false,
    reverse
  )
}

/** 第一条硬鳍棘带有真实截面。细端逐渐收尖，根部埋入躯体。 */
function ray(r: ReefRig, surface: Surface, u: number, thickness: number, tint: number, light = 0) {
  const b = r.body,
    n = r.low ? 4 : 8
  const path: Strand[] = [],
    weights: JointMix[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      { p, bind } = surface(u, t, 1)
    const d = thickness * mix(1, 0.087, t ** 1.36)
    path.push([p.x, p.y, p.z, d, d])
    weights.push(bind)
  }
  const first = b.count,
    k = r.low ? 4 : 6
  b.stroke(tint, path, [0, 1, 0], k, 1, (_a, t) => 0.686 + 0.43 * t)
  for (let i = first; i < b.count; i++) b.skin(i, weights[Math.floor((i - first) / k)], mark.metal, 0, light)
}

function caudal(r: ReefRig) {
  const f = r.form,
    a = r.anatomy
  const [base, top, bottom, notch] = f.tail
  const center = a.at(base, 1),
    start = a.at(base, 3) * 0.83
  const ribbon = f.kind === 'veil' || f.kind === 'moon'
  const flex = f.kind === 'veil' ? 1.31 : 0.56
  const direct: (z: number) => Link = (z) => r.along(z)
  const upper = ribbon ? flowing(r, 1, base, flex, '尾鳍上叶') : direct
  const lower = ribbon ? flowing(r, -1, base, flex, '尾鳍下叶') : direct
  const shape: Surface = (u, t, rib) => {
    const q = 2 * u - 1,
      v = Math.abs(q),
      s = q >= 0 ? 1 : -1
    let edge = 50,
      height = s > 0 ? top : bottom,
      spread = v,
      hook = 1
    if (f.kind === 'silver') edge = mix(notch, s > 0 ? 50 : 49.17, v ** 2.18)
    if (f.kind === 'coral') {
      edge = notch + (50 - notch) * Math.sin(Math.PI * v) ** 2 - 3.48 * smooth(0.61, 1, v)
      spread = Math.sin(v * 1.39)
    }
    if (f.kind === 'chime') {
      edge = mix(notch, s > 0 ? 48.43 : 50, Math.sin(v * Math.PI * 0.5) ** 1.831)
      height *= 1 + 0.067 * Math.sin(v * 9.39)
    }
    if (f.kind === 'veil') {
      const lobe = v ** 0.91 + 0.173 * Math.sin(Math.PI * v)
      edge = mix(notch, s > 0 ? 50 : 48.31, lobe)
      edge -= 0.86 * Math.sin(17.3 * v) ** 2 * Math.sin(Math.PI * v)
      spread = 0.81 * v + 0.243 * Math.sin(v * 2.73)
      hook = 2.21
    }
    if (f.kind === 'mist') edge = mix(notch, s > 0 ? 43.28 : 50, v ** 1.69)
    if (f.kind === 'moon') {
      edge = mix(notch, s > 0 ? 50 : 49.16, v ** 2.44)
      spread = v ** 0.816
      hook = 1.63
    }
    const z = mix(base - 1.42 + 0.33 * v, edge, t)
    const y =
      center +
      s * mix(v * start, height * spread, Math.sin(t * 1.41) / Math.sin(1.41)) +
      hook * 0.91 * Math.sin(2.84 * t + q * 1.67) * t
    const x = (0.23 + 0.61 * t) * Math.sin(2.86 * t + q * 1.79) * hook + 0.14 * ring(rib, t)
    return { p: new T.Vector3(x, y, z), bind: (s > 0 ? upper : lower)(z) }
  }
  laceTail(r, 1, upper)
  laceTail(r, -1, lower)
  fan(r, 'tail', r.low ? 16 : 24, shape, true)
  const edge = f.kind === 'silver' ? 0x137789 : f.kind === 'moon' ? 0x5aaaae : f.fins[2]
  for (const u of [0, 1]) ray(r, shape, u, 0.241, edge, f.kind === 'moon' ? 0.23 : 0)
  if (!r.low) for (const u of [1 / 6, 1 / 3, 0.5, 2 / 3, 5 / 6]) ray(r, shape, u, 0.083, f.fins[3], 0.043)
}

function ring(rib: number, t: number) {
  return (rib - 0.54) * Math.sin(Math.PI * t)
}

function vertical(r: ReefRig, upper: boolean) {
  const a = r.anatomy,
    f = r.form
  const [start, end, height] = upper ? f.dorsal : f.belly
  const s = upper ? 1 : -1
  const shape: Surface = (u, t, rib) => {
    const base = mix(start, end, u)
    const sweep = Math.sin(Math.PI * u)
    let factor = 0.97 - 0.43 * u,
      reach = 3.82 + 3.16 * u
    if (f.kind === 'silver') {
      factor = 0.91 - 0.54 * u + 0.213 * Math.sin(2.83 * Math.PI * u)
      reach = 4.31 + 2.86 * (1 - u)
    } else if (f.kind === 'coral') {
      factor = 0.96 + 0.14 * Math.sin(TAU * (u - 0.29))
      reach = 2.86 + 1.41 * u
    } else if (f.kind === 'chime') {
      factor = 1.29 - 0.67 * u
      reach = 6.19 + u * 1.78
    } else if (f.kind === 'veil') {
      factor = 1.17 - 0.48 * u
      reach = 10.4 + 5.63 * u - (upper ? 0 : 4.71)
    } else if (f.kind === 'mist') {
      factor = 1.21 - 0.48 * u
      reach = 4.44
    } else {
      factor = 1.29 - 1.14 * u + 0.49 * Math.cos(1.89 * Math.PI * u)
      reach = 9.47 + u * 6.37
    }
    const fanHeight = height * sweep ** 0.43 * factor
    const z = base + reach * t * (0.24 + 0.76 * sweep ** 0.36)
    const y = a.top(base, s) + s * (-0.613 + t * (0.74 + fanHeight))
    const x = 0.14 * ring(rib, t) + 0.47 * t * Math.sin(3.64 * u + 1.47 * t)
    return { p: new T.Vector3(x, y, z), bind: r.along(z) }
  }
  const n = upper ? (r.low ? 12 : 18) : r.low ? 7 : 12
  fan(r, upper ? 'dorsal' : 'anal', n, shape, upper)
  ray(r, shape, 1 / n, 0.194, f.fins[3], f.kind === 'moon' ? 0.17 : 0)
  if (f.kind === 'coral' && upper) for (let i = 2; i < n; i += r.low ? 2 : 1) ray(r, shape, i / n, 0.146, 0xfab046)
}

// 半展宽、后掠长、垂向高度。胸鳍与腹鳍分别有一对独立的肩、腕关节。
const measures = [
  [9.13, 13.47, 6.41],
  [11.27, 15.41, 9.17],
  [12.72, 17.74, 11.31],
  [13.19, 26.83, 10.36],
  [44.86, 45.31, 16.33],
  [13.84, 20.17, 10.41],
]

function paired(r: ReefRig, s: number, front: boolean) {
  const a = r.anatomy,
    f = r.form
  const flying = f.kind === 'mist',
    ribbon = f.kind === 'veil' || f.kind === 'moon'
  const [dx, dz, dy] = measures[f.code]
  const width = dx * (front ? 1 : flying ? 0.418 : 0.61)
  const depth = dz * (front ? 1 : flying ? 0.434 : 0.57)
  const span = dy * (front ? 1 : 0.67)
  const z0 = front ? f.cheek[1] + 0.61 : mix(a.start, a.end, flying ? 0.624 : 0.573)
  const angle0 = front ? (flying ? 1.531 : f.kind === 'chime' ? 1.94 : 1.817) : 2.477
  const base = a.point(z0, s * angle0)
  const parent = r.nearest(z0)
  const prefix = (s > 0 ? '右' : '左') + (front ? '胸鳍' : '腹鳍')
  const hinge = r.bone(parent, prefix + '根', base.x, base.y, base.z)
  const lead = flying ? r.bone(hinge, prefix + '前缘', base.x, base.y, base.z) : -1
  const wrist = r.bone(hinge, prefix + '梢', base.x + s * width * 0.366, base.y - 0.123 * span, base.z + 0.39 * depth)
  const shape: Surface = (u, t, rib) => {
    const anchor = a.point(z0 + (u - 0.391) * (front ? 2.36 : 1.61), s * (angle0 + 0.234 * (u - 0.5)), -0.239)
    const arc = Math.sin(Math.PI * u)
    let spread = 1.03 - 0.71 * u + 0.113 * arc
    let length = 0.66 + 0.283 * arc + 0.23 * u
    let fall = 0.197 + 0.81 * u
    if (flying) {
      spread = 1 - 0.876 * u ** 1.43 + 0.094 * arc
      length = 0.611 + 0.349 * arc + 0.193 * u
      fall = -0.376 + 0.839 * u
    } else if (f.kind === 'chime') {
      spread = 0.84 - 0.56 * u + 0.296 * arc
      length = 0.883 + 0.141 * arc + 0.027 * Math.cos(u * TAU * 3)
      fall = -0.047 + 1.193 * u + 0.146 * arc
    } else if (ribbon) {
      spread = 0.91 - 0.68 * u + 0.161 * arc
      length = 0.681 + 0.253 * arc + 0.169 * u + 0.071 * Math.sin(7.43 * u)
      fall = 0.163 + 0.75 * u
    }
    const twist = flying ? 1.87 : ribbon ? 0.92 : 0.59
    const support = front && !flying ? 1.69 * (1 - t) * Math.sin(Math.PI * t) : 0
    const x = anchor.x + s * (width * spread * t + 0.374 * arc * Math.sin(t * Math.PI) + support)
    const z = anchor.z + depth * length * t
    const y = anchor.y - span * fall * t + twist * Math.sin(Math.PI * t) * (0.69 + 0.31 * arc) + 0.17 * ring(rib, t)
    // 飞鱼的长翼从前缘折回，铰接处仍留在鳃后，后缘沿着躯干而非穿进鱼腹。
    const fold = smooth(0.069, 0.48, t) * smooth(0.867, 0.016, u)
    const bind: JointMix =
      t < 0.21
        ? [parent, hinge, smooth(0, 0.21, t)]
        : flying
          ? [hinge, wrist, smooth(0.23, 0.94, t), lead, fold]
          : [hinge, wrist, smooth(0.23, 0.94, t)]
    return { p: new T.Vector3(x, y, z), bind }
  }
  const n = front ? (r.low ? 10 : 17) : r.low ? 6 : 11
  fan(r, front ? 'wing' : 'lower', n, shape, s > 0)
  ray(r, shape, 0, front ? 0.26 : 0.174, f.fins[3], f.kind === 'moon' ? 0.24 : 0.036)
  if (!r.low && front) {
    const choices = flying ? [4, 8, 11, 14, 17] : [5, 12, 17]
    for (const i of choices) ray(r, shape, i / n, 0.079, f.fins[2], 0.053)
  }
  r.actions.push((frame) => {
    const a = frame.fan + (front ? 0 : 1.73) + s * 0.241
    const activation = frame.effort
    const open = (front ? 1 : 0.639) * (flying ? 0.56 : 1)
    const flap = open * (0.139 + 0.087 * activation)
    const tilt = 0.121 * Math.sin(a - 0.61) + 0.076 * activation * Math.cos(frame.phase + 0.29)
    const roll = flap * Math.sin(a) + 0.053 * activation * Math.cos(frame.phase - 0.78)
    const yaw = 0.033 + open * (0.088 * Math.cos(a) + 0.061 * activation * Math.sin(frame.phase))
    if (flying) {
      const folding = 0.315 * frame.suspended + 0.11 * activation + 0.074 * (1 + Math.sin(a - 0.84))
      r.bones[lead].rotation.set(0.019 * Math.cos(a), -s * folding, s * 0.063 * Math.sin(a - 0.74), 'YZX')
    }
    r.bones[hinge].rotation.set(tilt * open, s * yaw, s * roll, 'YZX')
    const drop = f.kind === 'chime' ? 0.117 * Math.sin(a - 0.92) - 0.097 * frame.suspended : 0
    r.bones[wrist].rotation.set(
      0.6 * open * tilt,
      s * 0.071 * Math.sin(a - 1.16),
      s * (flap * 0.83 * Math.sin(a - 0.93) + drop),
      'YZX'
    )
  })
}

export function buildFins(r: ReefRig) {
  caudal(r)
  vertical(r, true)
  vertical(r, false)
  for (const s of [-1, 1]) {
    paired(r, s, true)
    paired(r, s, false)
  }
  banners(r)
}
