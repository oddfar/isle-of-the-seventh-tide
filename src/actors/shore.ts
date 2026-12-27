import { Group, Quaternion, Vector3 } from 'three'
import { clamp, mix, smooth } from './shape'
import type { Rig, LegRig } from './motion'
import type { armSolver } from './arms'
import type { Performance } from './scenes'
import type { ActorPose } from './palette'

type Plant = (leg: LegRig, height: number, z: number, pitch: number, spread: number) => void

const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))

/** 根据角色周围的沙地坡度调整整个接触面，避免肩背贴地时脚尖陷入斜坡。 */
export function shorePlane(rig: Rig) {
  const x = new Vector3(),
    z = new Vector3(),
    origin = new Vector3()
  const up = new Vector3(0, 1, 0),
    normal = new Vector3()
  return (pose: ActorPose, weight = 1) => {
    if (!pose.ground || weight < 0.001) return
    const parent = rig.puppet.parent!
    const sample = pose.ground
    parent.getWorldPosition(origin)
    parent.localToWorld(x.set(0.38, 0, 0))
    parent.localToWorld(z.set(0, 0, 0.54))
    const dx = (sample(x.x, x.z) - sample(2 * origin.x - x.x, 2 * origin.z - x.z)) / 0.76
    const dz = (sample(z.x, z.z) - sample(2 * origin.x - z.x, 2 * origin.z - z.z)) / 1.08
    if (!Number.isFinite(dx + dz) || Math.abs(dx) > 0.55 || Math.abs(dz) > 0.55) return
    normal.set(-dx * weight, 1, -dz * weight).normalize()
    rig.puppet.quaternion.setFromUnitVectors(up, normal)
  }
}

/** 睡时用原来的背包垫头。惊醒时先转头、再用手撑起肩膀，最后才曲膝坐稳。 */
export function wakeOnShore(rig: Rig, solver: ReturnType<typeof armSolver>, plant: Plant) {
  const { pelvis, torso, head, arms, legs } = rig
  const delta = groundDelta(rig.puppet)
  return (state: Performance, t: number, awake: boolean, panic: boolean, pose: ActorPose) => {
    const u = awake ? at(t, 0.035, 0.814) : 0
    const rise = awake ? at(t, 0.008, 0.683) : 0
    const turn = awake ? at(t, 0, 0.27) * (1 - at(t, 0.48, 0.94)) : 0
    const breath = Math.sin(t * 2.39)
    const height = 15.26 - 1.42 * u + 1.6 * Math.sin(u * Math.PI)
    const pitch = 1.481 * (1 - u)
    const chest =
      mix(1.438, 0.479, rise) - 0.089 * turn + 0.009 * breath - ((state.pillowHeight ?? 0) / 45) * (1 - rise)
    pelvis.position.set(-1.77 * turn, height, -2.16 * u)
    pelvis.rotation.set(pitch, 0, 0, 'YXZ')
    torso.rotation.set(chest - pitch, -0.116 * turn, -0.033 * turn, 'YXZ')
    head.rotation.set(
      0.154 - 0.705 * rise - 0.28 * turn,
      -0.29 - 0.39 * turn + u * (0.21 + 0.53 * Math.sin(2.61 * t)),
      0.016 - 0.119 * turn - 0.036 * u,
      'YXZ'
    )
    for (const leg of legs) {
      const left = leg.s < 0
      const bend = awake ? at(t, left ? 0.12 : 0.23, left ? 0.69 : 0.79) : 0
      const step = mix(left ? -75.13 : -71.48, left ? -62.7 : -36.92, bend)
      plant(leg, height - 0.46 * (1 - u), step, mix(1.19, left ? 0.78 : 0.09, bend), 0.067 + 0.079 * bend)
      leg.hip.rotation.x -= pitch
      const offset = delta(pose, leg.s * 12, step - 2.16 * u) / Math.max(34, -step)
      leg.hip.rotation.x += offset
      leg.ankle.rotation.x -= offset
    }
    solver.prepare()
    const push = awake ? at(t, 0, 0.544) : 0
    const reach = awake ? at(t, 0.084, 0.66) : 0
    const arc = Math.sin(reach * Math.PI)
    const guard = panic ? at(t, 0.12, 0.48) : 0
    solver.place(
      arms[0],
      [-38.8 + 11.64 * push, 0.51 + 0.17 * push, -6.83 + 27.21 * push],
      [-0.51 - 0.31 * Math.sin(push * Math.PI), -0.18, -0.9 + 1.73 * push],
      [0, -1, 0.04],
      [-0.91, -0.77 + 0.85 * push, 0.66],
      0.1
    )
    solver.place(
      arms[1],
      [
        3.78 + 23.47 * reach + 20.63 * arc - 25.53 * guard,
        31.52 - 30.57 * reach + 7.61 * arc + 62 * guard,
        15.01 + 6.89 * reach - 21.4 * arc - 30.67 * guard,
      ],
      [-0.93 + 1.47 * reach - 1.49 * guard, -0.24 + 0.52 * guard, -0.37 + 1.22 * reach - 0.81 * guard],
      [0.11, -0.98 + 0.96 * guard, 0.12 - 1.12 * guard],
      [0.96, -0.73 + 0.86 * reach - 0.44 * guard, 0.33 - 0.81 * guard],
      0.16
    )
    state.pillow = true
    state.sand = true
    state.seat = u
    state.expression = awake ? 'fear' : 'calm'
    state.shut = awake ? 1 - at(t, 0.044, 0.193) : 1
    state.jaw = awake ? 0.61 * turn + 0.49 * rise : 0.004
  }
}

