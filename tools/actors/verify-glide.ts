/** 滑翔专项。纸鸢内部和衣物局部按厘米量测，人物根和场景按米量测。 */
import { Line3, Matrix4, Mesh, Quaternion, Triangle, Vector3 } from 'three'
import { createActor, type ActorPose } from '../../src/actors'
import { gripRadius } from '../../src/actors/kite/rigging'
import { clamp, smooth } from '../../src/actors/shape'

const hero = createActor('hero'),
  root = hero.root,
  p = new Vector3()
const base: ActorPose = { dt: 1 / 120, time: 0, speed: 9, airborne: true, vy: -1.6, turn: 0, night: 0 }
const clock = { open: 1, bank: 0, dive: 0, lift: 0 }
const before = root.position.clone(),
  orientation = root.quaternion.clone()
let frames = 0
function play(t: number, open = 1, bank = 0, dive = 0, lift = 0, speed = 9.6, vy = -1.42) {
  Object.assign(clock, { open, bank, dive, lift })
  hero.update({ ...base, speed, vy, time: t, action: 'glide', actionTime: t, glide: clock })
  root.updateMatrixWorld(true)
  check(root.position.equals(before) && root.quaternion.equals(orientation), '滑翔改动了场景根')
  frames++
}
function get(name: string) {
  const part = root.getObjectByName(name)
  if (!part) throw new Error('未找到 ' + name)
  return part
}
function mesh(name: string) {
  const part = get(name)
  if (!(part instanceof Mesh)) throw new Error('没有网格 ' + name)
  return part
}
function visible(name: string) {
  const obj = root.getObjectByName(name)
  for (let o = obj; o; o = o.parent ?? undefined) if (!o.visible) return false
  return !!obj
}
function check(value: boolean, message: string) {
  if (!value)
    throw new Error(
      message + '，第 ' + frames + ' 帧，展开 ' + clock.open.toFixed(3) + '，侧倾 ' + clock.bank.toFixed(3)
    )
}
const matrix = new Matrix4()
function scan(m: Mesh, run: (p: Vector3, i: number) => void, inverse?: Matrix4) {
  const pos = m.geometry.getAttribute('position')
  if (inverse) matrix.multiplyMatrices(inverse, m.matrixWorld)
  else matrix.copy(m.matrixWorld)
  for (let i = 0; i < pos.count; ++i) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matrix)
    run(p, i)
  }
}

hero.update(base)
check(!visible('折叠燕鸥纸鸢'), '滑翔前出现纸鸢')
for (let i = 0; i < 72; ++i) play(i / 120, i / 54)

const sides = ['左', '右'].map((side, i) => ({
  hand: mesh(side + '手'),
  arm: mesh(side + '手臂与灯笼袖'),
  cuff: mesh(side + '腕甲'),
  grip: get(side + '手提梁'),
  body: mesh(side + '翼染绢'),
  bar: mesh(side + '翼竹骨和铰链'),
  boot: mesh(side + '短靴'),
  streamer: mesh(side + '翼暗朱飘带'),
  knee: get(side + '膝'),
  joints: ['根', '肘', '腕'].map((j) => get(side + '翼' + j + '铜销')),
  i,
  s: i ? 1 : -1,
}))
const kite = get('折叠燕鸥纸鸢')
const silk = mesh('海风披肩与金贝壳'),
  cords = mesh('纸鸢竹撑与肩带'),
  skirt = mesh('海蓝百褶旅行裙')
const locks = [mesh('长绸带'), mesh('短绸带')]
const wrap = cords.geometry.getAttribute('position')
const crown = get('头部')
const inv = new Matrix4(),
  eye = new Vector3(),
  avg = new Vector3(),
  normal = new Vector3()

let fingerGap = 0,
  buttonGap = 0,
  handleGap = 0,
  shinGap = 1e3
const tri = new Triangle(),
  nearest = new Vector3()
