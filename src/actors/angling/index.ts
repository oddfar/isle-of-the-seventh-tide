import { Group, Matrix4, Vector3 } from 'three'
import { joint, mix, smooth } from '../shape'
import type { Rig } from '../motion'
import type { Performance } from '../scenes'
import type { ActorPose } from '../palette'
import { anglingStance } from './stance'
import type { armSolver } from '../arms'
import { bamboo } from './bamboo'
import { castCycle } from './casting'
import { fittings } from './reel'
import { reelHold, rodHold } from './hands'

/** 角色、竹竿和摇轮共用同一组掌心坐标，竿尖归属角色，水面鱼线由宿主连接。 */
export function createAngler(rig: Rig, solver: ReturnType<typeof armSolver>, tip: Group) {
  const { puppet, pelvis, torso, head, arms } = rig
  const stand = anglingStance(rig)
  const root = joint(puppet, '逐浪竹竿')
  const cycle = castCycle(),
    curve = bamboo(root, tip),
    handle = fittings(root)
  root.add(tip)
  const right = new Vector3(),
    axis = new Vector3(),
    normal = new Vector3()
  const front = new Vector3(),
    vertical = new Vector3(0, 1, 0),
    work = new Vector3()
  const palm = new Vector3(),
    fingers = new Vector3(),
    point = new Vector3()
  const basis = new Matrix4()
  const eye = { x: 0, y: 0, wink: 0, smile: 0, photo: false, weight: 0, surprise: 0 }
  // 发带从握把和手臂外侧掠过，投影到头部坐标时与纸鸢吊索共用避让算法。
  const rods = [2.19, 6.37, 1.411, 7.63, 3.98, 7.63, 3.98].map((radius) => ({
    from: new Vector3(),
    to: new Vector3(),
    radius,
  }))
  const guide = { space: puppet, rods }
  const close = () => {
    root.visible = tip.visible = false
  }
  return {
    close,
    update(state: Performance, pose: ActorPose, resume: boolean) {
      root.visible = tip.visible = true
      const t = pose.time
      const frame = cycle(pose, state.t, resume)
      const { draw, push, free, fight, lean, show, jerk, miss } = frame
      const breath = Math.sin(t * 2.166)
      // 右脚在前，脚踝固定在坡面上。压竿时重心前送，中鱼后收髋、屈膝。
      const height = 81.06 - 2.37 * draw - 2.51 * push - 4.33 * fight - 0.93 * jerk + 0.13 * breath
      const weight = 0.71 + 2.68 * draw - 3.37 * push + 4.13 * fight
      pelvis.position.set(0.13 + 1.79 * lean + 1.314 * draw, height, weight)
      pelvis.rotation.set(0, 0.026 * push - 0.019 * draw, -0.024 * lean, 'YXZ')
      stand(pose)
      const level = pelvis.position.y - height
      torso.rotation.set(
        -0.057 + 0.117 * draw - 0.163 * push + 0.217 * fight + 0.036 * jerk + 0.014 * breath,
        0.126 - 0.381 * draw + 0.142 * push - 0.171 * lean - 0.138 * show,
        -0.044 * draw + 0.036 * push - 0.133 * lean + 0.062 * show,
        'YXZ'
      )
      head.rotation.set(
        -0.129 + 0.119 * draw + 0.144 * push - 0.218 * fight + 0.019 * breath - 0.147 * show - 0.206 * miss,
        -0.153 + 0.29 * draw - 0.142 * push - 0.105 * lean + 0.238 * show + 0.029 * Math.sin(1.626 * t),
        0.056 * draw - 0.041 * push + 0.085 * lean - 0.109 * show + 0.093 * miss,
        'YXZ'
      )
      eye.x = 0.051 * Math.sin(t * 0.913) + 0.09 * lean - 0.124 * show
      eye.y = -0.171 + 0.126 * draw - 0.074 * fight - 0.151 * show
      eye.smile = (0.216 + 0.639 * show - 0.131 * fight) * (1 - miss)
      eye.surprise = 0.861 * miss + 0.476 * jerk
      eye.weight = 0.77
      state.focus = eye
      state.shut = 0.23 * push + 0.18 * fight
      state.jaw = 0.51 * jerk + 0.31 * show + 0.07 * fight + 0.54 * miss
      state.wind = 0.087 + 0.061 * Math.cos(t * 2.62) + 0.317 * push + 0.136 * draw + 0.183 * fight
      solver.prepare()

      const c = Math.cos(frame.pitch),
        s = Math.sin(frame.pitch)
      const ca = Math.cos(frame.yaw),
        sa = Math.sin(frame.yaw)
      right.set(ca, 0, sa)
      front.set(sa, 0, -ca)
      axis.copy(front).multiplyScalar(c).addScaledVector(vertical, s)
      normal.crossVectors(right, axis)
      root.position.set(frame.x, frame.y + level, frame.z)
      root.quaternion.setFromRotationMatrix(basis.makeBasis(right, axis, normal))
      curve(frame.bend, frame.veer, frame.shiver)
      const knob = handle(frame.turn, frame.spool, t, push - draw * 0.69, lean)
      // 右掌包住红褐缠绳，拇指顺着竹节。铸铜摇轮位于掌后，不与虎口相争。
      const roll = -0.387 - 0.369 * push - 0.364 * lean - 0.497 * show + 0.431 * draw + 0.095 * fight
      palm.copy(right).multiplyScalar(-Math.cos(roll)).addScaledVector(normal, -Math.sin(roll))
      point.copy(root.position).addScaledVector(palm, -rodHold.offset)
      work.crossVectors(palm, axis)
      fingers.copy(axis).multiplyScalar(Math.sin(rodHold.tilt)).addScaledVector(work, Math.cos(rodHold.tilt))
      solver.place(
        arms[1],
        point.toArray(),
        fingers.toArray(),
        palm.toArray(),
        [0.944, -0.764 + 0.341 * draw + 0.071 * push, 0.293 - 1.11 * draw - 0.62 * show],
        0.89
      )
      arms[1].close(0.89, 0.86, 'angler')

      // 左手从梨木钮外侧滑开。挥竿时向前平衡，收线后张开手掌迎接鱼获。
      const aim = 0.107 + 0.389 * fight + 0.124 * jerk - 0.051 * push
      palm.copy(front).multiplyScalar(Math.sin(aim)).addScaledVector(vertical, -Math.cos(aim))
      fingers
        .copy(front)
        .multiplyScalar(Math.cos(aim))
        .addScaledVector(vertical, Math.sin(aim))
        .multiplyScalar(Math.cos(reelHold.tilt))
        .addScaledVector(right, Math.sin(reelHold.tilt))
      const spread = smooth((free - 0.087) / 0.903)
      const lift = smooth((free - 0.033) / 0.189) * (1 - smooth((free - 0.227) / 0.463))
      const arc = Math.sin(spread * Math.PI)
      point.copy(knob).addScaledVector(palm, -reelHold.offset)
      work.set(
        -19.42 - 11.56 * push - 8.69 * show,
        112.71 + 8.37 * draw - 8.33 * push - 9.86 * show + level,
        -42.93 + 8.21 * push + 0.933 * draw + 2.23 * show
      )
      point.lerp(work, spread)
      point.x -= 6.51 * arc
      point.addScaledVector(palm, -3.93 * lift)
      point.y -= 1.23 * arc
      fingers.lerp(
        work.set(0.096 - 0.49 * push + 0.454 * show, 0.132 - 0.386 * push - 0.342 * show, -0.961 + 0.411 * show),
        spread
      )
      palm.lerp(work.set(0.917 - 0.067 * show, -0.41 + 1.39 * show + 0.096 * draw, 0.136 - 0.026 * show), spread)
      const grasp = smooth(free / 0.166)
      solver.place(
        arms[0],
        point.toArray(),
        fingers.toArray(),
        palm.toArray(),
        [
          -0.981 + 0.241 * Math.max(0, -lean) + 0.321 * show,
          -0.831 - 0.193 * Math.max(0, -lean) + 0.501 * show,
          0.206 + 0.394 * show,
        ],
        0.097
      )
      if (grasp < 1) arms[0].close(0.107, 0.076, 'castOpen', grasp, 'angler')
      else arms[0].close(mix(0.107, 0.027, show), 0.076, 'castOpen', 1 - smooth((free - 0.166) / 0.467))
      if (show > 0.19) arms[0].close(0.08, 0.069, 'rain', smooth((show - 0.19) / 0.81))
      rods[0].from.copy(root.position).addScaledVector(axis, -22.11)
      rods[0].to.copy(root.position).addScaledVector(axis, 71.43)
      rods[1].from.set(-4.11, -10.71, -9.27).applyQuaternion(root.quaternion).add(root.position)
      rods[1].to.copy(rods[1].from).addScaledVector(right, 9.24)
      rods[2].from.copy(knob).addScaledVector(right, -3.69)
      rods[2].to.copy(knob).addScaledVector(right, 6.37)
      for (const arm of arms) {
        const i = arm.s < 0 ? 3 : 5
        const { shoulder, elbow, wrist } = arm
        const a = rods[i],
          b = rods[i + 1]
        a.from.copy(shoulder.position).applyMatrix4(torso.matrix).applyMatrix4(pelvis.matrix)
        a.to
          .copy(elbow.position)
          .applyQuaternion(shoulder.quaternion)
          .add(shoulder.position)
          .applyMatrix4(torso.matrix)
          .applyMatrix4(pelvis.matrix)
        b.from.copy(a.to)
        b.to
          .copy(wrist.position)
          .applyQuaternion(elbow.quaternion)
          .add(elbow.position)
          .applyQuaternion(shoulder.quaternion)
          .add(shoulder.position)
          .applyMatrix4(torso.matrix)
          .applyMatrix4(pelvis.matrix)
      }
      state.guide = guide
    },
  }
}
