import {
  Garden,
  type BarkFace,
  type Joint,
  type Rng,
  type Tint,
  type V,
  gain,
  mix,
  offset,
  pt,
  random,
  rgb,
  ring,
  tau,
  v,
} from './model'

const oak = rgb(0x714939)
const oldBark = rgb(0x553832)
const moss = rgb(0x759d1c)
const ivy = rgb(0x276536)
const tip = rgb(0xc3df35)
const silt = rgb(0x403431)
const joint = (p: V, r: number): Joint => [p.x, p.y, p.z, r]

/** 沿枝干截面的真实三角形附着短刻痕，深色凹口旁留一线亮边。 */
function grain(g: Garden, seed: number): BarkFace {
  const rnd = random(seed)
  return (a, b, c, d, color, section) => {
    if (section > 9 || rnd() < 0.43) return
    const n0 = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
    const n1 = c.clone().sub(b).cross(d.clone().sub(b)).normalize()
    const at = (u: number, t: number) =>
      u + t <= 1
        ? a
            .clone()
            .multiplyScalar(1 - u - t)
            .addScaledVector(b, u)
            .addScaledVector(d, t)
            .addScaledVector(n0, 0.003)
        : c
            .clone()
            .multiplyScalar(u + t - 1)
            .addScaledVector(b, 1 - t)
            .addScaledVector(d, 1 - u)
            .addScaledVector(n1, 0.003)
    const start = rnd() * 0.28 + 0.06,
      x = 0.16 + rnd() * 0.58
    const width = 0.045 + 0.077 * rnd(),
      h = 0.29 + 0.31 * rnd()
    const mid = start + h * 0.71
    const base = at(x, start),
      pit = at(x + 0.06, mid)
    const side = at(x + width + 0.06, mid - 0.073)
    const end = at(x + 0.011, start + h)
    const dark = gain(color, 0.53)
    g.tri(base, side, pit, [color, dark, dark])
    g.tri(side, end, pit, [dark, color, dark])
    g.tri(base, at(x + 0.06 + width * 1.57, mid + 0.04), side, gain(color, 1.38))
    if (rnd() < 0.46) {
      const t = start + h * 0.26
      g.tri(at(x - 0.115, t), at(x - 0.035, t * 1.08), at(x - 0.12, mid), gain(color, 0.46))
    }
  }
}

/** 心形常春藤叶的轮廓比普通树叶宽，贴着树干的轮廓下垂。 */
function ivyBlade(g: Garden, pos: V, a: number, size: number, tilt: number, color: Tint) {
  const radial = ring(a),
    tangent = ring(a + 1.57)
  const at = (u: number, h: number, depth: number) =>
    pos
      .clone()
      .addScaledVector(radial, size * depth)
      .addScaledVector(tangent, size * (u + tilt * h))
      .add(v(0, -h * size, 0))
  const p = [
    at(0, 0.08, 0),
    at(-0.49, -0.07, 0.28),
    at(-0.77, 0.25, 0.45),
    at(-0.7, 0.67, 0.6),
    at(0, 1.58, 0.71),
    at(0.7, 0.67, 0.56),
    at(0.77, 0.25, 0.43),
    at(0.49, -0.07, 0.27),
  ]
  const mid = at(0, 0.53, 0.84)
  const center = gain(color, 0.98)
  for (let k = 0; k < p.length; ++k) {
    const edge = gain(color, k < 4 ? 1.16 : 0.79)
    const light = gain(edge, k < 2 || k > 5 ? 1.3 : 0.84)
    g.tri(p[k], p[(k + 1) % p.length], mid, [edge, light, center], [0.016, 0.016, 0.019], 0.41)
  }
  g.tri(at(-0.064, 0.35, 0.677), at(0.065, 0.35, 0.677), at(0, 1.46, 0.747), gain(color, 1.38), 0.016, 0.33)
}