function hold() {
  for (const side of sides) {
    inv.copy(side.grip.matrixWorld).invert()
    const near = Array(6).fill(99)
    scan(
      side.hand,
      (v, i) => {
        const finger = i < 60 ? 0 : i < 368 ? 1 + Math.floor((i - 60) / 77) : 5
        near[finger] = Math.min(near[finger], Math.hypot(v.y, v.z) - gripRadius)
      },
      inv
    )
    check(Math.min(...near) > -0.01, '手指穿过提梁')
    fingerGap = Math.max(fingerGap, ...near.slice(1))
    check(fingerGap < 0.12, '手指没有合拢')
    // 每侧绳索网格的第一圈是贴在肩背上的扣底。检查扣心到披肩三角面的最短距离。
    if (clock.open === 1) {
      const idx = silk.geometry.index!.array,
        pos = silk.geometry.getAttribute('position')
      inv.copy(silk.matrixWorld).invert()
      avg.set(0, 0, 0)
      for (let j = 0; j < 8; ++j) avg.add(p.fromBufferAttribute(wrap, (wrap.count / 2) * side.i + j))
      avg.multiplyScalar(0.125).applyMatrix4(cords.matrixWorld).applyMatrix4(inv)
      let closest = 99
      for (let j = 0; j < idx.length && idx[j] < 1310; j += 3) {
        tri.a.fromBufferAttribute(pos, idx[j])
        tri.b.fromBufferAttribute(pos, idx[j + 1])
        tri.c.fromBufferAttribute(pos, idx[j + 2])
        closest = Math.min(closest, tri.closestPointToPoint(avg, nearest).distanceToSquared(avg))
      }
      buttonGap = Math.max(buttonGap, Math.sqrt(closest))
      check(buttonGap < 0.05, '肩扣悬空')
    }
    inv.copy(side.knee.matrixWorld).invert()
    scan(
      skirt,
      (v) => {
        const r = Math.hypot(v.x, (v.z - 1.03) * 0.92) - 5.98
        shinGap = Math.min(shinGap, Math.max(r, -26.44 - v.y, 20.99 + v.y))
      },
      inv
    )
    check(shinGap > 0, '裙摆穿过靴口')
  }
}

// 以每根杆最前一圈和最后一圈的质心恢复轴线。顺序为肩带、两根背线、竹撑及三根分流线。
const starts = [
  [40, 8, 104, 8, 1.3],
  [112, 6, 118, 6, 0.53],
  [124, 5, 129, 5, 0.34],
  [134, 7, 253, 7, 1.14],
  [260, 6, 266, 6, 0.52],
  [272, 5, 277, 5, 0.44],
  [282, 5, 287, 5, 0.36],
]
const rods = sides.flatMap(({ i, s, grip }) =>
  starts.map(([a, n, b, m, r], id) => ({
    id,
    grip,
    s,
    a: (i * wrap.count) / 2 + a,
    n,
    b: (i * wrap.count) / 2 + b,
    m,
    r,
    line: new Line3(),
  }))
)
const probe = new Vector3()
let armGap = 1e3,
  ribbonGap = 1e3
function wires() {
  for (const { a, b, n, m, id, s, grip, line } of rods) {
    line.start.set(0, 0, 0)
    line.end.set(0, 0, 0)
    for (let k = 0; k < n; ++k) line.start.add(p.fromBufferAttribute(wrap, a + k))
    for (let k = 0; k < m; ++k) line.end.add(p.fromBufferAttribute(wrap, b + k))
    line.start
      .multiplyScalar(1 / n)
      .applyMatrix4(cords.matrixWorld)
      .multiplyScalar(100)
    line.end
      .multiplyScalar(1 / m)
      .applyMatrix4(cords.matrixWorld)
      .multiplyScalar(100)
    if (id === 3 || id === 4) {
      probe
        .set(8.02 * s * (id === 3 ? 1 : -1), 0.42, 0)
        .applyMatrix4(grip.matrixWorld)
        .multiplyScalar(100)
      handleGap = Math.max(handleGap, line.start.distanceTo(probe))
      check(handleGap < 0.001, '竹撑与提梁脱开')
    }
  }
  function clearance(m: Mesh, soft: boolean) {
    scan(m, (v) => {
      v.multiplyScalar(100)
      for (const { line, r } of rods) {
        if (
          v.x * line.start.x < 0 ||
          v.y < Math.min(line.start.y, line.end.y) - 5 ||
          v.y > Math.max(line.start.y, line.end.y) + 5
        )
          continue
        const d = line.closestPointToPoint(v, true, probe).distanceTo(v) - r
        if (soft) ribbonGap = Math.min(ribbonGap, d)
        else armGap = Math.min(armGap, d)
      }
    })
  }
  for (const { hand, arm, cuff } of sides) {
    clearance(hand, false)
    clearance(arm, false)
    clearance(cuff, false)
  }
  for (const lock of locks) clearance(lock, true)
  check(armGap > -0.02, '撑杆与手臂相交 ' + armGap)
  check(ribbonGap > -0.02, '发带穿过吊索 ' + ribbonGap)
}

