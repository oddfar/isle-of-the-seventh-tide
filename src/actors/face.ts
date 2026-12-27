import { Group } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, cubic, mix, pigment, smooth, type Section } from './shape'
import { colors, metal, type ActorPose, type FaceKind } from './palette'
import type { FaceFocus } from './portrait'

const profile: Section[] = [
  [1, 0.03, 0.03, 0, -6.85],
  [1.65, 2.4, 3.12, 0, -5.72],
  [3.7, 5.85, 6.4, 0, -3.3],
  [6.7, 8.35, 8.25, 0, -1.85],
  [9.55, 9.42, 9.38, 0, -0.88],
  [13.45, 9.83, 10.15, 0, -0.13],
  [17.7, 9.42, 9.6, 0, 0.4],
  [21.55, 7.45, 7.75, 0, 0.7],
  [24, 3.7, 4.2, 0, 0.99],
  [24.87, 0.01, 0.01, 0, 1],
]

function nose(x: number, y: number) {
  return Math.exp(-x * x * 0.89 - (y - 7.62) ** 2 * 0.7) * 0.85 + Math.exp(-x * x * 0.64 - (y - 9) ** 2 * 0.24) * 0.55
}

function frontZ(x: number, y: number) {
  let i = 0
  while (i < profile.length - 2 && y > profile[i + 1][0]) i++
  const u = (y - profile[i][0]) / (profile[i + 1][0] - profile[i][0])
  const t = (i + clamp(u)) / (profile.length - 1)
  const pp = profile as number[][]
  const rx = cubic(pp, t, 1)
  return cubic(pp, t, 4) - cubic(pp, t, 2) * Math.pow(clamp(1 - (x / rx) ** 2), 0.41) - nose(x, y)
}

interface Mood {
  smile: number
  sad: number
  fear: number
  angry: number
  surprise: number
}

const eyeHeight = 11.55

function eyeSize(kind: FaceKind) {
  if (kind === 'granny') return 0.528
  if (kind === 'postwoman') return 0.93
  if (kind === 'conductor') return 0.751
  if (kind === 'fisher') return 0.55
  if (kind === 'woman') return 0.85
  if (kind === 'girl') return 1.12
  return 1
}

