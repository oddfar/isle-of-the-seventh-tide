/** 按 120 帧每秒连续推进演出。检查骨骼、持物、衣摆和几次有剧情意义的动作衔接。 */
import { Group, Mesh, Quaternion, Vector3 } from 'three'
import { createActor, type Actor, type ActorPose } from '../../src/actors'
import { clamp, smooth } from '../../src/actors/shape'
import { surface } from '../../src/world/terrain'
import { locations } from '../../src/world/atlas'

const pose: ActorPose = { dt: 1 / 120, time: 0, speed: 0, turn: 0, airborne: false, vy: 0, night: 0, ground: () => 0 }
const hero = createActor('hero'),
  root = hero.root
const point = new Vector3()
let frames = 0
function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message)
}
function play(actor: Actor, p: Partial<ActorPose>) {
  actor.update({ ...pose, ...p })
  actor.root.updateMatrixWorld(true)
  frames++
}
function part(name: string, actor = hero) {
  const mesh = actor.root.getObjectByName(name)
  check(mesh instanceof Mesh, '未找到 ' + name)
  return mesh
}
function vertices(mesh: Mesh, visit: (p: Vector3) => void) {
  const pos = mesh.geometry.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
    visit(point)
  }
}
function height(mesh: Mesh, floor: (x: number, z: number) => number) {
  let y = Infinity
  vertices(mesh, (p) => {
    y = Math.min(y, p.y - floor(p.x, p.z))
  })
  return y
}
function visible(name: string) {
  const object = root.getObjectByName(name)
  if (!object) return false
  let node = object
  while (node.visible && node.parent) node = node.parent
  return node.visible
}