let low = 1e3,
  edgeLow = 1e3,
  ribbonLow = 1e3,
  headGap = 1e3,
  maxWidth = 0,
  foldedWidth = 0
function stats() {
  let minX = 1e3,
    maxX = -1e3
  const ends: number[] = []
  for (const side of sides) {
    let far = 0,
      y = 0
    scan(side.boot, (v) => {
      low = Math.min(low, v.y)
    })
    if (clock.open === 1) {
      scan(side.bar, (v) => {
        edgeLow = Math.min(edgeLow, v.y)
      })
      scan(side.streamer, (v) => {
        ribbonLow = Math.min(ribbonLow, v.y)
      })
    }
    scan(side.body, (v) => {
      if (v.x * side.s > far) {
        far = v.x * side.s
        y = v.y
      }
      minX = Math.min(minX, v.x)
      maxX = Math.max(maxX, v.x)
      if (clock.open === 1) edgeLow = Math.min(edgeLow, v.y)
    })
    ends.push(y)
    if (clock.open === 1) {
      for (let k = 0; k < 2; k++) {
        side.joints[k].getWorldPosition(avg)
        side.joints[k + 1].getWorldPosition(normal)
        check(Math.abs(avg.distanceTo(normal) - 0.71) < 1e-6, '竹骨长度改变')
      }
    }
  }
  check(low > 0, '鞋底触及角色根以下')
  check(edgeLow > 1.88, '翼面或竹骨过低')
  if (clock.open === 1) {
    maxWidth = Math.max(maxWidth, maxX - minX)
    check(maxX - minX > 4.11 && maxX - minX < 4.53, '翼展超出预期')
    if (Math.abs(clock.bank) > 0.59) check((ends[0] - ends[1]) * clock.bank > 0.21, '侧倾方向异常')
  }
  if (clock.open === 0) foldedWidth = Math.max(foldedWidth, maxX - minX)
  inv.copy(crown.matrixWorld).invert()
  scan(
    cords,
    (v) => {
      headGap = Math.min(headGap, eye.set(v.x, v.y - 13.41, (v.z - 1.11) * 0.85).length())
    },
    inv
  )
  check(headGap > 14.1, '吊索碰到头部')
  if (frames % 9 === 0) hold()
  if (frames % 33 === 0)
    kite.traverseVisible((node) => {
      if (!(node instanceof Mesh)) return
      const a = node.geometry.getAttribute('position').array,
        n = node.geometry.getAttribute('normal').array
      for (let k = 0; k < a.length; k += 1) if (!Number.isFinite(a[k] + n[k])) throw new Error('纸鸢顶点或法线无效')
    })
}

const parts = [
  '头部',
  '左手道具锚点',
  '右手道具锚点',
  '左踝',
  '右踝',
  '左肩',
  '右肩',
  '左肘',
  '右肘',
  '左腕',
  '右腕',
].map((name) => ({ node: get(name), last: new Vector3(), q: new Quaternion() }))
const rot = new Quaternion()
let travel = 0,
  turn = 0
function motion(i: number) {
  for (const { node, last, q } of parts) {
    node.getWorldPosition(p)
    node.getWorldQuaternion(rot)
    if (i > 0) {
      travel = Math.max(travel, last.distanceTo(p))
      turn = Math.max(turn, q.angleTo(rot))
    }
    last.copy(p)
    q.copy(rot)
  }
}

