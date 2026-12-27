import { Group, Vector3 } from 'three'
import { Sculpt, clamp } from './shape'
import { cabinet } from './phonograph/base'
import { center, radius, records } from './phonograph/disc'
import { forward, horn, mouth } from './phonograph/horn'
import { crankCenter, tonearm, winding } from './phonograph/mechanism'
import { enamels } from './phonograph/workshop'

export interface PhonographState {
  /** 场景秒数与本帧经过的秒数。 */
  time: number
  dt: number
  /** 九张唱片从零编号，仅换片时重新着色。 */
  track: number
  /** 顺时针累计的弧度，允许每转一圈回零。 */
  angle: number
  /** 以下各量均为零到一。进度决定针尖循槽位置，抬针先于换片。 */
  position: number
  lift: number
  /** 升降行程。完全升起后才切换唱片编号。 */
  change: number
  /** 声音能量，仅驱动喇叭与振膜微振。 */
  energy: number
}

/** 桌面为根节点 y=0，+Z 朝听众。拾取点保持根空间的米制坐标，随活动零件同步更新。 */
export function createPhonograph() {
  const root = new Group()
  root.name = '潮声室 · 十二瓣留声机'
  const body = new Group()
  body.name = '留声机装配'
  body.scale.setScalar(0.01)
  root.add(body)
  const paint = enamels()
  const hardware = new Sculpt()
  cabinet(body, hardware)
  const funnel = horn(body, paint)
  const spin = records(body, paint, hardware)
  const arm = tonearm(body, paint, hardware)
  const wind = winding(body, paint, hardware)
  hardware.finish(body, '扇贝音栅、包角和固定传动座', paint.metal)
  const anchors = {
    disc: center.clone().multiplyScalar(0.01),
    radius: radius * 0.01,
    horn: mouth.clone().multiplyScalar(0.01),
    hornRadius: 0.331,
    hornNormal: forward.clone(),
    crank: crankCenter.clone().multiplyScalar(0.01),
    grip: new Vector3(),
    needle: new Vector3(),
  }
  root.userData.phonograph = anchors
  const offset = mouth.clone().sub(funnel.position)
  let pulse = 0
  function update(s: PhonographState) {
    const change = clamp(s.change),
      position = clamp(s.position),
      lift = clamp(s.lift)
    const track = clamp(Math.round(s.track), 0, 8)
    const travel = spin(s.angle, change, track)
    anchors.disc.copy(center).add(travel).multiplyScalar(0.01)
    const level = clamp(s.energy) * (1 - lift)
    pulse += (level - pulse) * (s.dt > 0 ? 1 - Math.exp(-s.dt * (level > pulse ? 21 : 8)) : 1)
    // 振幅只改变钟口相对支座的小角度，不累积相位。停播和拖动进度不会令针尖滑动。
    funnel.rotation.x = 0.0026 * pulse * Math.sin(s.time * 9.94)
    funnel.rotation.z = 0.0022 * pulse * Math.sin(s.time * 13.53 + 0.67)
    anchors.horn.copy(offset).applyQuaternion(funnel.quaternion).add(funnel.position).multiplyScalar(0.01)
    anchors.hornNormal.copy(forward).applyQuaternion(funnel.quaternion)
    arm(position, lift, change, pulse, anchors.needle)
    wind(s.angle, position, anchors.grip, track)
  }
  update({ time: 0, dt: 0, track: 0, angle: 0, position: 0, lift: 1, change: 0, energy: 0 })
  return { root, anchors, update }
}
