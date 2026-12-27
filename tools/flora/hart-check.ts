import * as T from 'three'
import { createHart, type HartPose } from '../../src/flora/hart'
import { surface } from '../../src/world/terrain'
import { locations as L } from '../../src/world/atlas'
import { clamp, smooth } from '../../src/engine/math'

declare const process: { env: Record<string, string | undefined> }

const low = Boolean(process.env.LOW)
const { root, update } = createHart(low)
const body = root.children[0] as T.SkinnedMesh
const joint = (name: string) => root.getObjectByName(name) as T.Bone
const hooves = ['左前', '右前', '左后', '右后'].map((k) => joint(k + '蹄'))
const limbs = body.skeleton.bones.filter((o) => /上臂|股骨|前臂|胫骨|跖骨|掌骨/.test(o.name))
const head = joint('拾月 · 头骨')
const charm = joint('拾月 · 青绳铜牌')
const faceId = body.skeleton.bones.indexOf(head)
const nose: number[] = []
const geo = body.geometry
const pos = geo.attributes.position
const idx = geo.attributes.skinIndex
const weights = geo.attributes.skinWeight
for (let i = 0; i < pos.count; i++) {
  const w = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i)
  if (Math.abs(w - 1) > 0.00001 || Math.min(weights.getX(i), weights.getY(i)) < 0) throw Error('无效蒙皮权重')
  if (idx.getX(i) === faceId && pos.getZ(i) < -72.66) nose.push(i)
}
for (const i of geo.index!.array) if (!Number.isInteger(i) || i >= pos.count) throw Error('面索引无效')
console.log('本轮几何', {
  low,
  triangles: geo.index!.count / 3,
  vertices: pos.count,
  bones: body.skeleton.bones.length,
})
const testPoint = new T.Vector3(),
  v = new T.Vector3(),
  v2 = new T.Vector3()
const previous = hooves.map(() => new T.Vector3())
const contact = hooves.map(() => false)
const rotations = limbs.map(() => new T.Quaternion())
const lastNose = new T.Vector3()
type Ground = HartPose['ground']
const zero = () => 0
const fix = (x: number) => +x.toFixed(5)

let scans = 0,
  faults = 0,
  steps = 0