// 从跳板起飞、收翼落体、二次展开和不同剩余高度下的减速着陆。
for (let j = 0; j < 4; ++j) {
  orientation.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI * 0.5 * j)
  root.quaternion.copy(orientation)
  const dir = j % 2 ? 1 : -1
  for (let i = 0; i < 60; i++) {
    const t = i / 120
    play(t, clamp(0.07 + 2.35 * t), dir * clamp(t * 3), 0.25, 0, 7.3, 1.9 - 3 * t)
    motion(i)
    wires()
  }
  for (let i = 0; i < 90; i++) {
    const t = i / 120
    play(3 + t, clamp(1 - t * 2.35), dir, 0, 0.63, 8.42, -2.3 - 7 * t)
    motion(i)
    wires()
  }
  for (let i = 0; i < 60; i++) {
    const t = i / 120
    play(5 + t, clamp(t * 2.35), -dir, 0, 0.45, 6, -5.2 + 6 * t)
    motion(i)
    wires()
  }
  for (const duration of [0.26, 0.532, 1.23]) {
    for (let i = 0; i < duration * 120; i++) {
      const t = i / 120,
        open = 1 - smooth((t / duration - 0.11) / 0.836)
      play(7.7 + t, open, dir * Math.exp(-7 * t), 0, 0, 9.413 * Math.exp(-5 * t), -2.1)
      motion(i)
      wires()
    }
  }
}

// 固定朝向后量世界水平翼展。覆盖离地时不同初速度、边界侧倾、俯冲和上升气流的组合。
orientation.identity()
root.quaternion.identity()
for (const vy of [-7, -2, 0, 3.8, 7.2])
  for (const dir of [-1, 1]) {
    const speed = dir > 0 ? 13 : 6
    for (let i = -45; i <= 108; ++i) {
      const t = i / 120,
        open = Math.max(0, 1 - Math.abs(1 - i / 54))
      play(t, open, dir, dir > 0 ? 1 : 0, dir < 0 ? 1 : 0, speed, vy)
      if (i >= 0) {
        stats()
        motion(i)
      }
    }
  }
for (let i = 0; i <= 1200; ++i) {
  const bank = [-1, -0.7, 0, 0.7, 1][i % 5]
  play(i / 60, 1, bank, [0, 0.41, 1][i % 3], [0, 0.33, 0.79, 1][i % 4], 6 + (7 * (i % 43)) / 42)
  stats()
}
for (let i = 0; i < 480; ++i) {
  play(i * 0.191, 1, i % 2 ? 1 : -1, 0, 0, 5.7)
  stats()
}
check(foldedWidth < 0.44 && maxWidth > 4.38, '折叠后纸翼没有收紧')
check(travel < 0.108 && turn < 0.43, '交替开合出现关节跳变 ' + [travel, turn].join('，'))
let meshes = 0,
  triangles = 0
kite.traverseVisible((o) => {
  if (o instanceof Mesh) {
    meshes++
    triangles += o.geometry.index!.count / 3
  }
})
for (const action of ['', 'camera', 'swim', 'bite', 'helm', 'letter']) {
  hero.update({ ...base, action, actionTime: 1 })
  check(!visible('折叠燕鸥纸鸢'), '退出滑翔后纸鸢仍然可见')
}
console.log('滑翔通过，共 ' + frames + ' 帧。纸鸢 ' + meshes + ' 个可见网格，' + triangles + ' 个三角面')
console.log(
  '翼展 ' +
    maxWidth.toFixed(3) +
    ' 米，收束宽 ' +
    foldedWidth.toFixed(3) +
    ' 米，翼框最低 ' +
    edgeLow.toFixed(3) +
    ' 米，飘带最低 ' +
    ribbonLow.toFixed(3) +
    ' 米'
)
console.log(
  '鞋底离地至少 ' + (100 * low).toFixed(2) + ' 厘米，靴口与裙摆近似间隙至少 ' + shinGap.toFixed(2) + ' 厘米'
)
console.log(
  '肩扣到披肩最大间隙 ' +
    (10 * buttonGap).toFixed(2) +
    ' 毫米，提梁接头最大偏差 ' +
    (10 * handleGap).toFixed(4) +
    ' 毫米，指腹离杆最远 ' +
    (10 * fingerGap).toFixed(2) +
    ' 毫米'
)
console.log('绳索与双臂间隙至少 ' + armGap.toFixed(2) + ' 厘米，与发带间隙至少 ' + ribbonGap.toFixed(2) + ' 厘米')
console.log('每秒 120 帧时最大单帧位移 ' + (travel * 100).toFixed(2) + ' 厘米、转角 ' + turn.toFixed(3) + ' 弧度')
