/** 复测垂钓以外的关键演出，使用实际手形、衣袖、椰壳和演员根节点。 */
import { Matrix4, Mesh, Ray, Triangle, Vector3 } from 'three'
import { createActor, type Actor, type ActorPose } from '../../src/actors'
import { hand } from '../../src/actors/limbs'
import { colors } from '../../src/actors/palette'
import { Sculpt } from '../../src/actors/shape'

const hero = createActor('hero'),
  granny = createActor('granny')
const basic: ActorPose = { dt: 1 / 60, time: 0, speed: 0, turn: 0, vy: 0, airborne: false, night: 0, ground: () => 0 }
const p = new Vector3(),
  q = new Vector3(),
  n = new Vector3(),
  m = new Matrix4()
const down = new Vector3(0, -1, 0),
  deg = 180 / Math.PI
const tick = (who: Actor, pose: Partial<ActorPose>) => {
  who.update({ ...basic, ...pose })
  who.root.updateMatrixWorld(true)
}
const grab = (name: string, who = hero) => {
  const item = who.root.getObjectByName(name)
  if (!item) throw new Error('缺少 ' + name)
  return item
}
const mesh = (name: string, who = hero) => grab(name, who) as Mesh
function check(value: boolean, why: string) {
  if (!value) throw new Error(why)
}
const { first, second, last } = hand(new Sculpt(), colors.hero, 1)
const digit = (i: number) => (i < first ? 0 : i < last ? 1 + Math.floor((i - first) / (second - first)) : 5)
const palm = ['左', '右'].map((side) => mesh(side + '手'))
const cap = mesh('海风披肩与金贝壳')
const braid = mesh('辫梢金环')
const show = (n: number) => n.toFixed(3)

function drink() {
  check(!hero.root.getObjectByName('一捧椰汁'), '未到饮椰动作就生成了道具')
  tick(hero, { action: 'drink', actionTime: 0 })
  const shell = grab('一捧椰汁'),
    husk = shell.children[0] as Mesh
  const attr = husk.geometry.getAttribute('position')
  const points = Array.from({ length: attr.count }, (_, i) =>
    new Vector3().fromBufferAttribute(attr, i).multiplyScalar(1000)
  )
  const triangle = new Triangle(),
    nearest = new Vector3(),
    ray = new Ray()
  const labels = [...palm, mesh('嘴唇')]
  let bend = 0,
    lip = 0,
    gap = 0,
    inner = 99,
    slip = 0
  const hands = palm.map((part) => ({ part, local: new Matrix4() }))
  const contact = (part: Mesh) => {
    m.copy(husk.matrixWorld).invert().multiply(part.matrixWorld)
    const a = part.geometry.getAttribute('position')
    const distances = Array<number>(6).fill(Infinity)
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(m).multiplyScalar(1000)
      let d = 99,
        signed = 99
      ray.origin.set(0, p.y, 0)
      ray.direction.set(p.x, 0, p.z).normalize()
      for (let j = 0; j < points.length; j += 3) {
        triangle.set(points[j], points[j + 1], points[j + 2])
        triangle.closestPointToPoint(p, nearest)
        d = Math.min(d, p.distanceTo(nearest))
        if (ray.intersectTriangle(triangle.a, triangle.b, triangle.c, false, q)) {
          signed = Math.min(signed, Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))
        }
      }
      const region = part === labels[2] ? 0 : digit(i)
      distances[region] = Math.min(distances[region], signed < 0 ? -d : d)
    }
    inner = Math.min(inner, ...distances)
    if (part === labels[2]) lip = Math.max(lip, distances[0])
    else gap = Math.max(gap, ...distances)
  }
  for (let i = 0; i <= 300; i++) {
    const t = i / 60
    tick(hero, { time: 3.26 + t, action: 'drink', actionTime: t })
    if (t >= 2.4) check(grab('头部').rotation.y > 0.59, '喝完椰汁后没有向左回望')
    if (i === 46) for (const part of labels) contact(part)
    else if (i >= 28 && i <= 68 && i % 5 === 0) contact(labels[2])
    for (const entry of hands) {
      const wrist = entry.part.parent!
      bend = Math.max(bend, p.copy(down).applyQuaternion(wrist.quaternion).angleTo(down) * deg)
      m.copy(husk.matrixWorld).invert().multiply(entry.part.matrixWorld)
      if (!i) entry.local.copy(m)
      const a = entry.part.geometry.getAttribute('position')
      for (let j = 0; j < a.count; j += 11) {
        p.fromBufferAttribute(a, j)
        q.copy(p).applyMatrix4(m)
        slip = Math.max(slip, p.applyMatrix4(entry.local).distanceTo(q) * 1000)
      }
    }
  }
  tick(hero, { action: 'fish' })
  check(!shell.visible, '徒手抓鱼时还拿着椰壳')
  console.log(
    '捧椰 301 帧，最大腕弯 ' +
      show(bend) +
      ' 度。掌心和各指到椰壳最远 ' +
      show(gap) +
      ' 毫米，握持滑移 ' +
      show(slip) +
      ' 毫米，喝水时嘴唇到切边最远 ' +
      show(lip) +
      ' 毫米'
  )
  check(inner > -0.12 && gap < 1.73 && lip < 1.77 && slip < 0.005 && bend < 54, '饮椰手形、倾角或接触位置异常')
}