function createEyes(kind: FaceKind, parent: Group) {
  const b = new Sculpt(),
    c = colors[kind],
    size = eyeSize(kind)
  const hero = kind === 'hero'
  const lash = kind === 'fisher' ? 0x301f25 : 0x231d37
  const irisR = 1.65 * Math.sqrt(size)
  const pupilR = 0.95 * Math.sqrt(size)
  const haunted = kind === 'ghost'
  const masks: number[] = []
  const crest: number[] = []
  const slant =
    kind === 'woman'
      ? 0.64
      : kind === 'granny'
        ? -0.472
        : kind === 'postwoman'
          ? 0.37
          : kind === 'conductor'
            ? -0.119
            : 0.18
  const tag = (role: number) => {
    while (masks.length < b.count) masks.push(role)
  }

  for (const sign of [-1, 1]) {
    const center = 4.12 * sign,
      r = 2.67
    const lift = (s: number) => slant * s
    const upper = (s: number) => lift(s) + size * (2.03 * Math.sqrt(clamp(1 - s * s)) + 0.15 * s)
    const lower = (s: number) => lift(s) - size * (1.64 * Math.sqrt(clamp(1 - s * s)) - 0.08 * s)
    const project = (v: number, y: number, offset: number) => {
      const x = center + sign * v
      return frontZ(x, y + eyeHeight) - 0.115 - 0.17 * clamp(1 - (v / r) ** 2) - offset
    }
    const surface = (v: number, y: number, depth: number, color: number, br = 1) => {
      b.v(center + sign * v, y, project(v, y, depth), color, br)
    }
    const eyeStroke = (color: number, points: [number, number, number][], depth = 0.22) => {
      const start = b.count
      b.stroke(
        color,
        points.map(([u, y, thick]) => [center + sign * r * u, y, project(u * r, y, depth), thick, thick * 0.58]),
        [0, 1, 0],
        6,
        2
      )
      // 在闭眼时保留睫毛笔触的厚度，让眼皮合成一条完整的弧线。
      for (let j = start; j < b.count; j += 6) {
        let mean = 0
        for (let i = 0; i < 6; i++) mean += b.xyz[3 * (j + i) + 1] / 6
        for (let i = 0; i < 6; i++) crest[j + i] = b.xyz[3 * (j + i) + 1] - mean
      }
    }
    b.grid(
      hero ? 22 : 14,
      hero ? 6 : 4,
      (u, t) => {
        const s = 2 * u - 1
        const shade = hero ? 1.06 - 0.39 * smooth((t - 0.59) / 0.34) - 0.11 * s ** 4 : t > 0.7 ? 0.67 : 0.98
        surface(s * r, mix(lower(s), upper(s), t), 0, haunted ? 0x120f20 : 0xfffbf4, shade)
      },
      false,
      sign > 0
    )

    tag(0)

    function disk(
      rad: number,
      yOffset: number,
      depth: number,
      top: number,
      bottom: number,
      xOffset = -0.09,
      luster = 1
    ) {
      b.grid(
        hero ? (rad > 1 ? 21 : 13) : rad > 1 ? 14 : 9,
        hero ? (rad > 1 ? 8 : 4) : rad > 1 ? 5 : 3,
        (u, t) => {
          const a = Math.sin((u - 0.5) * Math.PI),
            x = a * rad + xOffset
          const localRad = Math.sqrt(clamp(1 - a * a)) * rad * 1.1
          const topY = Math.min(upper(x / r) - 0.01, yOffset + localRad)
          const botY = Math.min(topY, Math.max(lower(x / r) + 0.01, yOffset - localRad))
          const y = mix(botY, topY, t)
          const color = pigment(bottom)
            .clone()
            .lerp(pigment(top), clamp(0.43 + y * 0.42))
          let shade = luster
          if (kind === 'granny' && depth === 0.092) {
            // 岁月使虹膜褪色，镜片下缘仍保留与许汐相同的海青色。
            color.lerp(pigment(0xa7e3cf), 0.34 * smooth((-y - 0.12) / 0.77))
          }
          if (hero && depth === 0.092) {
            // 虹膜上侧压暗，下侧有青绿色透光和一道细小的内环。
            const v = (y - yOffset) / (rad * 1.1)
            const radial = Math.hypot(a, v)
            const stria = Math.sin(23 * Math.atan2(v, a)) * 0.081
            color.lerp(pigment(0x3e84a9), 0.63 * Math.exp(-((y - 0.24) ** 2) * 1.71))
            color.lerp(pigment(0x9ff4d7), 0.46 * smooth((-y - 0.39) / 0.71))
            shade = 1.09 - 0.43 * smooth((radial - 0.83) / 0.18) + stria + 0.11 * Math.cos(radial * 16.8)
          }
          b.v(center + sign * x, y, project(x, y, depth), color, shade)
        },
        false,
        sign > 0
      )
    }
    if (haunted) {
      disk(0.67, 0.2, 0.08, 0x540f27, 0xea1b20)
      disk(0.27, 0.23, 0.12, 0xffb279, 0xff4326)
    } else {
      disk(irisR, 0.16, 0.055, 0x171b35, c.pupil)
      disk(irisR - 0.19, 0.18, 0.092, c.pupil, c.iris)
      if (kind === 'hero' || kind === 'girl' || kind === 'postwoman' || kind === 'conductor') {
        b.grid(
          13,
          2,
          (u, v) => {
            const a = (u - 0.5) * 1.97
            const radius = irisR - 0.32 - v * 0.13
            const x = Math.sin(a) * radius - 0.09
            const y = 0.08 - Math.cos(a) * radius * 1.03
            b.v(
              center + sign * x,
              y,
              project(x, y, 0.121),
              kind === 'hero'
                ? 0x9ce3ce
                : kind === 'postwoman'
                  ? 0xffdf8b
                  : kind === 'conductor'
                    ? 0xd5c48d
                    : 0xe9da76,
              0.8 + 0.36 * v
            )
          },
          false,
          sign > 0
        )
      }
      if (hero) {
        for (let i = 0; i < 9; ++i) {
          const a = -1.24 + i * 0.31
          const v = 0.85 + 0.14 * Math.cos(i * 2.7)
          const iw = i % 3 ? 0.025 : 0.052
          const spoke = (r: number, w: number) => {
            const x = Math.sin(a) * r - 0.09,
              y = 0.02 - Math.cos(a) * r * 1.06
            return [center + sign * x, y, project(x, y, 0.115), w, 0.013] as [number, number, number, number, number]
          }
          b.stroke(
            i % 3 ? 0x72d7ce : 0xb1eece,
            [spoke(v, 0.007), spoke(v + 0.14, iw), spoke(1.23, 0.006)],
            [1, 0, 0],
            4,
            1
          )
        }
      }
      disk(pupilR * 0.88, 0.37, 0.135, 0x12162b, c.pupil)
      disk(
        0.4 * Math.sqrt(size),
        0.94 * size,
        0.17,
        0xffffff,
        0xfffbed,
        sign * -0.74 - 0.05,
        hero ? 1.64 : kind === 'granny' ? 1.42 : 1
      )
      disk(0.17, -0.64 * size, 0.18, 0xd8fdff, 0xadeef1, sign * 0.72, hero ? 1.39 : 1)
      if (hero) disk(0.084, -0.81, 0.184, 0xf5ebbf, 0xaceed4, sign * 0.41, 1.31)
      if (kind === 'hero' || kind === 'girl' || kind === 'postwoman')
        disk(0.105, 0.68, 0.193, 0xffffff, 0xfcfced, sign * 0.77, hero ? 1.69 : 1)
    }
    tag(1)
    eyeStroke(
      lash,
      [
        [-1, upper(-1), 0.01],
        [-0.76, upper(-0.76), 0.14],
        [-0.4, upper(-0.4), 0.23],
        [0.01, upper(0.01), 0.285],
        [0.39, upper(0.39), 0.31],
        [0.75, upper(0.75), 0.31],
        [0.98, upper(0.98), 0.24],
        [1.17, upper(0.91), 0.015],
      ],
      0.24
    )
    if (hero) tag(2)
    if (kind !== 'fisher') {
      eyeStroke(
        lash,
        [
          [0.64, upper(0.64) - 0.08, 0.12],
          [0.88, upper(0.77) + 0.12, 0.19],
          [1.13, upper(0.73) + 0.35, 0.01],
        ],
        0.27
      )
      if (hero) tag(5)
      eyeStroke(
        lash,
        [
          [0.75, upper(0.75) - 0.2, 0.1],
          [1, upper(0.77) - 0.05, 0.14],
          [1.24, upper(0.76) + 0.24, 0.006],
        ],
        0.29
      )
    }
    tag(hero ? 6 : 2)
    eyeStroke(
      hero ? 0x48273c : lash,
      [
        [-0.68, lower(-0.68), 0.018],
        [-0.18, lower(-0.18), hero ? 0.045 : 0.07],
        [0.42, lower(0.42), hero ? 0.061 : 0.075],
        [0.84, lower(0.84), 0.095],
        [1.04, upper(0.99), 0.02],
      ],
      0.16
    )
    tag(3)
    if (hero) {
      eyeStroke(
        0xbe7869,
        [
          [-0.61, upper(-0.61) + 0.54, 0.014],
          [-0.2, upper(-0.2) + 0.61, 0.056],
          [0.21, upper(0.21) + 0.66, 0.064],
          [0.61, upper(0.61) + 0.67, 0.008],
        ],
        -0.055
      )
      tag(7)
    }
    const frown = kind === 'woman' || haunted
    const old = kind === 'granny' || kind === 'fisher'
    const w = kind === 'fisher' ? 1.78 : 1
    const tilt = frown ? -1 : old ? 0.58 : 0.02
    const brow = [
      [1.64, 15.46 + tilt, 0.022],
      [2.77, 15.9 + tilt * 0.46, 0.23 * w],
      [4.57, 16.2, 0.26 * w],
      [6.06, 15.98 - tilt * 0.36, 0.16],
      [7.2, 15.36 - tilt * 0.74, 0.015],
    ]
    b.stroke(
      c.brow,
      brow.map(([x, y, d]) => [sign * x, y - eyeHeight, frontZ(x, y) - 0.12, d, d * 0.61]),
      [0, 1, 0],
      6,
      2
    )
    tag(4)
  }
  const mesh = b.finish(parent, '眼眸与睫毛', cloth)
  mesh.position.y = eyeHeight
  mesh.castShadow = false
  mesh.receiveShadow = false
  const { live, rest, positions } = clothBuffer(mesh, 2)
  const depths = new Float32Array(rest.length)
  for (let i = 0, k = 0; i < masks.length; i++, k += 3) {
    const x = rest[k],
      y = rest[k + 1] + eyeHeight
    const dzdx = (frontZ(x + 0.025, y) - frontZ(x - 0.025, y)) * 20
    const dzdy = (frontZ(x, y + 0.025) - frontZ(x, y - 0.025)) * 20
    depths[k] = dzdx
    depths[k + 1] = dzdy
    depths[k + 2] = frontZ(x, eyeHeight) - frontZ(x, y)
  }
  return (time: number, naturalBlink: number, mood: Mood, focus = 0, aim?: FaceFocus, attention = 0) => {
    if (haunted) return
    const { smile, sad, fear, angry, surprise } = mood
    const scale = 1 + 0.14 * fear + 0.25 * surprise - 0.14 * sad - 0.16 * angry - 0.086 * smile
    const shrink = 0.22 * fear + 0.16 * surprise + 0.04 * angry
    // 扫视时先落在一个目标上，稍作停顿再移开。专心读信、拍照时缩小游移幅度。
    const cycle = time % 11.69
    const track = (lo: number, hi: number) => smooth((cycle - lo) / 0.141) - smooth((cycle - hi) / 0.187)
    const scan = hero
      ? (0.204 * track(0.87, 2.38) - 0.24 * track(4.54, 5.93) + 0.174 * track(7.92, 8.35)) * (1 - focus)
      : 0
    const glance = aim
      ? aim.x + 0.018 * Math.sin(time * 1.62)
      : hero
        ? scan + 0.024 * Math.sin(time * 2.61) + attention
        : 0.13 * Math.sin(time * 1.62) + 0.064 * Math.sin(time * 4.12)
    const lift = aim
      ? aim.y + 0.012 * Math.sin(time * 1.38)
      : 0.067 * Math.sin(time * 1.38) - 0.17 * sad + 0.061 * fear - focus * 0.41
    const tilt = -0.36 * sad + 0.47 * angry - 0.21 * fear
    const angle = 0.13 * smile - 0.76 * sad + 0.97 * angry - 0.58 * fear
    const high = 0.17 * smile + 0.29 * sad + 0.93 * surprise + 0.51 * fear - 0.62 * angry
    for (let i = 0, k = 0; i < masks.length; i++, k += 3) {
      const role = masks[i]
      const x = rest[k],
        y = rest[k + 1],
        z = rest[k + 2]
      const blink = x < 0 && aim ? Math.max(naturalBlink, aim.wink) : naturalBlink
      const open = 1 - blink,
        gaze = glance * open,
        lookUp = lift * open,
        raised = high - 0.28 * blink
      const s = (Math.abs(x) - 4.12) / 2.67
      if (role === 4 || role === 7) {
        const rise = role === 4 ? raised + angle * s : (scale - 1) * 1.8 + 0.26 * tilt * s - 0.78 * blink
        live[k + 1] = y + rise
        live[k + 2] = z + depths[k + 1] * rise + 0.024 * rise * rise + (role === 7 ? blink * 0.6 : 0)
        continue
      }
      const iris = role === 1
      const lid = role === 2 || role === 3 || role === 5 || role === 6
      const closed = (hero ? -0.605 + 0.63 * smile + 0.816 * (aim?.wink ?? 0) : -0.37 + 0.66 * smile) * (1 - s * s)
      const dx = iris ? gaze - (x - Math.sign(x) * 4.12) * shrink : 0
      let yy = (y * scale + tilt * s) * open + blink * closed
      if (iris) {
        const u = (Math.abs(x + dx) - 4.12) / 2.67
        const range = Math.sqrt(clamp(1 - u * u))
        const lower = (slant * u + size * (-1.64 * range + 0.08 * u)) * scale + tilt * u
        const upper = (slant * u + size * (2.03 * range + 0.15 * u)) * scale + tilt * u
        yy = clamp(y * (1 - shrink) + lookUp, lower * open + blink * closed, upper * open + blink * closed)
      }
      if (lid) {
        const fringe = role === 5 ? 1.84 : role === 6 ? -0.25 : hero ? 0.47 : 0.84
        yy += blink * (crest[i] * (role === 2 ? 0.79 : role === 3 ? 0.41 : 0.71) + Math.max(0, s - 0.81) * fringe)
      }
      const dz = depths[k] * dx + depths[k + 1] * (yy - y) * open + depths[k + 2] * blink
      live[k] = x + dx
      live[k + 1] = yy
      live[k + 2] = z + dz + (lid ? -0.045 * blink : 0.09 * blink + (hero ? 0.59 * smooth((blink - 0.86) / 0.13) : 0))
    }
    positions.needsUpdate = true
  }
}

