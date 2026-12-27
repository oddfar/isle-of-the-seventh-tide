import * as T from 'three'
import { gap, rng, TAU } from '../engine/math'
import type { Collision } from '../engine/collision'
import { Carving, color, lerp3, type P3 } from '../world/shapes'
import { ContactShadows } from '../world/occlusion'
import { oldGate, plaque } from './gate'
import { floorY, marks, post, windings } from './layout'
import { type Envelope, collected, envelopes } from './letters'

const wood = '#82523b',
  red = '#b55237',
  teal = '#1e5052',
  bronze = '#b6793d',
  brass = '#e9b564',
  bone = '#d2c7a6'
const dark = '#422c2a',
  sand = '#e9d4a3'
export const resting: Record<Envelope, P3> = {
  rib: [10.35, 4.173, -7.46],
  hold: [31.99, 0.922, -1.7],
  cascade: [50.2, 3.831, -19.67],
}

/** 信封的折边、封蜡和各自的来历都做在同一个网格里。 */
function lostEnvelope(id: Envelope) {
  const b = new Carving()
  b.block([0, -0.003, 0], [0.472, 0.021, 0.298], '#cba475')
  b.block([0, 0.006, -0.001], [0.472, 0.013, 0.296], sand)
  for (const s of [-1, 1]) {
    b.tri([s * 0.236, 0.013, -0.149], [0, 0.013, 0.023], [s * 0.236, 0.013, 0.149], '#e8c58a')
    b.rod([s * 0.233, 0.013, 0.145], [s * 0.041, 0.013, 0.024], 0.0016, 0.0019, '#b18558', 4, false)
  }
  b.tri([-0.236, 0.014, -0.149], [0, 0.014, 0.049], [0.236, 0.014, -0.149], '#b08051')
  b.tri([-0.236, 0.016, -0.149], [0, 0.016, 0.041], [0.236, 0.016, -0.149], '#ffebbb')
  // 蜡面上的铜色贝纹在三个年代里都一样。
  b.gem([0, 0.02, 0.042], [0.051, 0.011, 0.048], '#ad3325', 11, 0.12, 12, 4)
  b.rod([0, 0.023, 0.042], [0, 0.034, 0.042], 0.037, 0.036, '#d7482e', 14)
  for (let j = -2; j <= 2; j++) {
    const a = 0.47 * j
    b.rod(
      [0.002 * j, 0.035, 0.057],
      [Math.sin(a) * 0.024, 0.035, 0.048 - Math.cos(a) * 0.028],
      0.001,
      0.0027,
      '#ffb964',
      4,
      false
    )
  }
  if (id === 'rib') {
    for (const [x, z, r] of [
      [-0.18, -0.095, 0.037],
      [-0.139, -0.059, 0.018],
      [-0.195, -0.045, 0.011],
      [0.173, 0.104, 0.017],
    ]) {
      b.gem([x, 0.0166, z], [r, 0.0013, r * 0.86], '#d2a360', Math.round(x * 1000), 0.23, 9, 2)
    }
    b.tri([-0.037, 0.035, 0.061], [-0.011, 0.035, 0.073], [-0.02, 0.035, 0.054], '#76211f')
  } else if (id === 'hold') {
    for (const x of [-0.204, 0.205]) {
      b.rod([x, 0.019, -0.148], [x, 0.019, 0.148], 0.0032, 0.0032, '#962f22', 6)
      for (let j = 0; j < 9; j++) {
        const z = 0.03 * j - 0.127
        b.rod([x - 0.012, 0.018, z], [x + 0.012, 0.023, z + 0.014], 0.0038, 0.0036, '#e55135', 5)
      }
    }
  } else {
    b.rod([0.172, 0.022, 0.085], [0.117, 0.022, -0.047], 0.002, 0.0029, '#796238', 5)
    b.tri([0.158, 0.023, 0.041], [0.119, 0.023, 0.038], [0.103, 0.023, 0.007], '#95842c')
    for (let j = 0; j < 7; j++) {
      const a = (TAU * j) / 7
      b.gem(
        [0.117 + 0.029 * Math.sin(a), 0.025, -0.047 + 0.029 * Math.cos(a)],
        [0.019, 0.006, 0.019],
        j % 2 ? '#ffbf35' : '#ffce5c',
        j,
        0.12,
        7,
        2
      )
    }
    b.rod([0.117, 0.023, -0.047], [0.117, 0.034, -0.047], 0.019, 0.014, '#a24e16', 9)
  }
  return b.mesh()
}

