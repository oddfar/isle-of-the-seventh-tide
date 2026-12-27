import * as T from 'three'
import { cubic, pigment } from '../../actors/shape'
import { clamp, mix, smooth, TAU } from '../../engine/math'
import { HartSkin, palette as c } from './skin'
import { shoulder } from './coat'

export type Ground = (x: number, z: number) => number
const down = new T.Vector3(0, -1, 0)

/** 局部骨骼为厘米，地形与根部为米。将脚尖采样到当前朝向下的真实地面。 */
export class Footing {
  private ground: Ground = () => 0
  private readonly origin = new T.Vector3()
  c = 1
  s = 0
  reset(root: T.Group, ground: Ground) {
    this.origin.copy(root.position)
    this.c = Math.cos(root.rotation.y)
    this.s = -Math.sin(root.rotation.y)
    this.ground = ground
  }
  height(x: number, z: number) {
    const u = this.origin.x + 0.01 * (x * this.c - z * this.s)
    const v = this.origin.z + 0.01 * (z * this.c + x * this.s)
    return (this.ground(u, v) - this.origin.y) * 100
  }
  world(p: T.Vector3, out: T.Vector3) {
    out.x = this.origin.x + 0.01 * (p.x * this.c - p.z * this.s)
    out.z = this.origin.z + 0.01 * (p.z * this.c + p.x * this.s)
  }
  local(p: T.Vector3, out: T.Vector3) {
    const x = (p.x - this.origin.x) * 100,
      z = (p.z - this.origin.z) * 100
    out.x = x * this.c + z * this.s
    out.z = z * this.c - x * this.s
  }
}

export type Motion = {
  phase: number
  delta: number
  stride: number
  stance: number
  amount: number
  trot: number
  bound: number
  drink: number
  bow: number
  heading: number
  turn: number
  forward: number
  lateral: number
  curvature: number
  release: number
  lock: boolean
}

/** 同一批次写腹底软影和四个蹄印，地形翻折处使用脚下切平面。 */
export function hartShadow() {
  const shape = new T.CircleGeometry(1, 18)
  shape.rotateX(-Math.PI * 0.5)
  const rgba = new Float32Array(shape.attributes.position.count * 4)
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 0.033
    rgba[i + 1] = 0.059
    rgba[i + 2] = 0.091
    rgba[i + 3] = i === 0 ? 0.391 : 0
  }
  shape.setAttribute('color', new T.BufferAttribute(rgba, 4))
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexColors: true,
    forceSinglePass: true,
  })
  const mesh = new T.InstancedMesh(shape, mat, 5)
  mesh.name = '拾月 · 蹄边软影'
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1.92)
  mesh.count = 0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const frame = new T.Matrix4()
  function shade(floor: Footing, x: number, z: number, w: number, r: number) {
    const sx = (floor.height(x + w, z) - floor.height(x - w, z)) * 0.005
    const sz = (floor.height(x, z + r) - floor.height(x, z - r)) * 0.005
    const y = floor.height(x, z) * 0.01 + (w > 10 ? 0.013 : 0.003)
    frame.set(w * 0.01, 0, 0, x * 0.01, sx, 1, sz, y, 0, 0, r * 0.01, z * 0.01, 0, 0, 0, 1)
    mesh.setMatrixAt(mesh.count++, frame)
  }
  function begin(floor: Footing) {
    mesh.count = 0
    shade(floor, 0, -1.7, 31.7, 63.4)
  }
  function end() {
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, shade, begin, end }
}

function boneAxis(leg: T.Bone, from: T.Vector3, to: T.Vector3, nominal: number, d: T.Vector3) {
  d.subVectors(to, from)
  leg.position.copy(from)
  leg.scale.y = Math.max(0.31, d.length() / nominal)
  leg.quaternion.setFromUnitVectors(down, d.normalize())
}

