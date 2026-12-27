import * as T from 'three'
import { angle, clamp, damp, mix, rng, smooth, TAU, type XZ } from '../../engine/math'
import { height } from '../../world/terrain'
import { type Habitat, Specimens, part, pose } from './shared'
import {
  crabBody,
  crabClaws,
  crabLeg,
  ploverBody,
  ploverHead,
  ploverLeg,
  ploverFoot,
  ploverWing,
} from './shore-model'

/** 取与海面材质相同的三道长浪。鸟会先退一步，浪去时跑去翻找贝肉。 */
function runup(x: number, z: number, t: number) {
  return (
    0.041 * Math.sin(0.72 * x + 0.19 * z + t * 1.35) +
    0.021 * Math.sin(-0.45 * x + 1.9 * z - t * 1.65) +
    0.054 * Math.sin(0.16 * x + 0.42 * z + t * 0.72) +
    0.012
  )
}

type Shore = 'west' | 'south' | 'east'
class Beach {
  readonly samples: Float32Array
  readonly inland: number
  readonly center = new T.Vector3()
  readonly face: number
  constructor(
    readonly coast: Shore,
    readonly start: number,
    readonly end: number,
    sea: number,
    land: number
  ) {
    this.inland = Math.sign(land - sea)
    this.face = coast === 'south' ? 0 : this.inland * Math.PI * 0.5
    this.samples = new Float32Array(Math.ceil((end - start) * 8) + 1)
    // 一次性沿滩采样，查找水位略高于平均海面的干湿分界。
    for (let i = 0; i < this.samples.length; i++) {
      const u = start + i / 8
      let a = sea,
        b = land
      for (let j = 0; j < 12; j++) {
        const v = (a + b) * 0.5
        if ((coast === 'south' ? height(u, v) : height(v, u)) > 0.032) b = v
        else a = v
      }
      this.samples[i] = (a + b) * 0.5
    }
    this.point(this.center, (start + end) * 0.5, 0)
  }

  point(out: T.Vector3, u: number, inward: number) {
    const idx = clamp(8 * (u - this.start), 0, this.samples.length - 1)
    const i = Math.min(Math.floor(idx), this.samples.length - 2)
    const v = mix(this.samples[i], this.samples[i + 1], idx - i) + inward * this.inland
    if (this.coast === 'south') out.set(u, height(u, v), v)
    else out.set(v, height(v, u), u)
    return out
  }
  along(p: T.Vector3) {
    return this.coast === 'south' ? p.x : p.z
  }
}

interface Plover {
  position: T.Vector3
  phase: number
  size: number
  lane: number
  origin: number
  territory: number
  u: number
  v: number
  wait: number
  target: number
  hop: number
  heading: number
  pace: number
  beat: number
  bank: number
  pitch: number
  flight: number
  drift: number
  delay: number
  cooldown: number
  from: T.Vector3
  to: T.Vector3
  landing: number
  direction: number
  span: number
  rnd: ReturnType<typeof rng>
}

interface Patrol {
  position: T.Vector3
  home: number
  u: number
  v: number
  heading: number
  gait: number
  cadence: number
  goal: number
  pause: number
  hide: number
  flight: number
  depth: number
  size: number
  phase: number
  rnd: ReturnType<typeof rng>
}

