/** 在道具局部空间测量持物与接触位置。几何统一按厘米计算。 */
import { Matrix4, Mesh, Vector3 } from 'three'
import { createActor } from '../../src/actors'
import { catModel } from '../../src/flora/fauna/cat-model'
import { woodRadius } from '../../src/actors/cinematicProps'

function check(ok: boolean, label: string) {
  if (!ok) throw new Error(label)
}

const hero = createActor('hero'),
  root = hero.root
const inv = new Matrix4(),
  local = new Matrix4(),
  p = new Vector3()
const base = { dt: 1 / 120, time: 0, speed: 0, turn: 0, airborne: false, vy: 0, night: 0 }
function play(action: string, time: number, turn = 0) {
  hero.update({ ...base, action, time, actionTime: time, helm: { turn, speed: 8 } })
  root.updateMatrixWorld(true)
}
function space(name: string) {
  const part = root.getObjectByName(name)
  if (!part) throw new Error('未找到局部坐标系 ' + name)
  inv.copy(part.matrixWorld).invert()
  return part
}
function points(name: string, visit: (p: Vector3, index: number) => void) {
  const mesh = root.getObjectByName(name)
  if (!(mesh instanceof Mesh)) throw new Error('未找到网格 ' + name)
  const pos = mesh.geometry.getAttribute('position')
  local.multiplyMatrices(inv, mesh.matrixWorld)
  for (let i = 0; i < pos.count; ++i) {
    p.fromBufferAttribute(pos, i).applyMatrix4(local)
    visit(p, i)
  }
}
function camera() {
  let nearest = 0,
    deepest = 0,
    top = -99,
    bottom = 99
  for (let i = 0; i <= 152; i++) {
    const time = i / 120
    play('camera', time)
    space('铜壳双反相机')
    const plunger = root.getObjectByName('快门顶针')!.position
    const front = plunger.z - 1.837
    top = Math.max(top, front)
    bottom = Math.min(bottom, front)
    for (const name of ['左手', '右手']) {
      let body = -100,
        tube = -100,
        gap = 99,
        depth = -99
      let touching = 0
      points(name, (v, k) => {
        const { x, y, z } = v
        body = Math.max(body, Math.min(5.99 - Math.abs(x), 7.58 - Math.abs(y), 4.21 - Math.abs(z)))
        const rim = Math.max(2.84 - Math.hypot(x, y - 3.27), 3.12 - Math.hypot(x, y + 3.14))
        tube = Math.max(tube, Math.min(rim, z + 6.84, -4.24 - z))
        if (name === '右手') {
          const dist = Math.hypot(x - plunger.x, y - plunger.y, z - front)
          if (dist < gap) {
            gap = dist
            touching = k
          }
          depth = Math.max(depth, Math.min(0.71 - Math.hypot(x - plunger.x, y - plunger.y), z - front, -4.42 - z))
        }
      })
      check(body < 0.025 && body > -0.28, '手指没有贴住相机外壳')
      check(tube < 0.01, '手指挡住镜头')
      if (name === '右手') {
        nearest = Math.max(nearest, gap)
        deepest = Math.max(deepest, depth)
        check(touching >= 60 && touching < 137, '按快门的手指不是食指')
      }
    }
  }
  check(nearest < 0.35 && deepest < 0.021, '快门与指腹没有同步')
  check(Math.abs(top - bottom - 0.347) < 0.001, '快门行程不正确')
  console.log(
    '双反相机通过。食指离按钮中心最远 ' +
      nearest.toFixed(2) +
      ' 厘米，按键行程 ' +
      (top - bottom).toFixed(3) +
      ' 厘米'
  )
}

function letter() {
  let depth = -99,
    angle = 0
  for (let i = 0; i <= 230; i++) {
    const time = i / 120
    play('letter', time)
    space('展开的三折信')
    const top = root.getObjectByName('信笺上页')!,
      bottom = root.getObjectByName('信笺下页')!
    if (time < 0.08) check(top.rotation.x > 3 && bottom.rotation.x < -3, '开信前折边没有合拢')
    if (time > 1.17) angle = Math.max(angle, Math.abs(top.rotation.x), Math.abs(bottom.rotation.x))
    for (const name of ['左手', '右手']) {
      let back = 99,
        front = 99
      points(name, (v, k) => {
        const { x, y, z } = v
        const w = Math.min(10.43 - Math.abs(x), 5.31 - Math.abs(y), 0.27 - Math.abs(z))
        depth = Math.max(depth, w)
        if (Math.abs(x) < 10.3) {
          if (k < 368) front = Math.min(front, -z)
          else back = Math.min(back, z)
        }
      })
      if (time > 1.17) check(front < 0.37 && back > 0 && back < 1.01, '捏纸时手指与拇指未分立纸张两侧')
    }
  }
  check(depth < 0.224, '手指穿过信封')
  check(angle < 0.21, '信纸展开后没有停稳')
  console.log('展开三折信通过。手指与信封近似包围盒最大重叠 ' + depth.toFixed(2) + ' 厘米')
}

