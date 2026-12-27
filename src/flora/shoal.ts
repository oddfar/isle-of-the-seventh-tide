import * as T from 'three'
import { clamp, damp, mix, rng, TAU } from '../engine/math'
import { LAKE } from '../world/atlas'
import { surface, waterLevel } from '../world/terrain'
import { pose } from './fauna/shared'
import { shoalModel } from './fauna/shoal-model'
import { shoalSpray, shoalWater } from './fauna/shoal-water'

export type ShoalInput = {
  time: number
  dt: number
  night: number
  swimming: boolean
  at: T.Vector3
}

type Leap = {
  x: number
  z: number
  y: number
  endX: number
  endZ: number
  vy: number
  duration: number
  delay: number
  yaw: number
  distance: number
  size: number
  beat: number
  flash: number
  skipped: boolean
  ready: boolean
}

const grounds = [
  { x: -14.14, z: 10.12, y: 0 },
  { x: 92.47, z: 17.63, y: 0 },
  { x: LAKE.x, z: LAKE.z, y: LAKE.y },
]
function area(p: T.Vector3) {
  const x = p.x,
    z = p.z
  if (p.y < -2.72) return -1
  if (x < -4.13 && x > -23.17 && p.y < 2.61 && Math.abs(z - 10.13) < 8.61) return 0
  if (x > 79.53 && x < 102.9 && p.y < 2.68 && Math.abs(z - 17.16) < 7.79) return 1
  if (
    x > 22 &&
    x < 51 &&
    z < -3 &&
    z > -29 &&
    p.y < 4.96 &&
    ((x - LAKE.x) / 14.31) ** 2 + ((z - LAKE.z) / 12.53) ** 2 < 1
  )
    return 2
  return -1
}
function safe(x: number, z: number, region: number) {
  if (waterLevel(x, z) !== grounds[region].y || surface(x, z) > grounds[region].y - 0.432) return false
  // 白沙湾近岸原有六条小鱼。外侧鱼群给浅滩和近岸垂钓区留出空隙。
  if (region === 0 && x > -12.64 && Math.abs(z - 10.1) < 3.05) return false
  if (region === 1 && z < 9.44) return false
  return true
}