/** 一条腿采用连续的环形断面，从臀肌或肩胛滑到蹄冠。关节两侧共享法线和皮肤。 */
function tendon(
  skin: HartSkin,
  base: T.Bone,
  body: T.Bone,
  top: T.Bone,
  radius: T.Bone,
  cannon: T.Bone,
  foot: T.Bone,
  rear: boolean,
  side: number,
  upper: number,
  mid: number,
  lower: number
) {
  const ankle = -upper - mid,
    heel = ankle - lower
  // 从蹄冠、系部、球节、管骨到腕或飞节的剖面。后肢的跟骨突起略高于飞节。
  const shape = [
    [heel - 5.67, 1.63, 1.87, -2.87],
    [heel - 4.37, 2.13, 2.29, -2.4],
    [heel - 2.94, 1.71, 1.96, -1.62],
    [heel - 1.42, 1.74, 2.12, -0.78],
    [heel + 0.11, 2.09, 2.4, -0.17],
    [heel + 2.01, 2.01, 2.21, 0.04],
    [heel + 5.73, 1.46, 1.74, 0.01],
    [heel + lower * 0.53, 1.42, 1.64, 0.01],
    [ankle - 5.74, 1.55, 1.89, -0.06],
    [ankle - 2.51, 1.87, 2.32, -0.06],
    [ankle - 0.13, 2.16, 2.42, 0.01],
    [ankle + 1.79, 2.18, rear ? 3.13 : 2.41, rear ? 0.85 : 0.06],
    [ankle + 4.31, 1.98, rear ? 2.54 : 2.26, rear ? 0.47 : 0.19],
    [ankle + 7.86, 1.87, 2.21, 0.28],
    [ankle + mid * 0.53, 2.31, 2.81, 0.32],
    [-upper - 8.47, 2.96, 3.54, 0.18],
    [-upper - 4.16, 3.66, 4.14, 0.11],
    [-upper - 1.29, 3.83, 4.13, 0.14],
    [-upper + 0.79, 3.74, 4.04, 0.28],
    [-upper + 3.46, 3.76, 4.47, 0.31],
  ]
  if (rear) shape.push([-20.93, 4.91, 7.27, 0.69], [-17.46, 5.83, 9.41, 0.84])
  else shape.push([-14.7, 4.45, 5.21, 0.31])
  const width = skin.low ? 10 : 17
  const start = skin.shape.count
  skin.part(top, (b) => {
    const tint = new T.Color()
    const rows = (shape.length - 1) * (skin.low ? 1 : 2)
    b.grid(width, rows, (u, t) => {
      const a = TAU * u,
        h = Math.cos(a),
        q = Math.sin(a)
      const y = cubic(shape, t, 0)
      const x = Math.max(0.04, cubic(shape, t, 1)) * q
      const z = cubic(shape, t, 3) + Math.max(0.04, cubic(shape, t, 2)) * h
      const inner = smooth(-0.04, -0.76, q * side)
      const sock = smooth(heel + 15.3, heel + 8.1, y + 0.91 * Math.cos(3 * a))
      const shadow = smooth(0.56, 1, h * (rear ? 1 : -1)) * smooth(-upper + 5.1, -upper - 8.1, y)
      const light = smooth(0.31, 0.94, h) * smooth(1, -22, y)
      tint.copy(pigment(c.honey)).lerp(pigment(c.coat), smooth(-upper, 5, y) * 0.87)
      tint.lerp(pigment(c.russet), shadow * 0.57)
      tint.lerp(pigment(c.cream), Math.max(sock, 0.63 * inner, 0.4 * light))
      b.v(x, y, z, tint, 0.829 + 0.104 * t + 0.045 * h + 0.084 * inner)
    })
  })
  skin.seam(start, (_x, y, _z) => {
    const at = y - top.position.y
    if (at > -upper + 5.86) return [top, body, smooth(-upper + 5.86, rear ? -2.14 : -8.14, at)]
    if (at > -upper - 10.1) return [radius, top, smooth(-upper - 6.1, -upper + 5.86, at)]
    if (at > ankle - 8.4) return [cannon, radius, smooth(ankle - 4.21, ankle + 5.3, at)]
    return [foot, cannon, smooth(heel - 2.34, heel + 3.61, at)]
  })
  shoulder(skin, base, body, top, rear, side, skin.shape.count - width, width)
}

function hoof(skin: HartSkin, bone: T.Bone) {
  skin.part(bone, (b) => {
    for (const s of [-1, 1]) {
      const f = b.count
      b.loft(
        c.dusk,
        [
          [-8.34, 1.17, 3.24, 1.24 * s, -3.91, 0.73],
          [-8.11, 1.21, 3.86, 1.33 * s, -4.47, 0.76],
          [-7.47, 1.24, 3.64, 1.29 * s, -4.29],
          [-6.34, 1.34, 3.27, 1.27 * s, -3.94],
          [-4.62, 1.24, 2.47, 1.07 * s, -3.12],
          [-4.16, 0.82, 1.61, 0.99 * s, -2.83],
          [-3.97, 0.05, 0.06, 0.92 * s, -2.59],
        ],
        skin.low ? 7 : 10
      )
      b.transform(f, (p) => {
        p.x -= s * (p.z + 3.7) * 0.034
      })
      b.stroke(
        c.cocoa,
        [
          [s * 1.04, -0.77, 1.13, 0.37],
          [s * 1.21, -1.56, 1.42, 0.47],
          [s * 1.22, -2.75, 1.07, 0.03],
        ],
        [1, 0, 0],
        5,
        1
      )
      if (!skin.low)
        b.stroke(
          0x9b6951,
          [
            [s * 1.16, -4.65, -5.34, 0.039],
            [s * 1.58, -5.1, -5.66, 0.157],
            [s * 1.81, -5.34, -5.23, 0.037],
          ],
          [0, 1, 0],
          4,
          1
        )
    }
  })
}

