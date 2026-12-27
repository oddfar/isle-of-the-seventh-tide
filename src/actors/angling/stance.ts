import { Matrix4, Quaternion, Vector3 } from 'three'
import { thighLength, shinLength } from '../limbs'
import type { Rig } from '../motion'
import type { ActorPose } from '../palette'
import { clamp } from '../shape'

/**
 * 沙地上钓竿要来回甩动，脚不能跟着髋部滑。在入位时沿靴底采样一次，
 * 让脚尖到鞋跟都在沙面上，再让髋膝去追这两个固定的踝关节。
 */
export function anglingStance({ puppet, pelvis, legs }: Rig) {
  const feet = legs.map((leg) => ({
    leg,
    target: new Vector3(leg.s > 0 ? 12.91 : -10.51, 7.43, leg.s > 0 ? -11 : 11.65),
    turn: new Quaternion(),
    sole: leg.sole.geometry.getAttribute('position'),
  }))
  const p = new Vector3(),
    normal = new Vector3(),
    up = new Vector3(0, 1, 0)
  const inverse = new Quaternion(),
    rotate = new Quaternion(),
    base = new Matrix4()
  const limit = thighLength + shinLength - 0.072
  let source: ActorPose['ground'],
    valid = false
  function plant(sample: ActorPose['ground']) {
    source = sample
    valid = true
    base.copy(puppet.matrixWorld)
    puppet.getWorldQuaternion(inverse).invert()
    for (const { leg, target, turn, sole } of feet) {
      turn.setFromAxisAngle(up, -leg.s * 0.162)
      target.y = 7.43
      if (!sample) continue
      const { x, z, y } = p.copy(target).applyMatrix4(base)
      const dx = (sample(x + 0.055, z) - sample(x - 0.055, z)) / 0.11
      const dz = (sample(x, z + 0.085) - sample(x, z - 0.085)) / 0.17
      if (!(Math.abs(dx) < 0.73 && Math.abs(dz) < 0.73 && Math.abs(sample(x, z) - y) < 0.31)) continue
      normal.set(-dx, 1, -dz).normalize().applyQuaternion(inverse)
      turn.premultiply(rotate.setFromUnitVectors(up, normal))
      let lift = -Infinity
      for (let i = 0; i < sole.count; i++) {
        if (sole.getY(i) > -6.64) continue
        p.fromBufferAttribute(sole, i).applyQuaternion(turn).add(target).applyMatrix4(base)
        const dh = sample(p.x, p.z) - p.y
        if (Math.abs(dh) < 0.24) lift = Math.max(lift, dh)
      }
      if (Number.isFinite(lift)) target.y += 100 * lift + 0.022
    }
  }
  return (pose: ActorPose) => {
    puppet.updateWorldMatrix(true, false)
    if (!valid || source !== pose.ground || !base.equals(puppet.matrixWorld)) plant(pose.ground)
    let drop = 0
    for (const { leg, target } of feet) {
      p.copy(leg.hip.position).applyQuaternion(pelvis.quaternion).add(pelvis.position).sub(target)
      const reach = Math.sqrt(Math.max(0, limit * limit - p.x * p.x - p.z * p.z))
      drop = Math.max(drop, p.y - reach)
    }
    pelvis.position.y -= clamp(drop, 0, 9)
    inverse.copy(pelvis.quaternion).invert()
    for (const {
      leg: { hip, knee, ankle, s },
      target,
      turn,
    } of feet) {
      const yaw = -0.08 * s - pelvis.rotation.y
      p.copy(target).sub(pelvis.position).applyQuaternion(inverse).sub(hip.position).applyAxisAngle(up, -yaw)
      const length = clamp(p.length(), 2, limit)
      const high = (thighLength ** 2 + length ** 2 - shinLength ** 2) / (2 * thighLength * length)
      const low = (length ** 2 - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
      const a = Math.atan2(-p.z, Math.hypot(p.y, p.x)) + Math.acos(clamp(high, -1, 1))
      hip.rotation.set(a, yaw, Math.atan2(p.x, -p.y), 'YZX')
      knee.rotation.x = -Math.acos(clamp(low, -1, 1))
      ankle.quaternion
        .copy(pelvis.quaternion)
        .multiply(hip.quaternion)
        .multiply(knee.quaternion)
        .invert()
        .multiply(turn)
    }
  }
}