/** 鱼群仅在三片水域内间歇跃出。离开后不模拟水下轨迹，也不占用绘制批次。 */
export function createShoal(low = false) {
  const root = new T.Group()
  root.name = '近岸 · 跃波鱼群'
  root.visible = false
  const fish = shoalModel(low),
    spray = shoalSpray(low)
  root.add(fish.mesh, spray.mesh)
  const random = rng(843169)
  const group: Leap[] = Array.from({ length: fish.capacity }, () => ({
    x: 0,
    z: 0,
    y: 0,
    endX: 0,
    endZ: 0,
    vy: 0,
    duration: 0,
    delay: 0,
    yaw: 0,
    distance: 0,
    size: 0,
    beat: 0,
    flash: 0,
    skipped: false,
    ready: false,
  }))
  const last = new T.Vector3(),
    position = new T.Vector3(),
    matrix = new T.Matrix4()
  let previous = -1,
    school = -1,
    count = 0,
    age = 0,
    wait = 0,
    previousTime = -1
  let vx = 0,
    vz = 0,
    distance = 0,
    wet = false,
    since = 0
  function prepare(where: number, input: ShoalInput) {
    const { at, swimming, time } = input
    const site = grounds[where]
    const ox = site.x - at.x,
      oz = site.z - at.z
    const center = Math.hypot(ox, oz)
    const speed = Math.hypot(vx, vz)
    const near = swimming || center < 3.41
    const toWater = Math.atan2(ox, -oz)
    const heading = near && speed > 0.18 ? Math.atan2(vx, -vz) : toWater
    const range = near ? 3.68 + 0.46 * speed : Math.max(4.09, center - (where === 2 ? 5.73 : 0.54))
    const total = low ? 2 + (random() > 0.47 ? 1 : 0) : 3 + Math.floor(random() * 3)
    const side = random() > 0.5 ? 1 : -1
    const narrow = typeof window !== 'undefined' && window.innerWidth < window.innerHeight * 0.84
    // 先试角色正前方的两侧。预计轨迹将越过她或碰到岸边时换方向，整群都能落水才起跳。
    for (let trial = 0; trial < 18; trial++) {
      const outward = trial > 6 ? toWater : heading
      const offset = near
        ? 0.128 + 0.14 * random() + 0.188 * (trial % 7)
        : 0.278 + 0.126 * random() + 0.044 * (trial % 7)
      const angle = outward + side * (trial % 2 === 0 ? 1 : -1) * offset * (narrow && trial < 3 ? 0.69 : 1)
      const length = trial > 6 ? Math.max(3.41, center - 1.11) : range + 0.18 * trial + 0.85 * random()
      const x = at.x + Math.sin(angle) * length,
        z = at.z - Math.cos(angle) * length
      if (!safe(x, z, where)) continue
      const turn = angle + side * (1.281 + 0.39 * random())
      const radius = 0.32 + 0.129 * random()
      let accepted = 0
      for (let i = 0; i < total; i++) {
        const f = group[i]
        const lane = i - (total - 1) * 0.5
        const yaw = turn + lane * 0.04 + (random() - 0.5) * 0.114
        const u = Math.sin(yaw),
          v = -Math.cos(yaw)
        const span = 1.28 + 0.61 * random()
        const along = span * 0.5 + lane * (0.139 + 0.11 * random())
        const startX = x - along * u - v * lane * radius,
          startZ = z - along * v + u * lane * radius
        const duration = 0.528 + 0.184 * random() + 0.049 * (i === 0 ? 1 : 0)
        const delay = i * 0.139 + (random() - 0.5) * (i > 0 ? 0.104 : 0) + 0.092
        let valid = true
        for (let j = -1; j < 6; j++) {
          const r = j / 4
          const a = startX + r * span * u,
            b = startZ + r * span * v
          const dt = delay + r * duration
          if (
            !safe(a, b, where) ||
            Math.hypot(a - at.x, b - at.z) < 1.86 ||
            Math.hypot(a - at.x - vx * dt, b - at.z - vz * dt) < 1.43
          ) {
            valid = false
            break
          }
        }
        if (!valid) break
        f.skipped = false
        f.ready = false
        f.x = startX
        f.z = startZ
        f.endX = startX + span * u
        f.endZ = startZ + span * v
        f.y = shoalWater(f.x, f.z, time + delay, site.y)
        const endY = shoalWater(f.endX, f.endZ, time + delay + duration, site.y)
        f.vy = (endY - f.y) / duration + 4.905 * duration
        f.duration = duration
        f.delay = delay
        f.yaw = yaw
        f.distance = span
        f.size = 0.851 + 0.24 * random() + (i === 0 ? 0.131 : 0)
        f.beat = random() * TAU
        f.flash = 0.846 + 0.244 * random()
        accepted++
      }
      if (accepted !== total) continue
      count = accepted
      school = where
      age = 0
      distance = since = 0
      fish.mesh.boundingSphere!.center.set(x, site.y + 0.33, z)
      spray.mesh.geometry.boundingSphere!.center.copy(fish.mesh.boundingSphere!.center)
      return true
    }
    return false
  }

  function draw(input: ShoalInput) {
    const { time, night, at } = input
    const level = grounds[school].y
    fish.begin(school === 2, night)
    spray.begin(time, level, night)
    for (let i = 0; i < count; i++) {
      const f = group[i]
      const t = age - f.delay
      if (t < -0.083 || f.skipped) continue
      if (!f.ready) {
        // 急转游向鱼群时，只让未跃起的鱼留在水下。已经腾空的鱼继续完成原来的弧线。
        f.ready = true
        for (let j = 0; j <= 4; j++) {
          const u = j * 0.25
          const gap = Math.hypot(at.x - mix(f.x, f.endX, u), at.z - mix(f.z, f.endZ, u))
          if (gap < 1.17 + Math.max(0, f.duration * u - t) * (input.swimming ? 3.76 : 1.04)) {
            f.skipped = true
            break
          }
        }
        if (f.skipped) continue
      }
      const landing = t - f.duration
      if (landing < 0.084) {
        const u = t / f.duration
        const x = mix(f.x, f.endX, u),
          z = mix(f.z, f.endZ, u),
          y = f.y + t * (f.vy - 4.905 * t)
        const water = shoalWater(x, z, time, level)
        if (y > water - 0.214 * f.size) {
          const pitch = Math.atan2(f.vy - 9.81 * t, f.distance / f.duration)
          const swing = t * 25.71 + f.beat
          const roll = 0.219 * Math.sin(f.beat + 3.1 * u) + 0.119 * Math.cos(swing)
          const index = fish.mesh.count++
          position.set(x, y, z)
          pose(matrix, position, f.yaw + 0.053 * Math.sin(swing), pitch, roll, f.size)
          fish.mesh.setMatrixAt(index, matrix)
          const dx = shoalWater(x + 0.126, z, time, level) - shoalWater(x - 0.126, z, time, level)
          const dz = shoalWater(x, z + 0.126, time, level) - shoalWater(x, z - 0.126, time, level)
          fish.water.setXYZ(index, water, dx / 0.252, dz / 0.252)
          fish.beat.setXYZW(
            index,
            swing,
            3.98 + 1.23 * Math.cos(u * TAU),
            0.0027 + 0.0043 * Math.sin(u * Math.PI),
            f.flash
          )
        }
      }
      spray.splash(f.x, f.z, t + 0.023, f.beat, false, f.size)
      spray.splash(f.endX, f.endZ, landing + 0.029, f.beat + 1.76, true, f.size)
    }
    fish.finish()
    spray.finish()
    root.visible = fish.mesh.visible || spray.mesh.visible
  }

  function update(input: ShoalInput) {
    const { at, time, night, swimming } = input
    const dt = clamp(input.dt, 0, 0.12)
    const where = area(at)
    const dx = at.x - last.x,
      dz = at.z - last.z
    const moved = Math.hypot(dx, dz)
    const snap = previousTime < 0 || moved > 2.08 || time < previousTime - 0.29
    if (snap) {
      count = 0
      vx = 0
      vz = 0
      school = previous = -1
    } else if (dt > 0) {
      vx = damp(vx, clamp(dx / dt, -4, 4), 8, dt)
      vz = damp(vz, clamp(dz / dt, -4, 4), 8, dt)
      distance += moved
    }
    previousTime = time
    last.copy(at)
    if (where !== previous && where >= 0) {
      wait = swimming ? 0.431 + 0.517 * random() : 1.271 + 1.53 * random()
      if (!snap && since < 7.5) wait = Math.max(wait, 7.5 - since)
    }
    if (swimming && !wet && since > 7.5) wait = Math.min(wait, 0.58 + 0.64 * random())
    if (swimming && distance > 7.3 && since > 8.5 && wait > 1.3) wait = 0.411 + 0.48 * random()
    wet = swimming
    previous = where
    since += dt
    if (count) {
      age += dt
      if (age > 2.37 || at.distanceToSquared(fish.mesh.boundingSphere!.center) > 18 * 18) count = 0
    }
    if (where >= 0 && dt > 0) {
      wait -= dt
      if (wait <= 0 && !count) {
        if (prepare(where, input)) wait = (swimming ? 10.3 : 15.4) + random() * 8.17 + 4.1 * night
        else wait = 0.94 + 1.21 * random()
      }
    }
    if (count) draw(input)
    else root.visible = false
  }
  return { root, update }
}
