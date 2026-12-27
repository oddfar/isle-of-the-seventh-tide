/** 不依赖画布的角色回归检查。在项目根目录执行 node --import tsx tools/actors/verify.ts。 */
import { Box3, Matrix4, Mesh, Vector3 } from 'three'
import { createActor, type Actor, type ActorKind, type ActorPose, type Expression } from '../../src/actors'

const framesPerSecond = 120
const tick = 1 / framesPerSecond
const neutral: ActorPose = { dt: tick, time: 0, speed: 0, turn: 0, airborne: false, vy: 0, night: 0 }
const point = new Vector3()
let frames = 0

function requireTrue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function mesh(actor: Actor, name: string) {
  const part = actor.root.getObjectByName(name)
  requireTrue(part instanceof Mesh, '缺少网格 ' + name)
  return part
}

function play(actor: Actor, p: ActorPose) {
  actor.update(p)
  actor.root.updateMatrixWorld(true)
  frames++
}

function worldVertices(mesh: Mesh, visit: (p: Vector3) => void) {
  const pos = mesh.geometry.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
    visit(point)
  }
}

function inspect(actor: Actor) {
  const box = new Box3()
  let parts = 0,
    triangles = 0
  actor.root.traverseVisible((obj) => {
    if (!(obj instanceof Mesh)) return
    const g = obj.geometry
    const n = g.getAttribute('position').count
    for (const key of ['position', 'normal', 'color']) {
      const field = g.getAttribute(key)
      requireTrue(field.count === n, obj.name + ' 顶点通道数量不一致')
      for (const value of field.array) requireTrue(Number.isFinite(value), obj.name + ' 出现无效浮点数')
    }
    const idx = g.index
    requireTrue(idx && idx.count % 3 === 0, obj.name + ' 三角形索引损坏')
    for (const k of idx.array) requireTrue(k >= 0 && k < n, obj.name + ' 索引越界')
    parts++
    triangles += idx.count / 3
    worldVertices(obj, (v) => box.expandByPoint(v))
  })
  requireTrue(parts > 0, '角色缺少可见网格')
  return { box, parts, triangles }
}

const identities: Record<ActorKind, [number, number, string[]]> = {
  hero: [1.62, 1.71, ['talk', 'light', 'bell', 'fish', 'sit', 'sleep', 'fall']],
  granny: [1.43, 1.58, ['talk', 'offer', 'reach', 'reveal']],
  woman: [1.66, 1.77, ['talk', 'reach', 'attack']],
  girl: [1.18, 1.34, ['talk']],
  fisher: [1.75, 1.9, ['talk']],
  ghost: [1.73, 1.95, ['attack']],
}

function actors() {
  const moods: Expression[] = ['calm', 'smile', 'sad', 'fear', 'angry', 'surprise']
  for (const kind of Object.keys(identities) as ActorKind[]) {
    const [min, max, actions] = identities[kind]
    const actor = createActor(kind)
    play(actor, neutral)
    const { box, parts, triangles } = inspect(actor)
    requireTrue(box.max.y > min && box.max.y < max, kind + ' 身高异常')
    requireTrue(box.min.y > -0.025 && box.min.y < 0.16, kind + ' 根节点不在地面')
    requireTrue(
      actor.handR.getWorldPosition(point).x > actor.handL.getWorldPosition(new Vector3()).x,
      kind + ' 左右手颠倒'
    )
    console.log(
      kind + ' 直立高度 ' + box.max.y.toFixed(3) + ' 米，' + parts + ' 个可见网格，' + triangles + ' 个三角面'
    )
    const base = actor.root.position.set(13.54, 8.04, -31.37).clone()
    let time = 0
    for (const action of actions) {
      for (let j = 0; j < 90; j++) {
        const heading = j * 0.06
        actor.root.rotation.y = heading
        time += 1 / 60
        play(actor, {
          ...neutral,
          dt: 1 / 60,
          time,
          action,
          night: j / 90,
          speaking: j % 11 < 8,
          expression: moods[Math.floor(j / 15)],
          ground: () => base.y,
        })
        requireTrue(
          actor.root.position.equals(base) && actor.root.rotation.y === heading,
          kind + ' 动画改变了宿主位姿'
        )
      }
      const { box } = inspect(actor)
      box.translate(base.clone().negate())
      requireTrue(box.min.y > -0.31 && box.max.y < 2.1, kind + ' 的 ' + action + ' 姿势偏离地面')
      requireTrue(
        Math.max(box.max.x, box.max.z, -box.min.x, -box.min.z) < 1.9,
        kind + ' 的 ' + action + ' 姿势发生异常位移'
      )
      if (action === 'light') requireTrue(actor.root.getObjectByName('黄铜打火机')?.visible, '打火机没有显示')
      if (action === 'bell') requireTrue(actor.root.getObjectByName('小铜铃')?.visible, '铜铃没有显示')
      if (action === 'offer') requireTrue(actor.root.getObjectByName('木盘烤鱼')?.visible, '烤鱼没有显示')
      if (action === 'attack' && kind === 'woman')
        requireTrue(actor.root.getObjectByName('生锈的小刀')?.visible, '小刀没有显示')
      if (action === 'sleep' || action === 'fall') requireTrue(box.max.y < 0.74, '躺卧动作没有落地')
    }
  }
}

