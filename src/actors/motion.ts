import { Group } from 'three'
import { arm, leg, shinLength, thighLength } from './limbs'
import { neckHeight, pelvisHeight, waistHeight } from './outfit'
import { footing } from './footing'
import { walkSwing, walkOffset, soleAngle } from './gait'
import type { ActorPose } from './palette'
import { clamp, cubic, mix, smooth, tau } from './shape'

export type LegRig = ReturnType<typeof leg>
export type ArmRig = ReturnType<typeof arm>
export interface Rig {
  puppet: Group
  pelvis: Group
  torso: Group
  head: Group
  legs: LegRig[]
  arms: ArmRig[]
}

const jogFoot = [
  [34.35, 13.66, -0.42],
  [42.22, 23.1, -0.87],
  [31.26, 28.13, -1.03],
  [13.2, 27.13, -0.94],
  [-3.26, 23.16, -0.58],
  [-17.42, 19.36, -0.22],
  [-27.11, 14.12, 0.06],
  [-30.36, 10.89, 0.23],
  [-26.07, 8.48, 0.18],
]
const runFoot = [
  [40.12, 17.1, -0.71],
  [53.87, 36.73, -1.16],
  [50.77, 55.24, -1.46],
  [35.42, 57.04, -1.38],
  [13.77, 50.31, -0.96],
  [-11.36, 39.27, -0.67],
  [-31.67, 25.89, -0.29],
  [-39.64, 17.44, 0.14],
  [-26.26, 8.13, 0.14],
]

const newTarget = () => ({
  z: 0,
  y: 0,
  pitch: 0,
  elevation: 0,
  tilt: 0,
  roll: 0,
  slope: 0,
  contact: 1,
  base: 0,
  gx: 0,
  gz: 0,
  cx: 0,
  cz: 0,
})
type FootTarget = ReturnType<typeof newTarget>

/** 足跟先落地，然后全脚掌承重，再以前掌蹬离地面。 */
function placeFoot(
  out: FootTarget,
  s: number,
  g: number,
  fast: number,
  moving: number,
  stance: number,
  seat: number,
  walk: number,
  stride: number
) {
  let z: number, y: number, pitch: number
  if (g <= stance) {
    const t = g / stance
    z = mix(jogFoot[8][0], runFoot[8][0], fast) + mix(60.42, 66.38, fast) * t
    pitch = mix(0.18, 0.14, fast) * (1 - smooth(t * 3.1)) - mix(0.42, 0.71, fast) * smooth((t - 0.52) / 0.48)
    y = soleLevel(pitch)
    out.contact = 1
  } else {
    const t = (g - stance) / (1 - stance)
    z = mix(cubic(jogFoot, t, 0), cubic(runFoot, t, 0), fast)
    y = mix(cubic(jogFoot, t, 1), cubic(runFoot, t, 1), fast)
    pitch = mix(cubic(jogFoot, t, 2), cubic(runFoot, t, 2), fast)
    out.contact = 1 - moving * smooth(Math.min(t, 1 - t) * 6.8)
  }
  if (walk > 0.001) {
    const swing = walkSwing(g, stance)
    const angle = soleAngle(g, stance)
    z = mix(z, walkOffset(g, stance) * stride * 100, walk)
    y = mix(y, soleLevel(angle) + 5.72 * Math.sin(Math.PI * swing) ** 1.39, walk)
    pitch = mix(pitch, angle, walk)
  }
  out.z = mix(mix(-s * 5.13, z, moving), s < 0 ? -66.1 : -40.7, seat)
  out.pitch = mix(pitch * moving, s < 0 ? 0.94 : 0.07, seat)
  out.y = mix(mix(7.43, y, moving), soleLevel(out.pitch), seat)
}

function soleLevel(a: number) {
  return 7.43 * Math.cos(a) + Math.max(6.11 * Math.sin(a), -17.18 * Math.sin(a))
}

/**
 * 每只脚按踝关节朝向采样鞋尖、鞋跟与左右两边。局部切平面负责脚掌的俯仰、侧倾，
 * 最低着地点约束用于避免脚尖在迈上坡时先穿进地面。明显落差按栈桥边缘处理。
 */
