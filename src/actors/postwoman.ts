import { DoubleSide, Group, MeshBasicMaterial, Vector3 } from 'three'
import { armSolver } from './arms'
import { sculptFace } from './face'
import { sealedEnvelope } from './mail'
import { neckHeight, pelvisHeight, waistHeight } from './outfit'
import type { Actor } from './palette'
import { postPortrait } from './postPortrait'
import { postArm, postUniform } from './postUniform'
import { Sculpt, clamp, cloth, clothBuffer, joint, mix, smooth } from './shape'

const scale = 0.95
const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const shine = new MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.68,
  side: DoubleSide,
  depthWrite: false,
  forceSinglePass: true,
})

/** 逆着洞里的风向上浮的碎光，只有几枚同时发亮。 */
function strayLetters(puppet: Group) {
  const b = new Sculpt()
  const count = 16
  for (let i = 0; i < count; ++i) {
    const j = b.count,
      color = i % 5 ? 0x88f6d5 : 0xffe6a1
    for (let k = 0; k < 4; k++) b.v(0, 0, 0, color, k % 2 ? 0.91 : 0.68)
    b.face(j, j + 1, j + 2)
    b.face(j, j + 2, j + 3)
  }
  const mesh = b.finish(puppet, '海洞里的浮光', shine)
  const { live, positions } = clothBuffer(mesh, 186)
  mesh.castShadow = mesh.receiveShadow = false
  return (time: number) => {
    for (let i = 0; i < count; i++) {
      const t = (time * (0.077 + 0.015 * (i % 3)) + 0.479 * i) % 1
      const x = (i % 2 ? 1 : -1) * (22.4 + 5.61 * (i % 4)) + 3.51 * Math.sin(time * 1.41 + i)
      const y = 38 + t * 118,
        z = 10.14 + 11.47 * Math.cos(i * 1.43 + t * 1.61)
      const r = 0.84 * Math.sin(t * Math.PI) * (0.5 + 0.5 * Math.cos(t * 22 + i)) ** 3
      for (let j = 0; j < 4; j++) {
        const k = i * 12 + j * 3
        live[k] = x + (j === 0 ? -r : j === 2 ? r : 0)
        live[k + 1] = y + (j === 1 ? r * 1.81 : j === 3 ? -r * 1.81 : 0)
        live[k + 2] = z + (j === 0 ? -r * 0.38 : j === 2 ? r * 0.38 : 0)
      }
    }
    positions.needsUpdate = true
  }
}

