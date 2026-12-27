import type { ActorPose } from '../palette'
import { clamp, mix, smooth, tau } from '../shape'

type Controls = NonNullable<ActorPose['angling']>
const start: Controls = { phase: 'ready', charge: 0, tension: 0, lean: 0 }
const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))

/** 同一组量控制持竿点、竿身姿态、双手离合和肩背重心。坐标单位为厘米。 */
const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  pitch: 0,
  yaw: 0,
  bend: 0,
  veer: 0,
  shiver: 0,
  draw: 0,
  push: 0,
  fight: 0,
  free: 0,
  show: 0,
  jerk: 0,
  lean: 0,
  turn: 0,
  spool: 0,
  miss: 0,
})
type Frame = ReturnType<typeof fresh>
const keys = Object.keys(fresh()) as (keyof Frame)[]
function blend(frame: Frame, to: Frame, t: number) {
  for (const key of keys) frame[key] = mix(frame[key], to[key], t)
}

function still(frame: Frame, clock: number) {
  const sway = Math.cos(1.34 * clock)
  Object.assign(frame, {
    x: 14.11 + 0.53 * sway,
    y: 106.74 + 0.641 * Math.sin(2.07 * clock),
    z: -42.34 + 0.41 * sway,
    pitch: 0.349 + 0.021 * Math.sin(1.47 * clock),
    yaw: -0.024 + 0.036 * sway,
    bend: 0.103 + 0.024 * Math.sin(3.21 * clock),
    veer: 0.018 * sway,
    shiver: 0.019 * Math.cos(4.41 * clock),
  })
}
function charge(frame: Frame, clock: number, q: number) {
  const u = smooth(q)
  const breath = Math.sin(clock * 2.13)
  frame.x = 14.317 + u * 13.61 + 2.93 * Math.sin(u * Math.PI)
  frame.y = 109.461 + u * 35.68 + 0.361 * breath
  frame.z = -40.01 + 22.11 * u
  frame.pitch = 0.619 + 1.723 * u + 0.013 * breath
  frame.yaw = 0.016 - 0.166 * u
  frame.bend = 0.097 - 0.24 * u
  frame.veer = 0.021 * Math.cos(clock * 3.114)
  frame.shiver = 0.036 * u * breath
  frame.draw = u
  frame.free = at(q, 0.086, 0.519)
}
function pulling(frame: Frame, t: number, tension: number, lean: number) {
  const effort = 0.21 + 0.79 * tension
  const wave = Math.sin(t * 5.31) + 0.33 * Math.sin(t * 10.79)
  frame.x = 13.96 + 4.31 * lean + 0.432 * wave
  frame.y = 116.89 + 8.38 * tension + 0.766 * wave
  frame.z = -36.16 + 4.15 * tension + 1.23 * Math.cos(t * 4.13) + effort * (1.71 + 3.89 * Math.max(lean, 0))
  frame.pitch = 0.823 + 0.41 * tension + 0.031 * wave
  frame.yaw = 0.346 * lean + 0.051 * Math.sin(t * 3.33)
  frame.bend = 0.298 + 1.187 * tension + effort * (0.061 * wave + 0.033 * Math.sin(t * 13.82))
  frame.veer = -0.169 * lean + 0.052 * wave * effort
  frame.shiver = 0.061 * effort * Math.sin(t * 14.64)
  frame.fight = effort
  frame.lean = lean
  frame.turn = t * 8.116 + 0.131 * Math.sin(t * 4.41)
  frame.spool = frame.turn * 2.63
}
function trophy(frame: Frame, clock: number) {
  const rise = Math.sin(clock * 1.873)
  frame.x = 32.4 + 1.1 * rise
  frame.y = 132.73 + 1.377 * rise
  frame.z = -26.34 + 0.81 * rise
  frame.pitch = 1.141 + 0.031 * rise
  frame.yaw = 0.914 + 0.04 * rise
  frame.bend = 0.349 + 0.061 * Math.sin(clock * 3.96)
  frame.veer = 0.112 * Math.cos(clock * 2.43)
  frame.show = frame.free = 1
}

/**
 * 抛投、挑竿和回线有不同的加速度。每次收线结束记住最后一圈摇柄的位置，
 * 起鱼时先托住轮子，再把竿让到自己右边。
 */
