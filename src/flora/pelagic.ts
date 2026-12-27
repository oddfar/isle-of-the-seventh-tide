import * as T from 'three'
import { angle, clamp, damp, mix } from '../engine/math'
import { waveAt } from '../buildings/swell'
import { height } from '../world/terrain'
import type { Cetacean } from './pelagic/model'
import { Pod, type Vessel } from './pelagic/pod'
import { Spray } from './pelagic/spray'
import { OffshoreWhale } from './pelagic/whale'

export type SeaSubject = { id: 'dolphin' | 'whale'; at: T.Vector3; radius: number }

/** 取景射线转换到船体坐标系。斜帆的偏转与船速、转向、时间有关，避免把帆后整头鲸算进照片。 */
function covered(p: T.Vector3, eye: T.Vector3, ship: Vessel, t: number) {
  const x = eye.x - ship.x,
    z = eye.z - ship.z
  const dx = p.x - eye.x,
    dz = p.z - eye.z
  const c = Math.cos(ship.yaw),
    s = Math.sin(ship.yaw)
  const ox = x * c + z * s,
    oz = -x * s + z * c
  const vx = dx * c + dz * s,
    vz = -dx * s + dz * c
  const deck = clamp(-(ox * vx + oz * vz) / (vx * vx + vz * vz + 0.0001))
  const width = ox + vx * deck,
    length = oz + vz * deck
  if ((width * width) / 0.87 + (length * length) / 5.38 < 1 && mix(eye.y, p.y, deck) < 0.68) return true
  const yaw =
    -0.624 -
    0.247 * (1 - clamp(ship.speed / 11)) -
    0.212 * clamp(ship.turn / 1.35, -1, 1) +
    0.048 * Math.sin(t * 1.283)
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const denom = vx * sin + vz * cos
  if (Math.abs(denom) < 0.0001) return false
  const u = ((0.313 - ox) * sin + (-0.738 - oz) * cos) / denom
  if (u <= 0 || u >= 1) return false
  const span = (ox + vx * u - 0.313) * cos - (oz + vz * u + 0.738) * sin
  const y = mix(eye.y, p.y, u) - 1.832
  return span > 0.114 && span < 1.75 - 0.125 * y && y > 0.046 + 0.077 * span && y < 1.696 + 0.403 * span
}

/** 不登记水下剪影。以越过浪面、落在视锥内且没有被船遮住的脊线和尾鳍为取景范围。 */
function sight(animal: Cetacean, t: number, frustum: T.Frustum, eye: T.Vector3, ship: Vessel, out: SeaSubject) {
  if (!animal.mesh.visible) return false
  const ridge = animal.markers,
    p = out.at,
    scale = animal.size
  let hits = 0,
    mask = 0
  p.set(0, 0, 0)
  for (let i = 0; i < ridge.length; i++) {
    const q = ridge[i]
    if (q.y <= waveAt(q.x, q.z, t) + 0.046 * scale) continue
    sphere.center.copy(q)
    sphere.radius = scale * 0.181
    if (!frustum.intersectsSphere(sphere) || covered(q, eye, ship, t)) continue
    p.add(q)
    mask |= 1 << i
    hits++
  }
  if (!hits) return false
  p.multiplyScalar(1 / hits)
  const water = waveAt(p.x, p.z, t)
  p.y = Math.max(water + 0.03, p.y - 0.131 * scale)
  out.radius = 0
  for (let i = 0; i < ridge.length; i++) {
    if (mask & (1 << i)) out.radius = Math.max(out.radius, p.distanceTo(ridge[i]) + 0.167 * scale)
  }
  const samples = Math.ceil(p.distanceTo(eye) / 1.26)
  for (let i = 1; i < samples; i++) {
    const u = i / samples
    if (height(mix(p.x, eye.x, u), mix(p.z, eye.z, u)) > mix(p.y, eye.y, u)) return false
  }
  return true
}
const sphere = new T.Sphere()

/** 寻灯号的近海生态不占用陆地场景更新。船上重新读档时重置水花、伴航和摄影机会。 */
export function createPelagic(low = false) {
  const root = new T.Group()
  root.name = '近海 · 逐浪与远鲸'
  const spray = new Spray(root, low)
  const school = new Pod(root, spray, low)
  const whale = new OffshoreWhale(root, spray, low)
  const animals = [...school.members.map((o) => o.body), whale.body]
  const seen: SeaSubject[] = animals.map((a) => ({
    id: a.large ? 'whale' : 'dolphin',
    at: new T.Vector3(),
    radius: 0,
  }))
  const visible: SeaSubject[] = []
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    eye = new T.Vector3()
  const vessel: Vessel = { x: 0, z: 0, yaw: 0, speed: 0, turn: 0 }
  const last: Vessel = { ...vessel }
  let ready = false

  function reset() {
    ready = false
    root.visible = false
    visible.length = 0
    spray.clear()
    school.reset()
    whale.reset()
  }

  function update(
    time: number,
    dt: number,
    night: number,
    ship: T.Vector3,
    yaw: number,
    speed: number,
    cam: T.Camera
  ) {
    dt = clamp(dt, 0, 0.12)
    if (!ready || Math.hypot(ship.x - last.x, ship.z - last.z) > 6.6) {
      reset()
      last.x = ship.x
      last.z = ship.z
      last.yaw = yaw
      last.speed = speed
      last.turn = 0
      ready = true
    }
    spray.begin(time, dt, night, cam)
    const narrow = cam.projectionMatrix.elements[5] < 1.08 * cam.projectionMatrix.elements[0]
    school.reserve(whale.body.mesh.visible ? whale.body.mesh.position : undefined, ship, narrow)
    const delta = angle(yaw - last.yaw)
    const turn = dt ? damp(last.turn, clamp(delta / dt, -1.54, 1.54), 10, dt) : last.turn
    const count = Math.max(1, Math.ceil(dt * 60))
    for (let i = 1; i <= count; i++) {
      const u = i / count
      vessel.x = mix(last.x, ship.x, u)
      vessel.z = mix(last.z, ship.z, u)
      vessel.yaw = last.yaw + delta * u
      vessel.speed = mix(last.speed, speed, u)
      vessel.turn = turn
      if (dt > 0) school.step(time - dt + dt * u, dt / count, vessel)
    }
    Object.assign(last, vessel)
    school.draw(time, dt, night)
    whale.update(time, dt, night, vessel, narrow)
    spray.end()
    root.visible = root.children.some((o) => o.visible)
    visible.length = 0
    if (!root.visible) return
    cam.updateWorldMatrix(true, false)
    eye.setFromMatrixPosition(cam.matrixWorld)
    projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection, cam.coordinateSystem)
    for (let i = 0; i < animals.length; i++)
      if (sight(animals[i], time, frustum, eye, vessel, seen[i])) visible.push(seen[i])
  }

  // 摄影册仅在真正按下快门时需要副本，防止后续帧覆盖已拍的位置。
  function landmark(): SeaSubject[] {
    return visible.map((a) => ({ id: a.id, at: a.at.clone(), radius: a.radius }))
  }
  reset()
  return { root, update, reset, landmark }
}