function sequences() {
  const shots: Record<string, number> = {
    bite: 1.78,
    poison: 2.46,
    ride: 3.37,
    helm: 6,
    wave: 2.13,
    fear: 2.23,
    crouch: 1.62,
    pet: 2.38,
    knife: 2.31,
    candle: 2.03,
    camera: 1.31,
    letter: 2.16,
    sleep: 2.16,
    sit: 1.4,
    fall: 0.95,
    drift: 4.7,
    swim: 8.7,
  }
  const props: Record<string, string[]> = {
    手中烤鱼: ['bite', 'poison'],
    救命浮木: ['drift'],
    未点燃的蜡烛: ['candle'],
    生锈的小刀: ['knife'],
    枕边收起的肩带: ['sleep', 'sit'],
    铜壳双反相机: ['camera'],
    相机背带: ['camera'],
    展开的三折信: ['letter'],
  }
  const joints = [
    '头部',
    '左肩',
    '右肩',
    '左肘',
    '右肘',
    '左腕',
    '右腕',
    '左手道具锚点',
    '右手道具锚点',
    '左踝',
    '右踝',
    '挎包吊点',
  ].map((name) => ({ name, node: root.getObjectByName(name)!, last: new Vector3(), q: new Quaternion() }))
  const rotation = new Quaternion()
  const cape = part('海风披肩与金贝壳')
  const pos = cape.geometry.getAttribute('position')
  const sides = [131, 437, 803, 1265, 1557, 1989].map((index) => ({ index, last: new Vector3() }))
  const origin = root.position.clone()
  const base = root.quaternion.clone()
  let maxTravel = 0,
    maxRoll = 0,
    maxCape = 0,
    maxSwim = 0
  let high = -10,
    low = 10,
    thrust = -10,
    proximity = 10
  const mouth = new Vector3()
  for (const [action, duration] of Object.entries(shots)) {
    const off = action === 'drift' || action === 'swim' || action === 'helm' || action === 'ride'
    for (let i = 0; i <= Math.ceil(duration * 120); i++) {
      const t = i / 120
      play(hero, {
        time: t,
        action,
        actionTime: t,
        helm: { speed: 11, turn: 1.35 * Math.cos(t * 2.7) },
        ground: off ? undefined : pose.ground,
      })
      check(root.position.equals(origin) && root.quaternion.equals(base), '动作错误修改了场景根节点')
      for (const { node, name, last, q } of joints) {
        node.getWorldPosition(point)
        node.getWorldQuaternion(rotation)
        check(Number.isFinite(point.x + point.y + point.z + rotation.w), action + ' 出现无效骨骼 ' + name)
        if (i > 0 || action === 'swim' || action === 'sit') {
          const d = point.distanceTo(last),
            a = rotation.angleTo(q)
          maxTravel = Math.max(maxTravel, d)
          maxRoll = Math.max(maxRoll, a)
          if (action === 'swim') maxSwim = Math.max(maxSwim, d)
          check(d < 0.094 && a < 0.382, action + ' 的 ' + name + ' 出现跳变，时间 ' + t.toFixed(3))
        }
        last.copy(point)
        q.copy(rotation)
      }
      for (const { index, last } of sides) {
        point.fromBufferAttribute(pos, index).applyMatrix4(cape.matrixWorld)
        if (i) maxCape = Math.max(maxCape, point.distanceTo(last))
        last.copy(point)
      }
      if (i % 18 === 0) {
        root.traverseVisible((o) => {
          if (!(o instanceof Mesh)) return
          const a = o.geometry.getAttribute('position')
          for (let k = 0; k < a.array.length; k++) check(Number.isFinite(a.array[k]), '演出顶点无效')
        })
      }
      if (!i)
        for (const [name, allowed] of Object.entries(props)) {
          check(visible(name) === allowed.includes(action), name + ' 在 ' + action + ' 中的显示状态异常')
        }
      if (action === 'bite') {
        check(visible('露出的白肉') === t > 1.06, '鱼肉缺口显示时刻不正确')
        if (t > 0.85 && t < 1.09) {
          root.getObjectByName('头部')!.localToWorld(mouth.set(0, 4.82, -9.94))
          vertices(part('焦脆鱼皮'), (p) => {
            proximity = Math.min(proximity, p.distanceTo(mouth))
          })
        }
      }
      if (action === 'swim') {
        root.getObjectByName('头部')!.localToWorld(mouth.set(0, 4.82, -9.94))
        low = Math.min(low, mouth.y)
        high = Math.max(high, mouth.y)
      }
      if (action === 'knife' && t > 0.8 && t < 0.96)
        vertices(part('刀背与木柄'), (p) => {
          thrust = Math.max(thrust, -p.z)
        })
      if (action === 'sit') check(visible('从枕边滚出的铜铃') === t > 0.176, '铜铃出现时刻错误')
    }
  }
  check(maxCape < 0.108, '披肩出现折返')
  check(maxSwim < 0.055, '打水时手臂出现跳变')
  check(low > 0.996 && low < 1.069 && high > 1.224, '海面与口鼻高度不匹配')
  check(thrust > 0.76 && thrust < 0.94, '刀尖没有抵达近身范围')
  check(proximity < 0.031, '烤鱼没有靠近嘴唇')
  play(hero, { time: 27 })
  for (const name in props) check(!visible(name), '演出结束留下了道具 ' + name)
  console.log(
    Object.keys(shots).length +
      ' 种动作衔接通过。单帧最大关节位移 ' +
      (maxTravel * 100).toFixed(2) +
      ' 厘米，最大转角 ' +
      maxRoll.toFixed(3) +
      ' 弧度'
  )
  console.log(
    '游泳口部相对水面 ' +
      ((low - 1.05) * 100).toFixed(2) +
      ' 至 ' +
      ((high - 1.05) * 100).toFixed(2) +
      ' 厘米，刀尖最远 ' +
      thrust.toFixed(3) +
      ' 米'
  )
}

