import * as T from 'three'
import { angle, clamp, damp, mix, smooth, TAU } from '../../engine/math'
import { clearSea, gate, signals } from '../../marine/chart'
import { waveAt } from '../../buildings/swell'
import { height } from '../../world/terrain'
import { Cetacean, cetaceanSkin } from './model'
import type { Spray } from './spray'

const g = 9.81
export type Vessel = { x: number; z: number; yaw: number; speed: number; turn: number }
const ahead: Vessel = { x: 0, z: 0, yaw: 0, speed: 0, turn: 0 }

export function crossing(x: number, z: number, r = 1.42) {
  if (!clearSea(x, z, r) || (x - gate[0]) ** 2 + (z - gate[1]) ** 2 < (12 + r) ** 2) return false
  for (const s of signals) if ((x - s.at[0]) ** 2 + (z - s.at[1]) ** 2 < (1.04 + r) ** 2) return false
  return true
}

/** 船体用沿龙骨延长的胶囊近似，留出船艉舵叶与船艏装饰。 */
export function hullGap(x: number, z: number, ship: Vessel) {
  const c = Math.cos(ship.yaw),
    s = Math.sin(ship.yaw),
    dx = x - ship.x,
    dz = z - ship.z
  const side = c * dx + s * dz,
    lead = Math.abs(dx * s - dz * c)
  return Math.hypot(side, Math.max(0, lead - 1.83))
}

function predict(ship: Vessel, t: number, turn: number) {
  const a = ship.yaw,
    b = a + t * turn
  ahead.yaw = b
  ahead.x = ship.x + ship.speed * (Math.abs(turn) > 0.003 ? (Math.cos(a) - Math.cos(b)) / turn : t * Math.sin(a))
  ahead.z = ship.z + ship.speed * (Math.abs(turn) > 0.003 ? (Math.sin(a) - Math.sin(b)) / turn : -t * Math.cos(a))
  return ahead
}

type Dive = 'swim' | 'rise' | 'air' | 'plunge'
type Member = {
  body: Cetacean
  spot: T.Vector3
  previous: T.Vector3
  previousYaw: number
  index: number
  side: number
  lane: number
  lead: number
  present: boolean
  leaving: boolean
  age: number
  beat: number
  speed: number
  yaw: number
  pitch: number
  bank: number
  arch: number
  curve: number
  kick: number
  goal: number
  inWater: number
  dive: Dive
  jump: number
  wait: number
  elapsed: number
  lift: number
  takeoffY: number
  startY: number
  plungeY: number
  blow: number
  trail: number
  turn: number
}
function member(g: T.BufferGeometry, index: number, root: T.Group) {
  const body = new Cetacean(g, false, [1, 0.91, 0.728][index], index)
  root.add(body.mesh)
  const b: Member = {
    body,
    spot: new T.Vector3(),
    previous: new T.Vector3(),
    previousYaw: 0,
    index,
    side: 1,
    lane: 1,
    lead: 0,
    present: false,
    leaving: false,
    age: 0,
    beat: index * 1.79,
    speed: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    arch: 0,
    curve: 0,
    kick: 1,
    goal: 0,
    inWater: 0,
    dive: 'swim',
    jump: 0,
    wait: 0,
    elapsed: 0,
    lift: 0,
    takeoffY: 0,
    startY: 0,
    plungeY: 0,
    blow: 0,
    trail: 0,
    turn: 0,
  }
  return b
}
const prelude = 0.326,
  submerge = 0.38

/** 鳍尖和吻端单独查水深。礁滩局部陡峭，只有中心在深水里还不够。 */
function depthFor(a: Member, x: number, z: number, yaw: number) {
  if (!crossing(x, z, 1.66) || height(x, z) > -1.42) return false
  const forward = Math.sin(yaw) * 1.29 * a.body.size,
    up = -Math.cos(yaw) * 1.29 * a.body.size
  return (
    clearSea(x + forward, z + up, 0.21) &&
    clearSea(x - forward, z - up, 0.46) &&
    height(x + forward, z + up) < -0.98 &&
    height(x - forward, z - up) < -0.98 &&
    height(x + up * 0.57, z - forward * 0.57) < -1.03 &&
    height(x - up * 0.57, z + forward * 0.57) < -1.03
  )
}

