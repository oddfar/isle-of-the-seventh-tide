import { Group, Matrix4, Quaternion, Vector3 } from 'three'
import { Sculpt, clamp, cloth, clothBuffer, fabricNormals, mix, smooth, tau } from './shape'
import { berry, type RibbonBlocker, type ActorPose } from './palette'

export interface StreamerGuide {
  space: Group
  /** 七号车厢内，右窗开启的程度。 */
  window?: number
  /** 靠窗抬手时，披肩跟随手臂收拢的权重。 */
  reach?: number
  rods: { from: Vector3; to: Vector3; radius: number }[]
}

/** 把纸鸢吊线投到发结局部。碰到绳索时改走最近切线，绸带长度在绕行时不变。 */
function aroundCables(anchor: Group, up: Vector3) {
  const m = new Matrix4(),
    d = new Vector3()
  const rods: { base: Vector3; axis: Vector3; inv: number; safe: number }[] = []
  let count = 0
  function prepare(guide: StreamerGuide) {
    count = 0
    m.copy(anchor.matrixWorld).invert().multiply(guide.space.matrixWorld)
    for (const { from, to, radius } of guide.rods) {
      const rod = rods[count] ?? (rods[count] = { base: new Vector3(), axis: new Vector3(), inv: 0, safe: 0 })
      rod.base.copy(from).applyMatrix4(m)
      rod.axis.copy(to).applyMatrix4(m).sub(rod.base)
      rod.inv = 1 / Math.max(1e-8, rod.axis.lengthSq())
      rod.safe = radius + 2.46
      d.copy(rod.base)
      if (d.addScaledVector(rod.axis, clamp(-d.dot(rod.axis) * rod.inv)).lengthSq() < 81 * 81) count++
    }
  }
  function deflect(point: Vector3, tangent: Vector3, step: number) {
    for (let i = 0; i < count; ++i) {
      const { base, axis, inv, safe } = rods[i]
      d.subVectors(point, base)
      d.addScaledVector(axis, -clamp(d.dot(axis) * inv))
      const r2 = d.lengthSq()
      if (r2 > (safe + 1.81 * step) ** 2 || r2 < 0.0001) continue
      const r = Math.sqrt(r2)
      const limit = clamp((safe - r) / (1.81 * step), -0.999, 0.95)
      d.multiplyScalar(1 / r)
      const inward = tangent.dot(d)
      if (inward >= limit) continue
      tangent.addScaledVector(d, -inward)
      const avoid = 0.32 * smooth((0.31 - tangent.length()) / 0.31)
      if (avoid > 0) tangent.addScaledVector(up, avoid).addScaledVector(d, -avoid * up.dot(d))
      tangent
        .normalize()
        .multiplyScalar(Math.sqrt(1 - limit * limit))
        .addScaledVector(d, limit)
    }
  }
  return { prepare, deflect }
}

