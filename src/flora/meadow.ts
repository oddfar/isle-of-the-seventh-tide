import { Garden, type Rng, type Tint, type V, gain, mix, offset, random, rgb, ring, tau, v } from './model'

export type GroundKind = 'bush' | 'fern' | 'grass' | 'daisy' | 'lily' | 'blue' | 'reed'

const sprout = rgb(0x447631)
const lemon = rgb(0xd0e946)
const stem = rgb(0x709a27)

function blade(
  g: Garden,
  pos: V,
  angle: number,
  run: number,
  height: number,
  half: number,
  curve: number,
  dark: Tint,
  bright: Tint,
  sway: number
) {
  const d = ring(angle + Math.PI / 2, half)
  const c = offset(pos, angle, run * 0.26, height * 0.52 + curve)
  const t = offset(pos, angle, run, height)
  const p = pos.clone().add(d),
    q = pos.clone().sub(d)
  const l = c.clone().addScaledVector(d, 0.7),
    r = c.clone().addScaledVector(d, -0.7)
  const olive = mix(dark, bright, 0.37)
  g.strip(p, q, r, l, dark, olive, 0, sway * 0.27, 0.73)
  g.tri(l, r, t, [olive, olive, bright], [sway * 0.27, sway * 0.27, sway], 0.68)
}

function grass(g: Garden, rnd: Rng, low: boolean) {
  const gold = mix(lemon, rgb(0xfaf986), rnd() * 0.7)
  for (let i = 0; i < (low ? 6 : 8); ++i) {
    const a = i * 2.4 + rnd() * 0.68
    const h = 0.115 + 0.17 * rnd()
    const base = ring(a, rnd() * 0.087, -0.037)
    const run = 0.035 + rnd() * 0.125
    const s = 0.018 + rnd() * 0.024
    const light = mix(rgb(0x8bc934), gold, rnd())
    const root = mix(rgb(0x235f35), rgb(0x859e2b), rnd() * 0.76)
    if (i < (low ? 1 : 4)) {
      blade(g, base, a, run, h, s, 0.013 + rnd() * 0.023, root, light, h * 0.25)
    } else {
      const w = ring(a + 1.57, s)
      g.tri(
        base.clone().add(w),
        base.clone().sub(w),
        offset(base, a, run, h),
        [root, root, light],
        [0, 0, h * 0.24],
        0.95
      )
    }
  }
}

function reeds(g: Garden, rnd: Rng, low: boolean) {
  g.bundle(v(0, 0.53, 0), 0.56)
  for (let i = 0; i < (low ? 8 : 15); ++i) {
    const a = i * 2.39
    const t = rnd()
    const pos = ring(a, 0.12 * rnd(), -0.07)
    blade(
      g,
      pos,
      a,
      0.09 + t * 0.25,
      0.82 - t * 0.42 + rnd() * 0.24,
      0.017 + rnd() * 0.02,
      0.077,
      rgb(0x29643c),
      mix(rgb(0x86b644), rgb(0xf7dc6d), rnd()),
      0.109
    )
  }
  for (let i = 0; i < (low ? 2 : 3); ++i) {
    const a = i * 2.37,
      h = 0.86 + rnd() * 0.27
    const pos = ring(a, 0.1, -0.035)
    const bend = 0.05 + rnd() * 0.11
    const mid = offset(pos, a, bend * 0.86, h * 0.91)
    for (let k = 0; k < (low ? 1 : 2); ++k) {
      const w = ring(a + k * 1.57, 0.009)
      g.strip(
        pos.clone().add(w),
        pos.clone().sub(w),
        mid.clone().sub(w),
        mid.clone().add(w),
        sprout,
        rgb(0xcfc062),
        0,
        0.091,
        0.3
      )
    }
    g.crown(mid, [0.029, 0.129, 0.03], rgb(0x873815), rgb(0xf4af49), rnd, 0.111, 0.07)
  }
}