function mutualRoom(b: Member, dx: number, dz: number) {
  const facing = Math.abs(Math.sin(b.yaw) * dx - Math.cos(b.yaw) * dz)
  return (0.57 + 0.69 * facing) * b.body.size
}

/** 小群沿船首斜侧伴游。只在下潜时改变航向，出水前先估算前方一整条抛物线是否有空间。 */
export class Pod {
  readonly members: Member[]
  private active = false
  private count = 0
  private rest = 0
  private distance = 0
  private still = 0
  private seconds = 0
  private breathPause = 0
  private missing = false
  private alone = false
  private narrow = false

  reserve(whale: T.Vector3 | undefined, ship: T.Vector3, narrow: boolean) {
    this.narrow = narrow
    this.alone = !!whale && Math.hypot(whale.x - ship.x, whale.z - ship.z) < 33.4
  }

  constructor(
    root: T.Group,
    private spray: Spray,
    low: boolean
  ) {
    const shape = cetaceanSkin(false, low)
    this.members = Array.from({ length: low ? 2 : 3 }, (_, i) => member(shape, i, root))
  }

  reset() {
    this.active = this.missing = this.alone = false
    this.count = this.rest = this.distance = this.still = this.seconds = this.breathPause = 0
    for (const a of this.members) {
      a.present = a.leaving = a.body.mesh.visible = false
      a.dive = 'swim'
      a.beat = a.index * 1.79
      a.jump = a.wait = a.elapsed = a.inWater = 0
    }
  }

  private join(a: Member, ship: Vessel, t: number, preferred: number, later = false) {
    const c = Math.cos(ship.yaw),
      s = Math.sin(ship.yaw)
    const i = a.index
    const first = (i === 1 ? -1 : 1) * preferred
    for (let trial = 0; trial < 4; trial++) {
      const side = trial % 2 === 0 ? first : -first
      const options = this.members.filter((o) => o.present && o.side === side).length
      if (options > 1) continue
      // 竖屏下让第一只海豚从左前方斜切进来，避开斜帆占据的右半边视野。
      const portrait = this.narrow && options === 0
      const port = portrait && side < 0
      const width = port
        ? trial >= 2
          ? 3.29
          : 3.85
        : portrait
          ? trial >= 2
            ? 4.03
            : 5.72
          : trial >= 2
            ? 4.7
            : 6.97
      const across = (width + options * 1.91) * side,
        along = port ? 5.33 : portrait ? 4.27 - 0.47 * i : -1.94 - 0.69 * i - 0.91 * options
      const x = ship.x + c * across + s * along,
        z = ship.z + s * across - c * along
      if (!depthFor(a, x, z, ship.yaw - 0.419 * side) || !crossing(x + 3.1 * s, z - 3.1 * c)) continue
      if (this.members.some((b) => b.present && Math.hypot(b.spot.x - x, b.spot.z - z) < 2.78)) continue
      a.side = side
      a.lane = (port ? 2.23 : portrait ? 3.12 - 0.13 * i : 4.14 + 2.36 * options - 0.28 * i) * side
      a.lead = port ? 6.42 : portrait ? 5.44 - 0.48 * i : options ? -0.19 : 1.88 - 0.56 * i
      a.spot.set(x, waveAt(x, z, t) - 1.38, z)
      a.yaw = ship.yaw - 0.419 * side
      a.present = true
      a.leaving = false
      a.dive = 'swim'
      a.speed = Math.max(4.1, ship.speed + 1.6)
      a.age = a.inWater = a.elapsed = a.trail = a.jump = a.blow = a.turn = a.bank = a.pitch = a.arch = a.curve = 0
      a.kick = 0.94
      a.wait = later ? 1.06 : 1.135 + 0.827 * i + (this.count % 3) * 0.153
      return true
    }
    return false
  }

  private spawn(ship: Vessel, t: number) {
    const preferred = this.narrow ? -1 : this.count % 2 === 0 ? 1 : -1
    let any = false
    this.missing = false
    for (const a of this.members) {
      if (this.join(a, ship, t, preferred)) any = true
      else this.missing = true
    }
    this.distance = 0
    if (!any) {
      this.rest = 0.71
      return
    }
    this.active = true
    this.seconds = this.still = 0
    this.count++
  }