/** 叶柄和叶片独立起伏；整枝有连续摆动，尖端比内层更轻。 */
function spray(g: Garden, rnd: Rng, base: V, dir: number, reach: number, rise: number, width: number, tint: Tint) {
  g.bundle(offset(base, dir, reach * 0.5, rise * 0.45), 0.61 * Math.hypot(reach, rise) + width)
  const pos = (t: number) =>
    offset(base, dir + Math.sin(t * 3) * 0.13, reach * t, rise * t + Math.sin(t * 3) * reach * 0.14)
  const elbow = pos(0.52),
    end = pos(1)
  g.bough([joint(base, width * 0.07), joint(elbow, width * 0.05), joint(end, 0.003)], moss, 3, rnd, 0.06, 0.075)
  for (let k = 0; k < 8; ++k) {
    const t = (k + 1) / 8
    const a = dir + (k === 7 ? 0 : (k % 2 ? 1 : -1) * (1.34 - t * 0.38))
    const p = pos(t)
    const w = width * (0.77 + rnd() * 0.37) * (1 - 0.38 * t)
    const q = offset(p, a, w * (1.53 + 0.75 * rnd()), w * (rnd() * 1.93 - 1.62))
    const side = ring(a + 1.57, w * 0.71, (rnd() - 0.5) * w)
    const shade = mix(ivy, tint, t * 0.61)
    g.leaf(p, q, side, w * 0.59, gain(shade, 0.63), gain(tint, 0.77 + rnd() * 0.52), t * 0.075, (0.33 + t) * 0.107)
  }
  g.bundle()
}

/** 苔藓只长在朝上的根面，边缘压入木纹里，避免侧视时变成一层悬空的绿盘。 */
function rootMoss(g: Garden): BarkFace {
  const rnd = random(286407)
  const patch = (a: V, b: V, c: V) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (n.y < 0.26 || Math.max(a.y, b.y, c.y) < 0.12 || rnd() < 0.23) return
    const center = a.clone().add(b).add(c).divideScalar(3)
    const tangent = b.clone().sub(a).normalize()
    const bitangent = n.clone().cross(tangent)
    const area = a.distanceTo(b) * a.distanceTo(c)
    const size = Math.min(0.162, Math.sqrt(area) * 0.37)
    const spots = 2 + Math.floor(rnd() * 3)
    const dim = mix(rgb(0x395723), rgb(0x607a22), rnd() * 0.72)
    const lime = mix(moss, tip, rnd() * 0.31)
    for (let i = 0; i < spots; ++i) {
      const along = (i / (spots - 1) - 0.5) * 1.64 * size
      const origin = center
        .clone()
        .addScaledVector(tangent, along)
        .addScaledVector(bitangent, (rnd() - 0.5) * size)
      const apex = origin.clone().addScaledVector(n, 0.013 + rnd() * 0.031)
      const rad = size * (0.61 + rnd() * 0.44)
      const edge: V[] = []
      for (let j = 0; j < 7; ++j) {
        const a = ((i * 0.2 + j) * tau) / 7
        const s = 0.73 + 0.46 * rnd()
        edge.push(
          origin
            .clone()
            .addScaledVector(tangent, rad * Math.cos(a) * s)
            .addScaledVector(bitangent, rad * Math.sin(a) * s * 0.84)
            .addScaledVector(n, -0.005)
        )
      }
      for (let j = 0; j < edge.length; ++j) {
        g.tri(edge[j], edge[(j + 1) % edge.length], apex, [dim, dim, lime])
      }
      if (rnd() < 0.11) spray(g, rnd, apex, tau * rnd(), 0.13, 0.19, 0.069, lime)
    }
  }
  return (a, b, c, d) => {
    patch(a, b, d)
    patch(b, c, d)
  }
}

/** 树根贴地伸展，最末一节插入泥土。上端隆起并分叉，远处成片、近处能读到根系走向。 */
function rootFan(g: Garden, rnd: Rng) {
  const roots: Joint[][] = [
    [
      [-0.18, 1, 0.33, 0.33],
      [-0.46, 0.52, 0.46, 0.38],
      [-0.92, 0.36, 0.88, 0.295],
      [-1.34, 0.37, 1.03, 0.237],
      [-1.71, 0.16, 1.19, 0.19],
      [-2.14, 0.03, 1.52, 0.083],
      [-2.33, -0.21, 1.68, 0.027],
    ],
    [
      [-0.18, 1.44, 0.04, 0.27],
      [-0.54, 0.67, -0.22, 0.36],
      [-0.87, 0.26, -0.28, 0.28],
      [-1.37, 0.23, -0.64, 0.18],
      [-1.71, -0.03, -0.69, 0.13],
      [-2.23, -0.18, -0.91, 0.036],
    ],
    [
      [0.35, 0.74, 0.4, 0.48],
      [0.18, 0.26, 0.89, 0.39],
      [-0.33, 0.105, 1.59, 0.217],
      [-0.89, 0.12, 1.97, 0.148],
      [-1.03, -0.09, 2.64, 0.099],
      [-1.53, -0.21, 2.76, 0.03],
    ],
  ]
  for (let k = 0; k < 7; ++k) {
    const a = 1.05 - k * 0.55
    const foot = ring(a, 0.4, 0.79 + 0.38 * rnd())
    const knee = ring(a + 0.12, 0.74, 0.39)
    const mid = ring(a - 0.13, 1.37, 0.13 + 0.17 * rnd())
    const heel = ring(a + 0.075, 1.72 + rnd() * 0.43, 0.023)
    const end = ring(a - 0.05, 2.08 + rnd() * 0.55, -0.25)
    roots.push([joint(foot, 0.32), joint(knee, 0.288), joint(mid, 0.214), joint(heel, 0.121), joint(end, 0.023)])
  }
  const coat = rootMoss(g)
  for (const root of roots) {
    g.bough(root, gain(oak, 0.78 + rnd() * 0.31), 8, rnd, 0.127, 0, coat)
    for (let k = 1; k < root.length - 1; ++k) {
      const t = root[k],
        p = pt(t)
      const dir = Math.atan2(p.z, p.x)
      const a = dir + (rnd() - 0.5) * 2.36
      const end = offset(p, a, t[3] * 2.39, -p.y - 0.23)
      const elbow = offset(p, a + 0.32, t[3] * 1.35, -0.11)
      g.bough([joint(p, t[3] * 0.49), joint(elbow, t[3] * 0.37), joint(end, 0.017)], oldBark, 5, rnd, 0.11)
    }
  }
}

