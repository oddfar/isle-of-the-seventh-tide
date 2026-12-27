import { Matrix4, Quaternion, Vector3 } from 'three'
import { clamp, joint, mix, smooth } from '../shape'
import type { Rig } from '../motion'
import type { Performance } from '../scenes'
import type { ActorPose } from '../palette'
import type { armSolver } from '../arms'
import { wing, type Wind } from './wing'
import { backbone } from './bird'
import { fittings } from './rigging'

/** 角色根仍然在双脚地面的原点，飞行位移由场景控制。滑翔仅改变吊架内的重心。 */
export function createGlider(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { puppet, pelvis, torso, head, arms, legs } = rig
  const root = joint(puppet, '折叠燕鸥纸鸢')
  const deck = joint(root, '纸鸢主梁')
  const wings = [wing(deck, -1), wing(deck, 1)]
  const bird = backbone(deck)
  const lines = fittings(root, deck, rig, wings)
  const q = new Quaternion(),
    controller = new Quaternion(),
    target = new Vector3()
  const palm = new Vector3(),
    fingers = new Vector3(),
    axis = new Vector3()
  const wind: Wind = { open: 0, bank: 0, dive: 0, lift: 0, t: 0, speed: 0, pressure: 0, night: 0 }
  const up = new Vector3(0, 1, 0),
    spin = new Vector3(0, 0, 1)
  const shoe = new Matrix4()
  const shin = { base: new Vector3(), direction: new Vector3() }

  /** 以两只靴子的实际方向投影鞋跟、前掌和鞋尖，收翼落地时预先留出半厘米。 */
  function clearance() {
    pelvis.updateMatrix()
    let low = 0.46
    for (const { hip, knee, ankle } of legs) {
      hip.updateMatrix()
      knee.updateMatrix()
      ankle.updateMatrix()
      if (hip === legs[0].hip) {
        shoe.multiplyMatrices(hip.matrix, knee.matrix)
        shin.base.set(0, 0, 0.91).applyMatrix4(shoe)
        shin.direction.setFromMatrixColumn(shoe, 1).negate()
      }
      const m = shoe.copy(pelvis.matrix).multiply(hip.matrix).multiply(knee.matrix).multiply(ankle.matrix).elements
      low = Math.min(low, m[13] - 7.47 * m[5] - 5.47 * Math.abs(m[1]) + Math.min(-17.52 * m[9], 6.82 * m[9]))
    }
    pelvis.position.y += 0.46 - low
  }

  function update(state: Performance, pose: ActorPose) {
    const t = state.t,
      controls = pose.glide
    const open = (wind.open = clamp(controls?.open ?? t / 0.45))
    const raised = smooth(open / 0.59),
      loaded = smooth((open - 0.06) / 0.83)
    const active = smooth((t - 0.03) / 0.24) * smooth((pose.speed - 1.89) / 2.19)
    const fall = active * (1 - loaded),
      hold = raised + (1 - raised) * active
    const secure = 1 - hold
    const rushing = smooth((-pose.vy + 1.61) / 9)
    const bank = (wind.bank = clamp(controls?.bank ?? 0, -1, 1) * loaded)
    const dive = (wind.dive = clamp(controls?.dive ?? 0) * loaded)
    const lift = (wind.lift = clamp(controls?.lift ?? 0) * loaded)
    const speed = (wind.speed = clamp((pose.speed - 6) / 7))
    const pressure = (wind.pressure = clamp(0.19 + 0.43 * speed + 0.37 * lift + 0.09 * Math.sin(t * 3.13)) * loaded)
    wind.t = t
    wind.night = clamp(pose.night)
    root.visible = true
    const wave = Math.sin(t * 2.52) + 0.23 * Math.cos(t * 4.74)
    const swell = Math.sin(t * 3.91) + 0.41 * Math.sin(t * 2.78)
    const breath = Math.sin(t * 2.63)
    const flare = Math.sin(Math.PI * open),
      fold = flare * flare
    const forward = 0.158 + 0.046 * speed + 0.213 * dive - 0.083 * lift
    const hipRoll = -0.133 * bank + 0.018 * Math.sin(t * 1.97)
    pelvis.position.lerp(
      target.set(-3.2 * bank + 0.75 * breath, 86.67 + 2.18 * lift + 0.84 * wave, 5.41 + 4.4 * dive),
      loaded
    )
    pelvis.position.y += 4.24 * fold
    pelvis.rotation.set(
      -forward * loaded,
      mix(pelvis.rotation.y, -0.087 * bank + 0.026 * breath, loaded),
      mix(pelvis.rotation.z, hipRoll, loaded),
      'YXZ'
    )
    torso.rotation.set(
      mix(torso.rotation.x, -0.246 - 0.079 * dive + 0.06 * lift + 0.011 * swell, loaded),
      mix(torso.rotation.y, -0.088 * bank - 0.012 * breath, loaded),
      mix(torso.rotation.z, -0.051 * bank - 0.019 * swell, loaded),
      'YXZ'
    )
    head.rotation.set(
      mix(head.rotation.x, 0.31 + 0.091 * dive - 0.12 * lift + 0.027 * wave, loaded) + 0.15 * flare,
      mix(head.rotation.y, -0.384 * bank + 0.106 * Math.sin(t * 1.18), loaded),
      mix(head.rotation.z, 0.087 * bank - 0.037 * wave, loaded),
      'YXZ'
    )
    if (fall > 0) {
      // 收翼下坠时把双臂打开，右膝稍向胸口收，准备接地。落地减速后交还基础姿态。
      pelvis.position.lerp(target.set(0.96 * swell, 84.6 + 1.83 * breath, 1.52), fall)
      pelvis.rotation.x = mix(pelvis.rotation.x, -0.176 - 0.056 * rushing, fall)
      torso.rotation.x = mix(torso.rotation.x, -0.23 + 0.039 * breath - 0.128 * rushing, fall)
      torso.rotation.y = mix(torso.rotation.y, 0.048 * wave, fall)
      torso.rotation.z = mix(torso.rotation.z, 0.049 * swell, fall)
      head.rotation.x = mix(head.rotation.x, 0.15 + 0.062 * wave, fall)
      head.rotation.y = mix(head.rotation.y, -0.241 * Math.sin(t * 1.39), fall)
    }

    // 上升气流托高身体，膝关节与靴尖的摆动略迟于腰部，转向时两只脚扫向弯外。
    for (const leg of legs) {
      const { hip, knee, ankle, s } = leg
      const kick = s * (0.164 + 0.073 * Math.cos(t * 2.21) - 0.041 * bank)
      const curl = (s < 0 ? 0.35 : 0) * (0.9 + 0.16 * lift - 0.31 * dive) + 0.092 * bank * s
      hip.rotation.set(
        mix(hip.rotation.x, -0.269 - 0.143 * speed - 0.095 * dive + 0.046 * lift + kick, loaded),
        mix(hip.rotation.y, -s * 0.067 + 0.089 * bank, loaded),
        mix(hip.rotation.z, s * (0.052 + 0.016 * swell) - 0.037 * bank, loaded),
        'YZX'
      )
      knee.rotation.x =
        mix(
          knee.rotation.x,
          -0.666 - 0.12 * lift + 0.083 * pressure + 0.47 * kick + 0.057 * Math.sin(t * 2.75 - 0.91) - curl,
          loaded
        ) -
        0.237 * fold
      ankle.rotation.set(
        mix(
          ankle.rotation.x,
          -0.267 + 0.161 * dive - 0.055 * kick + 0.037 * Math.sin(t * 3.11 - s * 0.71) + 0.15 * curl,
          loaded
        ) +
          0.391 * fold,
        mix(ankle.rotation.y, -s * 0.102 + 0.081 * bank, loaded),
        mix(ankle.rotation.z, s * 0.061 + 0.12 * bank, loaded)
      )
      if (fall > 0) {
        hip.rotation.x = mix(hip.rotation.x, s > 0 ? 0.514 + 0.133 * wave : -0.176 + 0.131 * swell, fall)
        hip.rotation.z = mix(hip.rotation.z, s * 0.114 + 0.051 * wave, fall)
        knee.rotation.x = mix(knee.rotation.x, s > 0 ? -1.16 + 0.124 * swell : -0.71 + 0.108 * wave, fall)
        ankle.rotation.x = mix(ankle.rotation.x, -0.26 + 0.066 * wave, fall)
      }
      const folded = Math.max(0, -hip.rotation.x - knee.rotation.x - 1.42)
      knee.rotation.x += folded - 0.248 * Math.tanh(folded / 0.248)
    }
    clearance()
    state.flightShin = shin

    // 翼面未越过头顶以前只从背后向上抽出，随后撑杆向前摆，左右提梁分别受力。
    const loft = smooth(open / 0.447),
      arc = smooth((open - 0.17) / 0.44)
    deck.position.set(
      1.11 * wave * loaded + 1.91 * bank - 2.61 * (1 - loft),
      mix(pelvis.position.y + 7.86, 207.97 + 1.57 * wave + 4.23 * lift + 6.84 * bank * bank - 1.09 * dive, loft),
      mix(28.91 + 12.25 * smooth(open / 0.24), -13.02 - 8.67 * dive + 0.76 * swell, arc)
    )
    deck.rotation.set(
      (0.084 + 0.116 * lift - 0.223 * dive + 0.019 * wave) * loaded - 0.164 * (1 - loft),
      -0.046 * bank,
      -0.203 * bank + 0.011 * breath * loaded + 0.083 * (1 - loft),
      'ZXY'
    )
    deck.scale.setScalar(0.714 + 0.286 * smooth(open / 0.38))
    for (const wing of wings) wing.update(wind)
    bird(wind)
    solver.prepare()
    for (const arm of arms) {
      const { s } = arm
      const tilt = 0.386 + 0.106 * dive - 0.084 * lift + 0.053 * bank * s
      q.setFromAxisAngle(spin, -0.162 * bank + 0.021 * s * wave).multiply(
        controller.setFromAxisAngle(up, -0.091 * bank + s * 0.066)
      )
      axis.set(1, 0, 0).applyQuaternion(q)
      fingers.set(0, Math.cos(tilt), -Math.sin(tilt)).applyQuaternion(q)
      palm.set(0, -Math.sin(tilt), -Math.cos(tilt)).applyQuaternion(q)
      target.set(
        s * (40.51 + 1.64 * speed + 5.61 * flare) + 1.4 * bank,
        156.01 - 7.89 * s * bank - 3.01 * dive + 5.4 * lift + wave * 1.24 - 17.41 * flare,
        -32.44 - 6.46 * dive + 0.98 * swell + 3.16 * bank * s - 2.61 * flare
      )
      const lower = 1 - smooth((open - 0.029) / 0.563)
      if (lower > 0.001) {
        target.x = mix(target.x, s * (58.72 + 1.51 * wave), lower) + s * 4.86 * Math.sin(lower * Math.PI)
        target.y = mix(target.y, 116.31 + s * (6.61 + 2.01 * wave) + 4.22 * rushing, lower)
        target.z = mix(target.z, 11.44 + 3.11 * wave + s * 2.69 * swell, lower)
        target.lerp(controllerAxis.set(s * 43.2, 96.41, 7.23), secure)
        fingers.lerp(controllerAxis.set(s * 0.944, 0.24 - 0.39 * secure, -0.191), lower).normalize()
        palm.lerp(controllerAxis.set(s * 0.047, -0.96, -0.246), lower)
        axis.crossVectors(palm, fingers).normalize()
        palm.crossVectors(fingers, axis)
      }
      // 把心在手腕局部 (−3.66s, −6.94, 0)，持物锚点在拇指和食指之间。
      target
        .addScaledVector(palm, -0.58)
        .addScaledVector(fingers, 0.09)
        .addScaledVector(axis, -s * 0.74)
      solver.place(
        arm,
        target.toArray(),
        fingers.toArray(),
        palm.toArray(),
        [s * (0.74 - 0.54 * secure), -0.79 - 0.21 * secure, 0.66 - 0.98 * secure],
        0.94
      )
      arm.close(0.94, 0.94, 'kite')
    }
    lines.update(wind)
    state.guide = lines.guide
    state.flight = hold
    state.wind = 0.71 + 0.27 * speed + 0.09 * wave
    state.expression = lift > 0.34 ? 'smile' : 'calm'
    state.shut = 0.23 * dive + 0.31 * flare
    state.jaw = 0.19 + 0.12 * lift
  }
  const controllerAxis = new Vector3()
  return { root, update }
}