function fallenWhale(b: Carving) {
  const rand = rng(208),
    ivory = '#cfc3a0'
  // 椎骨的骨突沿弧线逐渐变窄。每对肋骨相反弯曲，在浅滩上围出一条天然走廊。
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      x = 7.6 + Math.sin(t * 5.4) * 0.68,
      z = -12.5 + 10.6 * t,
      y = floorY(x, z)
    const k = 1.28 - 0.67 * t
    const a: P3 = [x, y + 0.17, z],
      c: P3 = [x + 0.04, y + 0.21, z + 0.28]
    b.rod(a, c, 0.21 * k, 0.19 * k, bone, 7)
    b.rod([x, y + 0.27, z + 0.14], [x + 0.07, y + 0.56 * k + 0.14, z + 0.26], 0.121 * k, 0.063 * k, ivory, 5)
    b.rod([x - 0.38 * k, y + 0.23, z + 0.14], [x + 0.37 * k, y + 0.23, z + 0.14], 0.101 * k, 0.092 * k, ivory, 6)
    if (i > 18 || i % 2 === 1) continue
    for (const s of [-1, 1]) {
      const ray = s > 0 ? 4.47 : 2.16
      const w = ray * (1 - 0.38 * t),
        scale = (0.75 + 0.32 * Math.sin((0.12 + t) * Math.PI)) * w
      rand() // 保留这一对骨突用掉的随机数，后续肋骨形态保持一致。
      let prev: P3 = [x, y + 0.18, z + 0.12]
      for (let j = 1; j <= 12; j++) {
        const theta = (j / 12) * Math.PI * (0.73 + 0.16 * rand() * 0.1)
        const q: P3 = [
          x + s * scale * Math.sin(theta) * 0.89,
          y + 0.19 + scale * (1 - Math.cos(theta)) * 0.54,
          z - 0.34 * theta + 0.21,
        ]
        const radius = 0.116 * k * (1 - j / 19)
        b.rod(prev, q, radius, radius * 0.98, color(bone, 0.88 + 0.13 * rand()), 6, false)
        prev = q
      }
      b.gem(prev, [0.057, 0.042, 0.053], ivory, i, 0.12, 5, 3)
    }
  }
  // 头骨的上颌、眼窝和下颌分为三条长弧。
  for (const s of [-1, 1]) {
    b.gem([7.24 + s * 0.52, 3.53, -12.54], [0.74, 0.61, 1.08], bone, s * 706, 0.13, 7, 5)
    b.gem([7.22 + s * 1.04, 3.76, -12.64], [0.25, 0.236, 0.34], '#554d45', s * 377, 0.06, 7, 4)
    for (const high of [0, 1]) {
      let p: P3 = [7.22 + s * 0.79, 3.49 + high * 0.35, -12.63]
      for (let j = 1; j <= 7; j++) {
        const t = j / 7,
          r = 0.14 * (1 - t * 0.72)
        const q: P3 = [7.22 + s * (1 - t) * 0.85, 3.49 + high * 0.38 - 0.27 * t, -12.72 - t * 3.1]
        b.rod(p, q, r + 0.03, r, ivory, 5)
        p = q
      }
    }
  }
}