function fern(g: Garden, rnd: Rng, fine: boolean) {
  for (let i = 0; i < 11; ++i) {
    const a = i * 2.399 + rnd() * 0.41
    const base = ring(a, 0.028, -0.047)
    const rise = 0.065 + 0.38 * (i / 11) + 0.08 * rnd()
    const length = 0.57 - i * 0.029 + 0.12 * rnd()
    const light = mix(rgb(0x91d841), rgb(0xe4f06f), i / 11)
    const shade = mix(rgb(0x005339), rgb(0x287a30), i / 11)
    const tip = offset(base, a, length, rise)
    const axis = ring(a + 1.57)
    if (!fine || i > 7) {
      g.leaf(base, tip, axis.multiplyScalar(0.103), 0.243, shade, light, 0, 0.068)
      continue
    }
    const at = (u: number) => offset(base, a, length * u * u, rise * u + Math.sin(u * Math.PI) * 0.225)
    let prev = base
    const count = 8
    for (let k = 1; k <= count; ++k) {
      const t = k / count
      const next = at(t)
      const w = axis.clone().multiplyScalar(0.009)
      g.strip(
        prev.clone().add(w),
        prev.clone().sub(w),
        next.clone().sub(w),
        next.clone().add(w),
        mix(shade, light, t * 0.8),
        mix(shade, light, t),
        (t - 1 / count) * 0.071,
        t * 0.071,
        0.8
      )
      if (k > 1) {
        const half = 0.014 + Math.sin(t * Math.PI) ** 0.7 * 0.105
        const baseColor = mix(shade, light, t * 0.53)
        const top = mix(shade, light, 0.38 + t * 0.45)
        for (const sign of [-1, 1]) {
          const apex = offset(next, a, 0.041, 0.034 - t * 0.058).addScaledVector(axis, sign * half)
          const kink = prev
            .clone()
            .lerp(apex, 0.56)
            .add(ring(a + 1.57, sign * 0.023, 0.006))
          const weight = t * 0.071
          g.tri(prev, kink, next, [baseColor, top, baseColor], weight, 0.42)
          g.tri(next, kink, apex, [baseColor, top, gain(top, 1.22)], weight, 0.44)
        }
      }
      prev = next
    }
  }
}

