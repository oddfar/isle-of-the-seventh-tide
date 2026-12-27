import * as T from 'three'
import { createPelagic } from '../../src/flora/pelagic'
import { hullGap, type Vessel } from '../../src/flora/pelagic/pod'
import { angle, gap, rng, smooth, type XZ } from '../../src/engine/math'
import { Helm, clearSea, gate, harbor, keel, launch, plot, signals } from '../../src/marine/chart'
import { waveAt } from '../../src/buildings/swell'
declare const process: { argv: string[]; env: Record<string, string | undefined> }

const hz = Number(process.env.HZ || 30),
  dt = 1 / hz
const low = process.argv.includes('低')
const duration = Number(process.env.DURATION || 660)
const life = createPelagic(low)
const ship: Vessel = { x: 0, z: 0, speed: 0, yaw: 0, turn: 0 }
const aspect = Number(process.env.ASPECT || 1.778)
const camera = new T.PerspectiveCamera(aspect < 1 ? 62 : 51, aspect, 0.06, 409),
  v = new T.Vector3(),
  probe = new T.Vector3()
const oceans = life.root.children.filter((o) => o instanceof T.SkinnedMesh)
const dolphin = oceans.filter((o) => o.name.startsWith('逐浪'))
const whale = oceans.find((o) => o.name.includes('座头鲸'))!
const check = (value: unknown, msg: string) => {
  if (!value) throw Error(msg)
}
const rand = rng(Number(process.env.SEED || 84343))
const point = (p: T.Vector3) => p.toArray().map((n) => +n.toFixed(3))
const data = {
  low,
  hz,
  frames: 0,
  shown: 0,
  photos: 0,
  leaps: 0,
  landed: 0,
  whalePhotos: 0,
  maxDots: 0,
  maxFaces: 0,
  minHull: 100,
  minWhale: 100,
  minSignal: 100,
  minAnimal: 100,
  closest: 100,
  hitShore: 0,
  hitHull: 0,
  hitOther: 0,
  peak: 0,
  longest: 0,
  gravity: 0,
  gravityErr: 0,
  flat: 0,
}
const logs: Record<string, unknown> = {}
const pos = dolphin.map(() => new T.Vector3())
const alt = dolphin.map(() => [0, 0, 0])
const resting = dolphin.map(() => false)
const motion = dolphin.map(() => 0)
let t = 0,
  lastDolphin = 0