  private together(a: Member, ship: Vessel, dt: number) {
    const p = a.spot
    const c = Math.cos(ship.yaw),
      s = Math.sin(ship.yaw)
    const f = a.lead + 0.76 * Math.sin(0.82 * a.age + a.index * 2.39)
    const r = a.lane + 0.39 * Math.sin(1.03 * a.age + a.index * 2.3)
    const tx = ship.x + c * r + s * f,
      tz = ship.z + s * r - c * f
    let dx = s * ship.speed + (tx - p.x) * 1.69
    let dz = -c * ship.speed + (tz - p.z) * 1.69
    if (a.leaving) {
      const out = ship.yaw + a.side * 0.81
      dx = Math.sin(out) * 7.4
      dz = -Math.cos(out) * 7.4
    }
    // 同行幼豚留在后排。转弯时按世界位置让路，既不拴在船上也不跟着船身侧滑。
    for (const b of this.members)
      if (b !== a && b.present) {
        const x = p.x - b.spot.x,
          z = p.z - b.spot.z,
          d = Math.hypot(x, z)
        if (d < 3.72 && d > 0.001) {
          const rate = ((3.72 - d) * 3.49) / d
          dx += x * rate
          dz += z * rate
        }
      }
    const target = Math.atan2(dx, -dz)
    const speed = damp(a.speed, clamp(Math.hypot(dx, dz), 3.12, 13.81), 4.4, dt)
    let heading = a.yaw + clamp(angle(target - a.yaw), -dt * 2.48, dt * 2.48)
    let best = -Infinity,
      chosen = heading
    const look = Math.max(0.86, speed * 0.34)
    for (let i = 0; i < 13; i++) {
      const offset = Math.ceil(i * 0.5) * (i % 2 === 0 ? 1 : -1) * 0.243 * a.side
      const y = heading + offset
      const fx = Math.sin(y),
        fz = -Math.cos(y)
      const reachX = p.x + look * fx,
        reachZ = p.z + look * fz
      if (!depthFor(a, reachX, reachZ, y) || !crossing(p.x + fx * look * 0.5, p.z + fz * look * 0.5)) continue
      const safe = hullGap(reachX, reachZ, predict(ship, look / speed, ship.turn))
      if (safe < 2.62) continue
      let distance = 3.12
      for (const b of this.members)
        if (b !== a && b.present) {
          const bx = b.spot.x + (b.speed * Math.sin(b.yaw) * look) / speed
          const bz = b.spot.z - (b.speed * Math.cos(b.yaw) * look) / speed
          distance = Math.min(distance, Math.hypot(reachX - bx, reachZ - bz))
        }
      const score = Math.cos(offset) + 0.072 * Math.min(3.55, safe) - 1.14 * Math.max(0, 2.52 - distance)
      if (score > best) {
        chosen = y
        best = score
      }
      if (i === 0 && safe > 2.96 && distance > 2.61) break
    }
    if (!Number.isFinite(best)) a.leaving = true
    const turn = angle(chosen - a.yaw)
    heading = a.yaw + clamp(turn, -dt * 3.47, dt * 3.47)
    a.turn = damp(a.turn, (heading - a.yaw) / Math.max(0.0001, dt), 9.2, dt)
    a.yaw = angle(heading)
    a.speed = speed
    a.curve = damp(a.curve, clamp(a.turn * 0.38, -0.69, 0.69), 7.1, dt)
    a.bank = damp(a.bank, clamp(-a.turn * 0.19, -0.46, 0.46), 7.84, dt)
  }