/** 候潮邮局的阿沅。根节点在地面，正面朝 −Z，距柜台内缘四十厘米。 */
export function createPostwoman(): Actor {
  const root = new Group()
  root.name = '邮差阿沅'
  const puppet = joint(root, '角色')
  puppet.scale.setScalar(0.01 * scale)
  const pelvis = joint(puppet, '骨盆', 0, pelvisHeight, 0)
  const torso = joint(pelvis, '腰椎', 0, waistHeight - pelvisHeight, 0)
  const head = joint(torso, '头部', 0, neckHeight - waistHeight, -1)
  const b = new Sculpt()
  const face = sculptFace(head, b, 'postwoman')
  const hair = postPortrait(head, b)
  b.finish(head, '月白鬓发与软檐制帽', cloth)
  const uniform = postUniform(pelvis, torso)
  const glints = strayLetters(puppet)
  const arms = [postArm(torso, -1, scale), postArm(torso, 1, scale)]
  const solver = armSolver({ pelvis, torso })
  const envelope = sealedEnvelope(puppet)
  const point = new Vector3(),
    palm = new Vector3(),
    tips = new Vector3()
  let previous = '',
    elapsed = 0,
    speech = 0
  return {
    root,
    handL: arms[0].socket,
    handR: arms[1].socket,
    update(p) {
      const { time, action = '' } = p
      const dt = clamp(p.dt, 0, 0.1)
      if (previous !== action) {
        previous = action
        elapsed = 0
      }
      elapsed = p.actionTime ?? elapsed + dt
      const next = p.speaking ?? action === 'talk'
      speech = mix(speech, next ? 1 : 0, 1 - Math.exp(-dt * 12.61))
      const t = action === 'deliver' ? Math.max(0, elapsed) : 0
      const breathe = 0.71 * Math.sin(time * 2.41) + 0.29 * Math.cos(time * 3.71)
      const sway = Math.cos(time * 1.3) + 0.31 * Math.sin(time * 2.71)
      const reach = at(t, 0.16, 0.858)
      const release = at(t, 0.899, 1.37)
      const recoil = at(t, 0.997, 1.77)
      const inspect = at(t, 0.041, 0.37) * (1 - at(t, 0.74, 1.38))
      const lean = reach * (1 - recoil)
      const nod = 0.043 * speech * Math.cos(time * 5.31)
      const pause = 0.5 + 0.5 * Math.cos(time * 0.83)
      pelvis.rotation.set(0, 0.026 * sway - 0.047 * lean, 0)
      torso.position.y = waistHeight - pelvisHeight + 0.24 * breathe
      torso.rotation.set(
        -0.026 - 0.01 * breathe - 0.274 * lean,
        0.039 * sway + 0.171 * lean,
        -0.023 * sway - 0.071 * lean,
        'YXZ'
      )
      head.rotation.set(
        -0.011 - 0.112 * pause + 0.091 * lean - 0.23 * inspect + nod,
        (p.lookYaw ?? 0) + 0.17 * Math.sin(time * 0.79) + 0.053 * sway - 0.26 * inspect,
        0.059 + 0.023 * Math.sin(time * 2.14) - 0.116 * speech - 0.054 * lean,
        'YXZ'
      )
      face(p, speech, 0.68 * Math.sin(inspect * Math.PI) ** 6)
      uniform(time, lean)
      hair(time, lean)
      glints(time)
      solver.prepare()
      // 拿准右角，放到软垫上，松开手指后再把信送过柜台。
      const slide = 1 - (1 - release) ** 2
      const x = mix(0.73 * sway, 12 / scale, reach) * (1 - slide)
      const y = mix(111.63 + 0.42 * breathe + 1.81 * speech, 92.92 / scale, reach) + 6.71 * Math.sin(reach * Math.PI)
      const z = mix(-22.36 - 0.47 * breathe, -56.31 / scale, reach) - (40.39 * slide) / scale
      envelope.position.set(x, y, z)
      envelope.rotation.set(
        mix(0.49 + 0.057 * breathe, Math.PI * 0.5, reach),
        mix(0.097 * sway, 0.076, reach) - 0.124 * slide,
        0.031 * (1 - reach) * sway,
        'YXZ'
      )
      const leftLift = at(t, 0.056, 0.446)
      point.set(-7.44, -4.53, 0.61).applyQuaternion(envelope.quaternion).add(envelope.position)
      tips.set(0.92, 0.44, -0.13).applyQuaternion(envelope.quaternion)
      palm.set(0, 0, -1).applyQuaternion(envelope.quaternion)
      solver.place(
        arms[0],
        [
          mix(point.x, -16.13 - 2.17 * lean, leftLift),
          mix(point.y, 99.37 + 0.56 * breathe, leftLift) - 2.89 * Math.sin(leftLift * Math.PI),
          mix(point.z, -21.37, leftLift),
        ],
        [mix(tips.x, 0.68, leftLift), mix(tips.y, -0.18, leftLift), mix(tips.z, -0.47, leftLift)],
        [mix(palm.x, 0.04, leftLift), mix(palm.y, 0.24, leftLift), mix(palm.z, -0.71, leftLift)],
        [-1, -0.82, 0.31],
        0.19
      )
      const retract = at(t, 0.967, 1.67)
      const lift = at(t, 0.898, 1.083) * (1 - at(t, 1.083, 1.44))
      const angle = mix(2.91, 4.53, reach)
      tips.set(Math.cos(angle), Math.sin(angle), 0.111).applyQuaternion(envelope.quaternion)
      palm.set(0, 0, 1).applyQuaternion(envelope.quaternion)
      point.set(7.46 - 4.08 * reach, -1.84 + 3.01 * reach, -0.79).applyQuaternion(envelope.quaternion)
      solver.place(
        arms[1],
        [
          mix(point.x + mix(0.73 * sway, 12 / scale, reach), 13.11, retract),
          mix(point.y + y, 99.41 + 0.36 * breathe, retract) + 5.31 * lift,
          mix(point.z + mix(-22.36 - 0.47 * breathe, -56.31 / scale, reach), -20.36, retract) - 2.44 * lift,
        ],
        tips.toArray(),
        palm.toArray(),
        [0.96, -0.73, 0.26],
        0.14 + 0.12 * retract
      )
      for (const arm of arms) arm.bend()
    },
  }
}