function wood() {
  const d: Record<string, number[]> = {}
  for (let i = 0; i < 600; i++) {
    play('drift', i / 60)
    space('救命浮木')
    for (const name of ['左手', '右手', '左腕甲', '右腕甲', '左手臂与灯笼袖', '右手臂与灯笼袖', '海风披肩与金贝壳']) {
      let gap = 99
      points(name, (v) => {
        const { x, y, z } = v
        const r2 = y * y + z * z
        if (r2 < 19 * 19) gap = Math.min(gap, Math.sqrt(r2) - woodRadius(x, Math.atan2(z, y)))
      })
      const a = d[name] ?? [99, -99]
      a[0] = Math.min(a[0], gap)
      a[1] = Math.max(a[1], gap)
      d[name] = a
    }
  }
  for (const [name, [min, max]] of Object.entries(d)) check(min >= 0 && max < 1.24, name + ' 松开了漂木或穿过树皮')
  const near = Object.values(d).map((a) => a[0])
  console.log('抱木 600 帧通过。树皮最小间隙 ' + Math.min(...near).toFixed(3) + ' 厘米')
}
function helm() {
  const up = new Vector3(0, 1, 0),
    center = new Vector3(),
    axis = new Vector3(),
    hand = new Vector3()
  const route = () => root.getObjectByName('角色')!
  for (const turn of [-1.35, -0.67, 0, 0.67, 1.35]) {
    const angle = (0.145 * turn) / 1.35
    center
      .set(-3.6, -17.8, -71.5)
      .applyAxisAngle(up, angle)
      .add(new Vector3(-36, 55.2, 64))
    axis.set(0.03, 0.018, 0.28).normalize().applyAxisAngle(up, angle)
    let low = 99,
      high = -99,
      finger = 99,
      arm = 99
    for (let i = 0; i < 50; i++) {
      play('helm', i / 7, turn)
      space('角色')
      hero.handL.getWorldPosition(hand)
      route().worldToLocal(hand)
      const error = hand.distanceTo(center)
      low = Math.min(error, low)
      high = Math.max(error, high)
      points('左手', (v) => {
        v.sub(center)
        const height = v.dot(axis)
        finger = Math.min(finger, v.addScaledVector(axis, -height).length() - 2.7)
      })
      points('左手臂与灯笼袖', (v) => {
        v.sub(center)
        const height = v.dot(axis)
        arm = Math.min(arm, v.addScaledVector(axis, -height).length() - 2.7)
      })
    }
    check(Math.abs(low - 1.24) < 0.001 && Math.abs(high - 1.24) < 0.001, '掌心未随舵柄转动')
    check(finger >= 0 && finger < 0.02, '手指与包布的接触异常')
    check(arm > 1.81, '手臂穿过了舵柄')
  }
  console.log('掌舵的五种角速度均通过')
}

function pet() {
  const cat = catModel(false)
  const at = new Vector3(71.42, 1.95, 8.27)
  cat.mesh.position.set(0, 0, -0.637)
  cat.mesh.rotation.y = Math.PI
  const head = cat.mesh.getObjectByName('脑袋')!,
    center = new Vector3()
  let far = 0,
    near = 99,
    edge = 99
  for (let i = 0; i <= 136; i++) {
    const t = 0.64 + (1.13 * i) / 136
    play('pet', t)
    space('角色')
    cat.pose({
      time: t,
      phase: 0,
      pace: 0,
      sit: 0,
      loaf: 0,
      pet: 1,
      alert: 1,
      yawn: 0,
      look: 0,
      focusY: 0.093,
      position: at,
      handHeight: at.y,
      heading: Math.PI,
      night: 0,
    })
    cat.mesh.updateMatrixWorld(true)
    head.getWorldPosition(center).multiplyScalar(100)
    let gap = 99
    points('右手', (v) => {
      gap = Math.min(gap, v.distanceTo(center) - 6.6)
    })
    points('海蓝百褶旅行裙', (v) => {
      edge = Math.min(edge, v.distanceTo(center) - 6.6)
    })
    near = Math.min(near, gap)
    far = Math.max(far, gap)
  }
  check(near > -0.82 && far < 1.14, '手掌未沿猫额头轻抚')
  check(edge > 1.9, '裙摆未避开猫的额头')
  console.log('摸猫 137 帧通过。裙摆离猫头近似球面至少 ' + edge.toFixed(2) + ' 厘米')
}

camera()
letter()
wood()
helm()
pet()