function wreck(b: Carving, solids: Collision) {
  // 翻倒的邮船压在浅滩上，破开的舷侧给人留出跨过船肋的缺口。
  for (const s of [-1, 1]) {
    const hull = (t: number, u: number): P3 => [
      32 + (t - 0.5) * 7.42,
      0.14 + 0.72 * u + 0.34 * (1 - Math.sin(Math.PI * t)) ** 2,
      -2.62 + s * Math.sin(t * Math.PI) ** 0.62 * (0.76 + 0.29 * u),
    ]
    for (let i = 0; i < 17; i++) {
      const t = i / 17,
        e = (i + 1) / 17
      if (s > 0 && i > 5 && i < 12) continue
      for (let j = 0; j < 4; j++) {
        if (j > 1 && i === 5 && s > 0) continue
        const v = j / 4,
          w = (j + 0.94) / 4
        const col = j === 3 ? teal : j % 2 === 1 ? '#795644' : '#8c664a'
        b.quad(hull(t, v), hull(t, w), hull(e, w), hull(e, v), col, color(col, 1.04))
      }
      const top = hull(t, 1.02),
        next = hull(e, 1.02)
      b.rod(top, next, 0.044, 0.044, '#c79b61', 5, false)
      if (i % 2 === 0) b.rod(hull(t, 0.04), [top[0], top[1] + 0.11, top[2]], 0.063, 0.043, dark, 5)
    }
  }
  for (let i = 0; i < 18; i++) {
    const t = (i + 0.5) / 18
    b.block(
      [32 + (t - 0.5) * 7.24, 0.214, -2.62],
      [0.388, 0.076, 1.63 * Math.sin(t * Math.PI) ** 0.59],
      i % 3 === 0 ? wood : '#614737'
    )
  }
  b.block([33.88, 0.75, -2.52], [0.24, 2.38, 0.22], wood, -0.14, -0.38)
  b.rope([34.27, 1.76, -2.46], [35.42, 1.19, -2.55], 0.45, 0.031, sand)
  b.block([34.16, 1.23, -2.36], [0.21, 0.31, 0.072], red, 0, -0.34)
  for (const s of [-1, 1])
    solids.box({ x: 32 + s * 2.35, z: -2.61, w: 2.06, d: 1.04, from: -0.21, to: 1.09 }, '沉船断舷')
}

function waterwheel(solids: Collision) {
  const b = new Carving(),
    rim = '#6b4839',
    hub = '#a2683a'
  for (const s of [-1, 1]) {
    const v = s * 0.61
    for (let i = 0; i < 20; i++) {
      const p = (TAU * i) / 20,
        q = p + TAU / 20
      const arc = (a: number, r: number): P3 => [Math.cos(a) * r, Math.sin(a) * r, v]
      const a = arc(p, 3),
        c = arc(q, 3)
      b.rod(a, c, 0.154, 0.153, rim, 7, false)
      b.rod(arc(p, 2.7), arc(q, 2.7), 0.063, 0.063, bronze, 6, false)
      b.rod([a[0], a[1], v], [a[0], a[1], v + s * 0.19], 0.079, 0.057, brass, 6)
      if (i % 2 === 0) b.rod(arc(p, 0.3), arc(p, 3.16), 0.132, 0.119, '#79523a', 6, false)
      if (s === 1) b.block([a[0] * 1.029, a[1] * 1.029, 0], [0.57, 0.14, 1.43], wood, 0, p + 0.17)
    }
  }
  b.rod([0, 0, -0.97], [0, 0, 1.14], 0.46, 0.46, hub, 12)
  b.rod([0, 0, 0.81], [0, 0, 0.98], 0.51, 0.59, bronze, 12)
  b.rod([0, 0, 1.1], [0, 0, 1.23], 0.36, 0.3, brass, 10)
  const mesh = b.mesh()
  mesh.position.set(57.28, 4.91, -8.5)
  mesh.rotation.order = 'YXZ'
  mesh.rotation.y = -0.905
  solids.box({ x: 57.28, z: -8.5, w: 6.64, d: 1.4, yaw: -0.905, from: 0.55, to: 8.45 }, '发电水轮')
  return mesh
}