function decor(b: Sculpt, kind: FaceKind) {
  const c = colors[kind]
  const stroke = (color: number, points: [number, number, number][], side: number, z = 0.1) => {
    b.stroke(
      color,
      points.map(([x, y, width]) => [x * side, y, frontZ(x, y) - z, width, width * 0.6]),
      [0, 1, 0],
      6,
      2
    )
  }
  for (const sign of [-1, 1]) {
    const frown = kind === 'woman' || kind === 'ghost'
    const old = kind === 'granny' || kind === 'fisher'
    if (old || frown) {
      stroke(
        old ? 0xaa695c : 0x564465,
        [
          [2.3, 10.12, 0.01],
          [4.4, 9.45, 0.07],
          [6.2, 9.81, 0.04],
          [7, 10.3, 0.01],
        ],
        sign
      )
    }
    if (old) {
      stroke(
        0xa56658,
        [
          [6.6, 11.38, 0.05],
          [7.6, 11, 0.09],
          [8.2, 10.5, 0.008],
        ],
        sign
      )
      stroke(
        0xaf6b5b,
        [
          [6.62, 10.98, 0.02],
          [7.15, 10.43, 0.052],
          [7.57, 9.91, 0.013],
        ],
        sign
      )
      stroke(
        0xb87565,
        [
          [2.86, 7.18, 0.01],
          [3.77, 5.87, 0.068],
          [4.24, 4.96, 0.008],
        ],
        sign
      )
    }
    if (kind === 'conductor') {
      stroke(
        0xaf6c54,
        [
          [6.53, 10.48, 0.01],
          [7.14, 10.37, 0.076],
          [7.64, 10.1, 0.008],
        ],
        sign,
        0.086
      )
      stroke(
        0xbf775b,
        [
          [6.41, 10.18, 0.01],
          [6.76, 9.87, 0.048],
          [7.07, 9.72, 0.006],
        ],
        sign,
        0.089
      )
      stroke(
        0xe19779,
        [
          [2.51, 7.23, 0.009],
          [3.58, 6.42, 0.061],
          [4.02, 5.25, 0.006],
        ],
        sign,
        0.094
      )
      stroke(
        0xf4d3bb,
        [
          [3.48, 9.54, 0.014],
          [4.63, 9.31, 0.062],
          [5.81, 9.55, 0.006],
        ],
        sign,
        0.09
      )
    }
    if (kind === 'woman' || kind === 'ghost') {
      stroke(
        0x65374d,
        [
          [4.7, 10, 0.12],
          [4.64, 8.7, 0.18],
          [4.34, 6.96, 0.14],
          [4.55, 5.35, 0.01],
        ],
        sign
      )
    }
    b.oval(c.skin, sign * 9.38, 9.8, 0.4, 1.1, 2.37, 1.4, 10, 7, sign * -0.23).oval(
      c.blush,
      sign * 10.08,
      9.9,
      0.26,
      0.56,
      1.46,
      1.03,
      8,
      5,
      sign * -0.23,
      0.88
    )
    if (kind === 'hero' || kind === 'granny') {
      b.oval(metal.gold, sign * 9.97, 7.85, -0.37, 0.47, 0.47, 0.47, 8, 5)
        .oval(metal.sun, sign * 10.08, 6.84, -0.43, 0.19, 0.85, 0.21, 7, 5)
        .oval(0x4abcbf, sign * 10.12, 6.16, -0.45, 0.43, 0.72, 0.44, 8, 5)
    }
  }
  if (kind === 'conductor') {
    stroke(
      0xf1ba99,
      [
        [-0.39, 7.91, 0.013],
        [0.07, 7.7, 0.083],
        [0.45, 7.89, 0.008],
      ],
      1,
      0.092
    )
    b.oval(0x87513e, -3.39, 4.76, frontZ(-3.39, 4.76) - 0.094, 0.139, 0.121, 0.092, 8, 5)
  }
  if (kind === 'postwoman') {
    // 阿沅右颊有三点小雀斑，左侧眼尾下是一颗泪痣。
    for (const [x, y, r] of [
      [4.13, 8.39, 0.086],
      [5.16, 8.02, 0.108],
      [5.88, 8.81, 0.079],
      [-6.12, 9.21, 0.153],
    ]) {
      b.oval(x > 0 ? 0xaf775d : 0x68423a, x, y, frontZ(x, y) - 0.115, r, r * 0.86, 0.13, 7, 5)
    }
  }
  stroke(
    kind === 'hero' ? 0xca775f : c.blush,
    [
      [-0.56, 7.16, 0.015],
      [-0.18, 6.94, 0.061],
      [0.34, 7, 0.01],
    ],
    1
  )
  if (kind === 'hero') {
    stroke(
      0xffead5,
      [
        [-0.31, 7.78, 0.008],
        [-0.13, 7.86, 0.084],
        [0.11, 7.88, 0.038],
      ],
      1,
      0.092
    )
    stroke(
      0xfde5d1,
      [
        [-0.63, 4.27, 0.011],
        [-0.14, 4.21, 0.074],
        [0.36, 4.25, 0.012],
      ],
      1,
      0.103
    )
    for (const side of [-1, 1]) {
      stroke(
        0xffd0ba,
        [
          [5.08, 9.43, 0.018],
          [5.49, 9.45, 0.063],
          [5.91, 9.56, 0.013],
        ],
        side,
        0.119
      )
    }
  }
  if (kind === 'hero' || kind === 'granny') {
    // 婆婆和许汐右眼下的伤痕完全相同。细亮边让它在火光和冷色日光里都能辨认。
    stroke(
      0xf1ad8e,
      [
        [4.94, 8.23, 0.008],
        [5.39, 7.49, 0.082],
        [5.81, 6.91, 0.094],
        [6.36, 6.24, 0.006],
      ],
      1,
      0.123
    )
    stroke(
      0x894345,
      [
        [4.88, 8.33, 0.012],
        [5.26, 7.59, 0.094],
        [5.72, 6.99, 0.122],
        [6.36, 6.24, 0.011],
      ],
      1,
      0.15
    )
    stroke(
      0xa34b47,
      [
        [5.23, 7.02, 0.007],
        [5.59, 7.11, 0.056],
        [5.95, 7.14, 0.005],
      ],
      1,
      0.16
    )
  }
}