/** 被袭后重心先后退，再撞到沙地。指尖和后脑会稍晚于躯干停下。 */
export function collapse(rig: Rig, solver: ReturnType<typeof armSolver>, plant: Plant) {
  const { pelvis, torso, head, arms, legs } = rig
  return (state: Performance, t: number) => {
    const drop = clamp((t - 0.015) / 0.489)
    const hit = clamp((t - 0.504) / 0.142)
    const rebound = 3.54 * Math.sin(hit * Math.PI) * (1 - hit)
    const fall = drop * drop
    const tilt = smooth(drop)
    const spread = at(t, 0, 0.291)
    const release = at(t, 0.243, 0.598)
    const height = 83.11 - 67.61 * fall + rebound
    const pitch = 1.481 * tilt
    pelvis.position.set(1.77 * tilt, height, 38.52 * tilt)
    pelvis.rotation.set(pitch, 0, 0, 'YXZ')
    torso.rotation.set(-0.054 + 0.184 * tilt - 0.006 * rebound, -0.076 * tilt, 0.029 * tilt, 'YXZ')
    head.rotation.set(-0.074 + 0.37 * spread - 0.408 * release, 0.21 - 0.66 * tilt, -0.17 * tilt, 'YXZ')
    for (const leg of legs) {
      const s = leg.s
      const step = mix(-s * 5.13, s < 0 ? -74.22 : -68.9, fall)
      plant(leg, height - 0.63 * fall, step, mix(0, s < 0 ? 1.27 : 0.95, fall), 0.033 + 0.097 * tilt)
      leg.hip.rotation.x -= pitch
    }
    solver.prepare()
    for (const arm of arms) {
      const s = arm.s
      const swing = Math.sin(spread * Math.PI)
      solver.place(
        arm,
        [
          s * (27.61 + 18.47 * spread + 9.36 * swing),
          74.91 + 28.61 * swing - 69.68 * release + 0.89 * rebound,
          -11.03 + 48.82 * tilt + 6.38 * s,
        ],
        [s * 0.31, -0.92 + 0.83 * tilt, -0.28 - 0.68 * tilt],
        [-s * (1 - tilt), -0.13 + 0.94 * tilt, 0.038],
        [s * 0.9, -0.31 + 0.07 * tilt, 0.57],
        0.116,
        spread
      )
    }
    state.sand = true
    state.expression = 'fear'
    state.shut = at(t, 0.35, 0.525)
    state.jaw = 0.11 + 0.76 * spread - 0.74 * release
  }
}