function demand(check: boolean, why: string) {
  if (!check) {
    if (faults++ < 12) console.error(why)
  }
}
function tick(
  time: number,
  dt: number,
  x: number,
  z: number,
  yaw: number,
  speed: number,
  mode: HartPose['mode'],
  ground: Ground
) {
  root.position.set(x, ground(x, z), z)
  root.rotation.y = -yaw
  update({ time, dt, speed, mode, ground, night: 0.5 + 0.5 * Math.sin(time) })
  root.updateMatrixWorld(true)
  for (const b of body.skeleton.bones) {
    const p = b.matrixWorld.elements
    for (let i = 0; i < 16; ++i) if (!Number.isFinite(p[i])) throw Error('骨骼非有限值 ' + b.name)
  }
  for (const h of hooves) {
    testPoint.set(0, -8.34, -3.97).applyMatrix4(h.matrixWorld)
    demand(testPoint.y >= ground(testPoint.x, testPoint.z) - 0.000005, '蹄心穿地')
  }
  steps++
}
function journey(rate: number, speed: number, ground: Ground, turn = 0, shifting = false) {
  const dt = 1 / rate,
    n = Math.ceil(rate * (shifting ? 8 : 3.71))
  let x = 14.61,
    z = 1.27,
    yaw = 1.241
  let maxLeg = 0,
    slip = 0,
    planted = 0,
    travel = 0,
    outside = 0,
    flying = 0,
    sole = 0,
    drift = 0,
    drop = 0
  let worst = 0,
    legName = '',
    at = 0,
    spacing = Infinity
  const support = hooves.map(() => 0)
  for (let i = 0; i <= n; i++) {
    const t = i * dt
    const pace = shifting ? speed * smooth(0.37, 2.4, t) * smooth(6.48, 4.27, t) : speed
    yaw += dt * turn
    x += Math.sin(yaw) * pace * dt
    z -= Math.cos(yaw) * pace * dt
    tick(t, i === 0 ? 0 : dt, x, z, yaw, pace, pace < 0.1 ? 'idle' : pace < 2 ? 'walk' : 'run', ground)
    let up = 0
    for (let j = 0; j < hooves.length; j++) {
      const h = hooves[j],
        p = previous[j]
      v.set(0, -8.34, -3.97).applyMatrix4(h.matrixWorld)
      const off = v.y - ground(v.x, v.z),
        on = off < 0.0000001
      if (on) {
        support[j]++
        for (const [a, b] of [
          [-2.1, -3.98],
          [2.1, -3.98],
          [0, -7.42],
          [0, -0.8],
        ]) {
          testPoint.set(a, -8.34, b).applyMatrix4(h.matrixWorld)
          const gap = testPoint.y - ground(testPoint.x, testPoint.z)
          sole = Math.max(sole, Math.abs(gap))
          drop = Math.min(gap, drop)
        }
      } else up++
      if (i > 0) {
        const dist = Math.hypot(v.x - p.x, v.z - p.z)
        travel = Math.max(travel, dist / dt)
        if (on && contact[j]) {
          if (process.env.TRACE && dist > 0.045 && rate === 60) console.log('触地偏移', t, pace, j, dist)
          slip = Math.max(slip, dist)
          drift += dist
          planted++
        }
      }
      contact[j] = on
      p.copy(v)
    }
    for (let i = 0; i < hooves.length - 1; i++)
      for (let j = i + 1; j < hooves.length; j++) {
        spacing = Math.min(spacing, previous[i].distanceTo(previous[j]))
      }
    if (up === 4) flying++
    for (let j = 0; j < limbs.length; j++) {
      const leg = limbs[j],
        q = rotations[j]
      maxLeg = Math.max(maxLeg, leg.scale.y)
      if (i > 0) {
        const change = q.angleTo(leg.quaternion)
        if (change > worst) {
          worst = change
          legName = leg.name
          at = t
        }
      }
      q.copy(leg.quaternion)
    }
    v.set(0, -9.21, -33.5).applyMatrix4(head.matrixWorld)
    if (i > 0) outside = Math.max(outside, v.distanceTo(lastNose) / dt)
    lastNose.copy(v)
  }
  if (!turn && !shifting) demand(slip < 0.00001, '匀速时支撑蹄发生滑动')
  demand(Math.min(...support) > n * 0.19, '缺少支撑相')
  demand(sole < 0.003, '支撑蹄缘偏离地面')
  demand(spacing > 0.075, '蹄间距过小')
  demand(maxLeg < 1.188, '出现过度拉伸')
  demand(slip < 0.035, '转弯或刹步滑动过大')
  if (speed <= 1.66 && !shifting) demand(!flying, '行走时腾空')
  return {
    speed,
    rate,
    slip: fix(slip),
    driftPerSecond: fix(drift / planted / dt),
    contact: fix(Math.min(...support) / n),
    spacing: fix(spacing),
    flight: fix(flying / n),
    sole: fix(sole),
    drop: fix(drop),
    stretch: fix(maxLeg),
    travel: fix(travel),
    joint: legName,
    maxAngle: fix(worst),
    at: fix(at),
    muzzleVelocity: fix(outside),
  }
}
function drink(x: number, z: number, yaw: number, ground: Ground) {
  let min = Infinity,
    max = -Infinity,
    high = 0,
    low = 0,
    impulse = 0
  const dt = 1 / 60
  for (let i = 0; i < 603; i++) {
    const t = i * dt
    tick(t, i ? dt : 0, x, z, yaw, 0, t < 0.5 ? 'idle' : t < 5.4 ? 'graze' : t < 7.7 ? 'gaze' : 'bow', ground)
    v.set(0, -8.21, -33.83).applyMatrix4(head.matrixWorld)
    if (i > 0) impulse = Math.max(impulse, v.distanceTo(lastNose) / dt)
    lastNose.copy(v)
    v2.set(0, -13.21, 0).applyMatrix4(charm.matrixWorld)
    high = Math.max(high, v2.y - root.position.y)
    low = Math.min(low, v2.y - ground(v2.x, v2.z))
    if (t > 3.1 && t < 5.4) {
      let nearest = Infinity
      for (const id of nose) {
        body.getVertexPosition(id, testPoint).applyMatrix4(body.matrixWorld)
        nearest = Math.min(nearest, testPoint.y - ground(testPoint.x, testPoint.z))
        scans++
      }
      min = Math.min(min, nearest)
      max = Math.max(max, nearest)
    }
  }
  demand(min > 0.004 && max < 0.016, '低头时鼻尖高度异常')
  demand(low > -0.001, '铜牌碰地')
  return { min: fix(min), max: fix(max), impulse: fix(impulse), high: fix(high), low: fix(low) }
}
console.table([0.75, 1.31, 1.9, 2.38, 2.86, 3.54, 4.34, 4.96, 5.74, 6.73, 7.39].map((v) => journey(60, v, zero)))
console.table([1.51, 3.37, 5.49, 7.39].map((v) => journey(60, v, surface)))
console.table([0.25, 0.84, 1.7, 3.24].map((turn) => ({ turn, ...journey(60, 4.91, zero, turn) })))
console.table([15, 30, 60, 120].map((rate) => journey(rate, 7.39, surface, 0.52, true)))
const gradients = [-0.43, -0.29, -0.16, -0.071, 0, 0.071, 0.16, 0.29, 0.43]
console.table(gradients.map((slope) => ({ slope, ...drink(0, 0, 0, (x, z) => slope * z + 0.08 * x) })))
const route = [L.deerGrove, L.deerPost, L.deerWind, L.deerLake]
console.table(
  route.flatMap(([x, z]) => [-1.28, 1.71, 2.91].map((yaw) => ({ x, z, yaw, ...drink(x, z, yaw, surface) })))
)
console.log({ steps, scans, faults })
if (clamp(faults)) throw Error('动作校验失败')