function station() {
  const actor = createActor('hero'),
    granny = createActor('granny')
  const lift = part('弯木杖与红丝结', granny)
  const shoes = [
    part('左短靴', actor),
    part('右短靴', actor),
    ...(granny.root.getObjectByName('骨盆') as Group).children
      .filter((child) => child.name.endsWith('髋'))
      .map((child) => child.children[0] as Mesh),
  ]
  check(shoes.length === 4, '站台缺少鞋子')
  let last = 6,
    mismatch = 0,
    under = 0,
    high = 0,
    contacts = 0,
    prior = false
  const handLink = new Vector3()
  for (let i = 0; i <= 948; i++) {
    const t = i / 60
    const z = 6 - 3.98 * smooth(t / 7.35) - 1.44 * smooth((t - 8.7) / 1.95) - 3.58 * smooth((t - 10.65) / 3.2)
    const speed = clamp(Math.abs(z - last) * 60, 0, 3.2)
    const angle = 0.72 * smooth((t - 7.08) / 0.7) * (1 - smooth((t - 8.41) / 0.53))
    const y = z < -1.29 ? 0.04 : 0.008
    last = z
    handLink.set(0.0025, y + 0.802, z + 0.015)
    const walk = { time: t, dt: 1 / 60, speed, handLink, ground: undefined }
    actor.root.position.set(-0.345, y, z)
    granny.root.position.set(0.35, y, z + 0.06)
    play(actor, { ...walk, lookYaw: -angle })
    play(granny, { ...walk, lookYaw: angle, action: 'reveal' })
    mismatch = Math.max(
      mismatch,
      actor.handR.getWorldPosition(point).distanceTo(handLink),
      granny.handL.getWorldPosition(point).distanceTo(handLink)
    )
    const ground = () => y
    const tip = height(lift, ground)
    if (tip < 0.005 && !prior) contacts++
    prior = tip < 0.005
    high = Math.max(high, tip)
    under = Math.min(under, tip, ...shoes.map((s) => height(s, ground)))
  }
  check(mismatch < 0.00001, '同行时松开了对方的手')
  check(under > -0.018 && high > 0.037 && high < 0.076, '杖尖或鞋底位置异常')
  check(contacts >= 6, '手杖没有随步伐撑地')
  console.log(
    '站台牵手通过。掌心锚点最大偏差 ' + (mismatch * 1000).toFixed(4) + ' 毫米，拐杖支撑 ' + contacts + ' 次'
  )
}

function slopes() {
  const actor = createActor('hero')
  const checks: [string, number, readonly [number, number], string[]][] = [
    ['sleep', 0.61, locations.shore, ['左短靴', '右短靴', '牛皮挎包与黄铜搭扣']],
    ['sit', 1.06, locations.shore, ['左手', '右手', '左短靴', '右短靴']],
    ['bite', 0.96, locations.granny, ['左短靴', '右短靴']],
    ['poison', 2.1, locations.granny, ['焦脆鱼皮', '左手', '左短靴', '右短靴']],
    ['fear', 0.24, [2.4, -12.9], ['左短靴', '右短靴']],
    ['candle', 0.61, [2.4, -12.9], ['左短靴', '右短靴']],
    ['knife', 0.91, [2.4, -12.9], ['左短靴', '右短靴']],
    ['crouch', 0.69, [2.4, -12.9], ['右手', '左短靴', '右短靴']],
  ]
  let low = Infinity,
    high = -Infinity
  for (const [action, time, [x, z], names] of checks) {
    for (let i = 0; i < 8; i++) {
      const yaw = i * Math.PI * 0.25
      const r = action === 'poison' || action === 'bite' ? 1.5 : 1.04
      const a = x + Math.sin(yaw) * r,
        b = z + Math.cos(yaw) * r
      actor.root.position.set(a, surface(a, b), b)
      actor.root.rotation.y = yaw
      for (let j = 0; j < 12; j++) play(actor, { time, dt: 1 / 60, action, actionTime: time, ground: surface })
      for (const name of names) {
        const d = height(part(name, actor), surface)
        low = Math.min(low, d)
        high = Math.max(high, d)
        check(d > -0.024 && d < 0.034, action + ' 的 ' + name + ' 未贴合真实地面，偏差 ' + d.toFixed(4) + ' 米')
      }
    }
  }
  console.log(
    '实际地形 64 个姿势通过。关键接触面最深穿入 ' +
      (-low * 100).toFixed(2) +
      ' 厘米，最大间隙 ' +
      (high * 100).toFixed(2) +
      ' 厘米'
  )
}

sequences()
station()
slopes()
console.log('演出回归全部通过，累计 ' + frames + ' 帧')
