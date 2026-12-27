import * as T from 'three'
import { createSilverSchool } from '../../src/flora/fauna/silver-school'
import { boulders } from '../../src/world/ground'
import { waveAt } from '../../src/buildings/swell'
import { surface } from '../../src/world/terrain'
import { angle } from '../../src/engine/math'

declare const process: { env: Record<string, string | undefined> }
const raw = process.env
const hz = Number(raw.HZ || 24)
const count = Math.ceil(Number(raw.DURATION || 60) * hz)
const school = createSilverSchool()
const fish = school.root.children[0] as T.InstancedMesh
const spray = school.root.children[1] as T.Mesh
const center = new T.Vector3(-5.83, 0.52, 9.35)
const p = new T.Vector3(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  foot = new T.Vector3(),
  to = new T.Vector3()
const m = new T.Matrix4(),
  d = new T.Vector3(),
  before = new T.Vector3(),
  v = new T.Vector3()
const prev = Array.from({ length: 6 }, () => ({ height: -1, pitch: 0, yaw: 0, p: new T.Vector3() }))
const fishPoints = Array.from({ length: 6 }, () => Array.from({ length: 8 }, () => new T.Vector3()))
const rock = new T.Vector3(),
  nearest = new T.Vector3()
const stone = boulders([]).geometry.attributes.position
const rocks: T.Triangle[] = []
for (let i = 0; i < stone.count; i += 3) {
  p.fromBufferAttribute(stone, i)
  if (p.x < -14 || p.x > -8 || p.z < 7 || p.z > 13) continue
  a.fromBufferAttribute(stone, i + 1)
  b.fromBufferAttribute(stone, i + 2)
  if (Math.max(p.y, a.y, b.y) < -0.16) continue
  rocks.push(new T.Triangle().set(p, a, b))
}
if (raw.MAP) {
  const down = new T.Vector3(0, -1, 0),
    ray = new T.Ray(a, down)
  console.log('每格横向、纵向 0.1 米，从 x = -12.9 向右，z = 8.0 向下。X 高于 -0.07，O 高于 -0.16，+ 高于 -0.23。')
  for (let j = 80; j <= 125; ++j) {
    let row = ''
    for (let i = -129; i <= -90; i++) {
      const x = i * 0.1,
        z = j * 0.1
      a.set(x, 2, z)
      let y = surface(x, z)
      for (const tri of rocks) if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, p)) y = Math.max(y, p.y)
      row += y > -0.07 ? 'X' : y > -0.16 ? 'O' : y > -0.23 ? '+' : Math.abs(i) % 10 === 0 || j % 10 === 0 ? '.' : ' '
    }
    console.log(j.toString().padStart(3, ' '), row)
  }
}
const cameras = [
  [960, 540, 0.538],
  [390, 844, 0.582],
  [844, 390, 0.61],
  [320, 568, 0.53],
  [667, 375, 0.608],
  [568, 320, 0.548],
  [768, 1024, 0.64],
  [1024, 768, 0.558],
].map(([width, height, ui]) => {
  const cam = new T.PerspectiveCamera(44, width / height, 0.048, 450)
  cam.position.set(-8.81, 2.56, 13.3)
  if (raw.PREVIOUS) cam.lookAt(-10.8, -0.52, 10.64)
  else {
    cam.lookAt(-11, 0.023, 9.79)
    cam.fov = cam.aspect < 0.82 ? 43 : cam.aspect > 1.92 ? 34 : 31
    cam.rotateX(-(cam.aspect < 0.82 ? 0.12 : cam.aspect > 1.92 ? 0.165 : 0.114))
    cam.updateProjectionMatrix()
  }
  cam.updateMatrixWorld()
  return { cam, width, height, ui, visible: 0, min: 6, total: 0, empty: 0 }
})
const findings: Record<string, unknown> = {}
const report = {
  count,
  hz,
  rocks: rocks.length,
  bodyFaces: fish.geometry.index!.count * 2,
  waterFaces: 0,
  minGap: 1,
  maxSpeed: 0,
  maxTurn: 0,
  maxPitch: 0,
  minDepth: 1,
  minRock: 1,
  hitRock: 0,
  hitFish: 0,
  hitBeach: 0,
  bad: 0,
  leaps: 0,
  exits: 0,
  submerged: 0,
}
const check = (n: unknown, detail: string) => {
  if (!n) throw Error(detail)
}
const compact = (p: T.Vector3) => p.toArray().map((n) => +n.toFixed(3))
const data = fish.geometry.attributes.tailBeat,
  water = fish.geometry.attributes.surfacePlane
