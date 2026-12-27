import { Euler, Quaternion, Vector3 } from 'three'
import { thighLength, shinLength } from './limbs'
import type { LegRig, Rig } from './motion'
import { clamp, mix, smooth } from './shape'

interface Landing {
  z: number
  y: number
  pitch: number
  tilt: number
  roll: number
  contact: number
  base: number
  gx: number
  gz: number
  cx: number
  cz: number
}

/** 在承重脚上补偿骨盆横移、髋部扭转和靴底滚动。较陡的坡面仍交给原来的地面约束。 */
export function footing({ pelvis }: Rig) {
  const ankle = new Vector3(),
    up = new Vector3(0, 1, 0),
    right = new Vector3(1, 0, 0)
  const inverse = new Quaternion(),
    rotation = new Quaternion(),
    axis = new Quaternion(),
    euler = new Euler()
  return (
    leg: LegRig,
    foot: Landing,
    weight: number,
    walking: number,
    fast: number,
    moving: number,
    speed: number,
    turn: number,
    stride: number,
    stance: number,
    phase: number
  ) => {
    const { hip, knee, ankle: shoe, s } = leg
    const bank = foot.roll + pelvis.rotation.z + s * 0.019
    const grade = Math.max(Math.abs(foot.tilt), Math.abs(bank), Math.hypot(foot.gx, foot.gz))
    weight *= smooth(foot.contact / 0.854) * (1 - smooth((grade - 0.296) / 0.114))
    if (weight < 0.0001) return
    const yaw = (-0.042 - s * 0.077) * (1 - moving)
    const center = mix(mix(4.14, 6.93, fast), 2.6 * stance * stride, walking) * moving
    const step = phase > (1 + stance) * 0.5 ? phase - 1 : phase
    const radius = 100 * stride
    const desired = center + (step - 0.5 * stance) * radius * moving - s * 5.13 * (1 - moving)
    const arc = foot.z - center + moving * clamp(desired - foot.z, -5.8, 5.8)
    const side = s * 8.92
    // 将支撑中点作为弧线的原点。转弯内外两只鞋走过的半径不同。
    const angle = clamp((arc * turn * 1e-2) / Math.max(0.97, speed), -0.42, 0.42) * moving
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const x = side * cos + center * sin + (Math.abs(angle) > 0.0001 ? (arc * (1 - cos)) / angle : 0)
    const z = center * cos - side * sin + (Math.abs(angle) > 0.0001 ? (arc * sin) / angle : arc)
    const heading = angle + yaw - s * (0.06 + 0.06 * (1 - moving))
    // 靴子由脚跟滚向前掌时，踝关节需围绕着地点移动，鞋底才不会往前滑。
    const pitch = clamp(foot.pitch - foot.tilt, -0.71, 0.19)
    const sx = Math.sin(heading),
      cx = Math.cos(heading)
    const dx = foot.gx * cx - foot.gz * sx,
      dz = foot.gx * sx + foot.gz * cx
    const base = -Math.atan(dz)
    const angleX = foot.pitch - foot.tilt + base
    const tilt = Math.atan(dx / Math.sqrt(1 + dz * dz))
    const sp = Math.sin(angleX),
      cp = Math.cos(angleX),
      sr = Math.sin(tilt),
      cr = Math.cos(tilt)
    const roll =
      7.43 * cr * (Math.sin(base + pitch) - Math.sin(base)) +
      (pitch > 0 ? 6.11 : -17.18) * (Math.cos(base) - Math.cos(base + pitch))
    const px = x + sx * roll,
      pz = z + cx * roll
    let level = foot.y
    if (foot.gx || foot.gz) {
      // 将采样得到的坡面投影到新的鞋底方向，重新计算跟、掌与鞋边的最低支点。
      const floor = foot.base + foot.gx * (px - foot.cx) + foot.gz * (pz - foot.cz)
      const ax = dx * cr + dz * sr * sp - sr * cp,
        ay = -dx * sr + dz * cr * sp - cr * cp,
        az = dz * cp + sp
      const support = floor + 5.1 * Math.abs(ax) - 7.43 * ay + Math.max(6.11 * az, -17.18 * az)
      level = Math.max(support, mix(level, support, smooth((foot.contact - 0.86) / 0.14)))
    }
    ankle
      .set(px, level, pz)
      .sub(pelvis.position)
      .applyQuaternion(inverse.copy(pelvis.quaternion).invert())
      .sub(hip.position)
    const bearing = yaw - pelvis.rotation.y
    ankle.applyAxisAngle(up, -bearing)
    const height = Math.hypot(ankle.y, ankle.x),
      spread = Math.atan2(ankle.x, -ankle.y)
    const length = clamp(ankle.length(), 2, thighLength + shinLength - 0.027)
    const cosK = (length ** 2 - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
    const cosH = (thighLength ** 2 + length ** 2 - shinLength ** 2) / (2 * thighLength * length)
    const high = Math.atan2(-ankle.z, height) + Math.acos(clamp(cosH, -1, 1))
    const low = -Math.acos(clamp(cosK, -1, 1))
    rotation.setFromEuler(euler.set(high, bearing, spread, 'YZX'))
    hip.quaternion.slerp(rotation, weight)
    knee.rotation.x = mix(knee.rotation.x, low, weight)
    axis.copy(pelvis.quaternion).multiply(rotation).multiply(inverse.setFromAxisAngle(right, low)).invert()
    rotation.setFromEuler(euler.set(angleX, heading, tilt, 'YXZ')).premultiply(axis)
    shoe.quaternion.slerp(rotation, weight)
  }
}
