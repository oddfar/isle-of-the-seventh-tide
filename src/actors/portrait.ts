import { Matrix4, Quaternion, Vector3 } from 'three'
import { heartAxes, heartSpan } from './portraitHand'
import { mix, smooth, type XYZ } from './shape'
import type { Rig } from './motion'
import type { ActorPose } from './palette'
import type { Performance } from './scenes'
import type { armSolver } from './arms'

export const isPortrait = (a: string) =>
  a === 'portraitV' || a === 'portraitHeart' || a === 'portraitBreeze' || a === 'portraitRain'
export interface FaceFocus {
  x: number
  y: number
  wink: number
  smile: number
  surprise?: number
  photo: boolean
  weight: number
}

/** 手势均在人物骨骼上完成。经过坡面校正的双脚保留原位，主要重心变化来自腰、肩、颈。 */
export function portraits(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { head, pelvis, torso, arms } = rig
  const headToBody = new Matrix4()
  const up = new Vector3(0, 1, 0),
    turn = new Quaternion(),
    bend = new Quaternion()
  const v = new Vector3(),
    tip = new Vector3(),
    palm = new Vector3(),
    axis = new Vector3()
  const eye: FaceFocus = { x: 0, y: 0, wink: 0, smile: 0.1, photo: true, weight: 0 }
  const previousEye = { ...eye }
  let lastShut = 0,
    lastJaw = 0,
    fromShut = 0,
    fromJaw = 0
  const bones = [torso, head, ...arms.flatMap((a) => [a.shoulder, a.elbow, a.wrist])].map((part) => ({
    part,
    from: new Quaternion(),
    last: new Quaternion(),
  }))
  const hands = arms.map((arm) => {
    const mesh = arm.handMesh
    const pos = mesh.geometry.getAttribute('position'),
      normal = mesh.geometry.getAttribute('normal')
    return {
      arm,
      pos,
      normal,
      last: new Float32Array(pos.array.length),
      lastN: new Float32Array(normal.array.length),
      from: new Float32Array(pos.array.length),
      fromN: new Float32Array(normal.array.length),
    }
  })
  let switching = false

  function lean(body: XYZ, face: XYZ, k: number) {
    torso.rotation.set(
      mix(torso.rotation.x, body[0], k),
      mix(torso.rotation.y, body[1], k),
      mix(torso.rotation.z, body[2], k),
      'YXZ'
    )
    head.rotation.set(
      mix(head.rotation.x, face[0], k),
      mix(head.rotation.y, face[1], k),
      mix(head.rotation.z, face[2], k),
      'YXZ'
    )
    solver.prepare()
    head.updateMatrix()
    headToBody.multiplyMatrices(pelvis.matrix, torso.matrix).multiply(head.matrix)
  }
  function relative(x: number, y: number, z: number): XYZ {
    return v.set(x, y, z).applyMatrix4(headToBody).toArray()
  }
  function direction(x: number, y: number, z: number): XYZ {
    return v.set(x, y, z).transformDirection(headToBody).toArray()
  }
  function relaxed(k: number, spread: number) {
    solver.direct(
      arms[1],
      [spread, -0.93, 0.041],
      [0.12, -0.97, -0.18],
      [-0.045, -0.99, -0.12],
      [-0.98, 0.061, 0.17],
      0.14,
      k
    )
  }

  return (state: Performance, pose: ActorPose, previous: string) => {
    const { action, t } = state
    if (previous !== action) {
      switching = isPortrait(previous) && t < 0.59
      if (switching) {
        Object.assign(previousEye, eye)
        fromShut = lastShut
        fromJaw = lastJaw
        for (const b of bones) b.from.copy(b.last)
        for (const h of hands) {
          h.from.set(h.last)
          h.fromN.set(h.lastN)
        }
      }
    }
    const a = smooth((t - 0.016) / 0.538),
      body = smooth(t / 0.534)
    const hold = smooth((t - 0.29) / 0.243)
    const wave = Math.sin(pose.time * 1.63),
      breath = Math.sin(pose.time * 2.28),
      slow = Math.sin(pose.time * 0.93)
    state.focus = eye
    state.expression = 'smile'
    eye.wink = 0
    eye.x = eye.y = 0
    eye.photo = true
    eye.weight = body
    eye.smile = 0.68 * body
    state.wind = 0.091 * body

    if (action === 'idle') {
      // 摄影菜单的“自然”沿用站姿，上一种手势在收回途中逐渐放松。
      state.wind = 0
      eye.weight = 0
      eye.smile = 0.24
      eye.x = 0.047 * slow
      eye.y = 0.03 * breath
    } else if (action === 'portraitV') {
      lean(
        [-0.087 + 0.016 * breath, -0.137 + 0.014 * slow, 0.057 + 0.008 * wave],
        [-0.016 + 0.014 * wave, 0.104 + 0.018 * slow, 0.138 - 0.013 * breath],
        body
      )
      const reach = relative(-16.41 - 0.38 * wave, 7.74 + 0.42 * breath, -19.94)
      solver.place(
        arms[0],
        reach,
        direction(0.176, 0.98, -0.015),
        direction(0.17, 0.02, -0.98),
        [-0.63, -1, -0.28],
        0.13,
        a
      )
      arms[0].close(0.13, 0.13, 'victory', smooth((t - 0.09) / 0.34))
      relaxed(a, 0.37)
      eye.wink = smooth((t - 0.23) / 0.209)
      eye.smile = 0.96 * body
      eye.x = -0.09 * body
      state.jaw = 0.066 + (0.51 + 0.052 * wave) * body
    } else if (action === 'portraitHeart') {
      lean(
        [-0.076 + 0.012 * breath, 0.019 * wave, 0.021 * slow],
        [-0.049 + 0.01 * wave, -0.037 * slow, -0.094 + 0.011 * breath],
        body
      )
      for (const arm of arms) {
        const { s } = arm
        const hand = heartAxes(s)
        tip.set(...hand.fingers)
        palm.set(...hand.palm)
        axis.crossVectors(palm, tip)
        const above = 0.21 * wave
        const out = 4.61 * (1 - hold)
        // 以要相接的两根手指反推腕位。手腕横向分开时先弯曲拇指和食指，最后合上空心轮廓。
        v.set(s * (heartSpan + out) + above, 127.51 + 0.61 * breath - 1.42 * (1 - hold), -27.18 + 0.41 * slow)
          .addScaledVector(palm, 3.08)
          .addScaledVector(tip, 7.03)
          .addScaledVector(axis, -s * 0.74)
        solver.place(arm, v.toArray(), hand.fingers, hand.palm, [s * 0.71, -0.94, -0.65], 0.11, a)
        arm.close(0.11, 0.11, 'heart', smooth((t - 0.093) / 0.351))
      }
      eye.smile = 0.836 * body
      state.jaw = 0.043 + 0.133 * body
    } else if (action === 'portraitBreeze') {
      lean(
        [0.037 + 0.017 * breath, -0.117 + 0.014 * slow, -0.014 + 0.009 * wave],
        [0.143 + 0.021 * wave, -0.136 + 0.041 * slow, 0.097 + 0.019 * breath],
        body
      )
      const sweep = smooth((t - 0.29) / 0.281)
      const reach = relative(-13.57 - 2.51 * (1 - sweep), 12.79 + 0.38 * breath, -1.71 + 3.67 * sweep + 0.31 * wave)
      solver.place(
        arms[0],
        reach,
        direction(0.46, 0.79, 0.41),
        direction(0.86, -0.33, -0.177),
        [-0.69, -0.93, -0.79],
        0.12,
        a
      )
      arms[0].close(0.12, 0.12, 'breeze', smooth((t - 0.08) / 0.37))
      relaxed(a, 0.56 + 0.046 * slow)
      state.shut = smooth((t - 0.112) / 0.331)
      state.wind = (0.34 + 0.071 * breath) * body
      state.jaw = 0.11 * body
      eye.smile = 0.47 * body
    } else {
      lean(
        [-0.143 + 0.011 * breath, 0.15 + 0.019 * slow, -0.057 + 0.008 * wave],
        [-0.253 + 0.017 * slow, -0.498 + 0.044 * slow, -0.083 + 0.016 * breath],
        body
      )
      solver.place(
        arms[1],
        [18.31 + 1.62 * slow, 116.73 + 1.12 * breath, -45.37 - 0.91 * wave],
        [-0.28, 0.079 + 0.08 * slow, -0.91],
        [-0.26, 0.96, 0.104],
        [0.29, -1, -0.29],
        0.14,
        a
      )
      arms[1].close(0.12, 0.12, 'rain', smooth((t - 0.08) / 0.42))
      solver.place(
        arms[0],
        [-8.26, 116.21 + 0.53 * breath, -20.56],
        [0.79, 0.58, 0.04],
        [-0.12, 0.086, 0.99],
        [-0.86, -1, -0.38],
        0.23,
        a
      )
      eye.x = (0.21 + 0.047 * slow) * body
      eye.y = -0.42 * body
      state.shut = 0.122 * body
      eye.smile = 0.27 * body
      state.jaw = 0.14 * body
    }

    // 切换合影手势时保留上一个动作的末姿，连同指尖和法线一起过渡。
    const carry = switching ? 1 - smooth(t / 0.303) : 0
    if (t >= 0.59) switching = false
    if (carry) {
      state.shut = mix(state.shut, fromShut, carry)
      state.jaw = mix(state.jaw, fromJaw, carry)
      eye.wink = mix(eye.wink, previousEye.wink, carry)
      eye.smile = mix(eye.smile, previousEye.smile, carry)
      eye.weight = mix(eye.weight, previousEye.weight, carry)
      eye.x = mix(eye.x, previousEye.x, carry)
      eye.y = mix(eye.y, previousEye.y, carry)
    }
    lastShut = state.shut
    lastJaw = state.jaw
    for (const b of bones) {
      if (carry) b.part.quaternion.slerp(b.from, carry)
      b.last.copy(b.part.quaternion)
    }
    for (const h of hands) {
      // 将掌根的末三圈截面逐渐转回前臂轴线，减轻曲腕时腕甲外缘的硬折痕。
      turn.copy(h.arm.wrist.quaternion).invert()
      axis.copy(up).applyQuaternion(turn)
      turn.setFromUnitVectors(up, axis)
      for (let j = 0; j < 3; j++) {
        bend.identity().slerp(turn, [0.18, 0.71, 1][j])
        for (let i = 0; i < 10; i++) {
          const k = (30 + 10 * j + i) * 3
          v.fromArray(h.pos.array, k).applyQuaternion(bend).toArray(h.pos.array, k)
          v.fromArray(h.normal.array, k).applyQuaternion(bend).toArray(h.normal.array, k)
        }
      }
      if (carry) {
        for (let i = 0; i < h.pos.array.length; ++i) {
          h.pos.array[i] = mix(h.pos.array[i], h.from[i], carry)
          h.normal.array[i] = mix(h.normal.array[i], h.fromN[i], carry)
        }
        h.pos.needsUpdate = h.normal.needsUpdate = true
      }
      h.last.set(h.pos.array)
      h.lastN.set(h.normal.array)
      h.arm.close.invalidate()
    }
  }
}