function next(vessel: Helm, night = 0) {
  const { x, z, yaw } = vessel.state
  t += dt
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const y = waveAt(x, z, t)
  ship.x = x
  ship.z = z
  ship.yaw = yaw
  ship.speed = vessel.speed
  ship.turn = vessel.turn
  camera.position.set(x - 7.42 * s - 0.36 * c, 3.54, z + 7.42 * c - 0.36 * s)
  camera.lookAt(x + 1.3 * s - 0.36 * c, 1.55, z - 1.3 * c - 0.36 * s)
  life.update(t, dt, night, v.set(x, y, z), yaw, vessel.speed, camera)
  const shots = life.landmark()
  data.frames++
  if (shots.length) {
    data.photos++
    if (shots.some((b) => b.id === 'whale')) data.whalePhotos++
    for (const a of shots) {
      check(a.radius > 0.1 && a.radius < 8.81 && Number.isFinite(a.at.length()), '无效摄影位置')
      check(a.at.y >= waveAt(a.at.x, a.at.z, t) + 0.018, '摄影位置在水下')
    }
    const prev = shots[0].at.x
    shots[0].at.x = -988
    check(life.landmark()[0].at.x === prev, '摄影缓存被外部改动')
  }
  for (const [i, m] of dolphin.entries()) {
    if (!m.visible) {
      resting[i] = false
      continue
    }
    data.shown++
    if (ship.speed > 1.73) {
      data.longest = Math.max(data.longest, t - lastDolphin)
      lastDolphin = t
    }
    const p = m.position
    if (resting[i]) {
      const rate = p.distanceTo(pos[i]) / dt
      data.peak = Math.max(data.peak, rate)
      if (rate > 16 && !logs.speed) logs.speed = [t, i, point(pos[i]), point(p), x, z, yaw]
      if (p.y > 0.63 && pos[i].y <= 0.63) data.leaps++
      if (p.y < 0 && pos[i].y >= 0) data.landed++
      if (p.distanceTo(pos[i]) < 0.0002 && m.visible) motion[i]++
      else motion[i] = 0
      if (motion[i] > hz * 0.23) data.flat++
      const a = alt[i]
      if (a[0] > 0.44 && a[1] > 0.44 && a[2] > 0.44 && p.y > 0.44) {
        data.gravity++
        const gravity = (p.y - 2 * a[0] + a[1]) / (dt * dt)
        data.gravityErr = Math.max(data.gravityErr, Math.abs(gravity + 9.81))
      }
      a[2] = a[1]
      a[1] = a[0]
      a[0] = p.y
    } else alt[i] = [0, 0, 0]
    pos[i].copy(p)
    resting[i] = true
    for (let j = 0; j < i; j++) {
      const n = dolphin[j]
      if (!n.visible) continue
      const d = p.distanceTo(n.position)
      data.closest = Math.min(data.closest, d)
      if (d < 0.58) {
        data.hitOther++
        if (!logs.overlap) logs.overlap = [t, i, j, point(p), point(n.position), x, z, yaw]
      }
    }
    const bones = m.skeleton.bones
    for (const [bone, dx, dy, dz] of [
      [0, 0, 0, -1.24],
      [0, 0, 0, 0],
      [7, 0.449, -0.147, 0.454],
      [6, -0.449, -0.147, 0.454],
      [3, 0, 0, 0],
      [5, 0.38, 0, 0.26],
      [5, -0.38, 0, 0.26],
    ]) {
      probe.set(dx, dy, dz).applyMatrix4(bones[bone].matrixWorld)
      const gap = hullGap(probe.x, probe.z, ship)
      data.minHull = Math.min(data.minHull, gap)
      if (gap < 1.01) {
        data.hitHull++
        if (!logs.hull) logs.hull = [t, i, bone, point(probe), point(p), x, z, yaw]
      }
      if (!clearSea(probe.x, probe.z, 0.02)) {
        data.hitShore++
        if (!logs.land) logs.land = [t, i, bone, point(probe), point(p), x, z, yaw]
      }
      for (const q of signals) {
        const dist = Math.hypot(probe.x - q.at[0], probe.z - q.at[1])
        if (dist < 1.17 && dist < data.minSignal) logs.signal = [t, i, bone, point(probe), point(p), x, z, yaw, q.id]
        data.minSignal = Math.min(data.minSignal, dist)
      }
    }
    if (whale.visible) data.minAnimal = Math.min(data.minAnimal, whale.position.distanceTo(p))
  }
  if (whale.visible) data.minWhale = Math.min(data.minWhale, hullGap(whale.position.x, whale.position.z, ship))
  let tris = 0
  for (const m of life.root.children)
    if (m.visible) {
      if (m instanceof T.Points) data.maxDots = Math.max(data.maxDots, m.geometry.drawRange.count)
      if (m instanceof T.Mesh) {
        const triangles = Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3
        tris += triangles
      }
      if ((m instanceof T.Mesh || m instanceof T.Points) && data.frames % 17 === 0) {
        const count = m.geometry.attributes.position.count
        const index = m.geometry.index
        if (index) {
          const used = Math.min(index.count, m.geometry.drawRange.count)
          for (let j = 0; j < used; j += 9) check(index.array[j] < count, '鲸豚断面索引越界')
        }
        for (const a of Object.values((m.geometry as T.BufferGeometry).attributes))
          for (let j = 0; j < a.array.length; j += 29) check(Number.isFinite(a.array[j]), '出现非有限数值')
      }
    }
  data.maxFaces = Math.max(data.maxFaces, tris)
}
function reset() {
  life.reset()
  check(!life.root.visible && life.landmark().length === 0, '重置后保留了上一轮的动物')
  resting.fill(false)
  lastDolphin = t
}
let boat = new Helm(launch())
for (let i = 0; i < hz * 5; i++) {
  boat.update(dt, { sail: 1, helm: 0, brake: false, fast: false })
  next(boat)
}
check(data.leaps > 0 && data.landed > 0 && data.photos > 0, '东港首航没有拍到跃起与落水')
reset()
boat = new Helm({ x: 51.032, z: -82.288, yaw: -1.0568, seconds: 0 })
for (let i = 0; i < hz * 12; i++) next(boat)
check(data.whalePhotos > hz * 3, '北灯未能拍到远鲸')
reset()
boat = new Helm(launch())
const stops: XZ[] = [...signals.map((b) => b.at), gate, harbor]
let order = 0,
  route = plot(boat.position, stops[0]),
  pause = 0,
  replot = 0