function serving() {
  const plate = grab('木盘烤鱼', granny)
  const hands = ['左', '右'].map((side) => mesh(side + '手掌', granny))
  let min = 99,
    max = -99,
    high = 0,
    low = 999
  for (let i = 0; i < 311; i++) {
    const t = i / 60
    tick(granny, { time: t, action: i < 256 ? 'offer' : 'emptyPlate', speaking: i >= 39 && i < 198 })
    check(plate.visible && grab('烤好的鱼', granny).visible === i < 256, '托盘或烤鱼显示时机错误')
    high = Math.max(high, plate.position.y)
    low = Math.min(low, plate.position.y)
    for (const part of hands) {
      m.copy(plate.matrixWorld).invert().multiply(part.matrixWorld)
      const a = part.geometry.getAttribute('position')
      let nearest = 99
      for (let j = 0; j < a.count; j++) {
        const { x, y, z } = p.fromBufferAttribute(a, j).applyMatrix4(m)
        const r = Math.hypot(x / 12.41, z / 6.12)
        const floor = r < 1 ? 0.12 * r : 0.12 + Math.max(0, Math.hypot(x / 17.92, z / 9.23) - 0.69) * 3.54
        nearest = Math.min(nearest, (floor - y) * 9.1)
      }
      min = Math.min(min, nearest)
      max = Math.max(max, nearest)
    }
  }
  console.log(
    '婆婆递鱼 311 帧，双手到盘底估计间隙 ' +
      show(min) +
      ' 至 ' +
      show(max) +
      ' 毫米，抬盘幅度 ' +
      show((high - low) * 0.91) +
      ' 厘米'
  )
  check(min > -0.48 && max < 2.1 && high - low > 1.8, '递鱼没有稳稳托住木盘')
}

/** 在袖子每一圈的真实顶点上取保守半径，再把两侧披肩、绲边和发辫放进袖子的局部坐标。 */
function shoulders() {
  const sleeves = ['左', '右'].map((side, j) => {
    const part = mesh(side + '手臂与灯笼袖')
    const pos = part.geometry.getAttribute('position')
    const slices = Array.from({ length: 16 }, (_, i) => {
      const start = 224 + 18 * i
      const x = i < 8 ? 0 : 0.51 * Math.sin(((i - 8) * Math.PI) / 7) * (j ? 1 : -1)
      const radius = Math.max(
        ...Array.from({ length: 18 }, (_, k) => Math.hypot(pos.getX(start + k) - x, pos.getZ(start + k) * 0.934))
      )
      return { x, y: pos.getY(start), radius }
    })
    return { part, slices }
  })
  let frames = 0,
    cloth = 99,
    hair = 99
  for (const action of [
    'drink',
    'bite',
    'poison',
    'fear',
    'wave',
    'knife',
    'candle',
    'pet',
    'crouch',
    'sleep',
    'sit',
    'fall',
    'ride',
    'light',
    'bell',
    'fish',
    'walk',
    'run',
    'jump',
  ]) {
    const speed = action === 'run' || action === 'jump' ? 6.72 : action === 'walk' ? 3.34 : 0
    for (let i = 0; i <= 96; i++) {
      const t = i / 36,
        air = action === 'jump' && t > 0.68 && t < 1.31
      tick(hero, {
        action: speed ? undefined : action,
        dt: 1 / 36,
        actionTime: t,
        time: 3.141 + t,
        speed,
        airborne: air,
        vy: air ? (1.01 - t) * 21 : 0,
        turn: speed ? 3.4 * Math.cos(3 * t) : 0,
      })
      frames++
      for (const { part, slices } of sleeves) {
        for (const target of [cap, braid]) {
          m.copy(part.matrixWorld).invert().multiply(target.matrixWorld)
          const attr = target.geometry.getAttribute('position')
          for (let k = target === cap ? 0 : 35; k < (target === cap ? 1684 : attr.count); k++) {
            const { x, y, z } = p.fromBufferAttribute(attr, k).applyMatrix4(m)
            if (y > 4.87 || y < -18.719) continue
            let idx = 0
            while (idx < 14 && slices[idx + 1].y <= y) idx++
            const a = slices[idx],
              b = slices[idx + 1],
              u = (y - a.y) / (b.y - a.y || 1)
            const d = Math.hypot(x - a.x - (b.x - a.x) * u, z * 0.934) - a.radius - (b.radius - a.radius) * u
            if (target === cap) cloth = Math.min(cloth, d)
            else hair = Math.min(hair, d)
          }
        }
      }
    }
  }
  console.log(
    '肩袖与侧辫 ' + frames + ' 帧，披风和发辫距袖筒包络最窄 ' + show(cloth * 10) + ' 与 ' + show(hair * 10) + ' 毫米'
  )
  check(cloth > -0.04 && hair > 0, '袖筒穿出披风或发辫')
}