function bush(g: Garden, rnd: Rng, fine: boolean, low: boolean) {
  g.bundle(v(0, 0.46, 0), 0.88)
  const detail = random(174592),
    top = random(178284)
  const shade = rgb(0x074636),
    bright = rgb(0xb9db28)
  // 远处只保留轮廓贡献大的八簇。仍逐簇走完种子序列，切换时同一簇的折面和叶色不会重排。
  for (let i = 0; i < (low ? 5 : 10); ++i) {
    const a = i * 2.4
    const p = ring(a, i === 0 ? 0 : 0.32 + rnd() * 0.21, i === 0 ? 0.59 : 0.19 + rnd() * 0.26)
    const r = i === 0 ? (low ? 0.52 : 0.407) : 0.252 + 0.16 * rnd()
    const tint = mix(shade, bright, Math.min(1, p.y * 1.5 + 0.18 * rnd()))
    // 嫩叶从真正朝外的切面长出，避免在簇内白白叠几层。中央冠顶也留几枚透光的小芽。
    let crown = p,
      direction = a
    const sprig = fine
      ? (s: V, t: V, u: V) => {
          const m = s
            .clone()
            .add(t)
            .add(u)
            .multiplyScalar(1 / 3)
          const normal = m.clone().sub(crown).normalize()
          const exposed = Math.cos(direction) * normal.x + Math.sin(direction) * normal.z
          if (normal.y < 0.13 || exposed < 0.46 || detail() < 0.19) return
          const dir = Math.atan2(normal.z, normal.x) + (detail() - 0.5) * 0.51
          const up = Math.min(1, Math.max(0, 0.52 + 0.48 * normal.y))
          const base = m.addScaledVector(normal, -0.037)
          const span = 0.152 + 0.062 * detail()
          const rise = 0.081 + 0.08 * detail() + normal.y * 0.074
          const tip = offset(base, dir, span, rise)
          const width = ring(dir + 1.57, 0.052 + 0.021 * detail(), (detail() - 0.5) * 0.04)
          const blade = mix(shade, tint, 0.31 + 0.53 * up)
          const light = gain(mix(blade, lemon, 0.192 + 0.22 * detail()), 0.96 + 0.34 * detail())
          const dark = gain(blade, 0.56)
          g.leaf(base, tip, width, 0.028 + 0.018 * detail(), dark, light, 0.03, 0.057)
          for (const sign of [-1, 1]) {
            const theta = dir + sign * (0.79 + 0.33 * detail())
            const apex = offset(base, theta, span * (0.57 + 0.44 * detail()), rise * (0.42 + 0.56 * detail()))
            const mid = base.clone().lerp(apex, 0.51)
            mid.y += 0.038
            const d = ring(theta + 1.57, 0.051, (detail() - 0.5) * 0.052)
            const left = mid.clone().add(d),
              right = mid.clone().sub(d)
            const half = gain(blade, 0.69 + 0.26 * detail())
            g.tri(base, left, right, [dark, half, blade], [0.03, 0.044, 0.044], 0.38)
            g.tri(left, right, apex, [half, blade, light], [0.044, 0.044, 0.061], 0.38)
          }
        }
      : undefined
    const visible = low || fine || i === 0 || i === 2 || i === 3 || i === 5 || i === 7 || i === 9
    g.crown(p, [r * 1.16, r * 0.87, r], shade, tint, rnd, 0.034, 0.16, 0, {
      onFace: i === 0 ? undefined : sprig,
      visible,
    })
    if (i === 0 && !low) {
      for (let j = 0; j < 3; j++) {
        direction = 0.69 + j * 2.084
        crown = ring(direction, 0.254, 0.743 - 0.057 * j)
        const size = 0.271 + 0.036 * j
        const base = gain(mix(shade, tint, 0.24), 0.671)
        g.crown(crown, [size * 1.117, 0.83 * size, size], base, gain(tint, 1.056 - 0.03 * j), top, 0.038, 0.15, 0, {
          onFace: sprig,
          visible: fine || j !== 0,
        })
      }
    }
  }
}

const corolla = (a: number, r: Rng) => ring(a, 0.31 + 0.69 * r(), 0.96).normalize()
const flowerSize = (lily: boolean, r: Rng) => (lily ? 0.109 : 0.076 + r() * 0.015)