function createMouth(kind: FaceKind, parent: Group) {
  const b = new Sculpt(),
    c = colors[kind]
  const spirit = kind === 'ghost'
  const hero = kind === 'hero'
  const half = spirit ? 2.7 : kind === 'woman' ? 2.4 : kind === 'granny' ? 1.859 : 1.75
  const base = spirit ? 0.94 : kind === 'woman' ? 0.72 : kind === 'granny' ? 0.16 : kind === 'postwoman' ? 0.24 : 0.11
  const cols = hero ? 20 : 16,
    rows = hero ? 8 : 5
  b.grid(
    cols,
    rows,
    (u, t) => {
      const x = 2 * u - 1
      const y = base * x * x + (t - 0.5) * Math.sqrt(1 - x * x)
      const shade = spirit ? 0x151827 : t < 0.24 ? c.lips : t < 0.79 ? 0x692838 : 0x552037
      b.v(x * half, y, frontZ(x * half, 4.92 + y) - 0.156, shade)
    },
    false,
    true
  )
  const mouth = b.finish(parent, '嘴唇', cloth)
  mouth.position.y = 4.92
  mouth.castShadow = mouth.receiveShadow = false
  const { live, positions } = clothBuffer(mouth, 2)
  const tint = mouth.geometry.getAttribute('color')
  const baseColor = tint.array.slice()
  const lining = pigment(0xd87273),
    pearl = pigment(0xffead6)
  let tone = -1
  return (time: number, talking: number, mood: Mood, jaw?: number) => {
    const { smile, sad, fear, angry, surprise } = mood
    const speech = hero || kind === 'granny'
    const beat = speech
      ? 0.61 + 0.453 * Math.sin(time * 16.87 + 0.37 * Math.sin(time * 5.61)) + 0.153 * Math.cos(time * 7.7)
      : 0.64 + 0.43 * Math.sin(time * 17) + 0.18 * Math.cos(time * 7.7)
    const height = spirit
      ? 2.21 + 0.53 * Math.sin(time * 5)
      : jaw !== undefined
        ? 0.18 + jaw
        : 0.21 + talking * beat + 1.23 * surprise + 0.63 * fear + 0.39 * angry
    const width = half * (1 + 0.19 * smile - 0.14 * fear - 0.29 * surprise - 0.13 * sad + 0.047 * beat * talking)
    const curve = base + 0.71 * smile - 0.38 * sad - 0.22 * angry - 0.14 * fear
    // 展唇时先露一点齿尖，下唇随之亮起。闭口时恢复细窄的唇线。
    const reveal = smooth((height - 0.39) / 0.43)
    const updateColor = hero && Math.abs(reveal - tone) > 0.009
    for (let i = 0, k = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++, k += 3) {
        const x = (j * 2) / cols - 1,
          t = i / rows
        const y =
          curve * (x * x - 0.21) + (t - 0.5) * Math.sqrt(1 - x * x) * height + (speech ? 0.041 * x * smile : 0)
        live[k] = x * width
        live[k + 1] = y
        live[k + 2] = frontZ(x * width, 4.92 + y) - 0.16
        if (updateColor) {
          const bright = i === 6 ? 0.72 : i === 7 ? 0.49 : i === 2 ? 0.78 : i === 1 ? 0.36 : 0
          const target = t > 0.5 ? pearl : lining
          const k1 = bright * reveal * smooth((1 - Math.abs(x)) / 0.47)
          tint.array[k] = mix(baseColor[k], target.r, k1)
          tint.array[k + 1] = mix(baseColor[k + 1], target.g, k1)
          tint.array[k + 2] = mix(baseColor[k + 2], target.b, k1)
        }
      }
    if (updateColor) {
      tone = reveal
      tint.needsUpdate = true
    }
    positions.needsUpdate = true
  }
}