function groundFoot(
  out: FootTarget,
  leg: LegRig,
  x: number,
  yaw: number,
  roll: number,
  moving: number,
  m: number[],
  sample: ActorPose['ground'],
  dt: number,
  air: number
) {
  let tilt = 0,
    bank = 0,
    elevation = 0,
    required = 0
  out.slope = out.base = out.gx = out.gz = 0
  if (sample && air < 0.96) {
    const s = leg.s
    const hipAngle = (-0.042 - s * 0.077) * (1 - moving)
    const footYaw = yaw + hipAngle - s * (0.06 + 0.06 * (1 - moving))
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw)
    const dx = leg.hip.position.x + s * 1.35 + Math.sin(hipAngle) * out.z
    const dz = Math.cos(hipAngle) * out.z
    const offsetX = (x + dx * cy + dz * sy) * 0.01,
      offsetZ = (dz * cy - dx * sy) * 0.01
    const cx = m[12] + offsetX * m[0] + offsetZ * m[8],
      cz = m[14] + offsetX * m[2] + offsetZ * m[10]
    const c = Math.cos(footYaw),
      r = Math.sin(footYaw)
    const ux = m[0] * c - m[8] * r,
      uz = m[2] * c - m[10] * r
    const vx = m[0] * r + m[8] * c,
      vz = m[2] * r + m[10] * c
    const toe = (sample(cx - vx * 0.157, cz - vz * 0.157) - m[13]) * 100
    const heel = (sample(cx + vx * 0.052, cz + vz * 0.052) - m[13]) * 100
    const outer = sample(cx + ux * 0.054, cz + uz * 0.054)
    const inner = sample(cx - ux * 0.054, cz - uz * 0.054)
    if (
      Number.isFinite(toe + heel + outer + inner) &&
      Math.abs(toe) < 42 &&
      Math.abs(heel) < 42 &&
      Math.abs(heel - toe) < 19 &&
      Math.abs(outer - inner) < 0.1
    ) {
      const gx = clamp((outer - inner) / 0.108, -0.58, 0.58),
        gz = clamp((heel - toe) / 20.9, -0.6, 0.6)
      out.slope = gz
      const floor = clamp(heel - gz * 5.2, -19, 23)
      // 记录这个采样点的局部切平面。后续脚掌转向时沿同一个平面修正，无须再采四次地形。
      out.base = floor
      out.gx = c * gx + r * gz
      out.gz = c * gz - r * gx
      out.cx = offsetX * 100
      out.cz = offsetZ * 100
      tilt = -Math.atan(gz) * out.contact
      bank = Math.atan(gx) * out.contact
      const pitch = out.pitch + tilt
      const sp = Math.sin(pitch),
        cp = Math.cos(pitch),
        sr = Math.sin(bank),
        cr = Math.cos(bank)
      const ax = gx * cr + gz * sr * sp - sr * cp
      const ay = -gx * sr + gz * cr * sp - cr * cp
      const az = gz * cp + sp
      const support = 5.1 * Math.abs(ax) - 7.43 * ay + Math.max(6.11 * az, -17.18 * az)
      required = floor + support
      elevation = (required - soleLevel(out.pitch)) * out.contact
    }
  }
  const rate = 1 - Math.exp(-dt * 59)
  out.tilt = mix(out.tilt, tilt, rate)
  out.roll = mix(out.roll, bank - roll - signedSpread(leg.s), rate)
  out.elevation = mix(out.elevation, elevation, rate)
  // 越过坡脊时先留出鞋尖的摆动余量，避免蹬地后再次擦到上坡面。
  const clearance = 1.79 * (1 - out.contact) ** 2
  out.y = Math.max(required - 0.13 + clearance, out.y + out.elevation)
  out.pitch += out.tilt
  return out.y + Math.sqrt(Math.max(0, (thighLength + shinLength - 0.12) ** 2 - out.z ** 2))
}

function signedSpread(side: number) {
  return side * 0.019
}

/** 坡地上若一步迈得太远，沿坡面缩短这一步，避免支撑腿瞬间把整个身体拉低。 */
function limitStride(foot: FootTarget, height: number) {
  const max = thighLength + shinLength - 0.12
  const gap = height - foot.y
  if (gap * gap + foot.z * foot.z <= max * max) return
  const slope = foot.slope
  const intercept = gap + slope * foot.z
  const k = 1 + slope * slope
  const det = k * max * max - intercept * intercept
  if (det < 0) return
  const z = (slope * intercept + Math.sign(foot.z) * Math.sqrt(det)) / k
  if (Math.abs(z) >= Math.abs(foot.z)) return
  foot.y += slope * (z - foot.z)
  foot.z = z
}