function boots() {
  const actor = createActor('hero')
  const shoes = [mesh(actor, '左短靴'), mesh(actor, '右短靴')]
  const pelvis = actor.root.getObjectByName('骨盆')!
  let deepest = 0,
    jerk = 0
  for (const [gx, gz] of [
    [0, 0],
    [0.16, 0.22],
    [-0.16, -0.22],
    [0.44, 0],
    [0, 0.44],
    [0, -0.44],
  ]) {
    const ground = (x: number, z: number) => gx * x + gz * z
    for (const speed of [0, 3.34, 6.72]) {
      const distances: number[] = []
      let prior = 0,
        priorContact = 0,
        priorY = 0,
        priorStep = 0
      for (let i = 0; i < 420; i++) {
        const time = i * tick
        play(actor, { ...neutral, time, speed, ground })
        if (i < 90) continue
        const rise = pelvis.position.y - priorY
        if (i > 91) jerk = Math.max(jerk, Math.abs(rise - priorStep))
        priorStep = rise
        priorY = pelvis.position.y
        for (const [leg, boot] of shoes.entries()) {
          let y = Infinity
          worldVertices(boot, (p) => {
            y = Math.min(y, p.y - ground(p.x, p.z))
          })
          deepest = Math.min(deepest, y)
          if (!speed) requireTrue(y < 0.022, '静止时鞋底悬空')
          if (leg === 0 && speed && gx === 0 && gz === 0) {
            if (prior >= 0.012 && y < 0.012) {
              if (priorContact) distances.push(((time - priorContact) * speed) / 2)
              priorContact = time
            }
            prior = y
          }
        }
      }
      if (speed && gx === 0 && gz === 0) {
        const expected = speed > 4.3 ? 1.64 : 1.04
        requireTrue(
          distances.length > 1 && distances.every((d) => Math.abs(d - expected) < 0.032),
          '动画步距没有对准脚步声'
        )
      }
    }
  }
  requireTrue(deepest > -0.025, '坡地鞋底穿入过深')
  requireTrue(jerk < 0.85, '坡地重心突然跳动')
  console.log('平地和五种坡度通过。最深鞋底穿入 ' + (-deepest * 100).toFixed(2) + ' 厘米')
}

function bagClearance() {
  const actor = createActor('hero')
  const bag = actor.root.getObjectByName('挎包吊点')!
  const parts = ['右手', '右腕甲', '右手臂与灯笼袖'].map((name) => mesh(actor, name))
  const inverse = new Matrix4()
  let deepest = 0
  for (const speed of [3.34, 6.72])
    for (const turn of [-6, -0.6, 0, 0.6, 6]) {
      for (let i = 0; i < 320; i++) {
        play(actor, { ...neutral, time: i * tick, speed, turn })
        if (i < 70) continue
        inverse.copy(bag.matrixWorld).invert()
        for (const part of parts) {
          worldVertices(part, (p) => {
            p.applyMatrix4(inverse)
            const gap = Math.min(9.27 - Math.abs(p.x), -p.y - 0.18, 16.01 + p.y, p.z + 3.68, 5.43 - p.z)
            deepest = Math.max(deepest, gap)
          })
        }
      }
    }
  requireTrue(deepest < 0.25, '跑动时手臂进入挎包')
  console.log('行走、冲刺和转身通过。手臂触入挎包近似外包盒的最深值 ' + deepest.toFixed(2) + ' 厘米')
}

function ribbonWind() {
  const hero = createActor('hero')
  const strips = ['长绸带', '短绸带'].map((name) => mesh(hero, name))
  for (const heading of [0, 0.45, Math.PI, -1.62, -2.62]) {
    hero.root.rotation.y = heading
    for (let i = 0; i < 180; i++) play(hero, { ...neutral, time: i * tick })
    for (const strip of strips) {
      const pos = strip.geometry.getAttribute('position')
      const a = new Vector3().fromBufferAttribute(pos, 2).applyMatrix4(strip.matrixWorld)
      const b = new Vector3().fromBufferAttribute(pos, pos.count - 3).applyMatrix4(strip.matrixWorld)
      requireTrue(b.distanceTo(a) > 0.28, '发带中心线发生折叠')
      if (heading === 0 || heading === Math.PI) requireTrue(b.x < a.x - 0.3, '正反向站立时发带没有迎向世界负横轴')
    }
  }
  console.log('发带风向与角色转向通过')
}

actors()
boots()
bagClearance()
ribbonWind()
console.log('角色检查全部通过，共 ' + frames + ' 帧')
