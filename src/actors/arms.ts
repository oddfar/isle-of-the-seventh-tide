import { Group, Matrix4, Quaternion, Vector3 } from 'three'
import type { ArmRig, Rig } from './motion'
import { upperLength, foreLength } from './limbs'
import { clamp, smooth, type XYZ } from './shape'
import type { ActorPose } from './palette'

type SolverArm = Pick<ArmRig, 's' | 'shoulder' | 'elbow' | 'wrist' | 'socket' | 'close'>

/**
 * 道具交互在人物局部空间求解，坐标以厘米计。每帧先更新胸廓和骨盆，随后放置双臂。
 * 肘关节的弯曲平面由参考方向确定，握持时手掌可独立朝向道具表面。
 */
export function armSolver(rig: Pick<Rig, 'pelvis' | 'torso'>) {
  const toLocal = new Matrix4(),
    basis = new Matrix4()
  const inverse = new Quaternion(),
    hand = new Quaternion(),
    rotation = new Quaternion()
  const x = new Vector3(),
    y = new Vector3(),
    z = new Vector3(),
    target = new Vector3()
  const upper = new Vector3(),
    fore = new Vector3(),
    axis = new Vector3(),
    pole = new Vector3()
  const wrist = new Vector3(),
    elbow = new Vector3()
  const prepare = () => {
    rig.pelvis.updateMatrix()
    rig.torso.updateMatrix()
    toLocal.multiplyMatrices(rig.pelvis.matrix, rig.torso.matrix).invert()
    inverse.setFromRotationMatrix(toLocal)
  }
  function orient(arm: SolverArm, fingers: XYZ, palm: XYZ) {
    y.set(...fingers)
      .normalize()
      .negate()
    x.set(...palm).multiplyScalar(-arm.s)
    z.crossVectors(x, y).normalize()
    x.crossVectors(y, z).normalize()
    hand.setFromRotationMatrix(basis.makeBasis(x, y, z)).premultiply(inverse)
  }
  function bend(arm: SolverArm, weight: number, grip: number) {
    const jointAngle = Math.acos(clamp(upper.dot(fore), -1, 1))
    x.crossVectors(upper, fore).normalize()
    y.copy(upper).negate()
    z.crossVectors(x, y).normalize()
    rotation.setFromRotationMatrix(basis.makeBasis(x, y, z))
    arm.shoulder.quaternion.slerp(rotation, weight)
    arm.elbow.rotation.set(arm.elbow.rotation.x + (jointAngle - arm.elbow.rotation.x) * weight, 0, 0)
    rotation.multiply(arm.elbow.quaternion).invert().multiply(hand)
    arm.wrist.quaternion.slerp(rotation, weight)
    arm.close(grip * weight + 0.08 * (1 - weight))
  }
  /** 给定目标掌心、指尖方向、手心朝向与肘部外张方向，解出可达的最短手臂。 */
  function place(
    arm: SolverArm,
    contact: XYZ,
    fingers: XYZ,
    palm: XYZ,
    bendToward: XYZ,
    grip = 0.14,
    weight = 1,
    softness = 0
  ) {
    orient(arm, fingers, palm)
    target.set(...contact).applyMatrix4(toLocal)
    wrist.copy(arm.socket.position).applyQuaternion(hand)
    target.sub(wrist).sub(arm.shoulder.position)
    const max = upperLength + foreLength - 0.08
    const threshold = max - softness
    const raw = target.length()
    // 远处的虚拟目标允许柔和地接近伸直极限，固定在实物上的目标保持原来的精度。
    const length =
      softness > 0 && raw > threshold
        ? max - softness * Math.exp((threshold - raw) / softness)
        : clamp(raw, upperLength - foreLength + 0.13, max)
    axis.copy(target).normalize()
    pole.set(...bendToward).applyQuaternion(inverse)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const cosine = (upperLength ** 2 + length ** 2 - foreLength ** 2) / (2 * upperLength * length)
    const sine = Math.sqrt(Math.max(0, 1 - cosine * cosine))
    upper.copy(axis).multiplyScalar(cosine).addScaledVector(pole, sine).normalize()
    elbow.copy(upper).multiplyScalar(upperLength)
    fore.copy(axis).multiplyScalar(length).sub(elbow).normalize()
    bend(arm, weight, grip)
  }
  /** 抱住圆柱时用上下臂的接触切线，避免只对齐手心却让手肘穿过木头。 */
  function direct(arm: SolverArm, high: XYZ, low: XYZ, fingers: XYZ, palm: XYZ, grip = 0.14, weight = 1) {
    orient(arm, fingers, palm)
    upper
      .set(...high)
      .normalize()
      .applyQuaternion(inverse)
    fore
      .set(...low)
      .normalize()
      .applyQuaternion(inverse)
    bend(arm, weight, grip)
  }
  /** 两侧的掌心朝向相反，手指在中点附近交错，手肘向后让出挎包的位置。 */
  function link(arm: SolverArm, puppet: Group, point: NonNullable<ActorPose['handLink']>) {
    const s = arm.s
    prepare()
    target.set(point.x, point.y, point.z)
    puppet.worldToLocal(target)
    place(
      arm,
      target.toArray(),
      [s * 0.67, -0.77, -s * 0.03],
      [s * 0.096, -s * 0.09, s],
      [s * (s < 0 ? 0.08 : 0.28), -0.31, 0.91],
      0.72
    )
  }
  // 湖上两人相对而立。许汐轻覆住婆婆的掌心，松手时先让指尖分开，再落下手臂。
  let last: Vector3 | undefined,
    age = 1
  function part(arm: SolverArm, puppet: Group, pose: ActorPose) {
    const { handLink: point } = pose
    if (pose.homeCape === undefined) {
      age = 1
      if (point) link(arm, puppet, point)
      return
    }
    const s = arm.s
    prepare()
    if (point) {
      age = 0
      last ??= new Vector3()
      last.set(point.x, point.y, point.z)
    } else age += clamp(pose.dt, 0, 0.1)
    if (!last || age >= 0.343) return
    puppet.worldToLocal(target.copy(last))
    if (point && target.z > -12) {
      link(arm, puppet, point)
      age = 1
      return
    }
    const u = smooth(age / 0.082)
    target.y += s * (1.71 * u - 0.877)
    const touch = target.toArray()
    puppet.getWorldQuaternion(rotation).invert()
    const aim = x
      .set(s > 0 ? 0.563 : 0.626, s > 0 ? -0.112 : 0.037, s)
      .applyQuaternion(rotation)
      .toArray()
    const center = z
      .set(s > 0 ? 0.038 : -0.077, -s, 0.036 * s)
      .applyQuaternion(rotation)
      .toArray()
    place(arm, touch, aim, center, [s > 0 ? 0.205 : -0.351, -1, 0.21], 0.048, 1 - smooth(age / 0.343))
  }
  return { prepare, place, direct, link, part }
}