/** 在肩胛、肘、腕与蹄之间求解三段链条。后腿的膝和跗关节按相反方向折叠。 */
export function buildLeg(skin: HartSkin, base: T.Bone, body: T.Bone, rear: boolean, side: number) {
  const limb = (side < 0 ? '左' : '右') + (rear ? '后' : '前')
  const x = (rear ? 11.71 : 11.86) * side,
    y = rear ? 82.61 : 77.52,
    z = rear ? 40.99 : -42.19
  const upper = rear ? 29.5 : 22.45,
    mid = rear ? 29.92 : 26.17,
    lower = rear ? 26.9 : 22.87
  const top = skin.bone(base, limb + (rear ? '股骨' : '上臂'), x, y, z)
  const radius = skin.bone(base, limb + (rear ? '胫骨' : '前臂'), x, y - upper, z)
  const cannon = skin.bone(base, limb + (rear ? '跖骨' : '掌骨'), x, y - upper - mid, z)
  const hoofBone = skin.bone(base, limb + '蹄', x, y - upper - mid - lower, z)
  tendon(skin, base, body, top, radius, cannon, hoofBone, rear, side, upper, mid, lower)
  hoof(skin, hoofBone)
  const first = new T.Vector3(),
    elbow = new T.Vector3(),
    knee = new T.Vector3(),
    heel = new T.Vector3()
  const paw = new T.Vector3(),
    anchor = new T.Vector3(),
    pinned = new T.Vector3()
  const axis = new T.Vector3(),
    cross = new T.Vector3(),
    temp = new T.Vector3()
  let onFoot = false,
    adjustX = 0,
    adjustZ = 0,
    track = -1
  function pose(origin: T.Vector3, m: Motion, floor: Footing, shade: ReturnType<typeof hartShadow>) {
    const walk = rear ? (side < 0 ? 0 : 0.5) : side < 0 ? 0.26 : 0.76
    const trot = rear ? (side < 0 ? 0 : 0.5) : side < 0 ? 0.5 : 1
    const run = rear ? (side < 0 ? 0 : 0.1) : side < 0 ? 0.46 : 0.56
    const begin = mix(mix(walk, trot, m.trot), run, m.bound)
    // 过渡步态时只在提蹄阶段调整节拍，避免把已经落地的蹄突然挪向另一组足迹。
    const goal = (3 + m.phase - begin) % 1
    if (track < 0 || m.release === 0 || m.amount < 0.06) track = goal
    else {
      const error = ((2.5 + goal - track - m.delta) % 1) - 0.5
      const gain = track > m.stance ? 1 : 0.13
      track = (track + m.delta + clamp(error, -0.32 * m.delta * gain, 0.52 * m.delta * gain)) % 1
    }
    const bx = rear ? 13.19 : 12.41
    const bz = rear ? 43.62 : -43.86
    const rearStop = rear ? 51.22 : 39.31
    const frontStop = rear ? -39.31 : -51.22
    let leaving = false
    // 下坡刹步和急转身时，先提起够不到锚点的蹄，再让另三蹄承重。
    if (onFoot && m.lock && track < m.stance) {
      floor.local(anchor, pinned)
      const reach = pinned.z - bz
      if (reach > rearStop || reach < frontStop || pinned.x * side < 3.86 || pinned.x * side > 29.24) {
        track = m.stance + Math.min(0.056, 0.013 + m.delta * 0.32)
        leaving = true
      }
    }
    const q = track
    const stance = q < m.stance
    const t = stance ? 0 : (q - m.stance) / (1 - m.stance)
    const lift = Math.sin(t * Math.PI) ** 1.39 * m.amount
    // 趾尖离地仍继续蹬伸，落地前向后收。两端切向速度与支撑相匹配。
    const outward = rear ? t < 0.5 : t > 0.5
    const gain = Math.min(outward ? 1 : 0.227, (1 - m.stance) / (Math.PI * m.stance))
    const sweep = stance ? mix(-1, 1, q / m.stance) : Math.cos(t * Math.PI) + gain * Math.sin(t * TAU)
    const step = m.stride * 50 * m.stance * m.amount * sweep
    const spread = rear ? 0.037 * m.drink : 1.04 * m.drink + 0.42 * m.bow
    const dx = clamp((bz * 0.01 * m.curvature - m.lateral) * step, -9.41, 9.41)
    const dz = (m.forward - bx * 0.01 * side * m.curvature) * step
    paw.set((bx + 5.68 * spread) * side + dx, 0, bz + dz + side * spread * 14.14)
    // 支撑相锚在世界坐标上。急转弯或路径被切换时逐步解除锚点。
    if ((stance || leaving) && m.lock && m.amount > 0.088) {
      if (!onFoot) floor.world(paw, anchor)
      floor.local(anchor, pinned)
      adjustX = pinned.x - paw.x
      adjustZ = pinned.z - paw.z
      onFoot = stance
    } else {
      onFoot = false
      if (!m.lock || m.amount <= 0.088) {
        adjustX *= m.release
        adjustZ *= m.release
      }
    }
    const release = 1 - smooth(0, 0.83, t)
    paw.x = Math.max(3.86, side * (paw.x + adjustX * release)) * side
    paw.z = bz + clamp(paw.z + adjustZ * release - bz, rear ? frontStop : -78.84, rear ? 78.84 : rearStop)
    const ground = floor.height(paw.x, paw.z)
    const off = lift * (rear ? 10.3 + 6.1 * m.trot + 6.8 * m.bound : 12.4 + 5.74 * m.trot + 8.1 * m.bound)
    paw.y = ground + off
    const pitch = Math.atan((floor.height(paw.x, paw.z - 4) - floor.height(paw.x, paw.z + 4)) / 8)
    const roll = Math.atan((floor.height(paw.x + 2, paw.z) - floor.height(paw.x - 2, paw.z)) / 4)
    hoofBone.rotation.set(
      clamp(pitch, -0.62, 0.62) * (1 - lift) - lift * (0.64 + 0.27 * m.bound) * (1 - t),
      -side * 0.061,
      clamp(roll, -0.56, 0.56) * (1 - lift),
      'YXZ'
    )
    temp.set(0, -8.34, -3.97).applyQuaternion(hoofBone.quaternion)
    heel.copy(paw).sub(temp)
    hoofBone.position.copy(heel)
    if (off < 6.51) {
      const size = smooth(7.84, 0.93, off)
      shade.shade(floor, paw.x, paw.z, 6.93 * size, 9.74 * size)
    }
    // 奔跑时肩胛沿肋骨滑动，接地压下少许，防止直腿在着地前后忽然变长。
    first.set(
      origin.x + side * (rear ? 11.71 : 11.86) + dx * 0.09,
      origin.y + (rear ? 0.61 : -2.48),
      origin.z + (rear ? -2.01 : -2.19) + (paw.z - bz) * (rear ? 0.206 : 0.282)
    )
    const excess = first.distanceTo(heel) - (upper + mid + lower - 1.28)
    first.y -= clamp(0.84 * excess, 0, rear ? 6.62 : 8.14)
    axis.subVectors(heel, first)
    const span = Math.max(0.11, axis.length())
    axis.divideScalar(span)
    const ratio = Math.max(1, span / (upper + mid + lower - 0.48))
    const a = upper * ratio,
      b = mid * ratio,
      c = lower * ratio
    const bend = rear ? -1 : 1
    const slack = Math.max(0, a + b + c - span)
    const next = b + c - Math.min(slack * 0.68, (rear ? 3.15 : 1.92) + lift * (rear ? 8.21 : 6.96))
    const firstDown = clamp((a * a + span * span - next * next) / (2 * span), -a, a)
    const shift = Math.sqrt(Math.max(0.01, a * a - firstDown * firstDown))
    cross.set(0, axis.z, -axis.y).normalize().multiplyScalar(bend)
    elbow.copy(first).addScaledVector(axis, firstDown).addScaledVector(cross, shift)
    axis.subVectors(heel, elbow)
    const d = Math.max(0.1, axis.length())
    axis.divideScalar(d)
    const along = clamp((b * b + d * d - c * c) / (2 * d), -b, b)
    const away = Math.sqrt(Math.max(0.01, b * b - along * along))
    cross.set(0, axis.z, -axis.y).normalize().multiplyScalar(-bend)
    knee.copy(elbow).addScaledVector(axis, along).addScaledVector(cross, away)
    boneAxis(top, first, elbow, upper, temp)
    boneAxis(radius, elbow, knee, mid, temp)
    boneAxis(cannon, knee, heel, lower, temp)
  }
  return pose
}
