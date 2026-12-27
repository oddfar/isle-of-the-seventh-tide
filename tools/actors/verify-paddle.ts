/** 复测静止、起步、全速和急转。以真实衣料、双手、口鼻和带梢相对水线的位置作判断。 */
import { Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { createActor } from '../../src/actors'

const hero = createActor('hero'),
  root = hero.root
const head = root.getObjectByName('头部')!
const mesh = (name: string) => root.getObjectByName(name) as Mesh
const skirt = mesh('海蓝百褶旅行裙')
const sides = ['左', '右'].map((side, i) => ({
  ribbon: mesh(i ? '长绸带' : '短绸带'),
  hand: i ? hero.handR : hero.handL,
  shoulder: root.getObjectByName(side + '肩')!,
  elbow: root.getObjectByName(side + '肘')!,
  shoe: mesh(side + '短靴'),
  prior: new Quaternion(),
}))
const p = new Vector3(),
  q = new Vector3(),
  toHead = new Matrix4()
const base = new Vector3(23.62, 1.942, -52.41)
const dt = 1 / 60,
  surface = 1.05
let frames = 0,
  lip = 99,
  high = -99,
  ribbonGap = 99,
  wristGap = 99,
  low = 99,
  turnStep = 0,
  elbowBend = 0,
  hem = 0
function check(value: boolean, label: string) {
  if (!value) throw new Error(label)
}
for (const fixed of [0, 0.45, 0.72, 0.92, 1.08, 1.29, 1.56, 1.82, 2.08, 3.7, -1]) {
  const over = [0, 0],
    under = [0, 0]
  for (let j = 0; j < 381; ++j) {
    const t = j * dt
    const speed = fixed < 0 ? Math.max(0, 3.7 * Math.sin(t * 2.7)) : fixed
    const turn = fixed < 0 ? Math.sin(7.7 * t) * 4 : 0
    const angle = fixed < 0 ? 0.52 * Math.cos(7.7 * t) : fixed * 1.72
    root.position.copy(base)
    root.rotation.y = angle
    hero.update({ time: t, dt, action: 'paddle', actionTime: t, speed, turn, vy: 0, airborne: false, night: j / 380 })
    root.updateMatrixWorld(true)
    frames++
    check(root.rotation.y === angle && root.position.equals(base), '游泳移动了演员根节点')
    const mouth = head.localToWorld(p.set(0, 4.92, -9.94)).y - base.y - surface
    lip = Math.min(lip, mouth)
    high = Math.max(high, mouth)
    for (const [i, s] of sides.entries()) {
      elbowBend = Math.max(elbowBend, s.elbow.rotation.x)
      if (j > 0) turnStep = Math.max(turnStep, s.prior.angleTo(s.shoulder.quaternion))
      s.prior.copy(s.shoulder.quaternion)
      const hand = s.hand.getWorldPosition(p)
      if (hand.y - base.y - surface > 0.01) over[i]++
      if (hand.y - base.y - surface < -0.01) under[i]++
      wristGap = Math.min(
        wristGap,
        head
          .worldToLocal(hand)
          .sub(q.set(0, 12.3, 0))
          .length()
      )
      const vertices = s.ribbon.geometry.getAttribute('position')
      toHead.copy(head.matrixWorld).invert().multiply(s.ribbon.matrixWorld)
      for (let k = 5; k < vertices.count; k += 2) {
        p.fromBufferAttribute(vertices, k).applyMatrix4(toHead)
        ribbonGap = Math.min(ribbonGap, p.sub(q.set(0, 12.3, 0)).length())
      }
      const sole = s.shoe.geometry.getAttribute('position')
      for (let k = 0; k < 60; ++k) {
        p.fromBufferAttribute(sole, k).applyMatrix4(s.shoe.matrixWorld)
        low = Math.min(low, p.y - base.y)
      }
    }
    const dress = skirt.geometry.getAttribute('position')
    for (let k = 0; k < dress.count; k += 3) {
      p.fromBufferAttribute(dress, k).applyMatrix4(skirt.matrixWorld)
      hem = Math.max(hem, p.y - base.y)
    }
  }
  if (fixed === 0 || fixed >= 1.82) {
    check(Math.min(...under) > 11, '手掌没有压入水下')
    check(Math.min(...over) > 11, '手掌没有露出水面')
  }
}
check(lip > 0.069 && high < 0.166, '口鼻过于接近水面或浮得过高')
check(low > -0.028, '踩水时靴尖下沉过多')
check(hem < 1.035, '后裙摆穿出水面')
check(turnStep < 0.61, '变速时手臂突然翻转')
check(elbowBend < 2.1, '游泳肘部过于弯曲')
check(wristGap > 34 && ribbonGap > 16, '手或发带穿头')
console.log(
  '游泳 ' +
    frames +
    ' 帧通过，口唇在水面上 ' +
    (lip * 100).toFixed(2) +
    ' 至 ' +
    (high * 100).toFixed(2) +
    ' 厘米，靴底高于根节点至少 ' +
    (low * 100).toFixed(2) +
    ' 厘米，发带离头部中心至少 ' +
    ribbonGap.toFixed(2) +
    ' 厘米，单帧最大肩部转角 ' +
    ((turnStep * 180) / Math.PI).toFixed(1) +
    ' 度'
)
