import * as T from 'three'
import { angle, clamp, damp, mix, smooth, TAU, toLocal } from '../../engine/math'
import { locations } from '../../world/atlas'
import { surface, slope } from '../../world/terrain'
import { catModel, stride } from './cat-model'
import type { Habitat } from './shared'

const [sx, sz] = locations.stall
const [fx, fz] = locations.fisher
const home = new T.Vector3(sx - 2.58, surface(sx - 2.58, sz + 2.27), sz + 2.27)
const petDistance = 0.637
const petDuration = 2.38
const daylightFacing = -2.14
const timer = (clock: number, duration: number) => smooth(0, 0.27, clock) * smooth(duration, duration - 0.42, clock)

export type CatContact = { position: T.Vector3; distance: number; label: '摸摸小猫' }

/** 七两只认鱼摊附近的路。被摸后陪许汐走一小段，走远便循着老周的声音回去。 */
export class StallCat {
  private readonly body: ReturnType<typeof catModel>
  readonly position = home.clone()
  private readonly goal = home.clone()
  private readonly petOrigin = home.clone()
  private readonly touchFocus = home.clone()
  private readonly target = home.clone()
  private readonly trail = [home.clone()]
  private readonly lastSafe = home.clone()
  private readonly sideways = home.clone()
  private readonly retreat = home.clone()
  private dodgeLeft = 0
  private touchHeight = home.y
  private petMove = 0
  private petFacing = 0
  private readonly testPoint = new T.Vector3()
  private readonly here = new T.Vector3()
  private readonly there = new T.Vector3()
  private heading = daylightFacing
  private gaze = 0
  private lift = 0
  private pace = 0
  private phase = 0
  private sit = 0
  private loaf = 1
  private alert = 0
  private idle = 0
  private wash = 0
  private yawnLeft = 0
  private petLeft = 0
  private fleeLeft = 0
  private accompany = 0
  private caution = 0
  private accustomed = 0
  private sidestep = 1
  private returning = false
  private active = false
  private lastDistance = 50
  private lastFrame = -1
  private routeSide = 1
  private turnBias = 0
  private stuck = 0
  private resetDue = false

  constructor(private env: Habitat) {
    this.body = catModel(env.low)
    this.body.mesh.visible = false
    env.root.add(this.body.mesh)
  }

  get status() {
    if (this.petLeft > 0) return '蹭手'
    if (this.fleeLeft > 0) return '受惊'
    if (this.yawnLeft > 0) return '打哈欠'
    if (this.returning) return '回摊'
    if (this.accompany > 0) return '陪走'
    if (this.wash > 0.52) return '洗脸'
    if (this.loaf > 0.63) return '趴睡'
    if (this.sit > 0.63) return '蹲坐'
    return '张望'
  }

  contact(): CatContact | null {
    const p = this.position,
      f = this.env.focus
    const d = Math.hypot(p.x - f.x, p.z - f.z)
    if (!this.active || d > 1.59 || d < 0.21 || Math.abs(p.y - f.y) > 0.57 || this.petLeft > 0 || this.fleeLeft > 0)
      return null
    if (Math.abs(f.y - surface(f.x, f.z)) > 0.045) return null
    // 与人物共用掌心落点。靠近到手能够触及的位置以前，先确保猫与主人之间没有摊位或木箱。
    const radius = petDistance / d
    const x = f.x + (p.x - f.x) * radius,
      z = f.z + (p.z - f.z) * radius
    const chestX = f.x + ((p.x - f.x) * 0.515) / d,
      chestZ = f.z + ((p.z - f.z) * 0.515) / d
    if (Math.abs(surface(chestX, chestZ) - f.y) > 0.087) return null
    const steps = Math.max(1, Math.ceil(Math.abs(d - petDistance) / 0.124))
    for (let i = 1; i <= steps; i++) {
      if (!this.clear(mix(p.x, x, i / steps), mix(p.z, z, i / steps))) return null
    }
    if (this.env.collision) {
      this.here.copy(f)
      this.there.copy(p)
      this.here.y += 0.92
      this.there.y += 0.25
      if (!this.env.collision.visible(this.here, this.there)) return null
    }
    return { position: p, distance: d, label: '摸摸小猫' }
  }