  private jumpReady(a: Member, ship: Vessel, t: number) {
    if (
      a.leaving ||
      a.wait > 0 ||
      this.breathPause > 0 ||
      Math.abs(ship.turn) > 0.81 ||
      ship.speed < 2.9 ||
      a.speed < 3.72 ||
      Math.abs(angle(a.yaw - ship.yaw)) > 0.49 ||
      hullGap(a.spot.x, a.spot.z, ship) < 2.8
    )
      return false
    const p = a.spot,
      fx = Math.sin(a.yaw),
      fz = -Math.cos(a.yaw)
    const lift = 4.62 + 0.49 * Math.sin(a.index * 2.17 + a.jump * 1.649 + 0.53 * this.count)
    const duration = prelude + (2 * lift) / g + submerge + 0.15
    const n = Math.max(12, Math.ceil((duration * a.speed) / 0.48))
    for (let j = 0; j <= n; j++) {
      const u = (j / n) * duration,
        x = p.x + fx * u * a.speed,
        z = p.z + fz * u * a.speed
      if (!depthFor(a, x, z, a.yaw) || !crossing(x, z, 2.1)) return false
      const future = predict(ship, u, ship.turn)
      if (hullGap(x, z, future) < 2.77) return false
      for (const b of this.members)
        if (a !== b && b.present) {
          const bx = b.spot.x + Math.sin(b.yaw) * b.speed * u,
            bz = b.spot.z - Math.cos(b.yaw) * b.speed * u
          if ((x - bx) ** 2 + (z - bz) ** 2 < 1.91 ** 2) return false
        }
    }
    a.lift = lift
    a.startY = p.y
    a.takeoffY = waveAt(p.x + fx * prelude * a.speed, p.z + fz * prelude * a.speed, t + prelude)
    return true
  }

  private swim(a: Member, ship: Vessel, t: number, dt: number) {
    const p = a.spot
    this.together(a, ship, dt)
    const fx = Math.sin(a.yaw),
      fz = -Math.cos(a.yaw)
    const x = p.x + fx * a.speed * dt,
      z = p.z + fz * a.speed * dt
    if (depthFor(a, x, z, a.yaw)) {
      p.x = x
      p.z = z
    } else a.leaving = true
    const water = waveAt(p.x, p.z, t)
    const cruise = 0.641 + 0.081 * Math.sin(2.51 * a.age + a.index)
    const d = Math.abs(((a.age + a.index * 0.53) % 3.29) - 2.34)
    const surface = smooth(0.82, 0.16, d) * smooth(0.51, 1.81, a.inWater)
    const desired = water - (a.leaving ? 1.78 : cruise - surface * 0.619)
    const old = p.y
    p.y = damp(p.y, desired, a.leaving ? 3.14 : 6.33, dt)
    const angleY = Math.atan2(p.y - old, dt * a.speed)
    a.pitch = damp(a.pitch, clamp(angleY, -0.45, 0.42), 10, dt)
    a.arch = damp(a.arch, 0.12 * surface, 7.63, dt)
    a.kick = damp(a.kick, 0.78 + 0.22 * smooth(0, 6, a.speed), 6.31, dt)
    a.inWater += dt
    a.wait -= dt
    if (a.leaving && p.y < water - 1.567) {
      a.present = false
      a.body.mesh.visible = false
      return
    }
    if (this.jumpReady(a, ship, t)) {
      a.elapsed = 0
      a.dive = 'rise'
      a.jump++
      this.breathPause = 0.748
      a.goal = 0
    }
  }

