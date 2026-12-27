import { Euler, Group, Quaternion, Vector3 } from 'three'
import { armSolver } from './arms'
import { sculptFace } from './face'
import { neckHeight, pelvisHeight, waistHeight } from './outfit'
import type { Actor } from './palette'
import { toolFingers, toolGrip, toolPalm } from './railway/grasp'
import { railPortrait } from './railway/portrait'
import { railUniform, railArm } from './railway/uniform'
import { punchX, punchY, shears, ticket } from './railway/ticket'
import { Sculpt, clamp, cloth, joint, mix, smooth } from './shape'

const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const cutAt = 0.893
const tap = (t: number) => at(t, 0.862, 0.93) * (1 - at(t, 0.947, 1.091))
const still = { x: -1.681, y: 116.34, z: -35.38, pitch: 0.804, yaw: -0.06 }

/** 乔姨站在归乡站检票桌后，正前为 −Z。根节点设在地面，桌面高 94 厘米。 */
export function createConductor(): Actor {
  const root = new Group()
  root.name = '检票员乔姨'
  const puppet = joint(root, '角色')
  puppet.scale.setScalar(0.01)
  const pelvis = joint(puppet, '骨盆', 0, pelvisHeight, 0)
  const torso = joint(pelvis, '腰椎', 0, waistHeight - pelvisHeight, 0)
  const head = joint(torso, '头部', 0, neckHeight - waistHeight, -1)
  head.scale.set(1.038, 0.991, 1)
  const b = new Sculpt()
  const face = sculptFace(head, b, 'conductor')
  const glasses = railPortrait(head, b)
  b.finish(head, '银鬓发髻与双轨帽徽', cloth)
  const uniform = railUniform(pelvis, torso)
  const arms = [railArm(torso, -1), railArm(torso, 1)]
  const solver = armSolver({ pelvis, torso })
  const card = ticket(puppet),
    tool = shears(puppet)
  const point = new Vector3(),
    palm = new Vector3(),
    tips = new Vector3()
  const anchor = new Vector3(),
    offset = new Vector3(),
    rotation = new Quaternion()
  const chipAt = new Vector3(),
    rest = new Vector3()
  // 夹紧的瞬间手会稳住。纸屑出生在该帧的冲头中心，直接跳到落票镜头时轨迹也不变。
  const cutPose = new Quaternion().setFromEuler(new Euler(still.pitch, still.yaw, 0, 'YXZ'))
  chipAt
    .set(punchX, punchY, 0)
    .applyQuaternion(cutPose)
    .add(new Vector3(still.x, still.y - 0.911 * tap(cutAt), still.z))
  const height = chipAt.y - 94.068
  const flight = (24 + Math.sqrt(24 ** 2 + 4 * 104 * height)) / (2 * 104)
  const eye = { x: 0, y: 0, wink: 0, smile: 0, photo: false, weight: 0 }
  let previous = '',
    elapsed = 0,
    speech = 0,
    idle = 0,
    issued = false,
    lastTime = -1
  return {
    root,
    handL: arms[0].socket,
    handR: arms[1].socket,
    update(p) {
      const { time, action = '' } = p
      const dt = clamp(p.dt, 0, 0.1)
      if (action !== 'punchTicket' && p.ticketChecked !== undefined && (p.ticketChecked || time < lastTime))
        issued = p.ticketChecked
      lastTime = time
      if (action !== previous) {
        previous = action
        elapsed = 0
        if (action === 'punchTicket') issued = false
      }
      elapsed = Math.max(0, p.actionTime ?? elapsed + dt)
      speech = mix(speech, (p.speaking ?? action === 'talk') ? 1 : 0, 1 - Math.exp(-dt * 12.61))
      const clipping = action === 'punchTicket',
        bye = action === 'wave'
      const t = clipping ? elapsed : 0
      idle = mix(idle, !action || action === 'idle' ? 1 : 0, 1 - Math.exp(-dt * 12.61))
      // 无人说话时先核对手上的票，再抬眼看一眼月台上的时钟。
      const loop = time % 14.36
      const glance = idle * at(loop, 7.63, 8.48) * (1 - at(loop, 9.81, 10.76))
      const readBack = issued ? 0 : idle * at(loop, 2.14, 2.84) * (1 - at(loop, 4.07, 5.08))
      const breathe = 0.71 * Math.sin(time * 1.93) + 0.29 * Math.cos(time * 3.47)
      const sway = Math.cos(time * 1.14) + 0.24 * Math.sin(time * 2.13)
      const nod = 0.043 * speech * Math.cos(time * 5.31)
      const flutter = Math.sin((elapsed - 0.46) * 7.94)
      const handle = bye ? Math.max(0, Math.min(elapsed, 3.141 - elapsed)) : 0
      const down = at(handle, 0.021, 0.387)
      const loosen = at(handle, 0.251, 0.463)
      const wave = bye ? at(elapsed, 0.392, 0.889) * (1 - at(elapsed, 2.183, 2.757)) : 0
      const read = clipping ? at(t, 0.018, 0.37) * (1 - at(t, 1.173, 1.79)) : 0.319 * readBack
      const meet = at(t, 0.21, 0.747) * (1 - at(t, 1.012, 1.534))
      const close = at(t, 0.766, 0.898) * (1 - at(t, 0.964, 1.089))
      const click = tap(t)
      const give = at(t, 1.163, 1.692)
      const push = at(t, 1.746, 2.257)
      const release = at(t, 1.764, 2.34)
      const lean = give * (1 - release)
      const delivered = issued && !clipping
      const scan = 0.5 + 0.5 * Math.sin(time * 0.784)
      const sign = (clipping ? 0 : speech) * Math.sin(time * 4.68)
      torso.position.y = waistHeight - pelvisHeight + 0.24 * breathe
      torso.rotation.set(
        -0.046 - 0.013 * breathe - 0.081 * read - 0.383 * lean,
        0.039 * sway + 0.111 * lean + 0.079 * wave,
        -0.027 * sway + 0.023 * read + 0.031 * wave,
        'YXZ'
      )
      head.rotation.set(
        -0.036 -
          0.091 * scan -
          0.168 * read -
          0.03 * lean +
          0.019 * breathe +
          nod +
          0.09 * wave +
          0.046 * click +
          0.173 * glance -
          0.126 * readBack,
        (p.lookYaw ?? 0) +
          0.128 * Math.sin(time * 0.89) +
          0.043 * sway -
          0.091 * read +
          0.13 * lean +
          0.107 * wave -
          0.286 * glance,
        -0.034 + 0.021 * Math.sin(time * 2.02) + 0.071 * speech + 0.053 * lean + 0.056 * wave * flutter,
        'YXZ'
      )
      // 从旅客移到票面，再看向将要落下的冲头，推票时抬眼看人。
      eye.x = 0.083 * sway + 0.124 * read + 0.118 * meet - 0.18 * lean - 0.17 * glance
      eye.y =
        0.036 * breathe -
        0.334 * read -
        0.128 * meet -
        0.176 * lean +
        0.12 * release +
        0.071 * wave +
        0.147 * glance -
        0.148 * readBack
      const smiling = p.expression === 'smile'
      eye.smile = clamp((smiling ? 0.736 : 0.43) + 0.231 * speech - 0.279 * read + 0.27 * wave + 0.186 * release)
      face(
        p,
        speech,
        0.284 * read + 0.47 * click + 0.76 * wave * at(elapsed, 1.07, 1.29) * (1 - at(elapsed, 1.4, 1.71)),
        undefined,
        !p.expression || smiling ? eye : undefined
      )
      glasses(read + 0.28 * lean)
      uniform(time, lean)
      solver.prepare()

      const plateY = mix(mix(111.63 + 0.421 * breathe + 2.03 * speech, still.y, read) - 0.911 * click, 94.211, give)
      const plateZ = mix(mix(-29.71 + 0.631 * sway, still.z, read), -53.81, give)
      const plateX = mix(mix(-5.141 + 1.23 * sway, still.x, read), -7.16, give)
      const slide = 1 - (1 - push) ** 2
      card.root.visible = clipping || !issued
      card.root.position.set(
        mix(plateX, -0.46, slide),
        plateY + 3.31 * Math.sin(give * Math.PI),
        plateZ - 44.18 * slide
      )
      card.root.rotation.set(
        mix(mix(0.61 + 0.051 * breathe, still.pitch, read), Math.PI * 0.5, give),
        mix(mix(0.111 * sway, still.yaw, read), -0.078, give) + 0.118 * slide,
        0.031 * (1 - read) * (1 - give) * sway,
        'YXZ'
      )
      card.notch(t >= cutAt)
      if (clipping) issued = t > 1.91

      // 左手捏住票的远角。交票前先从纸边撤出拇指，压住票面轻推后再把左掌收回。
      const loose = at(give, 0.03, 0.334) * (1 - at(give, 0.93, 1))
      point.set(-10.23 - 2.67 * loose, 1.26, 0.981 - give * 1.526).applyQuaternion(card.root.quaternion)
      point.add(anchor.set(plateX, card.root.position.y, plateZ))
      point.z -= 6.14 * at(t, 1.74, 1.921)
      point.y += 3.21 * Math.sin(release * Math.PI) + 0.116 * give
      const restHand = delivered ? 1 : release
      // 交票后扶住斜挎肩带，手指追随胸廓呼吸，招手时仍能贴住肩带。
      point.lerp(
        rest
          .set(-7.41, 103.07 - waistHeight, -14.079)
          .applyMatrix4(torso.matrix)
          .applyMatrix4(pelvis.matrix),
        restHand
      )
      tips
        .set(mix(0.641, 0.49, give), mix(-0.763, -0.872, give), -0.071 + 0.241 * give)
        .applyQuaternion(card.root.quaternion)
        .lerp(
          rest.set(0.847, -0.196, -0.158).transformDirection(torso.matrix).transformDirection(pelvis.matrix),
          restHand
        )
      palm
        .set(0.03, -0.076, 1)
        .applyQuaternion(card.root.quaternion)
        .lerp(
          rest.set(0.335, 0.19, 0.934).transformDirection(torso.matrix).transformDirection(pelvis.matrix),
          restHand
        )
      solver.place(
        arms[0],
        point.toArray(),
        tips.toArray(),
        palm.toArray(),
        [-1.11, -0.26 - 0.57 * Math.max(give, restHand), 0.36],
        mix(0.31, 0.425, restHand)
      )
      if (!delivered)
        arms[0].close(mix(0.16, 0.425, release), mix(0.11, 0.425, release), 'fare', 1 - at(give, 0.79, 0.991))

      // 钳口、纸票和纸屑使用同一个几何接触点，铰钉落下时才剪出缺口。
      anchor.set(punchX, punchY, 0).applyQuaternion(card.root.quaternion).add(card.root.position)
      tool.squeeze(close)
      offset.set(15.13 + 1.23 * sway, 106.24 + 0.61 * breathe + speech * 3.23 + 0.98 * sign, -29.89 + 0.61 * sway)
      tool.root.position.lerpVectors(offset, anchor, meet)
      tool.root.position.y += 2.69 * Math.sin(meet * Math.PI)
      tool.root.rotation.set(0.61 + 0.047 * breathe, -0.101 + 0.041 * sway, 0.068 + 0.073 * sign, 'YXZ')
      tool.root.quaternion.slerp(rotation.copy(card.root.quaternion), meet)
      if (bye) {
        // 列车启动，检票钳落在右手边的桌面上，铜铰钉和两柄木把共同着地。
        tool.root.position.lerp(rest.set(13.36, 95.924, -45.37), down)
        tool.root.rotation.set(
          mix(tool.root.rotation.x, 0, down),
          mix(tool.root.rotation.y, -0.071, down),
          mix(tool.root.rotation.z, -0.034, down),
          'YXZ'
        )
      }
      point.copy(toolGrip).applyQuaternion(tool.root.quaternion).add(tool.root.position)
      tips.copy(toolFingers).applyQuaternion(tool.root.quaternion)
      palm.copy(toolPalm).applyQuaternion(tool.root.quaternion)
      if (bye) {
        point.y += 5.84 * at(handle, 0.313, 0.476)
        point.z += 4.96 * at(handle, 0.385, 0.534)
      }
      solver.place(
        arms[1],
        point.toArray(),
        tips.toArray(),
        palm.toArray(),
        [0.76, -0.93, 0.32],
        0.73 + 0.177 * close
      )
      if (!bye) arms[1].close(0.76, 0.76, 'press', close)
      if (bye) {
        solver.direct(
          arms[1],
          [0.884, -0.256, -0.42],
          [0.226 * flutter, 0.97, -0.156],
          [0.46 * flutter, 0.97, 0.019],
          [0.024, 0.018, -1],
          0.049,
          wave
        )
        if (loosen < 1) arms[1].close(0.079, 0.079, 'release', loosen, 'shears')
        else arms[1].close(0.079, 0.079, 'release', 1 - at(handle, 0.463, 0.631))
      }
      card.chip.visible = clipping && t >= cutAt
      if (card.chip.visible) {
        const fall = Math.min(t - cutAt, flight)
        card.chip.position.copy(chipAt)
        card.chip.position.x += fall * 9.67
        card.chip.position.y += fall * (24 - 104 * fall)
        card.chip.position.z -= fall * 26.73
        card.chip.rotation.set(
          mix(still.pitch, Math.PI * 2.5, smooth(fall / flight)),
          still.yaw + 0.43 * fall,
          0.03 * Math.sin(fall * 5),
          'YXZ'
        )
      }
      for (const arm of arms) arm.bend()
    },
  }
}
