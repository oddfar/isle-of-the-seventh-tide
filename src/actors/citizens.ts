import { Group, Vector3 } from 'three'
import { Sculpt, clamp, joint, mix, tau } from './shape'
import { sculptFace } from './face'
import { walkOffset, walkSwing } from './gait'
import { armSolver } from './arms'
import { neckHeight, waistHeight, pelvisHeight } from './outfit'
import { portrait } from './portraits'
import { citizenBody, citizenArm } from './garments'
import { grandmotherProps, knife } from './props'
import type { Kind, Actor } from './palette'

type Citizen = Exclude<Kind, 'hero' | 'ghost'>

export function createCitizen(kind: Citizen): Actor {
  const root = new Group()
  const puppet = joint(root, '角色')
  const granny = kind === 'granny',
    child = kind === 'girl',
    fisher = kind === 'fisher',
    woman = kind === 'woman'
  const scale = granny ? 0.91 : child ? 0.735 : fisher ? 1.071 : 1.04
  const offset = granny ? 1.91 : child ? 3.47 : fisher ? 0.96 : 0.44
  const width = granny ? 1.065 : fisher ? 1.054 : woman ? 0.91 : 1
  puppet.scale.set(0.01 * scale * width, 0.01 * scale, 0.01 * scale)
  const pelvis = joint(puppet, '骨盆', 0, pelvisHeight, 0)
  const torso = joint(pelvis, '腰椎', 0, waistHeight - pelvisHeight, 0)
  const head = joint(torso, '头部', 0, neckHeight - waistHeight, -1)
  const headSize = child ? 1.23 : granny ? 1.045 : 1
  head.scale.set(headSize / width, headSize, headSize)
  const b = new Sculpt()
  const face = sculptFace(head, b, kind)
  const veil = portrait(head, b, kind)
  b.finish(head, '面部与发丝')
  const body = citizenBody(pelvis, torso, kind)
  const arms = [citizenArm(torso, kind, -1), citizenArm(torso, kind, 1)]
  const { socket: handL } = arms[0],
    { socket: handR } = arms[1]
  for (const socket of [handL, handR]) socket.scale.setScalar(100 / scale)
  const linking = granny || child ? armSolver({ pelvis, torso }) : null
  const contact = child ? new Vector3() : null
  const tray = granny ? grandmotherProps(puppet, handL, handR) : null
  const blade = woman ? knife(handR) : null
  let gait = 0,
    advance = 0,
    talk = 0,
    offer = 0,
    reveal = 0,
    attack = 0,
    reach = 0,
    liftPlate = 0,
    initialized = false
  return {
    root,
    handL,
    handR,
    update(p) {
      const dt = clamp(p.dt, 0, 0.1)
      const t = p.time + offset
      const { action = '', speed } = p
      const rightCane =
        granny && (!!p.handLink || ((p.homeCape ?? 0) > 0 && action !== 'offer' && action !== 'emptyPlate'))
      const a = initialized ? 1 - Math.exp(-dt * 12.6) : 1
      const motion = clamp(speed / 2.26)
      const cycle = granny ? 0.656 + 0.247 * Math.min(1.81, speed) : 1.53
      const length = (cycle * 100) / scale
      advance = mix(advance, clamp(speed / 0.39), a)
      gait = (gait + (speed * dt * tau) / cycle) % tau
      talk = mix(talk, action === 'talk' ? 1 : 0, a)
      offer = mix(offer, granny && (action === 'offer' || action === 'emptyPlate') ? 1 : 0, a)
      liftPlate = mix(liftPlate, p.speaking && action === 'offer' ? 1 : 0, 1 - Math.exp(-dt * 5.26))
      reveal = mix(reveal, granny && action === 'reveal' ? 1 : 0, 1 - Math.exp(-dt * 3.79))
      const veilMotion = 4 * reveal * (1 - reveal)
      attack = mix(attack, woman && action === 'attack' ? 1 : 0, a)
      reach = mix(reach, action === 'reach' ? 1 : 0, a)
      initialized = true
      const breath = Math.sin(t * (woman ? 3.51 : granny ? 1.77 : 2.33)) * 0.77 + 0.23 * Math.cos(t * 3.93)
      const sway = Math.cos(t * 1.29) + 0.22 * Math.sin(t * 2.35)
      const cuddle = child ? p.cuddle : undefined
      const forward = granny ? -0.24 : woman ? -0.13 : fisher ? -0.063 : cuddle ? -0.059 : -0.01
      const tilt = woman ? -0.091 : child ? 0.087 : granny ? -0.065 : 0
      pelvis.position.set(
        0.56 * sway + motion * 1.46 * Math.cos(gait),
        pelvisHeight + motion * 1.8 * Math.sin(gait * 2),
        0
      )
      torso.rotation.set(
        forward - 0.014 * breath - 0.051 * offer - 0.09 * attack,
        0.052 * sway + 0.083 * Math.sin(gait) * motion,
        0.009 * sway
      )
      torso.position.y = waistHeight - pelvisHeight + breath * 0.29
      head.rotation.set(
        -forward * 0.83 +
          (child ? 0.12 : granny ? 0.014 : -0.04) +
          0.024 * breath +
          0.047 * talk * Math.cos(t * 6.92) -
          0.09 * attack -
          0.142 * veilMotion,
        0.11 * Math.sin(t * 0.918) + 0.05 * sway + talk * 0.076 * Math.cos(t * 2.84),
        tilt + 0.041 * Math.cos(t * 1.38) - 0.061 * talk + (woman ? 0.028 * Math.cos(t * 13.4) : 0)
      )
      if (cuddle) {
        // 鹿低头时，视线从眉枝落向两角之间。说话时仍保留轻微点头。
        head.rotation.x = -0.147 + 0.027 * breath + 0.021 * Math.cos(t * 2.7)
        head.rotation.y *= 0.54
        head.rotation.z = -0.048 + 0.036 * Math.cos(t * 1.52)
      }
      if (p.lookYaw !== undefined) head.rotation.y += p.lookYaw
      if (granny && p.homeCape !== undefined && p.handLink) head.rotation.x += 0.134 * (1 - p.homeCape)
      if (granny) pelvis.position.y = pelvisHeight - advance * (1.12 - 0.91 * Math.cos(gait * 2 - tau * 0.56))
      body(gait, p, length, advance)
      face(p, talk, granny ? Math.exp(-((reveal - 0.45) ** 2) * 37) : 0)
      veil(reveal)
      for (const { shoulder, elbow, wrist, s, close } of arms) {
        let near = granny ? 0.184 : woman ? -0.17 : child ? -0.036 : -0.27
        let far = granny ? 0.79 : woman ? 0.23 : child ? 0.24 : 0.56
        let spread = child ? 0.24 : woman ? 0.18 : 0.22
        let yaw = -s * 0.072
        if (granny) {
          const cane = rightCane ? s > 0 : s < 0
          if (cane) {
            near = 0.27
            far = 1.14
            spread = 0.084
          } else {
            near = 0.11
            far = 0.49
          }
          near = mix(near, 0.59, offer)
          far = mix(far, 1.31, offer)
          spread = mix(spread, 0.044, offer)
          yaw = mix(yaw, s * 0.225, offer)
        }
        if (child) {
          near = 0.31
          far = 1.26
          yaw = 0.325 * s
          spread = 0.014
        }
        if (woman && s > 0) {
          near = mix(-0.94, 1.49, attack)
          far = mix(0.88, 0.42, attack)
          yaw = mix(-0.1, 0.22, attack)
          spread = mix(0.34, 0.22, attack)
        }
        if (s > 0 && !woman) {
          const weight = talk * (1 - offer)
          near = mix(near, 0.17 + 0.12 * Math.sin(t * 3.6), weight)
          far = mix(far, 1.07 + 0.22 * Math.cos(t * 3.23), weight)
        }
        if ((granny && s > 0) || (woman && s < 0)) {
          near = mix(near, granny ? 0.51 : 0.93, reach)
          far = mix(far, granny ? 1.09 : 0.67, reach)
          yaw = mix(yaw, s * 0.18, reach)
          spread = mix(spread, 0.19, reach)
        }
        const walk = Math.sin(gait) * s * motion
        wrist.rotation.set(0, 0, 0)
        shoulder.rotation.set(near + 0.029 * breath + walk * 0.47, yaw, spread * s, 'YZX')
        elbow.rotation.set(far + 0.041 * sway, 0, woman && s > 0 ? mix(-0.72, -0.03, attack) : -s * 0.027)
        if (!cuddle)
          close(
            granny && (rightCane ? s > 0 : s < 0)
              ? mix(0.96, 0.14, offer)
              : woman && s > 0
                ? mix(0.78, 0.98, attack)
                : child
                  ? 0.27
                  : 0.12
          )
      }
      if (granny && linking && offer > 0.038) {
        // 双手托盘时掌心朝上，拇指分守两端。说到鱼还热着时略向前递。
        const pitch = -0.24 + 0.024 * Math.sin(p.time * 3.44)
        const sy = Math.sin(pitch),
          cy = Math.cos(pitch)
        const h = 101.94 + 0.52 * breath + 2.86 * liftPlate
        const reach = -44.18 - 3.13 * liftPlate
        linking.prepare()
        for (const arm of arms) {
          const s = arm.s
          linking.place(
            arm,
            [s * 8.81 + 0.48 * sway, h, reach],
            [-s * 0.29, sy, -cy],
            [0.185 * s, cy, sy],
            [s * 0.41, -0.89, 0.59],
            0.018,
            offer
          )
        }
      }
      if (cuddle && linking && contact) {
        // 左右手分别沿眉枝外侧拢起，手肘向下，让铜牌露在两手之间。
        linking.prepare()
        for (let i = 0; i < 2; ++i) {
          const { s } = arms[i],
            target = cuddle[i]
          puppet.worldToLocal(contact.set(target.x, target.y, target.z))
          linking.place(
            arms[i],
            contact.toArray(),
            [-s * (s < 0 ? 0.71 : 0.43), 0.99, -0.191],
            [-s, 0.075, -0.226],
            [s * (s < 0 ? 1.54 : 0.81), -1, 0.27],
            0.87
          )
        }
      }
      if (child) for (const arm of arms) arm.align?.()
      if (rightCane && linking) {
        linking.part(arms[0], puppet, p)
        // 迈出左脚时先将手杖落在前方，支撑期杖尖停留在地面上的同一个点。
        const phase = (gait / tau + 0.036) % 1
        const stride = walkOffset(phase, 0.538) * length * advance
        const forward = -33.28 + stride
        const lift = 5.81 * Math.sin(walkSwing(phase, 0.538) * Math.PI) ** 1.38 * advance
        const handZ = -34.89 + stride * 0.26
        const handY = lift + Math.sqrt(87 * 87 - (handZ - forward) ** 2 - 7.31 ** 2)
        linking.place(
          arms[1],
          [24.46, handY, handZ],
          [0.079, -0.29, -0.95],
          [-1, 0, 0.041],
          [0.287, -0.87, 0.69],
          0.96
        )
        tray?.(offer, p, forward, lift)
      } else tray?.(offer, p)
      if (blade) blade.visible = attack > 0.18
    },
  }
}