/** 食物脱手后以世界竖直方向下落。落地时按身前的真实坡面调整高度和朝向。 */
export function droppedProp(rig: Rig) {
  const up = new Vector3(0, 1, 0),
    normal = new Vector3()
  const slope = new Quaternion(),
    inverse = new Quaternion()
  return (prop: Group, pose: ActorPose, progress: number) => {
    const sample = pose.ground
    if (!sample || progress < 0.001) return
    const parent = rig.puppet.parent!
    parent.updateWorldMatrix(true, false)
    const m = parent.matrixWorld.elements
    const { x, z } = prop.position
    const wx = m[12] + (m[0] * x + m[8] * z) * 0.01,
      wz = m[14] + (m[2] * x + m[10] * z) * 0.01
    const level = sample(wx, wz)
    if (!Number.isFinite(level) || Math.abs(level - m[13]) > 0.31) return
    const delta = 100 * (level - m[13])
    prop.position.y += progress * progress * delta
    if (progress > 0.73) {
      const dx = (sample(wx + 0.115 * m[0], wz + 0.115 * m[2]) - sample(wx - 0.115 * m[0], wz - 0.115 * m[2])) / 0.23
      const dz =
        (sample(wx + 0.115 * m[8], wz + 0.115 * m[10]) - sample(wx - 0.115 * m[8], wz - 0.115 * m[10])) / 0.23
      if (Number.isFinite(dx + dz) && Math.abs(dx) < 0.67 && Math.abs(dz) < 0.67) {
        const a = smooth((progress - 0.73) / 0.27)
        normal.set(-dx * a, 1, -dz * a).normalize()
        slope.setFromUnitVectors(up, normal)
        prop.quaternion.premultiply(slope)
      }
    }
    inverse.copy(rig.puppet.quaternion).invert()
    prop.position.applyQuaternion(inverse)
    prop.quaternion.premultiply(inverse)
  }
}

/** 站立演出不能倾斜整个人。两只脚分别采样斜坡，用第二次解算校正踝高和鞋底朝向。 */
export function standingFeet(rig: Rig, plant: Plant) {
  const { puppet, pelvis, legs } = rig
  const p = new Vector3(),
    up = new Vector3(0, 1, 0),
    normal = new Vector3()
  const right = new Vector3(1, 0, 0)
  const q = new Quaternion(),
    rotation = new Quaternion()
  const targets = legs.map((leg) => ({ leg, height: 0, turn: new Quaternion(), z: 0 }))
  return (pose: ActorPose, stride: number, move: number, pitch: number, spread: number) => {
    const sample = pose.ground
    const base = pelvis.position.y
    let drop = 0
    const ankle = 7.43 * Math.cos(pitch) + Math.max(6.11 * Math.sin(pitch), -17.18 * Math.sin(pitch))
    for (const t of targets) {
      const { leg } = t
      t.z = move - leg.s * stride
      plant(leg, base, t.z, pitch, spread)
      if (!sample) continue
      leg.ankle.getWorldPosition(p)
      const floor = sample(p.x, p.z)
      const dx = (sample(p.x + 0.055, p.z) - sample(p.x - 0.055, p.z)) / 0.11
      const dz = (sample(p.x, p.z + 0.085) - sample(p.x, p.z - 0.085)) / 0.17
      const good =
        Number.isFinite(floor + dx + dz) && Math.abs(floor - p.y) < 0.31 && Math.abs(dx) < 0.73 && Math.abs(dz) < 0.73
      if (good) {
        normal.set(-dx, 1, -dz).normalize()
        t.height = base + (p.y - floor) * 100 - ankle / normal.y
      } else {
        normal.copy(up)
        t.height = base
      }
      const reach = ankle + Math.sqrt(76.63 ** 2 - t.z * t.z)
      drop = Math.max(drop, t.height - reach)
      puppet.getWorldQuaternion(t.turn)
      t.turn
        .multiply(q.setFromAxisAngle(up, pelvis.rotation.y - leg.s * 0.162))
        .multiply(q.setFromAxisAngle(right, pitch))
        .premultiply(q.setFromUnitVectors(up, normal))
    }
    if (!sample) return
    drop = clamp(drop, 0, 9)
    pelvis.position.y = base - drop
    for (const t of targets) {
      const { leg } = t
      plant(leg, t.height - drop, t.z, pitch, spread)
      leg.knee.getWorldQuaternion(rotation)
      leg.ankle.quaternion.copy(rotation.invert().multiply(t.turn))
    }
  }
}

/** 在机体倾斜以后，取得道具位置相对局部切平面额外的高差，返回值为厘米。 */
export function groundDelta(puppet: Group) {
  const point = new Vector3()
  return (pose: ActorPose, x: number, z: number) => {
    if (!pose.ground) return 0
    puppet.localToWorld(point.set(x, 0, z))
    const offset = 100 * (pose.ground(point.x, point.z) - point.y)
    return Number.isFinite(offset) && Math.abs(offset) < 9 ? offset : 0
  }
}