/** 白花和橙花共用花托，但花冠、花蕊和折面方向各异，避免整片像复制的纸片。 */
function blossom(
  g: Garden,
  rnd: Rng,
  p: V,
  angle: number,
  radius: number,
  sway: number,
  lily: boolean,
  fine: boolean
) {
  const petals = lily ? 6 : 5
  const n = corolla(angle, rnd)
  const u = ring(angle + 1.57)
  const w = v().crossVectors(n, u).normalize()
  const at = (a: number, r: number, h: number) =>
    p
      .clone()
      .addScaledVector(u, r * Math.cos(a) * radius)
      .addScaledVector(w, r * Math.sin(a) * radius)
      .addScaledVector(n, h * radius)
  const inner = rgb(lily ? 0xde3210 : 0xffe6a1)
  const middle = rgb(lily ? 0xff8210 : 0xfff9ec)
  const edge = rgb(lily ? 0xffcc37 : 0xffffff)
  const emit = lily ? 0.08 : 0.12
  const turn = rnd() * tau
  for (let k = 0; k < petals; ++k) {
    const a = (k * tau) / petals + turn
    const rad = 0.92 + rnd() * 0.16
    const h = rnd() * 0.12
    if (!fine) {
      // 远景花冠仍有同样的花瓣数量和花心，但花瓣各收成一个面。
      g.tri(p, at(a - 0.51, rad * 0.94, 0.21), at(a + 0.51, rad * 0.94, 0.21), [inner, edge, edge], sway, 0.42, emit)
      continue
    }
    const near = at(a, 0.08, 0.027)
    const left = at(a - 0.51, 0.62, h + (lily ? 0.53 : 0.14))
    const right = at(a + 0.51, 0.62, h + (lily ? 0.52 : 0.14))
    if (lily) {
      const tip = at(a, rad * 1.14, h + 0.27)
      const mid = at(a, 0.78, h + 0.58)
      g.tri(near, left, mid, [inner, middle, edge], sway, 0.31, emit)
      g.tri(near, mid, right, [inner, edge, middle], sway, 0.31, emit)
      g.tri(mid, left, tip, [edge, middle, middle], sway, 0.31, emit)
      g.tri(mid, tip, right, [edge, middle, middle], sway, 0.31, emit)
      const stamen = at(a, 0.29, 0.68 + h)
      g.tri(near, at(a, 0.24, 0.63 + h), stamen, rgb(0xfcd345), sway, 0.46)
      g.tri(
        at(a - 0.23, 0.27, 0.63 + h),
        at(a + 0.23, 0.26, 0.65 + h),
        at(a, 0.32, 0.8 + h),
        rgb(0x803330),
        sway,
        0.5
      )
    } else {
      const l = at(a - 0.31, rad, h + 0.26)
      const r = at(a + 0.32, rad, h + 0.21)
      const tip = at(a, rad * 1.035, h + 0.19)
      g.tri(near, left, right, [inner, middle, middle], sway, 0.36, emit)
      g.strip(left, right, r, l, middle, edge, sway, sway, 0.44, emit)
      g.tri(l, r, tip, edge, sway, 0.45, emit)
    }
  }
  if (!fine) return
  const cap = p.clone().addScaledVector(n, radius * 0.31)
  for (let i = 0; i < 6; ++i) {
    const a = (i * tau) / 6,
      b = a + tau / 6
    const left = at(a, 0.29, 0.095),
      right = at(b, 0.29, 0.095)
    const deep = rgb(lily ? 0xdb3214 : 0xf3960b)
    g.tri(left, right, cap, [deep, deep, rgb(0xffec6c)], sway, 0.65, 0.13)
  }
}

function gentian(g: Garden, p: V, a: number, scl: number, wind: number, fine: boolean) {
  const out = ring(a, 0.055 * scl, 0.042 * scl)
  const center = p.clone().add(out)
  const lateral = ring(a + 1.57, 0.042 * scl)
  const other = v()
    .crossVectors(out, lateral)
    .normalize()
    .multiplyScalar(scl * 0.042)
  const dark = rgb(0x5234be),
    light = rgb(0x7bbcff)
  const pt = (angle: number, r: number) =>
    center
      .clone()
      .addScaledVector(lateral, Math.cos(angle) * r)
      .addScaledVector(other, Math.sin(angle) * r)
  const inner = p.clone().lerp(center, 0.48)
  for (let k = 0; k < 5; ++k) {
    const m = (k * tau) / 5
    const left = pt(m, 0.65),
      right = pt(m + tau / 5, 0.65)
    g.tri(p, left, right, [dark, light, light], wind, 0.45, 0.31)
    if (!fine) continue
    const lobeA = pt(m + tau * 0.051, 0.98).addScaledVector(out, 0.21)
    const lobeB = pt(m + tau * 0.149, 0.98).addScaledVector(out, 0.21)
    g.strip(left, right, lobeB, lobeA, light, rgb(0xe4fdff), wind, wind, 0.37, 0.39)
    g.tri(left, right, inner, [light, light, dark], wind, 0.32, 0.11)
  }
  if (fine) {
    const pollen = rgb(0xffdd71)
    const p0 = pt(0.1, 0.2),
      p1 = pt(2.19, 0.2),
      p2 = pt(4.29, 0.2)
    g.tri(p0, p1, p2, pollen, wind, 0.74, 0.54)
  }
}

type BlossomKind = 'daisy' | 'lily' | 'blue'