  private leap(a: Member, t: number, dt: number) {
    const p = a.spot,
      fx = Math.sin(a.yaw),
      fz = -Math.cos(a.yaw)
    p.x += dt * fx * a.speed
    p.z += dt * fz * a.speed
    a.elapsed += dt
    a.curve = damp(a.curve, 0, 9.21, dt)
    if (a.dive === 'rise') {
      const u = clamp(a.elapsed / prelude)
      // 三次曲线末端的垂直速度与出水时刻一致，中途不会突然加速。
      p.y = mix(a.startY, a.takeoffY, smooth(0, 1, u)) + a.lift * prelude * u * u * (u - 1)
      const vy = (6 * u * (1 - u) * (a.takeoffY - a.startY)) / prelude + a.lift * u * (3 * u - 2)
      a.pitch = Math.atan2(vy, a.speed)
      a.kick = 1 - 0.86 * u
      a.arch = 0.35 * u
      if (u > 0.84 && a.goal === 0) {
        this.spray.splash(p.x, p.z, a.yaw, a.body.size * 0.83, 0.71)
        a.goal = 1
      }
      if (u >= 1) {
        a.dive = 'air'
        a.elapsed -= prelude
      }
    }
    if (a.dive === 'air') {
      const u = a.elapsed
      const vy = a.lift - g * u
      p.y = a.takeoffY + a.lift * u - 0.5 * g * u * u
      const arc = Math.sin(clamp((u * g) / (2 * a.lift)) * Math.PI)
      a.pitch = Math.atan2(vy, a.speed) - 0.116 * arc
      a.arch = 0.35 + 0.52 * arc
      a.bank = -a.side * (0.17 + 0.143 * a.index) * arc
      a.kick = 0.077 + 0.089 * (1 - arc)
      if (vy < 0 && p.y <= waveAt(p.x, p.z, t) + 0.44 && a.goal === 1) {
        this.spray.splash(p.x + fx * 0.96, p.z + fz * 0.96, a.yaw, a.body.size * 0.52, 0.54)
        a.goal = 2
      }
      if (vy < 0 && p.y <= waveAt(p.x, p.z, t)) {
        this.spray.splash(p.x + fx * 0.24, p.z + fz * 0.24, a.yaw, a.body.size, 1.17)
        a.dive = 'plunge'
        a.plungeY = p.y
        a.elapsed = 0
      }
    } else if (a.dive === 'plunge') {
      const u = clamp(a.elapsed / submerge)
      p.y = mix(a.plungeY, waveAt(p.x, p.z, t) - 0.977, smooth(0, 1, u)) - a.lift * submerge * u * (1 - u) ** 2
      a.pitch = mix(-Math.atan2(a.lift, a.speed), 0.031, smooth(0, 0.92, u))
      a.arch = 0.35 * (1 - u)
      a.kick = 0.15 + 0.85 * u
      if (u >= 1) {
        a.dive = 'swim'
        a.inWater = 0
        a.wait = 2.06 + 1.34 * Math.sin(1.1 + a.index * 2.47 + a.jump * 4.2) ** 2
      }
    }
  }

  private protect(a: Member, ship: Vessel) {
    const p = a.spot,
      s = Math.sin(ship.yaw),
      c = Math.cos(ship.yaw)
    const dx = p.x - ship.x,
      dz = p.z - ship.z
    const u = dx * c + dz * s,
      v = dx * s - dz * c
    const stern = clamp(v, -1.83, 1.83)
    const d = Math.hypot(u, v - stern)
    const clearance = 1.154 + 1.302 * a.body.size
    if (d >= clearance) return
    // 突然转舵时先沿船壳的切线避让，保持跃出弧线的重力分量不变。
    const side = d < 0.02 ? a.side : u / d
    const ahead = d < 0.02 ? 0 : (v - stern) / d
    p.x += (side * c + ahead * s) * (clearance - d)
    p.z += (side * s - ahead * c) * (clearance - d)
    if (a.dive === 'swim') a.leaving = true
  }

  private separate(ship: Vessel, dt: number) {
    for (let i = 0; i < this.members.length; i++) {
      const a = this.members[i]
      if (!a.present) continue
      for (let j = 0; j < i; j++) {
        const b = this.members[j]
        if (!b.present || Math.abs(a.spot.y - b.spot.y) > 0.73) continue
        const first = a.dive === 'swim' ? a : b
        const second = first === a ? b : a
        const x = first.spot.x - second.spot.x,
          z = first.spot.z - second.spot.z,
          d = Math.hypot(x, z)
        if (d > 2.57 || d < 0.0001) continue
        const ux = x / d,
          uz = z / d
        const wanted = mutualRoom(first, ux, uz) + mutualRoom(second, ux, uz) + 0.08
        if (d >= wanted) continue
        const change = wanted - d
        const share = second.dive === 'swim' ? 0.53 : 1
        first.spot.x += ux * change * share
        first.spot.z += uz * change * share
        second.spot.x -= ux * change * (1 - share)
        second.spot.z -= uz * change * (1 - share)
        this.protect(first, ship)
        this.protect(second, ship)
      }
    }
    for (const a of this.members)
      if (a.present) {
        const p = a.spot,
          old = a.previous
        const x = p.x - old.x,
          z = p.z - old.z
        const span = Math.hypot(x, z),
          limit = 14.32 * dt
        if (span > limit) {
          p.x = old.x + (x * limit) / span
          p.z = old.z + (z * limit) / span
          this.protect(a, ship)
        }
        if (depthFor(a, p.x, p.z, a.yaw)) continue
        // 协同避让可能把尾叶推向浅滩。退回上个安全点附近，顺着海岸寻找有水的切线。
        a.leaving = true
        const shift = Math.min(span, limit)
        let matched = false
        for (let j = 1; j <= 20; ++j) {
          const heading = a.previousYaw + Math.ceil(j * 0.5) * 0.298 * (j % 2 ? 1 : -1)
          const u = old.x + shift * Math.sin(heading),
            v = old.z - shift * Math.cos(heading)
          const yaw = angle(a.previousYaw + clamp(angle(heading - a.previousYaw), -4.32 * dt, 4.32 * dt))
          if (hullGap(u, v, ship) < 2.57 || !depthFor(a, u, v, yaw)) continue
          p.x = u
          p.z = v
          a.yaw = yaw
          matched = true
          break
        }
        if (!matched) {
          p.x = old.x
          p.z = old.z
          a.yaw = a.previousYaw
          if (p.y < -0.346 || hullGap(p.x, p.z, ship) < 1.86) a.present = a.body.mesh.visible = false
        }
      }
  }