/** 攀援藤绕过树腰，节间长出深浅不同的心形绿叶。 */
function climber(g: Garden, rnd: Rng, a0: number, span: number, lift: number) {
  const path: Joint[] = []
  for (let i = 0; i <= 21; ++i) {
    const t = i / 21
    const y = 0.13 + lift * t
    const a = a0 + span * t + 0.114 * Math.sin(t * tau * 3)
    const r = 0.579 + Math.max(0, 1 - y) * 0.267 + 0.066 * Math.sin(t * 13.42)
    const pos = ring(a, r, y)
    pos.x += y * 0.226 + Math.sin(y * 2.71) * 0.04
    pos.z += y * 0.1
    path.push(joint(pos, 0.024 * (1.2 - t * 0.73)))
    const dir = a + (i % 2 ? 1 : -1) * (0.81 + 0.27 * rnd())
    const w = 0.068 + rnd() * 0.109
    const petiole = offset(pos, dir, w * 0.59, (rnd() - 0.43) * w * 0.33)
    const factor = 0.65 + rnd() * 0.41
    g.bough([joint(pos, 0.009), joint(petiole, 0.007)], ivy, 3, random(472 + i))
    ivyBlade(g, petiole, a, w, (i % 2 ? 1 : -1) * 0.41, gain(mix(ivy, tip, rnd() * 0.64), factor))
  }
  g.bough(path, rgb(0x536329), 4, rnd, 0.081)
}

/** 长枝上方以小簇连成大冠，朝下一面留出空隙让阳光穿过。 */
function crown(g: Garden, rnd: Rng, p: V, radius: number, brightness: number) {
  const lime = mix(rgb(0x7bb132), rgb(0xe4ee47), brightness)
  const shadow = mix(rgb(0x104a37), rgb(0x4c8f1b), brightness)
  g.crown(p, [radius * 1.27, radius * 0.93, radius * 1.14], shadow, lime, rnd, 0.042)
  for (let j = 0; j < 8; ++j) {
    const a = j * 2.37,
      h = (rnd() - 0.48) * 0.94
    const center = offset(p, a, radius * (0.69 + 0.39 * rnd()), h * radius)
    const r = radius * (0.39 + 0.31 * rnd())
    const tint = gain(lime, 0.88 + 0.33 * h + 0.23 * rnd())
    g.crown(center, [r * 1.12, r * 0.89, r], shadow, tint, rnd, 0.079, 0.19)
    for (let k = 0; k < 3; ++k) {
      const ang = a + k * 1.97
      const sub = offset(center, ang, r * 0.87, r * (0.24 - rnd() * 0.48))
      const half = r * (0.26 + 0.22 * rnd())
      g.crown(sub, [half * 1.21, half * 0.87, half], mix(shadow, tint, 0.14), tint, rnd, 0.11, 0.17)
      if (k === 1 && h < 0.23) {
        spray(g, rnd, sub, ang, half * 1.74, -half * 1.27, 0.13, tint)
      }
    }
  }
}