function postalLights(b: Carving, c: Carving) {
  // 洞口至信局的索道。每一串灯之间保留暗部，以便从地面读清轮廓。
  const loops: P3[][] = [
    [
      [26, 9.5, 15.2],
      [15.42, 8.4, 6.1],
      [12.52, 8.83, -7.1],
      [19.71, 7.53, -16.93],
      [25.7, 7.62, -19.37],
    ],
    [
      [38.24, 9.19, 13.69],
      [49.48, 8.4, 8.73],
      [53, 8.14, -1.9],
      [50.25, 8.4, -12.56],
      [42.56, 7.75, -17.35],
      [38.44, 7.14, -20.4],
    ],
  ]
  for (const line of loops) {
    let prev: P3 | undefined
    for (const p of line) {
      const base = floorY(p[0], p[2])
      b.rod([p[0], base - 0.5, p[2]], p, 0.134, 0.097, wood, 7)
      b.rod([p[0], p[1] - 0.15, p[2]], p, 0.14, 0.12, brass, 7)
      if (prev) {
        const dist = Math.hypot(p[0] - prev[0], p[2] - prev[2])
        const sag = 0.121 * dist
        const n = Math.max(2, Math.floor(dist * 0.53))
        b.rope(prev, p, sag, 0.025, dark, 15)
        for (let l = 0; l < n; l++) {
          const t = (l + 0.5) / n
          const a = lerp3(prev, p, t)
          a[1] -= sag * Math.sin(Math.PI * t)
          const [x, y, z] = a
          b.rod(a, [x, y - 0.22, z], 0.024, 0.027, '#59422e', 4)
          b.rod([x, y - 0.245, z], [x, y - 0.17, z], 0.12, 0.052, bronze, 6)
          c.gem([x, y - 0.37, z], [0.125, 0.16, 0.125], '#ffd28b', l, 0.04, 6, 4)
        }
      }
      prev = p
    }
  }
}