function exchange() {
  const smooth = (a: number, b: number, t: number) => {
    const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  const knot = { x: 0.078, y: 0, z: -0.34 }
  const actors = [hero, granny]
  const wrists = [grab('右腕'), grab('左腕', granny)]
  const hands = [hero.handR, granny.handL]
  const before = hands.map(() => new Vector3())
  const palms = [mesh('右手'), mesh('左手掌', granny)]
  const shape = palms.map((part) => {
    const a = part.geometry.getAttribute('position')
    const points = Array.from({ length: a.count }, () => new Vector3())
    return { points, a, index: part.geometry.index!.array, part }
  })
  // 两手相对放平，沿竖直方向把上手的每个指点投影至下手表面，再交换顶点与三角面。
  const touch = () => {
    for (const { points, a, part } of shape)
      for (let k = 0; k < a.count; k++) points[k].fromBufferAttribute(a, k).applyMatrix4(part.matrixWorld)
    let gap = Infinity
    for (let i = 0; i < 2; i++) {
      const { index, points } = shape[1 - i]
      for (const v of shape[i].points) {
        for (let j = 0; j < index.length; j += 3) {
          const a = points[index[j]],
            b = points[index[j + 1]],
            c = points[index[j + 2]]
          if (
            v.x > Math.max(a.x, b.x, c.x) ||
            v.x < Math.min(a.x, b.x, c.x) ||
            v.z > Math.max(a.z, b.z, c.z) ||
            v.z < Math.min(a.z, b.z, c.z)
          )
            continue
          const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z)
          if (Math.abs(d) < 1e-10) continue
          const u = ((b.z - c.z) * (v.x - c.x) + (c.x - b.x) * (v.z - c.z)) / d
          const w = ((c.z - a.z) * (v.x - c.x) + (a.x - c.x) * (v.z - c.z)) / d
          if (u < 0 || w < 0 || u + w > 1) continue
          const dh = v.y - (a.y * u + b.y * w + c.y * (1 - u - w))
          gap = Math.min(gap, (i ? -1 : 1) * dh * 1000)
        }
      }
    }
    return gap
  }
  const shirt = mesh('衣领、上装与信物', granny)
  const tint = shirt.geometry.getAttribute('color'),
    old = tint.array.slice()
  const original = cap.material
  let nearest = 99,
    farthest = 0,
    slip = 0,
    bend = 0
  for (let i = 0; i <= 303; i++) {
    const t = i / 60,
      linked = t < 2.87
    const reveal = smooth(2.12, 2.77, t),
      turn = smooth(2.67, 3.77, t)
    knot.y = 0.964 + 0.104 * smooth(0, 1.36, t)
    const common = {
      time: t,
      night: 0.67,
      homeCape: reveal,
      expression: 'sad' as const,
      handLink: linked ? knot : undefined,
    }
    hero.root.position.set(0.002, 0.09, -0.755)
    hero.root.rotation.y = -(2.45 - smooth(2.45, 3.22, t) * 0.96)
    granny.root.position.set(0, 0.091, 0)
    granny.root.rotation.y = -(0.31 + (Math.PI / 2 - 0.31) * turn)
    tick(hero, {
      ...common,
      ground: undefined,
      action: linked ? undefined : 'wave',
      actionTime: Math.max(t - 3.23, 0),
      lookYaw: -0.14,
    })
    tick(granny, {
      ...common,
      ground: undefined,
      action: 'reveal',
      speed: smooth(3.75, 4.35, t) * 1.24,
      lookYaw: -0.19 * (1 - turn),
    })
    for (const [j, w] of wrists.entries()) {
      hands[j].getWorldPosition(p)
      if (i && t < 3.23) slip = Math.max(slip, before[j].distanceTo(p) * 100)
      before[j].copy(p)
      if (linked) bend = Math.max(bend, n.copy(down).applyQuaternion(w.quaternion).angleTo(down) * deg)
    }
    if (t < 3.04 && (i % 23 === 0 || t >= 2.8)) {
      const d = touch()
      nearest = Math.min(nearest, d)
      if (linked) farthest = Math.max(farthest, d)
    }
    if (reveal > 0 && reveal < 1) check(cap.geometry.groups.length === 2, '披风淡出时肩带未独立绘制')
    if (reveal === 1) {
      check(cap.geometry.drawRange.start > 0 && !cap.geometry.groups.length, '许汐仍穿着白披风')
      check(grab('归乡白披风下摆', granny).visible, '婆婆没有穿上白披风')
    }
  }
  check(
    old.some((v, i) => Math.abs(v - tint.array[i]) > 0.4),
    '婆婆的斗篷未换色'
  )
  for (const a of actors) tick(a, { time: 6 })
  check(
    old.every((v, i) => v === tint.array[i]),
    '换装后未能还原旧斗篷'
  )
  check(
    cap.material === original && cap.geometry.drawRange.start === 0 && !cap.geometry.groups.length,
    '返回探索时披风丢失'
  )
  check(!grab('归乡白披风下摆', granny).visible, '旧披风还带着白色布片')
  console.log(
    '替潮 304 帧，掌面间距 ' +
      show(nearest) +
      ' 至 ' +
      show(farthest) +
      ' 毫米，最大腕弯 ' +
      show(bend) +
      ' 度。松手前后 60 帧每秒时单帧最大手部位移 ' +
      show(slip) +
      ' 厘米'
  )
  check(bend < 38 && nearest >= 0 && farthest < 1.17 && slip < 3.45, '替潮的接触或松手动作异常')
}

