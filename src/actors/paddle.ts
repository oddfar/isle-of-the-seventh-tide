import { Matrix4, Vector3 } from 'three'
import { clamp, cubic, mix, smooth, tau } from './shape'
import type { Rig } from './motion'
import type { ActorPose } from './palette'
import type { Performance } from './scenes'
import type { armSolver } from './arms'

// 一个抬头自由泳周期。前三列是肩至肘，后三列是肘至腕。肘先出水，再把手送到前方。
const catchAndPull = [
  [0.28, 0.018, -1, -0.17, -0.12, -1],
  [0.43, -0.11, -1, -0.11, -0.39, -1],
  [0.74, -0.34, -0.81, -0.07, -0.83, -0.71],
  [0.91, -0.61, -0.39, -0.13, -1, -0.28],
  [0.81, -0.79, 0.16, -0.23, -1, 0.27],
  [0.61, -0.56, 0.74, -0.23, -0.83, 0.48],
  [0.51, -0.17, 1, -0.16, -0.49, 0.94],
  [0.66, 0.31, 0.89, 0.11, -0.18, 0.92],
  [0.86, 0.66, 0.54, 0.56, -0.44, 0.55],
  [1, 0.72, 0.01, 0.68, -0.58, -0.32],
  [0.84, 0.61, -0.62, 0.28, -0.48, -0.87],
  [0.51, 0.33, -0.94, -0.18, -0.21, -0.97],
]
const cycle = [catchAndPull.at(-1)!, ...catchAndPull, ...catchAndPull.slice(0, 2)]

