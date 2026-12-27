import { Vector3 } from 'three'
import { openedCoconut } from '../world/coconut'
import { mix, smooth } from './shape'
import type { Rig } from './motion'
import type { Performance } from './scenes'
import type { armSolver } from './arms'

const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))

/** 同一只椰子从腰间举到唇边，椰口沿头部的局部坐标运动，喝完才向来声转头。 */
export function drinkCoconut(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { arms, head, torso, pelvis, puppet } = rig
  const shell = openedCoconut()
  puppet.add(shell)
  shell.scale.setScalar(100)
  const lip = new Vector3(),
    rim = new Vector3(),
    point = new Vector3()
  const fingers = new Vector3(),
    palm = new Vector3(),
    up = new Vector3(0, 1, 0)
  return {
    shell,
    update(p: Performance, time: number) {
      shell.visible = true
      const t = p.t
      const rise = at(t, 0, 0.46),
        down = at(t, 1.14, 1.7)
      const raised = rise - down
      const tilt = at(t, 0.231, 0.79) - at(t, 1.021, 1.423)
      const swallow = Math.sin(Math.PI * at(t, 0.6, 0.956))
      const turn = at(t, 1.656, 2.38)
      const breath = Math.sin(time * 2.14)
      const startle = Math.sin(Math.PI * at(t, 1.59, 2.216))
      torso.rotation.set(-0.057 + 0.143 * tilt + 0.015 * breath, 0.019 + 0.211 * turn, -0.033 * turn, 'YXZ')
      head.rotation.set(
        -0.143 + 0.138 * raised + 0.298 * tilt - 0.043 * swallow + 0.137 * turn + 0.017 * breath,
        0.724 * turn + 0.086 * startle + 0.054 * (1 - raised) * Math.sin(time * 1.27),
        -0.033 * raised + 0.067 * turn + 0.024 * startle,
        'YXZ'
      )
      p.expression = turn > 0.1 ? 'surprise' : 'calm'
      p.shut = 0.936 * (at(t, 0.37, 0.584) - at(t, 0.894, 1.138))
      p.jaw = 0.12 + 0.48 * (at(t, 0.29, 0.45) - at(t, 0.53, 0.74)) + 0.31 * startle
      p.wind = 0.086 + 0.1 * turn
      solver.prepare()
      head.updateMatrix()
      lip.set(0, 4.82, -10.07).applyMatrix4(head.matrix).applyMatrix4(torso.matrix).applyMatrix4(pelvis.matrix)
      shell.rotation.set(0.052 + 0.793 * raised + 0.324 * tilt, 0.029 * Math.sin(2.94 * time), -0.03 * raised, 'YXZ')
      rim.set(0, 8.1, 4.3).applyQuaternion(shell.quaternion)
      lip.sub(rim)
      const arc = Math.sin(raised * Math.PI)
      shell.position.set(
        mix(0.36 - 3.81 * turn, lip.x, raised),
        mix(103.42 + 0.5 * breath, lip.y, raised),
        mix(-32.68, lip.z - 0.117, raised) - 10.41 * arc
      )
      for (const arm of arms) {
        const s = arm.s
        const twist = s * 0.523
        point
          .set(s * (s > 0 ? 7.579 : 7.562), -0.16, 0.83)
          .applyAxisAngle(up, twist)
          .applyQuaternion(shell.quaternion)
          .add(shell.position)
        fingers.set(0, 0.01, -1).applyAxisAngle(up, twist).applyQuaternion(shell.quaternion)
        palm.set(-s, 0.01, 0).applyAxisAngle(up, twist).applyQuaternion(shell.quaternion)
        solver.place(
          arm,
          point.toArray(),
          fingers.toArray(),
          palm.toArray(),
          [s * (0.307 - 0.113 * raised), -0.91, 0.236 - 0.626 * raised],
          0.238
        )
        arm.close(0.238, 0.238, 'cup')
      }
    },
  }
}