/** 已知每只脚的目标落点，以两节腿骨的长度解出髋、膝、踝角度。 */
function solveLeg(
  part: LegRig,
  foot: FootTarget,
  moving: number,
  hipHeight: number,
  air: number,
  rise: number,
  lead: number,
  seat: number
) {
  const { hip, knee, ankle, s } = part
  const { z, y, pitch } = foot
  const first = s === lead
  const length = clamp(Math.hypot(z, hipHeight - y), 2, thighLength + shinLength - 0.027)
  const cosK = (length ** 2 - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
  const cosH = (thighLength ** 2 + length ** 2 - shinLength ** 2) / (2 * thighLength * length)
  let a = Math.atan2(-z, hipHeight - y) + Math.acos(clamp(cosH, -1, 1))
  let b = -Math.acos(clamp(cosK, -1, 1))
  let c = pitch - a - b
  a = mix(a, first ? mix(0.38, 1.28, rise) : mix(0.05, -0.38, rise), air)
  b = mix(b, first ? mix(-0.58, -1.37, rise) : mix(-1.06, -1.65, rise), air)
  c = mix(c, first ? mix(0.02, -0.16, rise) : 0.62, air)
  hip.rotation.set(a, (-0.042 - s * 0.077) * (1 - moving), s * (0.019 + seat * 0.16), 'YZX')
  knee.rotation.x = b
  ankle.rotation.set(c, -s * (0.06 + 0.06 * (1 - moving)), foot.roll * (1 - air))
}

function heelLift(leg: LegRig) {
  const upper = leg.hip.rotation.x,
    lower = upper + leg.knee.rotation.x
  const y = pelvisHeight - Math.cos(upper) * thighLength - Math.cos(lower) * shinLength
  const z = -Math.sin(upper) * thighLength - Math.sin(lower) * shinLength
  return clamp((y - 46) * 0.88, 0, 9.81) * smooth((z - 13) / 19)
}

/** 动作有独立的权重，移动、起跳、交互和落地间可以在任意帧切换。 */
export function animateRig(rig: Rig) {
  const { puppet, pelvis, torso, head, legs, arms } = rig
  const feet = [newTarget(), newTarget()]
  const plant = footing(rig)
  const root = puppet.parent!
  let phase = 0,
    moving = 0,
    fast = 0,
    walk = 1,
    stepping = 0,
    air = 0,
    dip = 0,
    lastAir = false,
    lead = 1,
    sink = 0
  let seat = 0,
    talk = 0,
    light = 0,
    bell = 0,
    fish = 0,
    spin = 0
  let actionTime = 0,
    lastAction = '',
    cycle = 2.08
  return (pose: ActorPose) => {
    const { time, speed, airborne, action = '' } = pose
    const dt = clamp(pose.dt, 0, 0.1)
    if (lastAction !== action) {
      lastAction = action
      actionTime = 0
    }
    actionTime = pose.actionTime ?? actionTime + dt
    const k = 1 - Math.exp(-dt * 12)
    const t = time
    moving = mix(moving, clamp(speed / 2.98), k)
    fast = mix(fast, smooth((speed - 3.1) / 3.45), k)
    const slow = Math.min(speed, 1.79)
    walk = mix(walk, 1 - smooth((speed - 1.72) / 1.44), k)
    stepping = mix(stepping, clamp(speed / 0.39), k)
    // 行走、涉水和冲刺的单步距离不同。平滑切换步长，让支撑时间对齐实际行进距离。
    cycle = mix(cycle, speed > 4.3 ? 3.28 : 2.08, 1 - Math.exp(-dt * 19))
    const stride = mix(cycle, 0.68 + 0.327 * slow, walk)
    const stance = mix(mix(0.6042, 0.6638, fast) / cycle, 0.565 - 0.016 * slow, walk)
    const groundedLast = !lastAir
    if (airborne && groundedLast) lead = Math.cos(phase * tau + 0.58) > 0 ? -1 : 1
    if (!airborne && lastAir) {
      dip = 1
      phase = Math.round(phase * 2) * 0.5
    }
    lastAir = airborne
    air = mix(air, airborne ? 1 : 0, 1 - Math.exp(-dt * (airborne ? 14 : 22)))
    dip *= Math.exp(-dt * 8.31)
    spin = mix(spin, clamp(pose.turn / 4.5, -1, 1), k)
    seat = mix(seat, action === 'sit' && pose.actionTime === undefined ? 1 : 0, 1 - Math.exp(-dt * 5.6))
    talk = mix(talk, action === 'talk' ? 1 : 0, k)
    light = mix(light, action === 'light' ? 1 : 0, k)
    bell = mix(bell, action === 'bell' ? 1 : 0, k)
    fish = mix(fish, action === 'fish' ? 1 : 0, k)
    phase = (phase + ((Math.max(0, speed) * dt) / stride) * (1 - air * 0.87)) % 1
    if (speed < 0.045 && stepping < 0.08 && !airborne) phase = 0.58 / 2.08
    const gait = phase * tau
    const step = Math.cos((phase - stance * 0.5) * tau * 2)
    const sway = Math.cos(gait - stance * Math.PI)
    const yaw = Math.cos(gait + 0.39)
    const rise = smooth((pose.vy + 5.4) / 9.6)
    const breath = Math.sin(t * 2.28) * 0.7 + Math.sin(t * 3.8) * 0.16
    const idle = Math.sin(1.53 * t) + 0.47 * Math.cos(2.19 * t)
    const dig = fish * (1 - 0.05 * Math.cos(t * 7))
    const turnBody = spin * moving
    // 散步时过支撑腿抬高重心，跑起来后膝盖屈曲吸收落脚冲击。
    const lateral = 1.28 * (1 - stepping) * idle - 1.6 * sway * stepping
    const running = mix(79.22, 76.37, fast) - step * mix(2.14, 4.35, fast)
    const walking = 83.06 - (1 - step) * Math.max(0.78, 0.32 + 1.24 * slow)
    const base = mix(83.13 + breath * 0.29, mix(running, walking, walk), stepping) - dip * 8.2 - dig * 39.34
    const level = mix(base, 15.68, seat)
    let targetSink = 0
    const pelvisYaw = -yaw * moving * 0.103
    const pelvisRoll = -0.012 * idle * (1 - moving) + sway * moving * 0.017
    root.updateWorldMatrix(true, false)
    const matrix = root.matrixWorld.elements
    for (let i = 0; i < legs.length; i++) {
      const foot = feet[i]
      placeFoot(foot, legs[i].s, (phase + i * 0.5) % 1, fast, stepping, stance, seat, walk, stride)
      const reach = groundFoot(foot, legs[i], lateral, pelvisYaw, pelvisRoll, stepping, matrix, pose.ground, dt, air)
      targetSink = Math.max(targetSink, (level - reach) * foot.contact)
    }
    sink = mix(sink, clamp(targetSink, 0, 9), 1 - Math.exp(-dt * 13.8))
    const hipHeight = mix(level - sink, 80.14, air)
    if (stepping > 0.13) for (const foot of feet) limitStride(foot, hipHeight)
    puppet.rotation.set(0, 0, 0)
    puppet.position.set(0, 0, 0)
    pelvis.position.set(lateral, hipHeight, 0)
    pelvis.rotation.set(0, pelvisYaw, pelvisRoll, 'YXZ')
    torso.rotation.set(
      -0.027 -
        0.013 * breath -
        mix(0.068, 0.17, fast) * moving -
        0.185 * dip -
        0.703 * dig -
        0.134 * air +
        0.082 * seat,
      yaw * moving * 0.251 + 0.049 * idle * (1 - moving) + 0.127 * spin - 0.16 * light + 0.19 * fish + 0.093 * bell,
      -0.018 * idle + 0.24 * turnBody + 0.047 * moving * Math.cos(gait + 1.12),
      'YXZ'
    )
    torso.position.y = waistHeight - pelvisHeight + breath * 0.21
    head.position.y = neckHeight - waistHeight + breath * 0.26
    head.rotation.set(
      -0.077 +
        0.012 * idle +
        0.071 * movementLean(moving, fast) -
        0.15 * dig +
        0.037 * Math.sin(t * 7.1) * talk -
        0.05 * air -
        0.21 * seat,
      (0.207 * Math.sin(t * 0.78) + 0.077 * Math.cos(t * 1.7)) * (1 - moving) -
        0.13 * yaw * moving +
        0.24 * spin +
        0.15 * talk * Math.sin(t * 2.85),
      -0.037 * idle - 0.12 * turnBody - 0.069 * talk,
      'YXZ'
    )
    const explore =
      !action ||
      action === 'talk' ||
      action === 'idle' ||
      action === 'light' ||
      action === 'bell' ||
      action.startsWith('portrait')
    const lock = explore ? (1 - air) * (1 - seat) * (1 - clamp(dig)) : 0
    for (let i = 0; i < legs.length; i++) {
      const g = (phase + i * 0.5) % 1
      solveLeg(legs[i], feet[i], stepping, hipHeight, air, rise, lead, seat)
      if (lock > 0.0001) plant(legs[i], feet[i], lock, walk, fast, stepping, speed, spin * 4.5, stride, stance, g)
      const { shoulder, elbow, wrist, s, close } = arms[i]
      const opposite = -Math.cos(g * tau + 0.65 + 0.31 * fast)
      let a = mix(-0.196 + s * 0.023 * idle, mix(-0.28, -0.35, fast) + opposite * mix(0.54, 0.845, fast), moving)
      let b = mix(0.334 + 0.025 * breath, mix(0.68, 1.29, fast) + opposite * 0.17, moving)
      let spread = 0.228 + 0.009 * idle + (0.034 + 0.017 * fast) * moving
      let twist = -s * (0.034 + 0.06 * moving)
      let hand = -0.041 + 0.042 * idle
      const same = s === lead
      a = mix(a, same ? mix(-0.24, -1.12, rise) : mix(-0.04, 0.49, rise), air)
      b = mix(b, same ? 0.45 : mix(0.29, 0.98, rise), air)
      spread = mix(spread, mix(0.99, 0.31, rise), air)
      a = mix(a, -0.399, seat)
      b = mix(b, 0.042, seat)
      spread = mix(spread, 0.33, seat)
      if (s > 0) {
        const lift = light + bell
        a = mix(a, 0.73 + 0.22 * bell * Math.sin(actionTime * 16), lift)
        b = mix(b, 1.31 + 0.3 * bell * Math.sin(actionTime * 16 + 0.57), lift)
        spread = mix(spread, 0.26, lift)
        twist = mix(twist, 0.23, lift)
        hand = mix(hand, 0.16 * bell * Math.sin(actionTime * 16 + 1.27), lift)
        a = mix(a, 1.23 + 0.14 * Math.sin(t * 7), fish)
        b = mix(b, 0.12 + 0.07 * Math.sin(t * 7), fish)
        a = mix(a, 0.087 + 0.062 * Math.sin(t * 4.8), talk)
        b = mix(b, 0.84 + 0.28 * Math.sin(t * 3.37), talk)
      } else {
        a = mix(a, 0.44, fish)
        b = mix(b, 1.21, fish)
      }
      // 提肘时让右手从皮包外侧掠过，避免在向后摆臂时插进包盖。
      if (s > 0) {
        const clearance = moving * smooth((-a - 0.12) / 0.51)
        spread += (0.092 + 0.127 * clamp(-spin)) * clearance
        twist += (0.123 + 0.092 * clamp(-spin)) * clearance
      }
      shoulder.rotation.set(a, twist, spread * s, 'YZX')
      elbow.rotation.set(b, 0, -s * 0.032)
      wrist.rotation.set(hand, s * (0.13 + 0.16 * moving), -s * 0.021)
      const held = s > 0 ? light + bell : 0
      close(mix(0.08 + 0.48 * moving + 0.14 * fast, 0.98, held))
    }
    return {
      moving,
      fast,
      air,
      gait,
      seat,
      talk,
      light,
      bell,
      fish,
      heelL: heelLift(legs[0]),
      heelR: heelLift(legs[1]),
    }
  }
}

function movementLean(moving: number, fast: number) {
  return moving * (0.7 + fast * 1.14)
}