export function relics(solids: Collision) {
  const b = new Carving(),
    lit = new Carving(),
    root = new T.Group()
  const rand = rng(941735),
    shadow = new ContactShadows(floorY)
  const gate = oldGate(true)
  gate.rotation.y = Math.PI
  gate.position.set(32, 6.1, 22.94)
  root.add(gate)
  solids.box({ x: 32, z: 23.61, w: 5.66, d: 2.12, from: 4.7, to: 9.6 }, '上行石阶')
  fallenWhale(b)
  wreck(b, solids)
  postalLights(b, lit)
  const wheel = waterwheel(solids)
  root.add(wheel)
  const pegs: [[number, number], number, string][] = [
    [[34.24, 15.22], 0.22, '机房　→'],
    [[29.51, 15.35], -0.25, '←　鲸骨滩'],
    [[51.3, -1.41], -0.83, '流萤瀑'],
    [[29.32, -14.87], 0.17, '收寄处'],
    [[13, -10.51], 0.82, '邮局　→'],
    [[39.56, -15.86], 0.05, '←　邮局'],
  ]
  for (const [[x, z], yaw, title] of pegs) {
    const y = floorY(x, z)
    const panel = plaque(title, 1.44, 0.392, '#584134')
    panel.position.set(x + 0.083 * Math.sin(yaw), y + 1.23, z + 0.083 * Math.cos(yaw))
    panel.rotation.y = yaw
    b.block([x, y + 0.68, z], [0.115, 1.58, 0.11], wood)
    b.block([x, y + 1.23, z], [1.55, 0.46, 0.13], wood, yaw)
    root.add(panel)
  }
  // 桥上的旧灯和半埋的栈板给高度差提供参照。
  for (const [k, path] of windings.entries()) {
    for (let j = 1; j < path.length; j++) {
      const p = path[j - 1],
        q = path[j],
        d = gap(p, q)
      const dx = (q[0] - p[0]) / d,
        dz = (q[1] - p[1]) / d
      if ((k === 2 && j % 2 === 1) || (k !== 2 && j % 3 === 1)) {
        const s = (j % 3 ? 1 : -1) * 1.62
        const x = p[0] + dz * s,
          z = p[1] - dx * s,
          y = floorY(x, z)
        if (
          y < -0.41 ||
          Math.hypot(x - 32, z + 24) < 7 ||
          Math.hypot(x - 32, z - 15) < 4 ||
          Math.hypot(x - 55.5, z + 4.75) < 3.02 ||
          envelopes.some((id) => gap(marks[id], [x, z]) < 2)
        )
          continue
        const h = 0.68 + 0.33 * rand()
        b.rod([x, y - 0.44, z], [x, y + h, z], 0.074, 0.067, wood, 6)
        b.rod([x, y + h - 0.14, z], [x, y + h, z], 0.072, 0.081, bronze, 6)
        b.rod([x, y + h, z], [x, y + h + 0.063, z], 0.153, 0.14, teal, 6)
        lit.rod([x, y + h + 0.061, z], [x, y + h + 0.31, z], 0.09, 0.12, k === 2 ? '#89f4e3' : '#ffb55d', 6)
        b.rod([x, y + h + 0.31, z], [x, y + h + 0.44, z], 0.176, 0.041, teal, 6)
        shadow.add(x, z, 0.58, 0.61, 0.51, 7)
      }
      if (k === 2 || j % 10 > 5 || gap(p, post) < 8) continue
      const total = Math.ceil(d / 0.41)
      for (let i = 0; i < total; i++) {
        const x = p[0] + (dx * d * i) / total,
          z = p[1] + (dz * d * i) / total,
          y = floorY(x, z)
        const h = (dx1: number, dz1: number) => floorY(x + dx1, z + dz1)
        const pitch = Math.atan2(h(dx * 0.21, dz * 0.21) - h(-dx * 0.21, -dz * 0.21), 0.42)
        const roll = Math.atan2(h(dz * 0.21, -dx * 0.21) - h(-dz * 0.21, dx * 0.21), 0.42)
        b.block(
          [x, y - 0.052, z],
          [1.76 + rand() * 0.36, 0.164, (0.51 * d) / total + 0.082],
          color(wood, 0.63 + rand() * 0.48),
          Math.atan2(dx, dz),
          roll,
          -pitch
        )
      }
    }
  }
  // 来信随读档与投递自动复位。取走信件之后保留箱子与地名标志。
  const papers = envelopes.map((id, i) => {
    const [x, y, z] = resting[id],
      tone = i === 0 ? '#64e3bb' : i === 1 ? '#ff8b67' : '#ffda79'
    b.block([x, y - 0.395, z], [0.99, 0.698, 0.694], i === 0 ? teal : wood)
    for (const s of [-1, 1]) {
      b.block([x, y - 0.395 + s * 0.316, z], [1.041, 0.081, 0.761], dark)
      b.block([x + s * 0.34, y - 0.395, z], [0.094, 0.738, 0.722], bronze)
    }
    b.block([x, y - 0.384, z + 0.374], [0.21, 0.18, 0.046], brass)
    for (const s of [-1, 1]) {
      for (const u of [-1, 1]) {
        b.rod(
          [x + s * 0.34, y - 0.03, z + u * 0.276],
          [x + s * 0.34, y - 0.017, z + u * 0.276],
          0.023,
          0.018,
          brass,
          7
        )
      }
    }
    // 投递后的箱盖上留着封蜡压过的痕迹。
    b.rod([x, y - 0.039, z + 0.036], [x, y - 0.036, z + 0.036], 0.052, 0.046, '#221b19', 10)
    const relic = lostEnvelope(id)
    relic.position.set(x, y - 0.024, z)
    relic.rotation.y = 0.27 * (i % 2 ? 1 : -1)
    const sparkle = new T.Mesh(new T.OctahedronGeometry(0.068), new T.MeshBasicMaterial({ color: tone }))
    sparkle.position.set(x, y + 0.22, z)
    root.add(relic, sparkle)
    shadow.add(x, z, 0.92, 0.79, 0.78, 11)
    if (id === 'hold') {
      for (const s of [-1, 1]) solids.box({ x: x + s * 0.33, z, w: 0.28, d: 0.68, from: y - 0.92, to: y }, '邮船底舱')
    } else solids.box({ x, z, w: 0.94, d: 0.66, from: y - 0.77, to: y }, '退信箱')
    return { relic, sparkle, id, y }
  })
  const staticMesh = b.mesh(false, true)
  const fixture = lit.mesh(false, false, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  staticMesh.name = '旧邮路 · 鲸骨、轮机与沉船'
  root.add(staticMesh, fixture, shadow.finish())
  let angle = 0
  return {
    root,
    update(time: number, dt: number, power: number, once: string[], reading?: string, focus?: string) {
      angle += dt * power * 0.53
      wheel.rotation.z = angle
      for (const { relic, sparkle, id, y } of papers) {
        relic.visible = reading !== id && !once.includes(collected(id))
        sparkle.visible = relic.visible && focus !== id
        sparkle.rotation.y = time * 2.46
        sparkle.position.y = y + 0.23 + 0.076 * Math.sin(time * 2.18)
      }
    },
  }
}
