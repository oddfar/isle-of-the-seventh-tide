import * as T from 'three'
import { crabBody, crabLeg, crabClaws } from '../flora/fauna/shore-model'
import { mix, rng, TAU, smooth, clamp } from '../engine/math'
import { Carving, color, lerp3, type P3 } from './shapes'

/** 青椰用米制建模，拿在手里时切口朝上。饮口靠正 Z 轴，位于 (0, .081, .043)。 */
const sides = 27
const profile = [
  [0.023, -0.108, '#705225'],
  [0.051, -0.097, '#a58535'],
  [0.076, -0.073, '#b5a135'],
  [0.089, -0.035, '#9fb735'],
  [0.091, 0.002, '#8fac2f'],
  [0.08, 0.044, '#89a839'],
  [0.061, 0.071, '#b1be50'],
  [0.043, 0.081, '#dcd177'],
] as const
function rim(i: number, j: number): P3 {
  const a = (i * TAU) / sides
  const [radius, y] = profile[j]
  const u = j / (profile.length - 1)
  const r = radius * (0.966 + 0.034 * Math.cos(a * 3 + u * 0.44 - 0.44) + 0.005 * Math.sin(a * 7))
  const cut = j === profile.length - 1
  return [
    r * Math.sin(a),
    y + (cut ? -0.0045 * Math.abs(Math.sin(a * 4)) : 0.0018 * Math.sin(a * 5) * Math.sin(u * Math.PI)),
    r * Math.cos(a),
  ]
}

/** 外皮的细纤维、擦痕和切开的果肉共用一批几何。 */
export function openedCoconut() {
  const shell = new Carving(),
    rand = rng(76192)
  const high = profile.length - 1
  for (let i = 0; i < sides; i++) {
    const shade = 0.86 + 0.19 * rand()
    shell.tri([0, -0.108, 0], rim(i + 1, 0), rim(i, 0), '#654327')
    for (let j = 0; j < high; j++) {
      const left = rim(i, j),
        right = rim(i + 1, j),
        a = rim(i, j + 1),
        b = rim(i + 1, j + 1)
      shell.quad(left, right, b, a, color(profile[j][2], shade), color(profile[j + 1][2], shade))
      if (j > 0 && rand() < 0.52) {
        const u = 0.18 + rand() * 0.63
        const stripe = (f: number, h: number): P3 => {
          const p = lerp3(lerp3(left, right, f), lerp3(a, b, f), h)
          p[0] *= 1.008
          p[2] *= 1.008
          return p
        }
        const col = rand() < 0.35 ? '#a78335' : '#cbd658'
        shell.tri(stripe(u, 0.14), stripe(u + 0.082, 0.18), stripe(u + 0.01, 0.47 + rand() * 0.52), col)
      }
    }
    const p = rim(i, high),
      q = rim(i + 1, high)
    const ring = (point: P3, r: number, y: number): P3 => [point[0] * r, point[1] + y, point[2] * r]
    shell.quad(p, q, ring(q, 0.92, 0.0001), ring(p, 0.92, 0.0001), '#d0a45f', '#f3d9a1')
    shell.quad(
      ring(p, 0.92, 0),
      ring(q, 0.92, 0),
      ring(q, 0.752, -0.0012),
      ring(p, 0.752, -0.0012),
      '#fff4d8',
      '#fffce5'
    )
    shell.quad(
      ring(p, 0.752, -0.0012),
      ring(q, 0.752, -0.0012),
      ring(q, 0.74, -0.023),
      ring(p, 0.74, -0.023),
      '#f9e3bb',
      '#957748'
    )
    const water = (v: P3): P3 => [v[0] * 0.746, 0.068, v[2] * 0.746]
    shell.tri([0, 0.068, 0], water(p), water(q), '#b0e1d6', '#78aa97', '#78aa97')
  }
  for (const [x, z, r] of [
    [-0.014, 0.015, 0.006],
    [-0.008, 0.01, 0.002],
    [0.017, -0.014, 0.0021],
  ]) {
    shell.gem([x, 0.0689, z], [r, 0.0005, r * 0.46], '#ffffe8', 31, 0.08, 6, 3)
  }
  const root = new T.Group()
  root.name = '一捧椰汁'
  root.add(shell.mesh(true, true))
  return root
}