interface Flock {
  beach: Beach
  birds: Plover[]
  crabs: Patrol[]
  regroup: number
  direction: number
  span: number
}
const horizontal = (a: T.Vector3, b: T.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
const candidate = new T.Vector3(),
  before = new T.Vector3(),
  center = new T.Vector3(),
  bodyMx = new T.Matrix4()
const hip = new T.Vector3(),
  heel = new T.Vector3(),
  knee = new T.Vector3(),
  toe = new T.Vector3()
const right = new T.Vector3(),
  legAxis = new T.Vector3(),
  bend = new T.Vector3(),
  down = new T.Vector3(0, -1, 0)
const boneScale = new T.Vector3(),
  rotation = new T.Quaternion(),
  jointMx = new T.Matrix4()

/** 每一片滩各有一个小群，不随相机生成。受惊后飞向海面，在玩家身侧寻找安全落脚点。 */
export class ShoreLife {
  private readonly flocks: Flock[] = []
  private readonly body: Specimens
  private readonly heads: Specimens
  private readonly legs: Specimens
  private readonly feet: Specimens
  private readonly wings: Specimens
  private readonly shells: Specimens
  private readonly pincers: Specimens
  private readonly toes: Specimens
  private readonly pools: Specimens[]

  constructor(private env: Habitat) {
    const low = env.low
    this.body = new Specimens(env, '金眶鸻 · 背羽', ploverBody(low), 8, true)
    this.heads = new Specimens(env, '金眶鸻 · 觅食', ploverHead(low), 8, !low)
    this.legs = new Specimens(env, '金眶鸻 · 腿骨', ploverLeg(low), 32)
    this.feet = new Specimens(env, '金眶鸻 · 趾爪', ploverFoot(low), 16)
    this.wings = new Specimens(env, '金眶鸻 · 飞羽', ploverWing(low), 16, !low)
    this.shells = new Specimens(env, '潮蟹 · 甲壳', crabBody(low), 10, !low)
    this.pincers = new Specimens(env, '潮蟹 · 双钳', crabClaws(low), 10)
    this.toes = new Specimens(env, '潮蟹 · 步足', crabLeg(low), 80)
    this.pools = [this.body, this.heads, this.legs, this.feet, this.wings, this.shells, this.pincers, this.toes]
    this.populate(
      new Beach('west', 6.9, 16.9, -15, -3),
      [7.93, 9.12, 10.48, 11.86],
      [
        [7.23, 1.63],
        [12.52, 1.81],
        [15.42, 0.97],
      ]
    )
    this.populate(
      new Beach('east', 12.46, 21.6, 95, 78),
      [14.24, 15.87, 17.42],
      [
        [13.36, 1.19],
        [20.26, 0.79],
      ]
    )
    this.populate(
      new Beach('south', -2.59, 0.66, 36, 19),
      [],
      [
        [-1.95, 1.51],
        [-0.18, 0.97],
      ]
    )
    this.populate(new Beach('south', 9.77, 12.58, 42, 30), [], [[11.01, 1.71]])
  }

  private populate(beach: Beach, birds: number[], crabs: XZ[]) {
    const flock: Flock = { beach, birds: [], crabs: [], regroup: 0, direction: 1, span: 4.51 }
    birds.forEach((u, i) => {
      if (this.env.low && i % 2) return
      const rnd = rng(50863 + Math.floor(u * 91001))
      const v = 0.39 + 0.51 * rnd()
      flock.birds.push({
        position: beach.point(new T.Vector3(), u, v),
        u,
        v,
        lane: i,
        origin: u,
        territory: u,
        phase: rnd() * TAU,
        size: 0.91 + 0.21 * rnd(),
        wait: rnd() * 2.13,
        target: u,
        hop: rnd(),
        heading: beach.face + Math.PI + (rnd() - 0.5) * 2.3,
        pace: 0,
        beat: rnd() * TAU,
        bank: 0,
        pitch: 0,
        flight: -1,
        drift: 0,
        delay: -1,
        cooldown: 0,
        from: new T.Vector3(),
        to: new T.Vector3(),
        landing: u,
        direction: 1,
        span: 3.74 + rnd(),
        rnd,
      })
    })
    crabs.forEach(([u, v], i) => {
      if (this.env.low && i % 2) return
      const rnd = rng(67119 + Math.floor(u * 81771))
      flock.crabs.push({
        position: beach.point(new T.Vector3(), u, v),
        u,
        v,
        home: u,
        heading: beach.face,
        gait: 0,
        cadence: 0,
        goal: u,
        pause: rnd() * 2.4,
        hide: 0,
        flight: 0,
        depth: 0,
        size: 0.91 + 0.27 * rnd(),
        phase: TAU * rnd(),
        rnd,
      })
    })
    this.flocks.push(flock)
  }

  private chooseLanding(flock: Flock, b: Plover) {
    const { beach } = flock
    const focus = this.env.focus
    let best = -Infinity
    for (let i = 0; i < 67; i++) {
      const u = i === 0 ? b.origin : mix(beach.start + 0.22, beach.end - 0.23, (i - 1 + b.rnd()) / 66)
      beach.point(candidate, u, 0.57)
      if (this.env.solid(candidate.x, candidate.z, 0.32, 0.076)) continue
      const safe = horizontal(focus, candidate)
      let separation = 2
      for (const other of flock.birds) {
        if (other === b) continue
        separation = Math.min(separation, Math.abs((other.flight >= 0 ? other.landing : other.u) - u))
      }
      if (separation < 0.729) continue
      const score =
        Math.min(safe, 3.98) * 2.4 +
        Math.min(separation, 1.12) * 0.88 -
        Math.abs(b.origin - u) * 0.29 +
        0.17 * b.rnd()
      if (score > best) {
        best = score
        b.landing = u
        b.to.copy(candidate)
      }
    }
    if (!Number.isFinite(best)) {
      b.landing = b.u
      b.to.copy(b.position)
    }
  }

  private launch(flock: Flock, b: Plover) {
    b.delay = -1
    b.flight = 0
    b.drift = 0
    b.from.copy(b.position)
    b.direction = flock.direction
    b.span = flock.span + 0.104 * b.rnd()
    this.chooseLanding(flock, b)
  }

  private fly(flock: Flock, b: Plover, dt: number) {
    b.flight = Math.min(1, b.flight + dt / b.span)
    if (b.flight > 0.43 && b.flight < 0.64 && horizontal(b.to, this.env.focus) < 2.64) {
      // 在海上拐弯时确认落点。玩家临时走进预定路线就改在旁边降落。
      const a = smooth(0, 1, b.flight)
      const ox = b.to.x,
        oy = b.to.y,
        oz = b.to.z
      this.chooseLanding(flock, b)
      const ratio = a / (1 - a)
      b.from.x += (ox - b.to.x) * ratio
      b.from.y += (oy - b.to.y) * ratio
      b.from.z += (oz - b.to.z) * ratio
    }
    const p = b.position
    const t = b.flight
    if (
      t > 0.72 &&
      (horizontal(b.to, this.env.focus) < 1.86 ||
        flock.birds.some((a) => a !== b && a.flight < 0 && horizontal(a.position, b.to) < 0.51))
    ) {
      // 有人冲向落点时不勉强降落，顺着上一段弧线复飞。
      this.launch(flock, b)
      return
    }
    const wave = Math.sin(t * Math.PI)
    const side = (2.51 + 0.19 * Math.cos(b.phase)) * wave ** 0.71 * Math.sin(t * TAU) * b.direction
    // 收足后再加速飞向海面，离滩时先越过身旁的低矮礁石。
    const sea = -(6.37 + 0.65 * Math.sin(b.phase)) * wave ** 1.66 * flock.beach.inland
    p.lerpVectors(b.from, b.to, smooth(0, 1, t))
    p.y +=
      wave ** 0.84 * (1.94 + 0.37 * b.lane + 0.14 * Math.cos(b.phase) + 0.27 * Math.sin(t * TAU * 1.57 + b.phase))
    if (flock.beach.coast === 'south') {
      p.x += side
      p.z += sea
    } else {
      p.x += sea
      p.z += side
    }
    // 人有时从水里反向走近。即使最近的空路在玩家上方，也要限制爬升速度。
    const f = this.env.focus
    const safeHeight = (Math.max(f.y, 0) + 1.85 + 0.22 * b.lane) * smooth(1.64, 0.52, horizontal(p, f))
    const climb = Math.min(before.y + dt * 7.9, safeHeight)
    p.y = Math.max(p.y, climb, before.y - dt * 6.32)
    // 两只鸟的回程弧线相交时提早错开高度，靠近落点后让回原来的滑翔高度。
    const limit = (b.from.y > 0.42 ? 1 : smooth(0, 0.098, t)) * smooth(1, 0.904, t)
    let change = damp(b.drift, 0, 4.2, dt) * limit
    for (const a of flock.birds) {
      if (a === b || a.flight < 0) continue
      const d = horizontal(p, a.position)
      if (d > 0.89) continue
      const y = p.y + change - a.position.y
      const pass = 0.51 * smooth(0.89, 0.22, d) - Math.abs(y)
      if (pass > 0) change += (y >= 0 || p.y + change < 0.43 ? 1 : -1) * Math.min(4.62 * dt, pass) * limit
    }
    b.drift = clamp(change, -0.65, 0.85)
    p.y = Math.max(0.086 * limit, climb, p.y + b.drift)
    if (t < 1 && p.y < 1.86 && this.env.collision) {
      let step = 0
      while (step++ < 32 && this.env.collision.inside(p.x, p.y + 0.091, p.z, 0.131)) p.y += 0.028
    }
    if (t >= 1) {
      b.flight = -1
      b.cooldown = 3.38
      b.u = b.territory = b.target = b.landing
      b.v = 0.57
      b.wait = 0.68 + b.rnd() * 0.41
      b.hop = 0
    }
  }

  private forage(flock: Flock, b: Plover, t: number, dt: number) {
    const beach = flock.beach,
      p = b.position
    const wave = runup(p.x, p.z, t + 0.21 + b.phase * 0.026)
    const newV = clamp(0.17 + wave * 6.37 + 0.13 * Math.cos(b.phase + t * 1.31), 0.125, 1.26)
    b.wait -= dt
    if (b.wait <= 0) {
      const idle = horizontal(p, this.env.focus) > 4.47
      if (idle) b.territory = mix(b.territory, b.origin, 0.73)
      const goal = clamp(b.territory + 1.12 * (b.rnd() - 0.5), beach.start + 0.12, beach.end - 0.12)
      beach.point(candidate, goal, b.v)
      if (horizontal(this.env.focus, candidate) > 2.53) b.target = goal
      b.wait = 1.53 + 1.46 * b.rnd()
    }
    const next = b.u + clamp(b.target - b.u, -dt * 1.13, dt * 1.13)
    const v = damp(b.v, newV, newV > b.v ? 5.4 : 2.9, dt)
    beach.point(candidate, next, v)
    let free = !this.env.solid(candidate.x, candidate.z, 0.315, 0.081)
    for (const a of flock.birds) {
      if (a !== b && a.flight < 0 && horizontal(candidate, a.position) < 0.414) free = false
      if (a !== b && a.flight > 0.57 && horizontal(candidate, a.to) < 0.714) free = false
    }
    if (free) {
      p.copy(candidate)
      b.u = next
      b.v = v
    } else {
      b.target = b.u
      b.wait = Math.min(b.wait, 0.5)
    }
  }

  private segment(a: T.Vector3, b: T.Vector3, size: number) {
    legAxis.subVectors(b, a)
    boneScale.set(0.01 * size, legAxis.length() / 4, 0.01 * size)
    rotation.setFromUnitVectors(down, legAxis.normalize())
    this.legs.push(jointMx.compose(a, rotation, boneScale))
  }

  /** 两条腿分别采样沙面，脚趾贴坡，踝关节沿胫骨反向弯折。惊飞后逐步收足。 */
  private step(b: Plover, body: T.Matrix4, f: number, size: number, side: number) {
    const p = b.position,
      c = Math.cos(b.heading),
      s = Math.sin(b.heading)
    const stride = side * Math.sin(b.beat) * smooth(0.04, 0.31, b.pace)
    const rise = Math.max(0, side * Math.cos(b.beat)) * smooth(0.04, 0.41, b.pace)
    const x = side * 1.62 * size * 0.01,
      z = (-0.93 - 2.78 * stride) * size * 0.01
    hip.set(side * 1.62, -2.36, -0.42).applyMatrix4(body)
    heel.set(p.x + x * c - z * s, 0, p.z + x * s + z * c)
    heel.y = height(heel.x, heel.z) + (0.256 + 1.57 * rise) * size * 0.01
    toe.set(side * 1.62, -1.91, 7.26).applyMatrix4(body)
    heel.lerp(toe, f)
    right.set(c, 0, s)
    legAxis.subVectors(heel, hip)
    bend.crossVectors(legAxis, right).normalize()
    const amount = Math.sqrt(Math.max(0.000044, (0.0421 * size) ** 2 - legAxis.lengthSq() * 0.25))
    knee.lerpVectors(hip, heel, 0.5).addScaledVector(bend, amount)
    this.segment(hip, knee, size)
    this.segment(knee, heel, size)
    let pitch = 0,
      roll = 0
    if (f < 1) {
      const px = heel.x,
        pz = heel.z
      pitch = Math.atan((height(px + s * 0.018, pz - c * 0.018) - height(px - s * 0.018, pz + c * 0.018)) / 0.036)
      roll = Math.atan((height(px + c * 0.018, pz + s * 0.018) - height(px - c * 0.018, pz - s * 0.018)) / 0.036)
      if (f < 0.02 && rise < 0.61 && p.distanceToSquared(this.env.focus) < 74)
        this.env.shade(px + s * 0.009, pz - c * 0.009, 0.019 * size, 0.028 * size, b.heading, 0.0017)
    }
    this.feet.push(pose(jointMx, heel, b.heading, mix(pitch + rise * 0.13, -1.87, f), roll * (1 - f), size))
  }

  private bird(flock: Flock, b: Plover, t: number, dt: number, day: number) {
    const p = b.position
    before.copy(p)
    b.cooldown = Math.max(0, b.cooldown - dt)
    if (b.delay >= 0) {
      b.delay -= dt
      if (b.delay <= 0) this.launch(flock, b)
    }
    if (b.flight >= 0) this.fly(flock, b, dt)
    else this.forage(flock, b, t, dt)
    const airborne = b.flight >= 0
    const f = airborne ? (b.from.y > 0.42 ? 1 : smooth(0, 0.071, b.flight)) * smooth(1, 0.928, b.flight) : 0
    const travel = horizontal(before, p),
      speed = travel / Math.max(dt, 0.00001)
    if (travel > 1e-6 && speed > 0.118) {
      const yaw = Math.atan2(p.x - before.x, before.z - p.z)
      const diff = angle(yaw - b.heading)
      const accel = airborne ? 16.8 : 10.1
      b.heading += clamp(diff, -accel * dt, accel * dt)
      b.bank = damp(b.bank, f * clamp(-diff * 2.7, -0.85, 0.85), 7, dt)
      b.pitch = damp(b.pitch, f * clamp(Math.atan2(p.y - before.y, travel), -0.36, 0.52), 13.1, dt)
    } else {
      b.bank = damp(b.bank, 0, 9, dt)
      b.pitch = damp(b.pitch, 0, 9, dt)
    }
    b.pace = damp(b.pace, smooth(0.05, 0.96, speed) * (1 - f), 11.41, dt)
    b.beat += ((1 - f) * TAU * travel) / 0.16
    const attention = smooth(3.9, 1.85, horizontal(this.env.focus, p))
    const grain = (t * 0.84 + b.phase) % 2.11
    const peck =
      (smooth(0.04, 0.31, grain) * smooth(0.66, 0.41, grain) +
        0.91 * smooth(0.66, 0.81, grain) * smooth(1, 0.86, grain)) *
      (1 - f) *
      (1 - b.pace) *
      (1 - attention)
    if (!this.env.visible(p, this.env.low ? 15.7 : 23, 0.48)) return
    const size =
      b.size * day * smooth(this.env.low ? 15.7 : 23, this.env.low ? 12.4 : 18.74, p.distanceTo(this.env.focus))
    if (size < 0.041) return
    const bob = 0.36 * Math.abs(Math.sin(b.beat)) * b.pace + 0.16 * Math.sin(t * 3.5 + b.phase)
    center.copy(p)
    center.y += (9.8 + bob - 0.44 * peck) * size * 0.01
    const body = pose(bodyMx, center, b.heading, b.pitch - 0.38 * peck, b.bank, size)
    this.body.push(body)
    const headTurn = 0.31 * Math.sin(t * 2.37 + b.phase) * smooth(0.05, 0.6, grain) * (1 - peck)
    const watch = clamp(angle(Math.atan2(this.env.focus.x - p.x, p.z - this.env.focus.z) - b.heading), -1.11, 1.11)
    this.heads.push(
      part(
        body,
        0,
        1.03 + 0.16 * bob,
        -4.65,
        -1.27 * peck + 0.26 * attention - 0.51 * b.pitch,
        (1 - f) * mix(headTurn, -watch, attention),
        0.081 * Math.sin(t * 2.48 + b.phase)
      )
    )
    const glide = airborne ? smooth(0.14, 0.37, b.flight) * smooth(0.72, 0.57, b.flight) : 0
    const flap = (1 - 0.91 * glide) * 0.91 * Math.sin(43.2 * t + b.phase) + 0.17
    for (let side = -1; side <= 1; side += 2) {
      this.step(b, body, f, size, side)
      if (f > 0.006) {
        const feather = -0.071 - 0.89 * (1 - f) ** 2 + 0.07 * Math.sin(t * 43.2 + b.phase - 0.34) * (1 - glide)
        const joint = part(body, side * 3.32, 1.92, -1.32, 0, feather * side, side === 1 ? flap : Math.PI - flap)
        center.set(f ** 0.59, 1, f ** 0.42)
        this.wings.push(joint.scale(center))
      }
    }
    if (f < 0.53) this.env.shade(p.x, p.z, 0.109 * size * (1 - 1.84 * f), 0.16 * size * (1 - 1.84 * f), b.heading)
  }

  private crab(beach: Beach, b: Patrol, t: number, dt: number) {
    const p = b.position,
      d = horizontal(p, this.env.focus)
    if (d > 15.81) return
    const threat = d < 1.53 + this.env.speed * 0.14
    if (threat && b.hide <= 0 && b.flight <= 0 && b.depth < 0.14) {
      const dir = b.u >= beach.along(this.env.focus) ? 1 : -1
      b.goal = clamp(b.u + 1.61 * dir, beach.start, beach.end)
      b.flight = 0.79 + 0.51 * b.rnd()
    }
    if (b.flight > 0) {
      b.flight -= dt
      if (b.flight <= 0 || Math.abs(b.goal - b.u) < 0.045 || d < 0.48) {
        b.hide = 2.71 + b.rnd() * 1.5
        b.flight = 0
        b.pause = 1.45
        b.goal = b.u
      }
    }
    if (b.hide > 0 && (d > 1.92 || b.hide > 1.21)) b.hide = Math.max(0, b.hide - dt)
    b.depth = damp(b.depth, b.hide > 0 ? 1 : 0, b.hide > 0 ? 12 : 5.11, dt)
    if (b.hide <= 0 && b.depth < 0.1 && b.flight <= 0) {
      b.pause -= dt
      if (b.pause < 0) {
        b.goal = clamp(b.home + (b.rnd() - 0.5) * 1.59, beach.start + 0.06, beach.end - 0.06)
        b.pause = 1.48 + b.rnd() * 3.46
      }
    }
    const maxSpeed = b.flight > 0 ? 1.91 : 0.37
    const step = clamp(b.goal - b.u, -dt * maxSpeed, dt * maxSpeed) * (1 - b.depth)
    beach.point(candidate, b.u + step, b.v)
    if (!this.env.solid(candidate.x, candidate.z, 0.139, 0.061)) {
      p.copy(candidate)
      b.u += step
    } else b.goal = b.u
    const motion = step / Math.max(dt, 0.0001)
    b.gait = damp(b.gait, Math.min(1, Math.abs(motion) * 3.61), 17.87, dt)
    b.cadence += clamp((step * TAU) / 0.243, -1.9, 1.9)
    b.heading = damp(b.heading, beach.face + 0.19 * Math.sin(t * 1.36 + b.phase), 8.43, dt)
    if (b.depth > 0.991 || !this.env.visible(p, this.env.low ? 9.5 : 14.5, 0.24)) return
    const size = b.size * smooth(this.env.low ? 9.5 : 14.5, this.env.low ? 7.2 : 11, d)
    if (size < 0.066) return
    center.copy(p)
    center.y +=
      (3.21 + 0.21 * b.gait * Math.abs(Math.sin(b.cadence)) - 0.14 * Math.sin(b.phase + t * 2.49) - 10.85 * b.depth) *
      0.01 *
      size
    const c = Math.cos(b.heading),
      s = Math.sin(b.heading)
    const pitch = Math.atan((height(p.x + s * 0.11, p.z - c * 0.11) - height(p.x - s * 0.11, p.z + c * 0.11)) / 0.22)
    const roll = Math.atan((height(p.x + c * 0.11, p.z + s * 0.11) - height(p.x - c * 0.11, p.z - s * 0.11)) / 0.22)
    const body = pose(bodyMx, center, b.heading, pitch, roll + 0.051 * Math.sin(b.cadence) * b.gait, size)
    this.shells.push(body)
    const warn = smooth(2.44, 1.29, d)
    this.pincers.push(
      part(
        body,
        0,
        0.03,
        -1.43,
        0.17 * Math.sin(t * 3.78 + b.phase) + warn * 0.52 - 0.085,
        0,
        0.18 * Math.sin(t * 2.1 + b.phase)
      )
    )
    for (let k = -1; k <= 1; k += 2)
      for (let i = 0; i < 4; i++) {
        const phase = b.cadence + (i % 2) * Math.PI + k * 1.42
        const yaw = (k < 0 ? Math.PI : 0) + k * ((1.5 - i) * 0.37 + b.gait * 0.14 * Math.cos(phase))
        const leg = part(body, k * 3.34, -0.42, -0.97 + i * 0.96, 0, yaw, 0)
        toe.set(6.3, -2.86, 0.16).applyMatrix4(leg)
        const aim = height(toe.x, toe.z) + size * (b.gait * 0.0121 * Math.max(0, Math.sin(phase)) - 0.00032)
        const tip = clamp((aim - toe.y) / (0.063 * size), -0.36, 0.36) * (1 - smooth(0.01, 0.132, b.depth))
        this.toes.push(leg.multiply(jointMx.makeRotationZ(tip)))
        if (!this.env.low && b.depth < 0.11 && b.gait * Math.sin(phase) < 0.23 && d < 5.2)
          this.env.shade(toe.x, toe.z, 0.012 * size, 0.009 * size, b.heading, 0.0017)
      }
    this.env.shade(p.x, p.z, 0.097 * size, 0.071 * size, b.heading)
  }

  update(time: number, dt: number, night: number) {
    for (const p of this.pools) p.clear()
    const f = this.env.focus,
      day = smooth(0.82, 0.43, night)
    for (const flock of this.flocks) {
      if (flock.beach.center.distanceToSquared(f) > 31 * 31) continue
      if (day > 0.04) {
        flock.regroup = Math.max(0, flock.regroup - dt)
        if (flock.regroup <= 0) {
          for (const b of flock.birds) {
            if (
              b.flight >= 0 ||
              b.delay >= 0 ||
              b.cooldown > 0 ||
              horizontal(b.position, f) > 2.77 + 0.084 * this.env.speed
            )
              continue
            flock.direction = b.u > flock.beach.along(f) ? 1 : -1
            flock.span = 4.13 + 0.73 * b.rnd()
            for (const a of flock.birds)
              if (a.flight < 0 && a.cooldown <= 0) a.delay = a === b ? 0 : 0.037 + 0.137 * a.rnd()
            flock.regroup = 7.15
            break
          }
        }
        for (const b of flock.birds) {
          if (b.flight < 0 && horizontal(b.position, f) < 1.55 + 0.182 * this.env.speed) b.delay = 0
          this.bird(flock, b, time, dt, day)
        }
      }
      for (const crab of flock.crabs) this.crab(flock.beach, crab, time, dt)
    }
    for (const p of this.pools) p.submit()
  }
}