  pet() {
    if (!this.contact()) return false
    const f = this.env.focus,
      p = this.position
    this.petOrigin.copy(p)
    this.touchFocus.copy(f)
    this.touchHeight = f.y
    const d = Math.hypot(p.x - f.x, p.z - f.z)
    this.petFacing = Math.atan2(f.x - p.x, p.z - f.z)
    const x = f.x + ((p.x - f.x) * petDistance) / d,
      z = f.z + ((p.z - f.z) * petDistance) / d
    this.target.set(x, surface(x, z), z)
    this.petMove = d - petDistance
    this.petLeft = petDuration
    this.dodgeLeft = 0
    this.yawnLeft = 0
    this.accompany = 14.5
    this.caution = 16
    this.returning = false
    this.accustomed = 0
    this.routeSide = this.env.focus.x >= this.position.x ? -1 : 1
    return true
  }

  private nuzzle(dt: number) {
    const p = this.position
    const t = petDuration - this.petLeft
    const x = p.x,
      z = p.z
    // 前半秒走完最后一小步，进入两次摸头的有效时间窗后不再挪动。
    p.lerpVectors(this.petOrigin, this.target, smooth(0.025, 0.56, t))
    p.y = surface(p.x, p.z)
    this.heading += clamp(angle(this.petFacing - this.heading), -dt * 11.3, dt * 11.3)
    return Math.hypot(x - p.x, z - p.z)
  }

  private settle() {
    this.position.copy(home)
    this.lastSafe.copy(home)
    this.trail.length = 1
    this.heading = daylightFacing
    this.phase = this.pace = this.alert = this.gaze = this.lift = 0
    this.sit = this.idle = this.wash = this.yawnLeft = this.petLeft = this.fleeLeft = 0
    this.caution = this.accompany = this.accustomed = 0
    this.returning = false
    this.loaf = 1
    this.stuck = this.turnBias = this.dodgeLeft = 0
    this.lastDistance = 50
    this.lastFrame = -1
    this.resetDue = false
  }

  private clear(x: number, z: number) {
    if ((x - home.x) ** 2 + (z - home.z) ** 2 > 8.38 ** 2 || surface(x, z) < 0.51 || slope(x, z) > 0.62) return false
    // 鱼摊的遮阳篷可以走到下方，围住柜台和鱼筐，不从木箱中间挤过去。
    const [u, v] = toLocal(x, z, sx, sz, 0.15)
    if (Math.abs(u) < 2.41 && v > -1.65 && v < 1.86) return false
    if ((x - fx) ** 2 + (z - fz) ** 2 < 0.68 ** 2) return false
    if (Math.abs(x - fx) < 0.65 && z > 7.23 && z < fz) return false
    return !this.env.solid(x, z, 0.248, 0.239)
  }