/** 石头已在换镜时砸下，椰盖和汁水各自沿抛物线散开。镜头停留再久也不重复撞击。 */
export class BeachCoconut {
  readonly root = new T.Group()
  private body = openedCoconut()
  private lid: T.Mesh
  private pebble: T.Mesh
  private drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshPhongMaterial({
      color: '#c6f7ee',
      emissive: '#87bcc3',
      emissiveIntensity: 0.41,
      specular: '#ffffff',
      shininess: 63,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    38
  )
  private transform = new T.Object3D()
  private droplets: { x: number; z: number; r: number; up: number }[] = []
  private shadows: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = []
  private height = 0.109
  private crab?: ReturnType<typeof beachVisitor>
  constructor() {
    const b = new Carving(),
      stone = new Carving(),
      sand = new Carving(),
      rand = rng(33276)
    const summit = (i: number, r: number, y: number): P3 => [
      Math.sin((i / sides) * TAU) * r,
      y,
      Math.cos((i / sides) * TAU) * r,
    ]
    for (let i = 0; i < sides; i++) {
      const p = rim(i, profile.length - 1),
        q = rim(i + 1, profile.length - 1)
      const l = summit(i, 0.031, 0.094),
        r = summit(i + 1, 0.031, 0.094)
      b.quad(p, q, r, l, color('#aec04d', 0.94 + 0.16 * rand()), '#988932')
      b.tri(l, r, [0, 0.103, 0], '#836429')
      b.tri(q, p, [0, 0.078, 0], '#fff4d8')
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      const end: P3 = [0.043 * Math.sin(a), 0.088 + 0.013 * (i % 2), 0.043 * Math.cos(a)]
      const left: P3 = [0.014 * Math.cos(a), 0.099, -0.014 * Math.sin(a)]
      const right: P3 = [-left[0], left[1], -left[2]]
      b.tri(left, right, end, i % 2 ? '#735225' : '#a1843c', '#927132', '#b29d41')
    }
    b.rod([0, 0.091, 0], [0.008, 0.109, -0.006], 0.011, 0.0081, '#674021', 7, true, '#c7a361')
    this.lid = b.mesh()
    this.lid.geometry.translate(0, -0.086, 0)
    stone.gem([0, 0, 0], [0.064, 0.041, 0.046], '#968987', 93, 0.18, 7, 5)
    stone.gem([0.007, 0.0167, 0.023], [0.02, 0.007, 0.018], '#d2bcb1', 61, 0.14, 6, 3)
    this.pebble = stone.mesh()
    for (let i = 0; i < 72; i++) {
      const a = rand() * TAU,
        r = 0.13 + rand() * 0.31
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r
      const h = 0.0013 + rand() ** 3 * 0.004
      sand.gem(
        [x, 0, z],
        [h * 2.7, h, h * 1.54],
        ['#bc945f', '#f4e3b2', '#c27f56', '#ffebca'][i % 4],
        23 + i,
        0.25,
        5,
        3
      )
    }
    // 几片被潮水推到椰果边的细叶。
    for (let i = 0; i < 4; i++) {
      const tip: P3 = [-0.223 - i * 0.055, 0.002, -0.212 + i * 0.043]
      const base: P3 = [0.023, 0.008, -0.273]
      const m = lerp3(tip, base, 0.43)
      const mid: P3 = [m[0], m[1] + 0.016 + i * 0.006, m[2]]
      for (const s of [-1, 1]) {
        const edge: P3 = [m[0] + s * 0.008, m[1] + 0.008, m[2] + s * 0.014]
        sand.quad(base, edge, tip, mid, s === 1 ? '#8f9b37' : '#a3af4c', '#d4c867')
      }
    }
    this.root.add(this.body, this.lid, this.pebble, this.drops, sand.mesh(false))
    this.drops.frustumCulled = false
    for (let i = 0; i < this.drops.count; i++) {
      const a = TAU * rand(),
        v = 0.19 + 0.56 * rand()
      this.droplets.push({
        x: Math.cos(a) * v,
        z: Math.sin(a) * v,
        r: 0.0022 + 0.004 * rand(),
        up: 0.44 + 1.26 * rand(),
      })
    }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!,
      shadow = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    shadow.addColorStop(0, '#fff')
    shadow.addColorStop(0.57, '#ffffff8e')
    shadow.addColorStop(1, '#fff0')
    ctx.fillStyle = shadow
    ctx.fillRect(0, 0, 64, 64)
    const texture = new T.CanvasTexture(canvas)
    for (let i = 0; i < 4; i++) {
      const shade = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshBasicMaterial({ color: '#68371b', transparent: true, depthWrite: false, map: texture })
      )
      shade.rotation.x = -Math.PI * 0.5
      this.root.add(shade)
      this.shadows.push(shade)
    }
    this.pose(0, 0)
  }
  pose(line: number, t: number) {
    const guest = this.shadows[3]
    if ((line === 0 && t > 0) || (line === 1 && t < 0.84)) {
      this.crab ??= beachVisitor(this.root)
      this.crab.walk(line, t)
      guest.visible = true
      guest.position.copy(this.crab.root.position)
      guest.position.y = 0.006
      guest.scale.set(0.161, 0.111, 1)
      guest.material.opacity = 0.61
    } else {
      guest.visible = false
      if (this.crab) this.crab.root.visible = false
    }
    const open = line > 0,
      age = open ? t : 0
    this.body.visible = line < 2
    this.body.position.y = this.height + (open ? 0.006 * Math.sin(age * 28) * Math.exp(-5 * age) : 0)
    this.body.rotation.z = open ? -0.064 * Math.sin(age * 19) * Math.exp(-age * 3.1) : 0
    const u = clamp(age / 0.466),
      bounce = Math.sin(clamp((age - 0.466) / 0.171) * Math.PI)
    this.lid.position.set(
      -0.112 * u - 0.054 * smooth(0.466, 0.77, age),
      mix(this.height + 0.086, 0.021, u) + 0.158 * 4 * u * (1 - u) + 0.032 * bounce,
      -0.026 * u
    )
    this.lid.rotation.set(-1.3 * u, 0.56 * u, Math.PI * 0.9 * u + 0.34 * bounce)
    const stone = clamp(age / 0.243),
      rock = Math.sin(clamp((age - 0.243) / 0.116) * Math.PI)
    if (open) {
      this.pebble.position.set(
        0.03 + 0.16 * stone + 0.033 * smooth(0.24, 0.39, age),
        mix(0.238, 0.041, stone) + 0.34 * stone * (1 - stone) + 0.023 * rock,
        0.052 * stone
      )
      this.pebble.rotation.z = stone * 3.03
    } else {
      this.pebble.position.set(0.201, 0.039, 0.037)
      this.pebble.rotation.z = -0.09
    }
    for (const [i, obj] of [this.body, this.pebble, this.lid].entries()) {
      const shade = this.shadows[i]
      shade.position.set(obj.position.x, 0.0028, obj.position.z)
      const alpha = i === 0 ? 1 : 1 - smooth(0.056, 0.25, obj.position.y)
      shade.visible = obj.visible && (i !== 2 || open) && alpha > 0.005
      shade.material.opacity = 0.79 * alpha
      shade.scale.setScalar(i === 0 ? 0.296 : i === 1 ? 0.176 : 0.125)
    }
    this.drops.visible = line === 1 && age < 0.56
    if (!this.drops.visible) return
    for (const [i, d] of this.droplets.entries()) {
      const step = Math.max(0, age - (i % 7) * 0.004),
        m = this.transform
      const y = this.height + 0.08 + d.up * step - 4.91 * step * step
      const r = d.r * smooth(0.002, 0.04, y)
      m.position.set(d.x * (step + 0.02), Math.max(y, 0), d.z * (step + 0.02))
      m.scale.set(r, r * (1.3 + Math.abs(d.up - step * 9.82) * 0.36), r)
      m.updateMatrix()
      this.drops.setMatrixAt(i, m.matrix)
    }
    this.drops.instanceMatrix.needsUpdate = true
  }
}