function boughs(g: Garden, rnd: Rng) {
  const trunk: Joint[] = [
    [0, -0.85, 0, 0.92],
    [0.01, 0.08, 0.04, 0.89],
    [0.16, 0.53, 0.09, 0.711],
    [0.3, 1.13, 0.13, 0.578],
    [0.35, 1.79, 0.22, 0.522],
    [0.59, 2.48, 0.24, 0.552],
    [0.78, 3.01, 0.29, 0.569],
    [0.81, 3.38, 0.27, 0.594],
    [0.89, 3.84, 0.25, 0.518],
    [0.78, 4.53, 0.15, 0.413],
    [0.47, 5.29, 0.01, 0.333],
    [0.74, 5.84, -0.14, 0.218],
    [0.46, 6.93, -0.11, 0.155],
    [0.18, 7.59, 0.08, 0.074],
  ]
  g.bough(trunk, oak, 12, rnd, 0.123, 0, grain(g, 457))
  for (let k = 0; k < 7; ++k) {
    const a = k * 0.981
    const path: Joint[] = []
    const section = 6 + Math.floor(rnd() * 4)
    for (let i = 0; i < section; ++i) {
      const c = trunk[i + 1]
      const r = 0.126 * (1.08 - i / section) + 0.037
      const twist = 0.27 * Math.sin(k + i * 0.89)
      path.push(joint(offset(pt(c), a + twist, c[3] * 0.887, 0), r))
    }
    g.bough(path, mix(oak, oldBark, rnd() * 0.79), 5, rnd, 0.18)
  }

  // 铃绳套在 x=-1.20 的节点。以开场相机的仰角放样，保留横枝下的天光。
  const arm: Joint[] = [
    [0.62, 2.38, 0.26, 0.44],
    [0.48, 2.96, 0.29, 0.395],
    [0.14, 3.35, 0.29, 0.306],
    [-0.38, 3.59, 0.22, 0.267],
    [-0.92, 3.62, 0.27, 0.227],
    [-1.2, 3.51, 0.3, 0.196],
    [-1.7, 3.55, 0.31, 0.177],
    [-2.39, 3.75, 0.19, 0.152],
    [-3.02, 3.65, 0.236, 0.128],
    [-3.76, 3.51, 0.18, 0.117],
    [-4.47, 3.61, 0.162, 0.091],
    [-5.12, 3.52, 0.22, 0.063],
    [-5.95, 3.82, 0.13, 0.031],
  ]
  g.bough(arm, oak, 9, rnd, 0.1, 0, grain(g, 628))
  for (let k = 2; k < arm.length - 1; ++k) {
    const q = pt(arm[k])
    const r = arm[k][3]
    for (let i = 0; i < 4; ++i) {
      const pos = q.clone().add(v(rnd() * 0.38 - 0.19, r * 0.8, (rnd() - 0.34) * r))
      const scale = 0.055 + rnd() * r * 0.56
      g.crown(pos, [scale * 2, scale * 0.63, scale], ivy, moss, rnd, 0.014)
    }
    if (k >= 4 && k <= 5) continue
    const base = pt(arm[k])
    const next = base.clone().add(v(-0.25, 0.53 + rnd() * 0.48, 0.27 + rnd()))
    const end = next.clone().add(v(-0.36, 0.47, 0.11))
    g.bough([joint(base, r * 0.64), joint(next, r * 0.35), joint(end, 0.014)], oldBark, 5, rnd)
    for (let j = 0; j < 3; ++j) {
      const a = j * 2.4
      spray(g, rnd, next, a, 0.64, -0.31 - rnd() * 0.54, 0.149, mix(moss, tip, rnd()))
      if (k > 7) spray(g, rnd, base, a + 0.5, 0.52, -0.18 - rnd() * 0.35, 0.148, mix(moss, tip, rnd()))
    }
  }
  const knot: Joint[] = [
    [-0.59, 3.59, 0.24, 0.203],
    [-1.42, 4.31, 0.71, 0.139],
    [-2.01, 4.95, 1.21, 0.091],
    [-3.19, 5.62, 1.32, 0.053],
    [-3.8, 6.25, 1.31, 0.016],
  ]
  g.bough(knot, oak, 7, rnd)
  for (let j = 1; j < knot.length; ++j) {
    for (let k = 0; k < 5; ++k) {
      spray(
        g,
        rnd,
        pt(knot[j]),
        (tau * k) / 5,
        0.61 + 0.31 * rnd(),
        -0.54 - rnd() * 0.47,
        0.149,
        mix(ivy, tip, 0.32 + rnd() * 0.63)
      )
    }
  }
  for (let i = 0; i < 10; ++i) {
    const a = i * 2.39 + 0.17
    const base = pt(trunk[7 + (i % 4)])
    const bend = offset(base, a + 0.2, 1.06, 0.41 + 0.71 * rnd())
    const elbow = offset(bend, a - 0.23, 0.67 + 0.51 * rnd(), rnd() * 0.34)
    const end = offset(elbow, a + 0.27, 1.03, 0.97 + rnd() * 0.31)
    const split = offset(bend, a - 1.14, 1.23, 1.17)
    g.bough(
      [joint(base, 0.304), joint(bend, 0.197), joint(elbow, 0.178), joint(end, 0.071)],
      gain(oak, 0.81 + rnd() * 0.39),
      7,
      rnd,
      0.093
    )
    g.bough([joint(bend, 0.154), joint(split, 0.069)], oldBark, 6, rnd)
    crown(g, rnd, end, 1.11 + 0.64 * rnd(), 0.23 + 0.67 * rnd())
    if (i % 2 === 0) crown(g, rnd, split, 0.89 + 0.51 * rnd(), rnd() * 0.57)
  }
  crown(g, rnd, v(-0.73, 6.62, -1.14), 2.03, 0.81)
  crown(g, rnd, v(1.46, 6.83, 0.93), 1.83, 0.91)
  crown(g, rnd, v(-0.9, 6.98, 1.46), 1.74, 1)
  crown(g, rnd, v(-3.68, 5.87, 0.91), 1.27, 0.53)
  crown(g, rnd, v(-4.96, 5.89, 0.19), 1.42, 0.47)
  crown(g, rnd, v(-5.97, 5.33, 0.21), 0.85, 0.67)
}

