/** 贴脸取景时直接检查三维手势、腕部转角和动作切换，另以湖岸实地高差测量小满扶角。 */
import { Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { createActor, type ActorPose } from '../../src/actors'
import { createHart } from '../../src/flora/hart'
import { surface } from '../../src/world/terrain'

const hero = createActor('hero'),
  root = hero.root
const base: ActorPose = { dt: 1 / 60, time: 0, speed: 0, turn: 0, airborne: false, vy: 0, night: 0 }
const list = ['portraitV', 'portraitHeart', 'portraitBreeze', 'portraitRain']
const hand = ['左', '右'].map((side) => ({
  mesh: root.getObjectByName(side + '手') as Mesh,
  wrist: root.getObjectByName(side + '腕')!,
  shoulder: root.getObjectByName(side + '肩')!,
  prior: new Quaternion(),
}))
const head = root.getObjectByName('头部')!
const inv = new Matrix4(),
  p = new Vector3(),
  q = new Vector3(),
  r = new Vector3()
let frames = 0
function check(value: boolean, label: string) {
  if (!value) throw new Error(label)
}
function tip(mesh: Mesh, start: number, count: number, point: Vector3) {
  const pos = mesh.geometry.getAttribute('position')
  point.set(0, 0, 0)
  for (let i = 0; i < count; ++i) point.add(p.fromBufferAttribute(pos, i + start))
  point.multiplyScalar(1 / count).applyMatrix4(mesh.matrixWorld)
}
function testPoses() {
  let time = 0,
    step = 0,
    bend = 0,
    headGap = 99,
    touch = 0,
    gap = 99,
    up = 1
  const down = new Vector3(0, -1, 0)
  for (const name of list)
    for (const from of ['', ...list.filter((a) => a !== name)]) {
      hero.update({ ...base, time, action: from, actionTime: 0.93 })
      for (const arm of hand) arm.prior.copy(arm.shoulder.quaternion)
      const freeze = from === 'portraitHeart'
      for (let i = 0; i < 96; ++i) {
        const t = i / 60
        hero.update({
          ...base,
          dt: freeze ? 0 : base.dt,
          time,
          night: freeze ? 1 : 0,
          action: name,
          actionTime: t,
          ground: () => 0,
        })
        root.updateMatrixWorld(true)
        if (!freeze) time += base.dt
        frames++
        for (const arm of hand) {
          const { mesh, shoulder, prior, wrist } = arm
          if (i > 0) step = Math.max(step, prior.angleTo(shoulder.quaternion))
          prior.copy(shoulder.quaternion)
          bend = Math.max(bend, p.copy(down).applyQuaternion(wrist.quaternion).angleTo(down))
          inv.copy(head.matrixWorld).invert().multiply(mesh.matrixWorld)
          const attr = mesh.geometry.getAttribute('position')
          for (let k = 0; k < attr.count; ++k) {
            p.fromBufferAttribute(attr, k).applyMatrix4(inv)
            headGap = Math.min(headGap, Math.hypot(p.x, p.z * 0.971, (p.y - 12.14) * 0.83))
          }
        }
        if (t < 0.59) continue
        if (name === 'portraitV') {
          tip(hand[0].mesh, 130, 7, q)
          tip(hand[0].mesh, 207, 7, r)
          gap = Math.min(gap, q.distanceTo(r))
        }
        if (name === 'portraitHeart') {
          for (const [index, count] of [
            [130, 7],
            [448, 8],
          ]) {
            tip(hand[0].mesh, index, count, q)
            tip(hand[1].mesh, index, count, r)
            touch = Math.max(touch, q.distanceTo(r))
          }
        }
        if (name === 'portraitRain')
          up = Math.min(up, p.set(-1, 0, 0).transformDirection(hand[1].wrist.matrixWorld).y)
      }
    }
  check(headGap > 13.01, '手指进入头部安全椭球')
  check(step < 0.42, '换姿势时肩膀突然翻转')
  check(bend < 1.09, '腕弯过大')
  check(gap > 0.055 && gap < 0.074, '比耶时食指与中指间距异常')
  check(touch < 0.0004, '心形上下端没有合拢')
  check(up > 0.91, '接雨时手心没有向上')
  console.log(
    '四姿势共 ' +
      frames +
      ' 帧，通过 ' +
      list.length ** 2 +
      ' 种站姿与切换组合。比耶指距 ' +
      (gap * 100).toFixed(2) +
      ' 厘米，心形两端最大间隙 ' +
      (touch * 1000).toFixed(3) +
      ' 毫米，最大腕弯 ' +
      ((bend * 180) / Math.PI).toFixed(1) +
      ' 度'
  )
}
function cuddle() {
  const deer = createHart(),
    child = createActor('girl')
  const a = child.root,
    b = deer.root
  const bone = b.getObjectByName('拾月 · 头骨')!
  const charm = b.getObjectByName('拾月 · 青绳铜牌')!
  const elbow = a.getObjectByName('左肘')!
  const floor = (x: number, z: number) => new Vector3(x, surface(x, z), z)
  a.position.copy(floor(45.98, -9.03))
  b.position.copy(floor(45.86, -7.62))
  a.rotation.y = -Math.atan2(b.position.x - a.position.x, a.position.z - b.position.z) + 0.06
  b.rotation.y = -0.09
  let miss = 0,
    clear = 99,
    seam = 0
  for (let i = 0; i < 720; ++i) {
    const time = i / 60
    deer.update({ time, dt: 1 / 60, speed: 0, night: 0, mode: 'bow', ground: surface })
    b.updateMatrixWorld(true)
    const left = bone.localToWorld(q.set(11.07, 24.27, -3.18))
    const right = bone.localToWorld(r.set(-11.37, 23.71, -2.87))
    child.update({ ...base, time, action: 'reach', cuddle: [left, right], ground: surface })
    a.updateMatrixWorld(true)
    miss = Math.max(
      miss,
      child.handL.getWorldPosition(p).distanceTo(left),
      child.handR.getWorldPosition(p).distanceTo(right)
    )
    elbow.worldToLocal(charm.localToWorld(p.set(0, -10.11, 0)))
    clear = Math.min(clear, Math.hypot(p.x, p.z) * 0.735)
    for (const side of ['左', '右']) {
      const arm = a.getObjectByName(side + '手与腕') as Mesh
      const palm = a.getObjectByName(side + '手掌') as Mesh
      for (let j = 0; j < 10; j++) {
        q.fromBufferAttribute(arm.geometry.getAttribute('position'), j).applyMatrix4(arm.matrixWorld)
        r.fromBufferAttribute(palm.geometry.getAttribute('position'), j + 50).applyMatrix4(palm.matrixWorld)
        seam = Math.max(seam, q.distanceTo(r))
      }
    }
  }
  check(miss < 1e-8, '小满掌心与鹿角目标脱离')
  check(seam < 1e-6, '抱角时腕部裂开')
  check(clear > 4.18, '鹿角的铜牌与左臂相撞')
  console.log(
    '小满扶角 720 帧通过，掌心锚点和腕部拼缝偏差小于 0.001 毫米，铜牌中心离前臂轴至少 ' + clear.toFixed(2) + ' 厘米'
  )
}
function parcel() {
  let err = 0
  for (let i = 0; i < 181; ++i) {
    root.position.set(45.18, 1.71, -10.4)
    root.rotation.y = i * 0.05
    const at = root.localToWorld(q.set(0.198, 1.182 + 0.031 * Math.sin(i * 0.07), -0.431))
    hero.update({
      ...base,
      time: i / 60,
      parcel: {
        at,
        fingers: [-0.24, 0.34, -0.88],
        palm: [-0.98, 0.071, 0.11],
        bend: [0.61, -0.87, 0.36],
        grip: 0.42,
      },
    })
    err = Math.max(err, hero.handR.getWorldPosition(p).distanceTo(at))
  }
  check(err < 1e-8, '右手持票锚点偏移')
  console.log('旋转持票 181 帧通过')
}
testPoses()
cuddle()
parcel()