/** 婆婆在湖面和站台踏步，裙摆前后两侧应分别跟随迈出的鞋尖与抬起的脚跟。 */
function skirt() {
  const skirt = mesh('裙摆与饰边', granny)
  const attr = skirt.geometry.getAttribute('position'),
    triangles = skirt.geometry.index!.array
  const points = Array.from({ length: attr.count }, () => new Vector3())
  const shoes = ['左', '右'].map((side) => grab(side + '髋', granny).getObjectByName('布鞋与绑腿')! as Mesh)
  const inside = (at: Vector3) => {
    const { x, y, z } = at
    let dist = Infinity
    // 前十一排三角带是长裙本体，外面附着的围裙与药瓶不作为腿部的遮挡面。
    for (let i = 0; i < 42 * 11 * 6; i += 3) {
      const a = points[triangles[i]],
        b = points[triangles[i + 1]],
        c = points[triangles[i + 2]]
      if (
        y < Math.min(a.y, b.y, c.y) ||
        y > Math.max(a.y, b.y, c.y) ||
        x < Math.min(a.x, b.x, c.x) ||
        x > Math.max(a.x, b.x, c.x)
      )
        continue
      const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
      if (Math.abs(d) < 1e-10) continue
      const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d
      const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d
      if (u < 0 || v < 0 || u + v > 1) continue
      const boundary = u * a.z + v * b.z + (1 - u - v) * c.z
      dist = Math.min(dist, boundary > 0 ? boundary - z : z - boundary)
    }
    return dist
  }
  let clearance = 99,
    frames = 0
  for (const speed of [0.67, 1.24, 1.28, 1.86]) {
    for (let i = 0; i < 100; i += 2) {
      const t = i / 60
      tick(granny, { dt: 1 / 30, time: t, speed, action: 'reveal', homeCape: 1, ground: undefined })
      for (let k = 0; k < attr.count; k++) points[k].fromBufferAttribute(attr, k)
      for (const shoe of shoes) {
        m.copy(skirt.matrixWorld).invert().multiply(shoe.matrixWorld)
        const a = shoe.geometry.getAttribute('position')
        for (let k = 0; k < a.count; k++) {
          p.fromBufferAttribute(a, k).applyMatrix4(m)
          if (p.y < 12.5 || p.y > 54) continue
          clearance = Math.min(clearance, inside(p))
        }
      }
      frames++
    }
  }
  console.log('婆婆行走 ' + frames + ' 帧，裙摆内的鞋、腿在前后方向最小间隙 ' + show(clearance * 9.1) + ' 毫米')
  check(clearance > 0.19 && clearance < 16, '鞋或腿穿过裙摆')
}

drink()
serving()
shoulders()
exchange()
skirt()