/** 从主横枝前方垂下的几团叶冠，框住海湾和屋顶，中间故意留出晴空。 */
function shadeBranches(g: Garden) {
  const rnd = random(48195)
  g.bough(
    [
      [-5.07, 3.55, 0.22, 0.082],
      [-5.42, 3.81, 0.66, 0.067],
      [-5.48, 3.72, 1.57, 0.053],
      [-5.92, 3.54, 2.04, 0.044],
      [-6.38, 3.41, 2.71, 0.021],
    ],
    oldBark,
    6,
    rnd
  )
  const sections: Joint[] = [
    [-6.6, 3.44, 2.23, 0.51],
    [-6.16, 3.36, 2.14, 0.37],
    [-6.65, 3.78, 1.88, 0.61],
    [-5.01, 4.07, 0.14, 0.61],
    [-4.34, 3.99, 0.11, 0.75],
    [-3.61, 4.05, 0.65, 0.79],
    [-2.84, 3.83, 0.16, 0.41],
    [-2.41, 4.14, 0.21, 0.64],
    [0.38, 3.68, 0.74, 0.617],
    [0.91, 3.92, 1.01, 0.87],
  ]
  for (const p of [v(-6.31, 3.27, 2.1), v(-6.64, 3.28, 1.9), v(-6.83, 3.48, 2.23)]) {
    spray(g, rnd, p, 2.31, 0.28, -0.36, 0.132, tip)
    spray(g, rnd, p, 0.86, 0.38, -0.29, 0.14, moss)
  }
  for (const joint of sections) {
    const base = pt(joint),
      r = joint[3]
    const emerald = mix(rgb(0x3f7826), rgb(0x609523), rnd())
    const lime = mix(rgb(0x9ec434), rgb(0xdcf146), rnd())
    g.crown(base, [r * 1.18, r, r], emerald, lime, rnd, 0.051)
    for (let i = 0; i < 4; ++i) {
      const a = i * 2.39 + 0.43
      const center = offset(base, a, r * 0.83, -r * (0.27 + 0.29 * rnd()))
      const size = r * (0.21 + 0.27 * rnd())
      g.crown(center, [1.32 * size, 0.93 * size, size], gain(emerald, 0.91), lime, rnd, 0.063)
      if (i === 0 || i === 3) spray(g, rnd, center, a, r * 0.61, -r * 0.35, 0.117, lime)
    }
  }
}

export function ancientTree() {
  const rnd = random(1293929755)
  const g = new Garden()
  rootFan(g, random(16626))
  boughs(g, rnd)
  shadeBranches(g)
  climber(g, rnd, 3.56, -1.49, 2.52)
  climber(g, rnd, 2.28, 0.67, 1.46)
  climber(g, rnd, 1.22, -1.73, 2.73)
  for (let i = 0; i < 18; ++i) {
    const pos = ring(rnd() * tau, 0.61 + rnd() * 1.39, -0.02)
    g.crown(pos, [0.231, 0.131, 0.212], silt, mix(silt, moss, rnd()), rnd, 0)
  }
  return g.geometry()
}