/** 同一片海岸的潮蟹探出双钳，石头落地后横着跑掉。只在椰子特写内更新。 */
function beachVisitor(parent: T.Group) {
  const root = new T.Group(),
    skin = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  root.name = '偷看小蟹'
  const body = new T.Mesh(crabBody(false), skin),
    claws = new T.Mesh(crabClaws(false), skin)
  body.castShadow = claws.castShadow = true
  root.add(body, claws)
  const toes = new T.InstancedMesh(crabLeg(false), skin, 8)
  const leg = new T.Object3D()
  toes.frustumCulled = false
  root.add(toes)
  root.scale.setScalar(0.0069)
  root.rotation.y = Math.PI - 0.26
  parent.add(root)
  const walk = (line: number, t: number) => {
    const start = smooth(0.14, 1.34, t),
      flee = smooth(0.045, 0.682, t)
    const walk = line === 0 ? Math.sin(start * Math.PI) : Math.sin(flee * Math.PI)
    const age = line === 0 ? t : 1.55 + t
    const warn = smooth(0.6, 1.82, age)
    root.visible = true
    root.position.set(
      line === 0 ? 0.285 - 0.145 * start : 0.14 + 0.752 * flee,
      0.026 + 0.002 * walk * Math.cos(age * 53),
      line === 0 ? -0.069 - 0.032 * start : -0.101 - 0.23 * flee
    )
    claws.position.set(0, 0.03, -1.43)
    claws.rotation.set(0.16 * Math.sin(age * 3.78) + warn * 0.48, 0, 0.13 * Math.sin(age * 3.4))
    let k = 0
    for (const dir of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const cycle = age * (line === 0 ? 26 : 53) + (i % 2) * Math.PI + dir * 1.38
        leg.position.set(dir * 3.34, -0.42, -0.97 + i * 0.96)
        leg.rotation.set(
          0,
          (dir < 0 ? Math.PI : 0) + dir * ((1.5 - i) * 0.37 + walk * 0.16 * Math.cos(cycle)),
          0.221 * walk * Math.max(0, Math.sin(cycle)),
          'YXZ'
        )
        leg.updateMatrix()
        toes.setMatrixAt(k++, leg.matrix)
      }
    toes.instanceMatrix.needsUpdate = true
  }
  return { root, walk }
}