function flowerHead(kind: BlossomKind, rnd: Rng, a: number, index: number) {
  const maxY = kind === 'lily' ? 0.48 : kind === 'blue' ? 0.46 : 0.335
  const h = maxY * (1 - 0.135 * index) + (rnd() - 0.5) * 0.062
  return ring(a, 0.097 + rnd() * 0.074, h)
}

/** 动物与花朵建模共用第一根花茎的位置，蝴蝶停落时不会悬在花丛中心。 */
function petal(kind: BlossomKind) {
  const rnd = random(294952)
  const a = rnd() * tau
  const p = flowerHead(kind, rnd, a, 0)
  const sway = p.y * 0.141
  if (kind === 'blue') p.add(ring(a, 0.055 * 0.71, 0.042 * 0.71))
  else {
    const radius = flowerSize(kind === 'lily', rnd)
    p.addScaledVector(corolla(a + 0.23, rnd), radius * 0.31)
  }
  return { x: p.x, y: p.y, z: p.z, sway }
}
export const perch = { daisy: petal('daisy'), lily: petal('lily'), blue: petal('blue') }
export type Bloom = { x: number; y: number; z: number; sway: number }

function flowers(g: Garden, kind: BlossomKind, rnd: Rng, fine: boolean) {
  const lily = kind === 'lily',
    blue = kind === 'blue'
  const turns = lily || blue ? 2 : 3
  const maxY = lily ? 0.48 : blue ? 0.46 : 0.335
  const spin = rnd() * tau
  for (let k = 0; k < turns; ++k) {
    const a = spin + k * 2.399
    const base = ring(a, 0.042, -0.046)
    const head = flowerHead(kind, rnd, a, k)
    const sway = head.y * 0.141
    const width = ring(a + 1.57, 0.006)
    g.strip(
      base.clone().add(width),
      base.clone().sub(width),
      head.clone().sub(width),
      head.clone().add(width),
      sprout,
      stem,
      0,
      sway,
      0.92
    )
    if (fine) {
      const cross = ring(a, 0.005)
      g.strip(
        base.clone().add(cross),
        base.clone().sub(cross),
        head.clone().sub(cross),
        head.clone().add(cross),
        sprout,
        stem,
        0,
        sway,
        0.92
      )
    }
    if (blue) {
      for (let i = 0; i < (fine ? 4 : 2); ++i) {
        const t = 1 - (fine ? 0.124 : 0.26) * i
        gentian(g, base.clone().lerp(head, t), a + i * 2.35, 0.71 + i * 0.13, t * sway, fine)
      }
    } else {
      blossom(g, rnd, head, a + 0.23, flowerSize(lily, rnd), sway, lily, fine)
    }
  }
  const total = fine ? 10 : 4
  for (let i = 0; i < total; ++i) {
    const a = spin + 2.4 * i
    const base = ring(a, 0.034, -0.032)
    const run = 0.12 + rnd() * 0.11
    const lift = maxY * (0.2 + rnd() * 0.51)
    const side = ring(a + 1.57, 0.024 + rnd() * 0.03)
    const tip = offset(base, a, run, lift)
    const light = mix(rgb(0x7dc72f), rgb(0xf1ed4b), rnd())
    if (fine) g.leaf(base, tip, side, 0.053, rgb(0x216437), light, 0, 0.039)
    else g.tri(base.clone().add(side), base.clone().sub(side), tip, [sprout, sprout, light], [0, 0, 0.039], 0.78)
  }
}

export function meadow(kind: GroundKind, fine: boolean, low: boolean) {
  const rnd = random(294952)
  const g = new Garden()
  switch (kind) {
    case 'grass':
      grass(g, rnd, low)
      break
    case 'reed':
      reeds(g, rnd, low)
      break
    case 'fern':
      fern(g, rnd, fine)
      break
    case 'bush':
      bush(g, rnd, fine, low)
      break
    default:
      flowers(g, kind, rnd, fine)
  }
  return g.geometry()
}