for (let i = 0; i < hz * duration * 0.43; i++) {
  const destination = stops[order]
  const target = route[1] ?? destination
  const d = gap(boat.position, destination)
  const aim = Math.atan2(target[0] - boat.state.x, boat.state.z - target[1])
  const error = Math.abs(angle(aim - boat.state.yaw))
  if (d < 4.77 && pause <= 0) pause = 2.49
  if (pause > 0) {
    pause -= dt
    if (pause <= 0) {
      order = (order + 1) % stops.length
      route = plot(boat.position, stops[order])
    }
  }
  if (gap(target, boat.position) < 3.62 && route.length > 2) route.splice(1, 1)
  if ((replot -= dt) <= 0) {
    route = plot(boat.position, stops[order])
    replot = 1.27
  }
  boat.update(dt, {
    sail: pause > 0 ? 0 : (1 - smooth(0.16, 0.85, error)) * smooth(3.21, 8.52, d),
    align: aim,
    helm: 0,
    brake: pause > 0 || error > 0.62,
    fast: i % (hz * 42) > hz * 23,
  })
  next(boat, smooth(0.2, 0.82, order / 5))
}
reset()
const anchors: XZ[] = [
  [114, 13],
  [71, -78],
  [-23, -24],
  [41, 66],
  [64, 59],
  [29, -92],
  [-52, -84],
  [98, -41],
]
for (let trial = 0; trial < Math.ceil((duration * 0.57) / 14.2); trial++) {
  const [x, z] = anchors[trial % anchors.length],
    yaw = rand() * 2 * Math.PI
  if (!keel(x, z, yaw)) continue
  boat = new Helm({ x, z, yaw, seconds: 0 })
  let time = 0,
    axis = 0,
    throttle = 1
  for (let i = 0; i < hz * 14.2; ++i) {
    if ((time -= dt) <= 0) {
      axis = rand() * 2 - 1
      throttle = rand() < 0.11 ? -1 : rand() < 0.26 ? 0 : 1
      time = 0.31 + rand() * 1.34
    }
    boat.update(dt, {
      sail: i < hz * 2.7 ? 1 : throttle,
      helm: i < hz * 1.6 ? 0 : axis,
      fast: trial % 2 === 0,
      brake: i % Math.floor(hz * 6.7) < hz * 0.021,
    })
    next(boat, (trial % 3) * 0.45)
  }
  reset()
}
console.log(JSON.stringify({ data, logs }))
check(data.hitHull === 0 && data.hitShore === 0 && data.hitOther === 0, '船体、岸线或鲸豚间存在接触')
check(data.minSignal > 1.17 && data.minWhale > 8.1, '灯标或鲸背未留出安全间距')
check(data.gravity > 0 && data.gravityErr < 1e-5, '跃出水面后的重力加速度异常')