export function castCycle() {
  const frame = fresh(),
    next = fresh(),
    from = fresh(),
    zero = fresh()
  let phase: Controls['phase'] | undefined,
    old = 0,
    held = 0,
    pull = 0,
    lean = 0,
    valid = false,
    crank = 0
  return (pose: ActorPose, t: number, resume: boolean) => {
    const control = pose.angling ?? start,
      now = control.phase
    const clock = pose.time
    const switched = !resume || phase !== now
    const miss = now === 'ready' && pose.expression === 'surprise'
    const load = clamp(control.tension),
      side = clamp(control.lean, -1, 1)
    let q = miss ? 0 : clamp(control.charge)
    // 蓄力中暂停、松开触屏或切进图鉴时，收回竿柄的力度不会一帧归零。
    if (!switched && !miss && now === 'ready' && pose.dt > 0) q = Math.max(q, old - 2.27 * pose.dt)
    if (switched) {
      valid = resume && phase !== undefined
      if (valid) Object.assign(from, frame)
      if (now === 'cast') held = valid && phase === 'ready' ? old : q
      if ((now === 'land' || miss) && valid) {
        from.turn = Math.atan2(Math.sin(from.turn), Math.cos(from.turn))
        from.spool = Math.atan2(Math.sin(from.spool), Math.cos(from.spool))
      }
      phase = now
    }
    old = q
    const soften = switched || pose.dt <= 0 ? 1 : 1 - Math.exp(-clamp(pose.dt, 0, 0.1) * 22.7)
    pull = mix(pull, load, soften)
    lean = mix(lean, side, soften)
    Object.assign(frame, zero)
    Object.assign(next, zero)
    if (now === 'ready') {
      charge(frame, clock, q)
      if (miss) {
        // 脱钩时竿稍一弹，许汐低头看空钩；把臂力慢慢卸掉，不沿用上一竿的蓄力。
        if (valid) blend(frame, from, 1 - at(t, 0.041, 0.49))
        const snap = Math.sin(Math.PI * at(t, 0.01, 0.37))
        frame.pitch += 0.251 * snap
        frame.bend -= 0.267 * snap
        frame.y += 2.76 * snap
        frame.z += 1.38 * snap
        frame.shiver += 0.41 * Math.exp(-t * 5.13) * Math.sin(t * 23.31)
        frame.miss = at(t, 0.017, 0.163) * (1 - at(t, 0.46, 1.116))
      }
    } else if (now === 'cast') {
      const wind = at(t, 0, 0.162 - 0.066 * held)
      const thrust = at(t, 0.143 - 0.057 * held, 0.368 - 0.014 * held)
      const settle = at(t, 0.378, 0.839)
      const lag = Math.sin(thrust * Math.PI)
      charge(frame, clock, mix(held, 0.317 + 0.683 * held, wind))
      frame.free = mix(at(held, 0.086, 0.519), 1, at(t, 0.003, 0.242))
      next.x = 16.48
      next.y = 115.26
      next.z = -52.84
      next.pitch = 0.103
      next.yaw = 0.034
      next.bend = 0.461
      next.push = next.free = 1
      blend(frame, next, thrust)
      frame.x += 3.73 * lag
      frame.y += 4.24 * lag
      frame.bend -= lag * (0.491 + 0.39 * held)
      frame.veer += 0.106 * lag
      const wobble = Math.max(0, t - 0.354)
      frame.shiver += Math.exp(-wobble * 6.71) * Math.sin(wobble * 23.42) * 0.363
      Object.assign(next, zero)
      still(next, clock)
      blend(frame, next, settle)
      frame.x += 2.76 * Math.sin(Math.PI * settle)
      frame.spool = tau * 3 * at(t, 0.28, 0.761)
    } else if (now === 'wait') still(frame, clock)
    else if (now === 'hook') {
      const snap = at(t, 0.023, 0.226),
        recover = at(t, 0.226, 0.48)
      still(frame, clock)
      next.x = 15.3
      next.y = 128.04
      next.z = -32.31
      next.pitch = 1.326
      next.bend = 1.136
      next.jerk = 1
      next.fight = 0.841
      next.veer = 0.094
      blend(frame, next, snap)
      frame.shiver += 0.29 * Math.sin(Math.PI * snap)
      Object.assign(next, zero)
      pulling(next, 0, pull, lean)
      blend(frame, next, recover)
    } else if (now === 'reel') {
      pulling(frame, t, pull, lean)
      // 与宿主的累计转数同步。停轮时仍保留肩膀和竿尖的受力抖动。
      if (control.turns !== undefined) crank = control.turns * tau
      else if (control.winding !== undefined) {
        if (switched) crank = 0
        if (control.winding) crank += tau * 1.1 * clamp(pose.dt, 0, 0.1)
      } else crank = frame.turn
      frame.turn = crank
      frame.spool = crank * 2.63
    } else if (now === 'land') {
      if (valid) Object.assign(frame, from)
      else pulling(frame, 0, pull, lean)
      trophy(next, clock)
      const lift = at(t, 0.012, 0.641)
      blend(frame, next, lift)
      frame.free = at(t, 0.024, 0.293)
      frame.y += 6.38 * Math.sin(lift * Math.PI)
      frame.x += 7.16 * Math.sin(lift * Math.PI)
      frame.shiver += 0.29 * Math.sin(17.2 * t) * Math.sin(lift * Math.PI)
    } else {
      const dip = at(t, 0.022, 0.544),
        settle = at(t, 0.538, 1.094)
      trophy(frame, clock)
      next.x = 18.41
      next.y = 107.46
      next.z = -48.93
      next.pitch = 0.243
      next.yaw = 0.181
      next.bend = 0.193
      next.push = 0.651
      next.free = 1
      blend(frame, next, dip)
      frame.x += 6.11 * Math.sin(dip * Math.PI)
      Object.assign(next, zero)
      charge(next, clock, 0)
      blend(frame, next, settle)
      frame.shiver += 0.19 * Math.sin(Math.PI * dip)
    }
    return frame
  }
}
