/** 在三处钓点真实坡面逐帧检查足底、掌心与竿尖。姿态与主程序共用同一套垂钓计时。 */
import { Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { createActor, type ActorPose } from '../../src/actors'
import { hand } from '../../src/actors/limbs'
import { colors } from '../../src/actors/palette'
import { Sculpt } from '../../src/actors/shape'
import { AnglingFlow } from '../../src/angling/flow'
import { anglingSites } from '../../src/buildings/anglingSites'
import { surface } from '../../src/world/terrain'

type Input = NonNullable<ActorPose['angling']>
type Site = keyof typeof anglingSites
const hero = createActor('hero'),
  root = hero.root
const tip = hero.rodTip!
const dt = 1 / 60,
  deg = 180 / Math.PI
const basic: ActorPose = { dt, time: 0, speed: 0, turn: 0, vy: 0, airborne: false, night: 0, ground: surface }
const get = (name: string) => root.getObjectByName(name)!
function check(ok: boolean, why: string) {
  if (!ok) throw new Error(why)
}

check(!get('逐浪竹竿') && !!tip && !tip.visible, '进入垂钓前不应创建竹竿')
for (const action of ['fish', 'camera', 'portraitV', 'idle']) hero.update({ ...basic, action })
check(!get('逐浪竹竿') && !tip.visible, '其他手部动作不应创建竹竿')
hero.update({ ...basic, action: 'angling' })
const pole = get('逐浪竹竿'),
  lever = get('偏心铜摇臂与梨木钮')
const bamboo = (get('焙竹、接竿箍与八枚导线环') as Mesh).geometry.getAttribute('position')
let triangles = 0,
  meshes = 0
pole.traverse((node) => {
  if (node instanceof Mesh) {
    meshes++
    triangles += (node.geometry.index?.count ?? node.geometry.getAttribute('position').count) / 3
  }
})
check(tip.parent === pole && meshes <= 6 && triangles <= 15000, '竹竿层级或复杂度超出预期')
const arms = ['左', '右'].map((side, i) => ({
  right: i === 1,
  wrist: get(side + '腕'),
  arm: get(side + '肩'),
  digits: get(side + '手') as Mesh,
  previous: new Quaternion(),
  shoe: get(side + '短靴') as Mesh,
  sole: new Vector3(),
}))
const { first, second, last } = hand(new Sculpt(), colors.hero, 1)
const digits = Array<number>(6)
const down = new Vector3(0, -1, 0),
  point = new Vector3(),
  v = new Vector3(),
  q = new Vector3()
const previous = new Vector3(),
  origin = new Vector3(),
  heading = new Quaternion()
const m = new Matrix4()
let frames = 0,
  bend = 0,
  twist = 0,
  shoulder = 0,
  anchor = 0,
  farthest = 0,
  deepest = 0,
  ring = 0,
  high = 0,
  low = 99,
  slip = 0,
  step = 0
let side = '',
  linked = false,
  clock = 17
function measureGrip(arm: (typeof arms)[number], fixed: boolean) {
  const { right, wrist, digits: mesh } = arm
  const holder = right ? pole : lever
  const axis = v.set(1, 0, 0).transformDirection(wrist.matrixWorld)
  point.set(right ? 0 : -13.21, right ? 0 : 4.13, 0).applyMatrix4(holder.matrixWorld)
  point.addScaledVector(axis, right ? 0.0043 : -0.00009)
  if (fixed) {
    const hand = right ? hero.handR : hero.handL
    anchor = Math.max(anchor, point.distanceTo(hand.getWorldPosition(q)) * 1000)
  }
  m.copy(holder.matrixWorld).invert().multiply(mesh.matrixWorld)
  const attr = mesh.geometry.getAttribute('position')
  digits.fill(99)
  for (let k = 0; k < attr.count; k++) {
    const { x, y, z } = point.fromBufferAttribute(attr, k).applyMatrix4(m)
    const gap = right
      ? Math.max(-4.73 - y, y - 4.62, Math.hypot(x, z) - 1.478)
      : Math.max(-16.51 - x, x + 9.91, Math.hypot(y - 4.13, z) - 1.206)
    const i = k < first ? 0 : k < last ? 1 + Math.floor((k - first) / (second - first)) : 5
    digits[i] = Math.min(digits[i], gap * 10)
  }
  if (fixed) farthest = Math.max(farthest, ...digits)
  deepest = Math.max(deepest, -Math.min(...digits))
}

function inspect(control: Input, t: number, miss = false) {
  const { phase, charge, turns } = control
  hero.update({
    ...basic,
    time: (clock += dt),
    action: 'angling',
    actionTime: t,
    angling: control,
    expression: miss ? 'surprise' : phase === 'land' ? 'smile' : undefined,
  })
  root.updateMatrixWorld(true)
  frames++
  check(root.position.equals(origin) && root.quaternion.equals(heading), '演员改变了钓点站位')
  check(pole.visible && tip.visible && hero.rodTip === tip, '垂钓时竿尖丢失')
  if (phase === 'reel' && turns !== undefined)
    check(Math.abs(lever.rotation.x - turns * Math.PI * 2) < 1e-6, '摇轮转数有误')
  if (frames % 89 === 1) {
    pole.traverse((node) => {
      if (!(node instanceof Mesh)) return
      for (const field of ['position', 'normal']) {
        const attr = node.geometry.getAttribute(field)
        check(attr.array.every(Number.isFinite), node.name + ' 有无效顶点或法线')
      }
    })
  }
  // 末环之后依次为两只铜脚、五道缠线与末端圆帽。直接从变形后的铜圈取十四点质心。
  const count = 14 * 7 + 2 * 3 * 5 + 5 * 2 * 10 + 12 * 7
  point.set(0, 0, 0)
  for (let k = 0; k < 14; k++) point.add(v.fromBufferAttribute(bamboo, bamboo.count - count + k))
  ring = Math.max(ring, point.multiplyScalar(1 / 14).distanceTo(tip.position) * 10)
  tip.getWorldPosition(point)
  if (linked) step = Math.max(step, previous.distanceTo(point))
  previous.copy(point)
  root.worldToLocal(point)
  high = Math.max(high, point.y)
  low = Math.min(low, point.y)
  if (phase === 'cast' && Math.abs(t - 0.28) < 0.009) check(point.z < -1.21, '投出时竿尖还没越过头顶')
  if (phase === 'land' && t > 0.68) check(point.x > 0.81, '展示鱼获时竹竿没有让到一侧')
  for (const arm of arms) {
    const { wrist, shoe, sole } = arm
    const a = wrist.quaternion
    bend = Math.max(bend, point.copy(down).applyQuaternion(a).angleTo(down) * deg)
    const roll = Math.atan2(a.y, a.w) * 2 * deg
    twist = Math.max(twist, Math.abs(roll > 180 ? roll - 360 : roll < -180 ? roll + 360 : roll))
    if (linked) shoulder = Math.max(shoulder, arm.previous.angleTo(arm.arm.quaternion) * deg)
    arm.previous.copy(arm.arm.quaternion)
    measureGrip(
      arm,
      arm.right ||
        phase === 'wait' ||
        phase === 'hook' ||
        phase === 'reel' ||
        (phase === 'ready' && charge < 0.08 && !miss)
    )
    point.set(0, -7.43, -17.18).applyMatrix4(shoe.matrixWorld)
    if (!linked) {
      sole.copy(point)
      const attr = shoe.geometry.getAttribute('position')
      let height = 99
      for (let k = 0; k < attr.count; k++) {
        const { x, y, z } = v.fromBufferAttribute(attr, k).applyMatrix4(shoe.matrixWorld)
        height = Math.min(height, y - surface(x, z))
      }
      check(height >= 0 && height < 0.0005, '靴子与 ' + side + ' 地面接触有误')
    }
    slip = Math.max(slip, sole.distanceTo(point) * 1000)
  }
  linked = true
}
function start(site: Site) {
  const loc = anglingSites[site]
  root.position.set(loc.x, surface(loc.x, loc.z), loc.z)
  root.rotation.y = -loc.yaw
  origin.copy(root.position)
  heading.copy(root.quaternion)
  linked = false
  side = site
  hero.update({ ...basic, time: clock, action: 'idle' })
}

function run(site: Site, power: number, fail?: 'late' | 'snap' | 'slack') {
  start(site)
  const q = new AnglingFlow(site, () => 0.437)
  q.assist = !fail
  q.down()
  let done = false
  for (let i = 0; i < 60 * 20; i++) {
    q.update(dt)
    const { phase, age, charge, tension, turns, lean } = q
    const missed = phase === 'missed'
    const state = missed ? 'ready' : phase === 'bite' ? 'wait' : phase
    inspect({ phase: state, charge: missed ? 0 : charge, tension, turns, lean, winding: q.hold }, age, missed)
    if (phase === 'ready' && charge >= power) q.up()
    if (phase === 'bite' && fail && fail !== 'late' && age > 0.12) q.down()
    if (phase === 'hook' && fail === 'slack') q.up()
    if (phase === 'reel' && !fail) {
      if (age > 0.77 && age < 1.294) q.up()
      else q.down()
    }
    if (missed && age > 0.61) {
      check(q.miss === fail, '脱钩原因和预期不一致')
      done = true
      break
    }
    if (phase === 'land' && age > 1.06) q.down()
    if (phase === 'release' && age > 1.096) {
      done = true
      break
    }
  }
  check(done, '垂钓流程卡住')
}
for (const place of Object.keys(anglingSites) as Site[]) for (const power of [0, 1]) run(place, power)
for (const result of ['late', 'snap', 'slack'] as const) run('bay', 0.5, result)
for (const direction of [-1, 1])
  for (const tension of [0, 0.5, 1]) {
    start('lake')
    for (let k = 0; k < 120; k++)
      inspect({ phase: 'reel', charge: 1, tension, lean: direction, turns: k * 0.021 }, k * dt)
  }
for (const phase of ['ready', 'cast', 'wait', 'hook', 'reel', 'land', 'release'] as const) {
  hero.update({
    ...basic,
    action: 'angling',
    actionTime: 0.318,
    angling: { phase, charge: 0.7, tension: 0.6, lean: 0.2 },
  })
  for (const action of ['idle', 'fish', 'camera', 'portraitRain', 'paddle', 'glide']) {
    hero.update({ ...basic, action })
    check(!pole.visible && !tip.visible, '收竿后仍然显示竹竿')
  }
}
console.log('逐浪垂钓 ' + frames + ' 帧，竹竿 ' + meshes + ' 个网格、' + triangles + ' 个三角面')
console.log(
  '腕弯、轴向转角、单帧最大肩部转角依次为 ' + [bend, twist, shoulder].map((n) => n.toFixed(2)).join('、') + ' 度'
)
console.log(
  '握点误差、逐指最大间隙、最深进入量、末环中心误差、靴尖滑移依次为 ' +
    [anchor, farthest, deepest, ring, slip].map((n) => n.toFixed(4)).join('、') +
    ' 毫米'
)
console.log(
  '竿尖相对地面高度 ' + low.toFixed(3) + ' 至 ' + high.toFixed(3) + ' 米，最大单步位移 ' + step.toFixed(3) + ' 米'
)
check(bend < 54 && twist < 111 && shoulder < 13, '手腕或肩部角度异常')
check(anchor < 0.005 && farthest < 1.83 && deepest < 0.1, '手掌与把手离合有误')
check(ring < 0.002 && step < 0.65 && low > 0.88 && high < 3.51, '竿尖位置异常')
check(slip < 0.001, '持竿发力时脚在滑动')