  step(t: number, dt: number, ship: Vessel) {
    if (!this.active) {
      if (this.alone) return
      this.rest = Math.max(0, this.rest - dt)
      this.distance += Math.max(0, ship.speed) * dt
      if (!this.rest && this.distance > 1.24 && ship.speed > 1.67 && crossing(ship.x, ship.z, 1.23))
        this.spawn(ship, t)
      return
    }
    this.seconds += dt
    this.breathPause = Math.max(0, this.breathPause - dt)
    this.still = ship.speed < 1.34 ? this.still + dt : 0
    let any = false
    const retreat = this.alone || this.still > 1.42 || this.seconds > 13.7 || !crossing(ship.x, ship.z, 0.84)
    if (this.missing && this.seconds > 0.91 && !retreat) {
      const preferred = this.narrow ? -1 : this.count % 2 === 1 ? 1 : -1
      for (const a of this.members) if (!a.present) this.join(a, ship, t, preferred, true)
      this.missing = false
    }
    for (const a of this.members) {
      if (!a.present) continue
      any = true
      a.previous.copy(a.spot)
      a.previousYaw = a.yaw
      a.age += dt
      a.beat += dt * TAU * (1.07 + 0.123 * a.speed)
      if (retreat || Math.hypot(a.spot.x - ship.x, a.spot.z - ship.z) > 18.62) a.leaving = true
      if (a.dive === 'swim') this.swim(a, ship, t, dt)
      else this.leap(a, t, dt)
      if (a.present) this.protect(a, ship)
    }
    this.separate(ship, dt)
    if (!any) {
      this.active = false
      this.rest = 5.1 + 2.31 * Math.sin(this.count * 2.81) ** 2
      this.distance = 0
    }
  }

  draw(t: number, dt: number, night: number) {
    for (const a of this.members) {
      const body = a.body
      if (!a.present) {
        body.mesh.visible = false
        continue
      }
      const p = a.spot,
        y = waveAt(p.x, p.z, t)
      const deep = y - p.y
      const visibility = smooth(1.51, 0.34, deep)
      body.mesh.visible = deep < 0.91
      body.update(p, a.yaw, a.pitch, a.bank, a.beat, a.kick, a.arch, a.curve, night)
      this.spray.shadow(body, visibility * (0.39 + 0.61 * smooth(-0.11, 0.47, deep)))
      a.trail = Math.max(0, a.trail - dt)
      a.blow = Math.max(0, a.blow - dt)
      if (dt <= 0) continue
      if (a.trail <= 0 && deep < 0.93 && deep > -0.21) {
        this.spray.trail(p.x, p.z, a.yaw, body.size, visibility * (0.74 + 0.26 * night), false, a.index)
        a.trail = 0.046
      }
      const breath = body.breathing
      if (a.blow <= 0 && breath.y > y + 0.065 && deep > -0.88) {
        this.spray.breathe(breath, false, 13)
        a.blow = 1.91
      }
    }
  }
}