export function sculptFace(head: Group, b: Sculpt, kind: FaceKind) {
  const c = colors[kind]
  const blush = pigment(c.blush),
    skin = pigment(c.skin)
  const id = b.count
  const hero = kind === 'hero'
  b.loft(c.skin, profile, hero ? 56 : 40, hero ? 4 : 3, (a, _t, p) => {
    if (Math.cos(a) < 0) p.z = frontZ(p.x, p.y)
    return 1
  })
  for (let k = id * 3; k < b.xyz.length; k += 3) {
    const x = Math.abs(b.xyz[k]),
      y = b.xyz[k + 1],
      z = b.xyz[k + 2]
    const flush = clamp(
      (Math.exp(-((x - 5.73) ** 2 * 0.13 + (y - 8.98) ** 2 * 0.66)) * (hero ? 0.57 : 0.45) +
        Math.exp(-((x - 1.6) ** 2 * 0.41 + (y - 7.25) ** 2 * 0.31)) * 0.14) *
        clamp(-z * 0.27)
    )
    const shade = 0.86 + 0.14 * clamp((y - 1) * 0.38) - 0.12 * clamp((y - 13) * 0.25)
    b.rgb[k] = mix(skin.r, blush.r, flush) * shade
    b.rgb[k + 1] = mix(skin.g, blush.g, flush) * shade
    b.rgb[k + 2] = mix(skin.b, blush.b, flush) * shade
  }
  decor(b, kind)
  const eyes = createEyes(kind, head)
  const mouth = createMouth(kind, head)
  const offset = {
    hero: 0,
    granny: 1.75,
    ghost: 2.33,
    woman: 0.73,
    fisher: 1.31,
    girl: 2.73,
    postwoman: 4.71,
    conductor: 2.17,
  }[kind]
  const mood: Mood = { smile: 0, sad: 0, fear: 0, angry: 0, surprise: 0 }
  const keys = Object.keys(mood) as (keyof Mood)[]
  let articulation = 0,
    attention = 0
  return (p: ActorPose, talking: number, closed: number, jaw?: number, aim?: FaceFocus) => {
    const { time, expression, action, night, speed } = p
    const clock = (time + offset) % 8.83
    const eyelid = Math.min(Math.abs(clock - 2.51), Math.abs(clock - 5.89), Math.abs(clock - 6.21) * 1.54)
    const blink = kind === 'ghost' || aim?.photo ? 0 : 1 - smooth((eyelid - 0.013) / 0.109)
    const ease = 1 - Math.exp(-clamp(p.dt, 0, 0.1) * 9)
    articulation = mix(articulation, p.speaking === undefined ? talking : Number(p.speaking), ease)
    for (const key of keys) {
      let target = key === expression ? 1 : 0
      if (!expression) {
        if (key === 'smile')
          target =
            kind === 'girl'
              ? 0.47
              : kind === 'postwoman'
                ? 0.24
                : kind === 'conductor'
                  ? 0.41
                  : kind === 'granny'
                    ? 0.31
                    : hero
                      ? (1 - night) * (0.13 + 0.16 * talking)
                      : 0.04
        if (key === 'sad') target = action === 'reveal' ? 0.84 : kind === 'fisher' ? 0.18 : 0
        if (key === 'fear') target = hero ? night * (0.23 + 0.6 * clamp(speed / 6.72)) : 0.0
        if (key === 'angry') target = kind === 'woman' && action === 'attack' ? 1 : 0
        if (key === 'surprise') target = hero && action === 'fall' ? 0.87 : 0
      }
      // 定格取景时环境时间可以停止，选中的表情仍要随姿势到位。
      if (aim) mood[key] = key === 'smile' ? aim.smile : key === 'surprise' ? (aim.surprise ?? 0) : 0
      else mood[key] = mix(mood[key], target, ease)
    }
    if (hero) attention = mix(attention, clamp(p.turn * 0.069, -0.29, 0.29), 1 - Math.exp(-p.dt * 18))
    eyes(
      time + offset,
      Math.max(blink, closed),
      mood,
      action === 'letter' || action === 'camera'
        ? 1
        : action === 'pet'
          ? 0.66
          : kind === 'granny' && action === 'offer'
            ? 0.326 * (1 - articulation)
            : 0,
      aim,
      attention
    )
    mouth(time + offset, articulation, mood, jaw)
  }
}