  private direct(a: T.Vector3, b: T.Vector3) {
    const n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.086))
    for (let i = 1; i <= n; ++i) if (!this.clear(mix(a.x, b.x, i / n), mix(a.z, b.z, i / n))) return false
    return true
  }

  /** 出去时只记绕过障碍物的折点，回程可依次抄近路，避免钻进老周与柜台间的狭缝。 */
  private track() {
    const points = this.trail,
      p = this.position
    if (p.distanceToSquared(home) < 0.12 ** 2) points.length = 1
    else if (!this.direct(points[points.length - 1], p)) {
      if (points.length < 96) points.push(this.lastSafe.clone())
    } else if (points.length > 1 && this.direct(points[points.length - 2], p)) points.pop()
    this.lastSafe.copy(p)
  }

  private routeHome() {
    const p = this.position,
      points = this.trail
    while (points.length > 1) {
      const current = points[points.length - 1]
      if (p.distanceToSquared(current) < 0.073 ** 2 || this.direct(p, points[points.length - 2])) points.pop()
      else break
    }
    this.goal.copy(points[points.length - 1])
  }

  /** 许汐跑来时尽量往侧边让，避免小猫直跑到同一条路线上。 */
  private yieldPath(d: number) {
    const { motion, focus: f, speed } = this.env,
      p = this.position
    if (speed < 0.24 || d > 0.64 + 0.33 * speed || this.petLeft > 0 || this.dodgeLeft > 0) return
    const u = p.x - f.x,
      v = p.z - f.z
    const along = u * motion.x + v * motion.z
    const side = u * motion.z - v * motion.x
    if (along < 0 || Math.abs(side) > 0.51) return
    const facing = side < 0 ? -1 : 1
    for (let i = 0; i < 4; i++) {
      const travel = facing * (i % 2 === 0 ? 1 : -1) * 0.86 - side
      const lead = i < 2 ? 0.18 : 0.65
      const x = p.x + motion.z * travel + motion.x * lead
      const z = p.z - motion.x * travel + motion.z * lead
      this.sideways.set(x, surface(x, z), z)
      if (!this.direct(p, this.sideways)) continue
      this.dodgeLeft = 0.47
      return
    }
  }

  private avoidShoes() {
    const f = this.env.focus,
      p = this.position
    const x = p.x,
      z = p.z
    if ((x - f.x) ** 2 + (z - f.z) ** 2 >= 0.49 ** 2) return 0
    const dir = Math.atan2(x - f.x, f.z - z)
    for (let i = 0; i < 19; ++i) {
      const yaw = dir + Math.ceil(i * 0.5) * (i % 2 === 1 ? 1 : -1) * 0.315
      const u = f.x + 0.49 * Math.sin(yaw),
        v = f.z - 0.49 * Math.cos(yaw)
      this.testPoint.set(u, surface(u, v), v)
      if (!this.direct(p, this.testPoint)) continue
      p.copy(this.testPoint)
      return Math.hypot(u - x, v - z)
    }
    return 0
  }

  private flee() {
    const p = this.position
    const dir = Math.atan2(p.x - this.env.focus.x, this.env.focus.z - p.z)
    let best = -Infinity
    for (let i = 0; i < 10; ++i) {
      const a = dir + (TAU * i) / 10
      const x = p.x + Math.sin(a) * 2.65,
        z = p.z - Math.cos(a) * 2.65
      this.testPoint.set(x, surface(x, z), z)
      if (!this.direct(p, this.testPoint)) continue
      const { focus: f, motion } = this.env
      const escape = Math.abs((x - f.x) * motion.z - (z - f.z) * motion.x)
      const score =
        Math.cos(a - dir) -
        0.18 * Math.abs(angle(a - this.heading)) +
        0.16 * (z > 8.19 ? 1 : 0) +
        0.72 * Math.min(escape, 1.77)
      if (score > best) {
        this.retreat.set(x, surface(x, z), z)
        best = score
      }
    }
    if (!Number.isFinite(best)) this.retreat.copy(home)
    this.fleeLeft = 1.18
    this.caution = 5.1
    this.accustomed = 0
    this.yawnLeft = 0
  }

  /** 在一组可达步向里选最接近目标的一条；连续几帧沿同一边绕，避免卡在树干前左右抖动。 */
  private step(speed: number, dt: number) {
    if (speed < 0.01 || dt <= 0) return 0
    const p = this.position
    const dir = Math.atan2(this.goal.x - p.x, p.z - this.goal.z)
    const distance = Math.hypot(this.goal.x - p.x, this.goal.z - p.z)
    const travel = Math.min(speed * dt, distance)
    const fromPlayer = Math.hypot(p.x - this.env.focus.x, p.z - this.env.focus.z)
    const ahead = Math.max(travel, Math.min(distance, 0.31 + speed * 0.115))
    let selected = Infinity,
      best = -Infinity
    for (let i = 0; i < 19; ++i) {
      const offset = (i % 2 === 1 ? 1 : -1) * Math.ceil(i * 0.5) * 0.255 * this.sidestep
      const yaw = dir + offset
      const dx = Math.sin(yaw),
        dz = -Math.cos(yaw)
      const x = p.x + ahead * dx,
        z = p.z + ahead * dz
      if (!this.clear(x, z) || !this.clear(p.x + travel * dx, p.z + travel * dz)) continue
      const next = Math.hypot(p.x + travel * dx - this.env.focus.x, p.z + travel * dz - this.env.focus.z)
      if (next < 0.509 && next < fromPlayer - 0.0001) continue
      const gap = (x - this.env.focus.x) ** 2 + (z - this.env.focus.z) ** 2
      const away = Math.min(0.56, gap) - 0.56
      const turn = Math.abs(angle(yaw - this.heading))
      const weight =
        Math.cos(offset) + away * 0.98 - turn * 0.126 + (this.turnBias > 0 && offset * this.sidestep > 0 ? 0.19 : 0)
      if (weight > best) {
        selected = yaw
        best = weight
        this.testPoint.set(p.x + travel * dx, 0, p.z + travel * dz)
      }
      if (i === 0 && away >= -0.002 && (turn < 0.63 || this.returning)) break
    }
    if (!Number.isFinite(selected)) {
      this.stuck += dt
      return 0
    }
    this.stuck = Math.max(0, this.stuck - dt * 0.35)
    this.turnBias = Math.max(0, this.turnBias - dt)
    if (Math.abs(angle(selected - dir)) > 0.39) {
      this.sidestep = Math.sign(angle(selected - dir))
      this.turnBias = 0.48
    }
    const turn = angle(selected - this.heading)
    this.heading += clamp(turn, -dt * 11, dt * 11)
    const align = 0.25 + 0.75 * smooth(Math.PI, 0.31, Math.abs(turn))
    p.lerp(this.testPoint, align)
    p.y = surface(p.x, p.z)
    return travel * align
  }

  update(time: number, dt: number, night: number, camera: T.Camera) {
    const env = this.env,
      f = env.focus,
      p = this.position
    const fromStall = Math.hypot(f.x - home.x, f.z - home.z)
    if (fromStall > (env.low ? 24 : 32)) {
      if (this.active) this.resetDue = true
      this.body.mesh.visible = this.active = false
      return
    }
    if (this.resetDue) this.settle()
    this.active = true
    const d = Math.hypot(p.x - f.x, p.z - f.z)
    const toHome = Math.hypot(p.x - home.x, p.z - home.z)
    const speed = env.speed
    const outOfReach = Math.abs(p.y - f.y) > 1.21
    this.caution = Math.max(0, this.caution - dt)
    this.petLeft = Math.max(0, this.petLeft - dt)
    if (this.petLeft > 0 && (this.touchFocus.distanceToSquared(f) > 0.024 ** 2 || speed > 0.66)) this.petLeft = 0
    this.accompany = Math.max(0, this.accompany - dt)
    this.fleeLeft = Math.max(0, this.fleeLeft - dt)
    this.dodgeLeft = Math.max(0, this.dodgeLeft - dt)
    this.yawnLeft = Math.max(0, this.yawnLeft - dt)
    this.idle += dt
    if (this.accompany > 0 && (fromStall > 7.52 || toHome > 7.31 || d > 6.48 || outOfReach)) {
      this.accompany = 0
      this.returning = true
    }
    if (d < 1.91 && !outOfReach && speed > 4.47 && this.caution <= 0 && d < this.lastDistance && !this.petLeft) {
      this.flee()
    } else if (d < 0.39 && !this.petLeft && !this.fleeLeft && speed > 1.39) {
      this.flee()
    }
    if (d < 4.2 && this.lastDistance >= 4.2 && this.loaf > 0.5 && !this.fleeLeft) this.yawnLeft = 1.46
    if (d < 2.78 && !outOfReach && !this.returning && !this.caution && !this.fleeLeft) {
      this.accustomed += dt
      if (this.accustomed > 1.1) {
        this.accompany = 7.6
        this.caution = 14
        this.routeSide = f.x > p.x ? -1 : 1
      }
    } else this.accustomed = 0
    if (d > 4.81 && !this.accompany && !this.fleeLeft && toHome > 0.3) this.returning = true
    if (!this.accompany && this.caution > 0 && toHome > 1.52 && !this.fleeLeft && !this.petLeft) this.returning = true
    if (this.returning && toHome < 0.12) this.returning = false
    if (!outOfReach) this.yieldPath(d)
    let speedGoal = 0
    if (this.dodgeLeft > 0) {
      this.goal.copy(this.sideways)
      speedGoal = Math.min(3.88, this.goal.distanceTo(p) * 8.63)
    } else if (this.fleeLeft > 0) {
      this.goal.copy(this.retreat)
      speedGoal = Math.min(3.83, this.goal.distanceTo(p) * 6.81)
    } else if (this.petLeft > 0) {
      this.returning = false
    } else if (this.returning) {
      this.routeHome()
      if (fromStall < 0.78 && this.trail.length <= 1) {
        const a = Math.atan2(p.x - f.x, f.z - p.z)
        this.goal.x = f.x + 0.82 * Math.sin(a)
        this.goal.z = f.z - 0.82 * Math.cos(a)
      }
      const gap = Math.hypot(this.goal.x - p.x, this.goal.z - p.z)
      speedGoal = gap < 0.045 ? 0 : Math.min(1.81, gap * 3.93)
    } else if (this.accompany > 0) {
      if (speed > 0.19) {
        const a = env.motion.x,
          b = env.motion.z
        this.goal.set(f.x - a * 0.94 + b * 0.71 * this.routeSide, 0, f.z - b * 0.94 - a * 0.71 * this.routeSide)
      } else {
        this.goal.set(
          f.x + ((p.x - f.x) / Math.max(0.001, d)) * 0.91,
          0,
          f.z + ((p.z - f.z) / Math.max(0.001, d)) * 0.91
        )
      }
      const dx = this.goal.x - p.x,
        dz = this.goal.z - p.z
      const gap = Math.hypot(dx, dz)
      if (gap > 0.16 && (d > 1.03 || d < 0.67 || speed > 0.29)) speedGoal = Math.min(3.68, gap * 2.7 + 0.17)
      if (speed <= 0.2 && d < 0.54 && !outOfReach && !this.caution) this.flee()
    } else if (
      d > 4.25 &&
      toHome < 0.39 &&
      Math.floor((this.idle - dt + 0.71) / 13.7) !== Math.floor((this.idle + 0.71) / 13.7)
    ) {
      this.yawnLeft = 1.58
    }
    const sleepy =
      !this.dodgeLeft &&
      !this.returning &&
      !this.accompany &&
      !this.petLeft &&
      !this.fleeLeft &&
      d > 3.8 &&
      toHome < 0.55
    const lay = sleepy && (night > 0.57 || this.idle % 21 < 11.73)
    const sit = !lay && speedGoal < 0.05 && (sleepy || (d > 1.5 && d < 3.72 && !this.accompany && this.petLeft <= 0))
    const washTime = (this.idle + 21 - 15.04) % 21
    const grooming = sit && sleepy && !this.yawnLeft && d > 4.25 && washTime < 4.94
    this.wash = damp(this.wash, grooming ? 1 : 0, grooming ? 8.21 : 12.62, dt)
    this.loaf = damp(this.loaf, lay ? 1 : 0, lay ? 2.45 : this.petLeft > 0 ? 13.5 : 5.25, dt)
    this.sit = damp(this.sit, sit ? 1 : 0, sit ? 3.16 : this.petLeft > 0 ? 13.5 : 6.42, dt)
    if (this.sit + this.loaf > 1) this.sit = 1 - this.loaf
    this.alert = damp(this.alert, d < 4.25 && !outOfReach ? 1 : 0, 5.9, dt)
    let travel = this.petLeft > 0 ? this.nuzzle(dt) : this.step(speedGoal * (1 - this.loaf) * (1 - this.sit), dt)
    if (!outOfReach && !this.petLeft) travel += this.avoidShoes()
    if (travel > 1e-6 && (!this.returning || this.dodgeLeft > 0)) this.track()
    const actual = travel / Math.max(0.0001, dt)
    this.pace = damp(this.pace, clamp(actual / 3.76) ** 0.73, this.petLeft > 0 ? 21.4 : 13.1, dt)
    this.phase += ((travel * TAU) / stride(this.pace)) * (this.petLeft > 0 && this.petMove < 0 ? -1 : 1)
    if (this.stuck > 0.85) {
      this.turnBias = 0
      this.stuck = 0
      this.accompany = 0
      this.returning = true
      this.sidestep *= -1
    }
    const towards = Math.atan2(f.x - p.x, p.z - f.z)
    if (speedGoal < 0.04 && d < 4.42 && !outOfReach && this.petLeft <= 0) {
      this.heading += clamp(angle(towards - this.heading), -dt * 4.77, dt * 4.77)
    } else if (sleepy) {
      this.heading += angle(daylightFacing - this.heading) * (1 - Math.exp(-dt * 1.41))
    }
    const glance = clamp(angle(towards - this.heading), -1.11, 1.11)
    const distracted = 0.22 * Math.sin(time * 0.91) + 0.17 * Math.sin(time * 1.84)
    this.gaze = damp(this.gaze, mix(distracted, glance, this.alert), 8.8, dt)
    this.lift = damp(this.lift, clamp((1.68 - d) * 0.09, -0.15, 0.12) * this.alert, 6.1, dt)
    this.lastDistance = d
    const visible = env.visible(p, env.low ? 17 : 24, 0.99)
    this.body.mesh.visible = visible
    if (!visible) return
    const yawning = timer(this.yawnLeft, 1.61)
    const pet = smooth(0.33, 0.64, petDuration - this.petLeft) * smooth(0.12, 0.58, this.petLeft)
    const near = camera.position.distanceToSquared(p) < 10 * 10
    if (near || Math.floor(time * 15) !== this.lastFrame) {
      this.body.mesh.position.copy(p)
      this.body.mesh.rotation.y = -this.heading
      this.body.pose({
        time,
        phase: this.phase,
        pace: this.pace,
        sit: this.sit,
        loaf: this.loaf,
        yawn: yawning,
        pet,
        alert: this.alert,
        look: this.gaze,
        focusY: this.lift,
        position: p,
        heading: this.heading,
        night,
        handHeight: this.touchHeight,
        wash: this.wash,
        washTime,
      })
      this.lastFrame = Math.floor(time * 15)
    }
    env.shade(p.x, p.z, 0.188 + this.loaf * 0.061, 0.339 + this.loaf * 0.089, this.heading)
    if (d < 8) {
      const c = Math.cos(this.heading),
        s = Math.sin(this.heading)
      for (const foot of this.body.feet) {
        const x = p.x + (c * foot.x - s * (foot.z - 1.41)) * 0.01
        const z = p.z + (s * foot.x + c * (foot.z - 1.41)) * 0.01
        const h = p.y + foot.y * 0.01 - surface(x, z)
        if (h < 0.042) env.shade(x, z, 0.035, 0.044, this.heading, 0.0021)
      }
    }
  }
}