const time = performance.now()
for (let k = 0; k < count; k++) {
  const t = k / hz
  school.update(t, k % 2, center)
  check(fish.count === 6 && fish.visible, '正常游动时数量不足')
  const g = spray.geometry
  const indices = spray.visible ? g.drawRange.count : 0
  report.waterFaces = Math.max(report.waterFaces, indices / 3)
  check(indices <= g.index!.count, '水纹索引越界')
  for (let n = 0; n < indices; n++) check(g.index!.getX(n) < g.attributes.position.count, '水纹点越界')
  for (const cam of cameras) cam.visible = 0
  for (let i = 0; i < fish.count; i++) {
    fish.getMatrixAt(i, m)
    p.setFromMatrixPosition(m)
    const h = p.y - waveAt(p.x, p.z, t)
    const last = prev[i]
    if (Math.abs(water.getX(i) - waveAt(p.x, p.z, t)) > 0.0001) report.bad++
    const yaw = Math.atan2(-m.elements[8], m.elements[10]),
      pitch = Math.asin(-m.elements[9] / Math.hypot(m.elements[8], m.elements[9], m.elements[10]))
    if (k > 0) {
      const speed = p.distanceTo(last.p) * hz
      const turn = Math.abs(angle(yaw - last.yaw)) * hz
      const tilt = Math.abs(pitch - last.pitch) * hz
      if (turn > report.maxTurn) findings.turn = { t, i, yaw, before: last.yaw, p: compact(p) }
      report.maxTurn = Math.max(turn, report.maxTurn)
      report.maxPitch = Math.max(tilt, report.maxPitch)
      report.maxSpeed = Math.max(speed, report.maxSpeed)
      if (h > 0.119 && last.height <= 0.119) report.leaps++
      if (h <= 0.119 && last.height > 0.119) report.exits++
    }
    last.height = h
    last.pitch = pitch
    last.yaw = yaw
    last.p.copy(p)
    const marks = fishPoints[i]
    const centerVisible = cameras.map(() => true)
    for (let j = 0; j < marks.length; j++) {
      const z = -14.4 + j * 4.97
      const progress = Math.max(0, (z + 8) / 28.4)
      const x = data.getY(i) * progress * progress * Math.sin(data.getX(i) - progress * 3.83)
      const y = 0.32 - z * z * data.getZ(i)
      const q = marks[j].set(x, y, z).applyMatrix4(m)
      if (!Number.isFinite(q.length())) report.bad++
      const floor = surface(q.x, q.z)
      const depth = q.y - floor
      if (depth < report.minDepth) findings.shallow = { t, i, j, p: compact(q), floor }
      report.minDepth = Math.min(report.minDepth, depth)
      if (depth < 0.041) report.hitBeach++
      // 只检查露出水面和紧贴水面的鱼体。用真实礁石三角形找最近距离。
      const radius = [0.014, 0.042, 0.052, 0.049, 0.043, 0.027, 0.014, 0.021][j]
      if (q.y >= water.getX(i) - radius)
        for (const tri of rocks) {
          tri.closestPointToPoint(q, nearest)
          const gap = q.distanceTo(nearest) - radius
          if (gap < report.minRock) findings.rock = { t, i, j, p: compact(q), rock: compact(nearest), radius }
          report.minRock = Math.min(report.minRock, gap)
          if (gap < 0) report.hitRock++
        }
      for (let n = 0; n < i; n++) {
        const pair = fishPoints[n]
        if (pair[3].distanceToSquared(q) > 0.29) continue
        for (let l = 0; l < pair.length; l++) {
          const gap = pair[l].distanceTo(q) - radius - [0.014, 0.042, 0.052, 0.049, 0.043, 0.027, 0.014, 0.021][l]
          if (gap < report.minGap) findings.fish = { t, i, j, n, l, q: compact(q), other: compact(pair[l]) }
          report.minGap = Math.min(report.minGap, gap)
          if (gap < 0) report.hitFish++
        }
      }
      for (const [k, c] of cameras.entries()) {
        d.copy(q).project(c.cam)
        if (Math.abs(d.x) > 0.964 || d.y < 1 - c.ui * 2 || d.y > 0.941) centerVisible[k] = false
      }
    }
    cameras.forEach((v, j) => {
      if (centerVisible[j]) v.visible++
    })
  }
  for (const c of cameras) {
    c.total += c.visible
    c.min = Math.min(c.min, c.visible)
    if (!c.visible) c.empty++
  }
}
for (let j = 0; j < 20; j++) {
  const t = j * 0.197
  school.update(t, 0, center)
  fish.getMatrixAt(j % 6, m)
  before.setFromMatrixPosition(m)
  school.update(t, 0, before)
  report.submerged += 6 - fish.count
  for (let i = 0; i < fish.count; i++) {
    fish.getMatrixAt(i, m)
    to.setFromMatrixPosition(m)
    foot.copy(to).sub(before).setY(0)
    check(foot.length() > 0.57, '鱼撞入游泳者')
  }
}
school.update(3, 0, v.set(62, 1, 1))
check(!school.root.visible, '远离后仍绘制')
school.update(3, 0, center)
fish.getMatrixAt(1, m)
rock.setFromMatrixPosition(m)
school.update(30, 1, center)
school.update(3, 0, center)
fish.getMatrixAt(1, m)
check(rock.distanceTo(p.setFromMatrixPosition(m)) < 1e-6, '回溯时刻不同步')
console.log(JSON.stringify({ report, findings }, (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v)))
console.log(
  '整条鱼在对白上方的可见数量',
  cameras.map(({ width, height, min, total, empty }) => ({
    width,
    height,
    min,
    mean: +(total / count).toFixed(2),
    empty,
  }))
)
console.log('取样总毫秒', performance.now() - time)
check(!report.bad && !report.hitFish && !report.hitBeach && !report.hitRock, '几何或避障检查未通过')
check(report.leaps && report.exits && report.submerged > 15, '跃水或玩家避让没生效')
check(
  cameras.every((c) => !c.empty),
  '存在有效区域完全看不到鱼的时刻'
)