/** 自主游水。根节点仍由运动控制器驱动，演员按口鼻与水线的距离调整骨盆高度。 */
export function paddle(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { pelvis, torso, head, legs, arms } = rig
  const body = new Matrix4(),
    lips = new Vector3()
  const upper = new Vector3(),
    lower = new Vector3(),
    palm = new Vector3(),
    target = new Vector3()
  const fingers = new Vector3()
  let phase = 0,
    previous = -1,
    forward = 0,
    rush = 0,
    turn = 0

  return (state: Performance, pose: ActorPose, enter: boolean) => {
    const t = state.t,
      dt = t - previous
    const reset = enter || previous < 0 || dt < 0 || dt > 0.21
    const ease = reset ? 1 : 1 - Math.exp(-dt * 7.9)
    previous = t
    forward = mix(forward, smooth(pose.speed / 1.82), ease)
    rush = mix(rush, clamp(pose.speed / 3.7), ease)
    turn = mix(turn, clamp(pose.turn / 3, -1, 1), ease)
    const rhythm = 0.53 + rush * 0.33
    phase = (((reset ? t * rhythm : phase + dt * rhythm) % 1) + 1) % 1
    const a = phase * tau,
      push = Math.cos(a * 2 - 0.87),
      roll = Math.sin(a - 0.21)
    const breath = Math.sin(t * 2.15 + 0.12 * Math.sin(t * 1.14))
    const bob = Math.cos(t * 2.79 + 0.41)
    const w = forward
    const yaw = 0.029 * Math.sin(t * 2.18) - 0.066 * w * roll + 0.109 * turn
    const tilt = mix(0.397 + 0.026 * breath, 0.841 + 0.211 * rush + 0.043 * push, w)
    pelvis.position.set(1.33 * roll * w - 1.6 * turn, 0, 2.1 * w)
    pelvis.rotation.set(-tilt + 0.142, yaw, 0.048 * roll * w - 0.073 * turn, 'YXZ')
    torso.rotation.set(-0.142 + 0.012 * breath, -0.062 * w * roll, 0.126 * w * roll - 0.066 * turn, 'YXZ')
    head.rotation.set(
      tilt - 0.092 + 0.024 * breath - 0.025 * w * push,
      mix(0.18 * Math.sin(t * 0.91), 0.104 * roll, w) + 0.23 * turn,
      -0.123 * w * roll + 0.051 * turn + 0.025 * breath,
      'YXZ'
    )

    // 踩水时身体随呼吸缓慢起伏，发力后随每次抱水小幅升降。水面在角色局部 105 厘米处。
    pelvis.updateMatrix()
    torso.updateMatrix()
    head.updateMatrix()
    body.copy(pelvis.matrix).multiply(torso.matrix).multiply(head.matrix)
    lips.set(0, 4.92, -9.94).applyMatrix4(body)
    pelvis.position.y = 115.23 + 1.12 * breath + 1.46 * bob + w * (1.09 + 1.26 * push) - lips.y
    for (const { hip, knee, ankle, s } of legs) {
      const kick = s * Math.sin(3 * a - 0.36),
        lag = s * Math.cos(3 * a - 0.36)
      const tread = s * Math.sin(t * 4.74),
        circle = s * Math.cos(t * 4.74)
      hip.rotation.set(
        mix(0.304 + 0.225 * tread, -0.133 + 0.203 * kick, w),
        -s * mix(0.17 + 0.16 * circle, 0.062, w) - 0.14 * turn,
        s * mix(0.246 + 0.112 * circle, 0.094 + 0.032 * lag, w),
        'YZX'
      )
      // 浅滩踩水时屈膝向两侧收靴，躯干前倾稳定后再逐渐伸腿。
      const stretch = w * w
      knee.rotation.x = mix(-1.679 + 0.108 * circle - 0.098 * tread, -0.361 + 0.137 * kick - 0.119 * lag, stretch)
      ankle.rotation.set(mix(-0.157 - 0.127 * tread, -0.71 + 0.108 * lag, w), -s * 0.121, s * 0.076 * circle)
    }

    solver.prepare()
    for (const arm of arms) {
      const s = arm.s,
        stroke = (phase + (s < 0 ? 0.5 : 0)) % 1
      const u = (1 + stroke * catchAndPull.length) / (cycle.length - 1)
      const sway = Math.cos(t * 3.47 + s * 0.33),
        press = Math.sin(t * 3.47 + s * 0.33)
      // 原地时两掌向外划小弧，开始移动后逐渐分成先后半拍。外侧手臂转弯时多伸出一些。
      upper.set(s * (0.87 + 0.28 * sway), -0.063 + 0.152 * press, -0.59 + 0.24 * sway).normalize()
      lower.set(s * (0.141 + 0.514 * sway), 0.344 + 0.122 * press, -1).normalize()
      upper.lerp(target.set(s * cubic(cycle, u, 0), cubic(cycle, u, 1), cubic(cycle, u, 2)).normalize(), w)
      target.set(s * cubic(cycle, u, 3), cubic(cycle, u, 4), cubic(cycle, u, 5)).normalize()
      // 向前踩水和向后推水有时恰好相反。过渡时手掌从外下方绕过去，避开手臂折返的奇点。
      const blend = 4 * w * (1 - w)
      const opposing = blend * Math.max(0, -lower.dot(target))
      lower.lerp(target, w)
      upper.x -= 0.113 * turn * w
      lower.x += s * 0.43 * opposing
      lower.y -= 0.58 * opposing + 0.012 * blend
      upper.y += 0.207 * blend
      upper.normalize()
      lower.normalize()
      // 掌心随小臂翻转，下压、后推和回臂共用同一旋转平面，腕部只保留少许屈度。
      palm.crossVectors(upper, lower).normalize().multiplyScalar(-s)
      palm.applyAxisAngle(lower, s * (0.092 + 0.18 * Math.sin(stroke * tau - 0.52)) * w)
      fingers.copy(lower).addScaledVector(palm, 0.09 + 0.042 * press)
      solver.direct(arm, upper.toArray(), lower.toArray(), fingers.toArray(), palm.toArray(), 0.137 + 0.063 * sway)
    }
    state.expression = pose.night > 0.7 ? 'calm' : w < 0.23 ? 'smile' : 'calm'
    state.jaw = 0.019 + 0.098 * w * (0.5 + 0.5 * breath)
    state.wind = 0.16 + 0.44 * w + 0.073 * bob
  }
}