export function streamers(anchor: Group) {
  const segments = 22
  const ribbons = [0, 1].map((r) => {
    const b = new Sculpt()
    b.grid(
      4,
      segments,
      (_s, t, i, j) => {
        const color = j === segments - 1 ? berry.light : berry.red
        const shade = [0.68, 1.16, 1, 0.91, 0.68][i] * (0.83 + t * 0.2)
        b.v(0, 0, 0, color, shade)
      },
      false
    )
    const mesh = b.finish(anchor, r ? '长绸带' : '短绸带', cloth)
    mesh.receiveShadow = false
    const buffer = clothBuffer(mesh, 88)
    return { mesh, normals: fabricNormals(mesh), ...buffer }
  })
  const wind = new Vector3(),
    q = new Quaternion()
  const up = new Vector3(),
    pulled = new Vector3()
  const nearby: RibbonBlocker[] = []
  const inverse = new Matrix4(),
    localToWorld = new Quaternion()
  const world = new Vector3(),
    direction = new Vector3()
  const cables = aroundCables(anchor, up)
  const car = new Matrix4(),
    bodyWind = new Vector3()
  let unit = 0.01

  // 发带每一小段保持原长。靠近树干时逐渐减小法向速度，剩余分量沿树干切线滑动。
  function advance(point: Vector3, tangent: Vector3, distance: number, ground: ActorPose['ground']) {
    if (!nearby.length && !ground) {
      point.addScaledVector(tangent, distance)
      return
    }
    world.copy(point).applyMatrix4(anchor.matrixWorld)
    direction.copy(tangent).applyQuaternion(localToWorld)
    for (const tree of nearby) {
      if (world.y < tree.base - 0.04 || world.y > tree.top + 0.04) continue
      const x = world.x - tree.x,
        z = world.z - tree.z
      const r = Math.hypot(x, z) || 0.001
      const nx = x / r,
        nz = z / r
      const speed = direction.x * nx + direction.z * nz
      if (speed >= 0 || r >= tree.radius + 0.21) continue
      const slide = direction.z * nx - direction.x * nz
      const fade = smooth((tree.radius + 0.21 - r) / 0.166)
      const curve = fade * Math.max(0, 0.29 - Math.abs(slide)) * Math.sign(slide || 1)
      direction.x -= speed * nx * fade + nz * curve
      direction.z -= speed * nz * fade - nx * curve
      direction.normalize()
    }
    world.addScaledVector(direction, distance * unit)
    for (const tree of nearby) {
      if (world.y < tree.base - 0.04 || world.y > tree.top + 0.04) continue
      const x = world.x - tree.x,
        z = world.z - tree.z
      const limit = tree.radius + 0.038
      if (x * x + z * z >= limit * limit) continue
      const factor = limit / (Math.hypot(x, z) || 0.001)
      world.x = tree.x + x * factor
      world.z = tree.z + z * factor
    }
    if (ground) {
      const floor = ground(world.x, world.z)
      if (Number.isFinite(floor)) world.y = Math.max(world.y, floor + 0.027)
    }
    world.applyMatrix4(inverse)
    tangent.subVectors(world, point).normalize()
    point.copy(world)
  }
  let dirX = -1,
    dirZ = 0.3,
    wake = 0,
    angle = NaN,
    firstTurn = -1.3,
    descent = 0
  const point = new Vector3(),
    tangent = new Vector3(),
    cross = new Vector3(),
    normal = new Vector3()
  return (pose: ActorPose, run: number, air: number, guide?: StreamerGuide) => {
    const { time, dt } = pose
    anchor.getWorldQuaternion(localToWorld)
    const m = anchor.matrixWorld.elements
    nearby.length = 0
    if (pose.blockers)
      for (const tree of pose.blockers) {
        if (m[13] + 0.78 < tree.base || m[13] - 0.78 > tree.top) continue
        const dx = m[12] - tree.x,
          dz = m[14] - tree.z
        if (dx * dx + dz * dz < (tree.radius + 0.83) ** 2) nearby.push(tree)
      }
    const floor =
      pose.action === 'sleep' ||
      pose.action === 'sit' ||
      pose.action === 'fall' ||
      pose.action === 'fear' ||
      pose.action === 'poison'
        ? pose.ground
        : undefined
    if (nearby.length || floor) {
      inverse.copy(anchor.matrixWorld).invert()
      unit = Math.hypot(m[0], m[1], m[2])
    }
    wind.set(-1, 0, 0).applyQuaternion(q.copy(localToWorld).invert())
    up.set(0, 1, 0).applyQuaternion(q)
    const window = guide?.window
    const fishing = guide && pose.action === 'angling'
    if (guide && (window !== undefined || fishing))
      car.copy(anchor.matrixWorld).invert().multiply(guide.space.matrixWorld)
    if (guide && window === undefined) cables.prepare(guide)
    let guardYaw = 0,
      drift = 0
    if (fishing) {
      guide.space.getWorldQuaternion(q)
      bodyWind.set(-1, 0, 0).applyQuaternion(q.invert())
      const yaw = Math.atan2(bodyWind.x, bodyWind.z)
      guardYaw = bodyWind.z < -0.77 ? -1.437 : clamp(yaw, -1.34, 1.14)
      drift = Math.atan2(Math.sin(yaw - guardYaw), Math.cos(yaw - guardYaw))
    }
    const bend = smooth((0.94 - up.y) / 0.64)
    const blend = Number.isFinite(angle) ? 1 - Math.exp(-dt * 9) : 1
    const swim = pose.action === 'paddle' ? clamp(0.24 + run * 1.35) : 0
    const pressure = swim ? smooth((pose.speed - 1.6) / 1.92) : 0
    const soaring = pose.action === 'glide'
    const flight = soaring ? smooth((pose.glide?.open ?? 1) / 0.61) : 0
    const downwind = soaring ? (1 - flight) * (0.36 + 0.58 * smooth((1 - pose.vy) / 8)) : 0
    descent = mix(descent, downwind, Number.isFinite(angle) ? 1 - Math.exp(-dt * 15.1) : 1)
    dirX = mix(
      dirX,
      (wind.x * (1 - run * 0.17 - 0.07 * flight) - clamp(pose.turn, -3, 3) * 0.22) * (1 - 0.46 * swim),
      blend
    )
    dirZ = mix(dirZ, wind.z + run * 1.1 + flight * 1.16 + 1.66 * swim, blend)
    wake = mix(wake, clamp(-pose.vy * 0.08, -0.56, 0.64) * air, 1 - Math.exp(-dt * 7))
    // 当风由身后吹来，先贴着后脑的切线延展到肩外，再绕向前方。
    const strength = Math.hypot(dirX, dirZ)
    const raw = strength > 0.25 ? Math.atan2(dirX, dirZ) : Number.isFinite(angle) ? angle : -1.55
    if (!Number.isFinite(angle)) {
      angle = raw
      firstTurn = clamp(angle, -1.34, 1.34)
    }
    const rotation = Math.atan2(Math.sin(raw - angle), Math.cos(raw - angle))
    angle += rotation * (1 - Math.exp(-dt * 17))
    if (Math.abs(angle) > tau * 1.5) angle -= Math.sign(angle) * tau
    const signed = Math.atan2(Math.sin(angle), Math.cos(angle))
    let lead = clamp(signed, -1.34, 1.34)
    if (Math.abs(signed) > 2.58) lead = firstTurn > 0 ? 1.34 : -1.34
    firstTurn = mix(firstTurn, lead, 1 - Math.exp(-dt * 8.6))
    const turn = Math.atan2(Math.sin(angle - firstTurn), Math.cos(angle - firstTurn))
    const intoWind = clamp(-Math.cos(angle))
    for (let r = 0; r < 2; r++) {
      const strip = ribbons[r],
        v = strip.live
      const step = (r ? 69 : 48) / segments
      point.set(-0.51 - r * 0.3, -0.67 * r, 0.88)
      for (let j = 0; j <= segments; j++) {
        const t = j / segments,
          phase = time * (2.85 + 1.6 * run) - t * 8.2 + r * 0.45
        const guard = intoWind * (firstTurn > 0 ? 0.51 : 0.31) * (r ? 0.77 : 1)
        const yaw =
          firstTurn +
          turn * smooth((t - guard) / (0.69 - guard * 0.46)) +
          0.12 * Math.sin(phase * 0.84) +
          flight * (r ? -0.16 : 0.25) * smooth(t * 2.8)
        const lift = 0.48 * Math.cos(phase) - 0.13 * Math.cos(phase * 1.41)
        const drop = mix(r ? -0.76 : -0.46, (r ? -0.34 : -0.14) + wake, smooth(t * 2.7))
        tangent
          .set(
            Math.sin(yaw),
            drop + lift + run * 0.13 + 0.18 * wind.y + flight * (0.18 + (pose.glide?.dive ?? 0) * 0.24) + descent,
            Math.cos(yaw)
          )
          .normalize()
        if (swim) {
          // 游泳时水流把绸带带向身后。短段从发结上方越过披肩，只有梢部垂向水面。
          const drift = (r ? -0.291 : 0.139) * smooth(t * 2.7) + 0.267 * Math.sin(phase * 0.973)
          const arc =
            0.211 -
            0.91 * smooth((t - 0.31) / 0.62) +
            0.59 * lift +
            pressure * (0.417 - 0.606 * smooth((t - 0.073) / 0.38))
          pulled.set(0.596 * Math.sin(yaw) + drift, arc, 1).normalize()
          tangent.lerp(pulled, 0.42 + 0.58 * swim).normalize()
        }
        if (bend > 0.001) {
          pulled.copy(wind).addScaledVector(up, drop + lift)
          if (t < 0.35) pulled.z = Math.max(pulled.z, 0.18 * (1 - t / 0.35))
          tangent.lerp(pulled.normalize(), bend).normalize()
        }
        if (fishing) {
          // 海风朝向水面时，绸带先从左肩绕出，尾端再转向真实风向，避开右手的竹竿。
          const driftYaw =
            guardYaw +
            drift * smooth((t - 0.057) / 0.84) +
            0.127 * Math.sin(phase * 0.89) +
            (r ? -0.137 : 0.117) * smooth(t * 2.7)
          const sail = 0.172 - 0.63 * smooth((t - 0.117) / 0.66) + 0.45 * lift + 0.163 * run + (r ? -0.103 : 0.094)
          tangent.set(Math.sin(driftYaw), sail, Math.cos(driftYaw)).transformDirection(car)
        }
        if (window !== undefined) {
          // 车窗在右侧，发带先顺着后脑到肩外，再被穿堂风送向过道，不越过椅背。
          const spread = (r ? -0.18 : 0.169) * smooth(t * 2.7)
          const strength = 0.76 + 0.54 * window + 0.21 * Math.sin(phase)
          const float = 0.62 - 0.97 * smooth((t - 0.026) / 0.39)
          tangent
            .set(
              -strength,
              -0.96 + 0.64 * window + 0.51 * lift + float,
              0.053 + 0.014 * window + spread + 0.19 * Math.sin(phase * 0.92)
            )
            .transformDirection(car)
        }
        if (j) {
          if (guide && window === undefined) cables.deflect(point, tangent, step)
          advance(point, tangent, step, floor)
        }
        cross.set(-0.13 + 0.09 * Math.sin(phase), 1, 0.6 * Math.cos(phase - 0.67)).lerp(up, 0.78 * bend)
        if (window !== undefined) {
          // 带宽以车厢为参照，略向过道卷曲。发结随头扭转，布面不会突然翻转。
          cross.set(-0.12 + 0.09 * Math.sin(phase), 1, 0.08 + 0.29 * Math.cos(phase - 0.67)).transformDirection(car)
        }
        if (fishing)
          cross.set(-0.14 + 0.061 * Math.sin(phase), 1, 0.23 * Math.cos(phase - 0.67)).transformDirection(car)
        if (swim) cross.x += swim * (0.57 * Math.cos(phase - 0.71) + 0.214 * (r ? 1 : -1))
        normal.crossVectors(tangent, cross).normalize()
        cross.crossVectors(normal, tangent).normalize()
        for (let i = 0; i < 5; i++) {
          const idx = (j * 5 + i) * 3
          const u = (i - 2) * 0.5
          const width = (r ? 1.87 : 1.55) * (1 + 0.12 * Math.sin(phase + 0.4)) * mix(0.56, 1, smooth(t * 4))
          const w = width * u,
            d = 0.29 * (1 - u * u)
          const cut = j === segments ? Math.abs(u) * 1.8 - 0.8 * u : 0
          v[idx] = point.x + cross.x * w + normal.x * d + tangent.x * cut
          v[idx + 1] = point.y + cross.y * w + normal.y * d + tangent.y * cut
          v[idx + 2] = point.z + cross.z * w + normal.z * d + tangent.z * cut
        }
      }
      strip.positions.needsUpdate = true
      strip.normals()
    }
    return wind
  }
}
