import * as T from 'three'
import { angle, clamp, damp, mix, smooth, TAU } from '../engine/math'
import { HartSkin } from './hart/skin'
import { softenNeck } from './hart/coat'
import { buildBody, buildNeck } from './hart/body'
import { buildFace } from './hart/face'
import { buildAntlers } from './hart/antlers'
import { buildLeg, Footing, hartShadow, type Motion, type Ground } from './hart/legs'

export type HartPose = {
  time: number
  dt: number
  speed: number
  night: number
  mode: 'idle' | 'gaze' | 'graze' | 'walk' | 'run' | 'bow'
  ground: Ground
}

/** 拾月只负责自己的骨骼。根部朝局部 -Z，世界坐标、面向、引路和剧情由上层维护。 */
export function createHart(low = false) {
  const root = new T.Group()
  root.name = '拾月'
  const skin = new HartSkin(low)
  const base = skin.bone(null, '拾月 · 骨架')
  const chest = skin.bone(base, '拾月 · 胸腔', 0, 80, -40)
  const spine = skin.bone(base, '拾月 · 腰椎', 0, 80, 0)
  const hip = skin.bone(base, '拾月 · 骨盆', 0, 82, 43)
  const lower = skin.bone(chest, '拾月 · 颈根', 0, 8, -2.5)
  const upper = skin.bone(lower, '拾月 · 颈椎', 0, 29, 0)
  const head = skin.bone(upper, '拾月 · 头骨', 0, 29.4, 0)
  const tail = buildBody(skin, base, chest, spine, hip)
  const neckStart = skin.shape.count
  const withers = buildNeck(skin, chest, lower, upper)
  const neckEnd = skin.shape.count
  const face = buildFace(skin, head)
  const pendant = buildAntlers(skin, head)
  const legs = [
    buildLeg(skin, base, chest, false, -1),
    buildLeg(skin, base, chest, false, 1),
    buildLeg(skin, base, hip, true, -1),
    buildLeg(skin, base, hip, true, 1),
  ]
  const mesh = skin.finish()
  lower.rotation.x = -0.713
  withers(0)
  softenNeck(mesh, neckStart, neckEnd)
  const shadow = hartShadow()
  root.add(mesh, shadow.mesh)
  const floor = new Footing()
  const previous = new T.Vector3(),
    chain = new T.Quaternion()
  const m: Motion = {
    phase: 0.12,
    delta: 0,
    stride: 0,
    stance: 0.6,
    amount: 0,
    trot: 0,
    bound: 0,
    drink: 0,
    bow: 0,
    heading: 0,
    turn: 0,
    forward: 1,
    lateral: 0,
    curvature: 0,
    release: 1,
    lock: false,
  }
  let first = true,
    alert = 0,
    pace = 0,
    look = 0,
    frontY = 0,
    rearY = 0,
    lastIncline = 0,
    drinkTime = 0

  function update(pose: HartPose) {
    const { time: t, ground, mode } = pose
    const dt = clamp(pose.dt, 0, 0.1)
    const facing = -root.rotation.y
    const travel = Math.hypot(previous.x - root.position.x, previous.z - root.position.z)
    const snap = first || travel > 1.42
    const turn = !snap && dt > 0 ? clamp(angle(facing - m.heading) / dt, -3.86, 3.86) : 0
    const input = clamp(Math.abs(pose.speed), 0, 8.43)
    const speed = Math.max(input, Math.abs(turn) * 0.41)
    const chase = (a: number, b: number, k: number) => (snap ? b : damp(a, b, k, dt))
    m.turn = chase(m.turn, turn, 8.27)
    m.lock = !snap && (travel > 0.00013 || Math.abs(turn) > 0.093)
    m.release = snap ? 0 : Math.exp(-12.4 * dt)
    m.heading = facing
    floor.reset(root, ground)
    // 由根部的实际行进方向分解前进和横移。原地转向时前后蹄反向横跨。
    const dx = root.position.x - previous.x,
      dz = root.position.z - previous.z
    const ratio = travel > 1e-5 ? Math.min(input / Math.max(0.05, speed), 1) / travel : 0
    const walking = travel > 0.00013 && !snap
    m.forward = chase(m.forward, walking ? ratio * (dx * floor.s - dz * floor.c) : input / Math.max(0.05, speed), 21)
    m.lateral = chase(m.lateral, walking ? ratio * (dx * floor.c + dz * floor.s) : 0, 18)
    m.curvature = chase(m.curvature, turn / Math.max(0.12, speed), 12)
    previous.copy(root.position)
    first = false
    pace = chase(pace, speed, 14.3)
    const entry = mode === 'gaze'
    const still = smooth(0.74, 0.11, pace)
    alert = chase(alert, entry ? 1 : 0, entry ? 9.6 : 4.7)
    const drinkTarget = mode === 'graze' ? still : 0
    drinkTime = snap
      ? drinkTarget
      : drinkTime + clamp(drinkTarget - drinkTime, -dt * (entry ? 2.16 : 1.75), dt * 0.97)
    m.drink = smooth(0, 1, drinkTime)
    m.bow = chase(m.bow, mode === 'bow' ? still : 0, mode === 'bow' ? 4.9 : 6.42)
    m.amount = chase(m.amount, smooth(0.043, 0.73, speed), speed > 0.06 ? 9.4 : 7.5)
    m.trot = chase(m.trot, smooth(1.71, 2.77, pace), 6.34)
    m.bound = chase(m.bound, smooth(3.64, 4.96, pace), 6.68)
    m.stride = mix(mix(0.42 + 0.37 * pace, 1.34 + 0.109 * (pace - 2.1), m.trot), 2.22 + 0.25 * (pace - 3.66), m.bound)
    m.stance = mix(mix(0.61, 0.456, m.trot), 0.241, m.bound)
    m.delta = (dt * speed) / m.stride
    m.phase = (m.phase + m.delta) % 1
    const a = TAU * m.phase
    const breath = Math.sin(t * 2.39 + 0.29 * Math.sin(t * 0.73))
    const fall = mix(Math.sin(2 * a - 0.37), Math.sin(a + 0.83), m.bound) * m.amount
    const flight = Math.sin(2 * a + 2.42) * m.bound * m.amount
    const stretchBack = Math.sin(a - 1.11) * m.bound * m.amount
    const sway = Math.cos(a - 0.14) * (1 - 0.66 * m.trot) * m.amount
    const bounce = mix(0.91, 2.76, m.trot) + 1.61 * m.bound
    frontY = chase(frontY, clamp(floor.height(0, -42), -26, 26), 37)
    rearY = chase(rearY, clamp(floor.height(0, 43), -26, 26), 37)
    const pitch = clamp(Math.atan2(frontY - rearY, 85), -0.47, 0.47)
    const dip =
      (3.12 + clamp((rearY - frontY) * 0.51 - 5.3, 0, 14)) * m.drink + 1.69 * m.bow + 2.63 * m.bound + 0.79 * m.trot
    chest.position.set(
      -1.22 * sway,
      80 + frontY + fall * bounce + 0.43 * breath - dip + 3.41 * flight,
      -40 - 0.89 * m.drink - 2.13 * stretchBack
    )
    hip.position.set(
      1.02 * sway,
      82 +
        rearY +
        mix(0.84 * fall, Math.sin(a - 1.42), m.bound) * bounce +
        0.19 * breath -
        1.42 * m.bound +
        3.01 * flight,
      43 + 2.03 * stretchBack
    )
    spine.position.set(
      0,
      80 +
        0.52 * (frontY + rearY) +
        0.68 * fall * bounce +
        0.29 * breath -
        dip * 0.37 +
        3.43 * flight -
        1.53 * stretchBack,
      0
    )
    chest.rotation.set(0.49 * pitch - 0.025 * fall, 0.036 * sway, -0.021 * sway - 0.053 * m.turn * m.amount, 'YXZ')
    hip.rotation.set(0.47 * pitch + 0.014 * fall, -0.036 * sway, 0.026 * sway - 0.041 * m.turn * m.amount, 'YXZ')
    spine.rotation.set(0.77 * pitch, -0.013 * sway, -0.012 * m.turn * m.amount, 'YXZ')
    spine.scale.x = 1 + 0.016 * breath
    chest.scale.x = 1 + 0.013 * breath

    const idleYaw = 0.156 * Math.sin(t * 0.87) + 0.092 * Math.sin(t * 1.72 + 0.43) + 0.049 * Math.sin(t * 0.39)
    const attention = mix(idleYaw, 0.043 * Math.sin(t * 1.49), alert)
    look = chase(look, mix(attention, 0.023 * Math.sin(t * 1.61), m.amount) + m.turn * 0.139, 6.51)
    const earTilt = 0.032 * Math.sin(t * 1.33) + 0.037 * alert * Math.cos(t * 2.46)
    const reach = clamp(m.drink + 0.34 * m.bow)
    const run = m.amount * (0.65 * m.trot + 0.35 * m.bound)
    const upright = -0.592 + 0.129 * alert - 0.26 * run + 0.022 * breath - 0.043 * fall
    const muzzle = -1.145 + 0.034 * Math.sin(5.1 * t) * m.drink
    const noseY = -8.66 * Math.cos(muzzle) + 33.73 * Math.sin(muzzle)
    const noseZ = -8.66 * Math.sin(muzzle) - 33.73 * Math.cos(muzzle)
    const stretch = 19.84 * m.drink + 1.86 * m.bow
    let target = -2.43
    if (m.drink > 0.0001) {
      // 低头时从鼻尖反推到颈根。向上、向下的坡面分别求解，避免鹿嘴陷进水岸。
      const ca = Math.cos(chest.rotation.x),
        sa = Math.sin(chest.rotation.x)
      const baseY = chest.position.y + 8 * ca + (2.5 + stretch) * sa
      const baseZ = chest.position.z + 8 * sa - (2.5 + stretch) * ca
      const span = 58.4 * Math.cos(0.059)
      let lo = -3.062,
        hi = -0.66
      for (let i = 0; i < 13; i++) {
        target = (lo + hi) * 0.5
        const z = baseZ + span * Math.sin(target) + noseZ
        if (baseY + span * Math.cos(target) + noseY < floor.height(0, z) + 1.29) lo = target
        else hi = target
      }
    }
    const average = mix(mix(upright, -1.318, m.bow), target, m.drink)
    const tilt = mix(
      mix(-0.214 + 0.141 * alert - 0.051 * run + 0.017 * breath + 0.053 * fall, -0.81, m.bow),
      muzzle,
      m.drink
    )
    const curve = mix(0.104, 0.059, m.drink)
    lower.position.z = -2.5 - stretch
    lower.rotation.set(average - curve - chest.rotation.x, -look * 0.44 * (1 - reach), -0.015 * fall, 'YXZ')
    withers(m.drink)
    upper.rotation.set(curve * 2, 0, 0, 'YXZ')
    head.rotation.set(tilt - average - curve, -look * 0.74 * (1 - 0.79 * reach), earTilt - 0.061 * m.turn, 'YXZ')
    chain.copy(chest.quaternion).multiply(lower.quaternion).multiply(upper.quaternion).multiply(head.quaternion)
    const rise = snap || dt <= 0 ? 0 : clamp((average - lastIncline) / dt, -3.14, 3.14)
    lastIncline = average
    face(t, alert, m.bow, m.drink, look, m.bound, clamp(pose.night))
    pendant(t, dt, chain, sway + 0.37 * m.turn, fall + 0.59 * rise, alert)
    tail.rotation.set(
      0.32 - 0.59 * alert - 0.64 * run + 0.153 * breath,
      0.26 * Math.sin(3.81 * t) + 0.21 * Math.sin(t * 1.46) + 0.091 * sway,
      0.052 * Math.sin(2.27 * t),
      'YXZ'
    )
    shadow.begin(floor)
    for (let i = 0; i < 4; i++) legs[i](i < 2 ? chest.position : hip.position, m, floor, shadow)
    shadow.end()
    skin.moon.value = smooth(0.19, 0.89, pose.night) * (0.76 + 0.058 * Math.sin(t * 1.84) + 0.078 * alert)
  }
  return { root, update }
}
