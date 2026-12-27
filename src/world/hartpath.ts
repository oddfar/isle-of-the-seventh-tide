import * as T from 'three'
import { createHart, type HartPose } from '../flora/hart'
import { angle, clamp, curve, damp, gap, mix, smooth, toLocal, type XZ } from '../engine/math'
import { knows, type Save } from '../story/model'
import { HOUSE, locations as L } from './atlas'
import { surface } from './terrain'
import type { Island } from './island'

/** 按弧长划分三段林间鹿径。沿途随时能存档，新增路点也不会损坏旧记录。 */
function trail(knots: XZ[]) {
  const nodes = curve(knots, 7),
    sum = [0]
  for (let i = 1; i < nodes.length; i++) sum.push(sum[i - 1] + gap(nodes[i - 1], nodes[i]))
  const length = sum[sum.length - 1]
  function point(progress: number): XZ {
    const distance = clamp(progress) * length
    let j = 1
    while (j < sum.length - 1 && sum[j] < distance) j++
    const a = nodes[j - 1],
      b = nodes[j]
    const u = (distance - sum[j - 1]) / (sum[j] - sum[j - 1])
    return [mix(a[0], b[0], u), mix(a[1], b[1], u)]
  }
  return { length, point }
}
export const deerTrail = [
  trail([L.deerGrove, [12.33, 1.58], [14.2, 2.1], [17.71, 1.05], L.deerPost]),
  trail([L.deerPost, [23.25, 1.05], [27, 2.11], [31, 3.5], L.deerWind]),
  trail([L.deerWind, [36.47, 0.05], [39.38, -1.62], [43, -3.8], L.deerLake]),
]

function heading(a: XZ, b: XZ) {
  return Math.atan2(b[0] - a[0], a[1] - b[1])
}
function room(p: XZ) {
  const [x, z] = toLocal(...p, HOUSE.x, HOUSE.z, HOUSE.yaw)
  return Math.abs(x) < 4.03 && Math.abs(z) < 3.8
}
function nearLand(s: Save) {
  const { stage, sailing, below, flight } = s.run
  return !s.result && !sailing && !below && !flight && stage !== 'rush' && stage !== 'hunted'
}

/** 拾月在支线中等人，结伴时自己绕过障碍。只调整鹿的位置，始终让玩家自由通行。 */
export class HartPath {
  private readonly model: ReturnType<typeof createHart>
  readonly root: T.Group
  private save?: Save
  private feet: { bone: T.Bone; lifted: boolean }[] = []
  private head?: T.Object3D
  private contact = new T.Vector3()
  private pair: [T.Vector3, T.Vector3] = [new T.Vector3(), new T.Vector3()]
  private soundAt = -100
  onHoof?: (pan: number, gain: number) => void
  private pos: XZ = L.deerGrove
  private aim = -1.16
  private facing = this.aim
  private speed = 0
  private path: XZ[] = []
  private elapsed = 0
  private refresh = 0
  private blocked = 0
  private resting = false
  private beside = false
  private returning = false
  private recalled = false
  private wait = 0
  private tail = 0
  private finding = false
  private near = 0
  private bow = 0
  private offsetX = 0
  private offsetZ = 0
  private active = false
  onStage?: { at: XZ; facing: number; mode: HartPose['mode']; speed?: number }
  get ready() {
    return (this.save?.memory.hart?.progress ?? 1) >= 1
  }
  get leading() {
    return !!this.save?.memory.hart && !this.ready
  }
  constructor(
    private w: Island,
    low: boolean
  ) {
    this.model = createHart(low)
    this.root = this.model.root
    this.root.visible = false
    this.head = this.root.getObjectByName('拾月 · 头骨')
    this.root.traverse((b) => {
      if (b instanceof T.Bone && b.name.endsWith('蹄')) this.feet.push({ bone: b, lifted: false })
    })
  }
  sync(s: Save, hide = false) {
    const same = this.save === s && this.active
    this.active = !hide && nearLand(s)
    this.save = s
    const h = s.memory.hart
    const buddy = !!h?.follow && knows(s, 'antler')
    if (!this.active) {
      this.root.visible = false
      this.speed = 0
      return
    }
    if (!same || buddy !== this.beside) {
      this.path = []
      this.refresh = 0
      this.blocked = 0
      this.wait = 0
      this.speed = 0
      this.tail = 0
      this.offsetX = 0
      this.offsetZ = 0
      this.near = 0
      this.resting = false
      this.finding = buddy && !same
      if (buddy && same && gap(this.pos, [this.w.player.pos.x, this.w.player.pos.z]) > 6) this.finding = true
      this.recalled = this.finding && same
      this.returning = !buddy && same && this.beside && !this.finding && gap(this.pos, L.deerLake) > 1.16
      if (this.returning) {
        this.bow = 0.76
        this.path = this.w.trail.nav.path(this.pos, L.deerLake).slice(1)
      }
    }
    this.beside = buddy
    if (!buddy && !this.returning) {
      this.pos = h ? deerTrail[h.leg - 1].point(h.progress) : L.deerGrove
      if (!same) {
        const p = s.run.anchor
        this.facing = this.aim =
          h && h.progress < 1
            ? heading(this.pos, deerTrail[h.leg - 1].point(h.progress + 0.03))
            : heading(this.pos, [p.x, p.z]) + 0.31
      }
    }
  }
  private safe([x, z]: XZ, r = 0.69) {
    const c = this.w.collision,
      y = surface(x, z)
    return y >= c.water(x, z) - 0.06 && !c.inside(x, y + 0.67, z, r) && !c.inside(x, y + 1.24, z, r * 0.72)
  }
  private find(p: XZ, facing: number, moving: boolean): XZ | undefined {
    const theta = moving ? 2.36 : 1.56
    const dist = moving ? 2.42 : 1.96
    for (const a of [-theta, theta, -2.1, 2.16, -1.32, 1.35, Math.PI, -0.72, 0.72]) {
      const q: XZ = [p[0] + Math.sin(facing + a) * dist, p[1] - Math.cos(facing + a) * dist]
      if (this.safe(q) && !room(q) && this.w.trail.nav.straight(p, q)) return q
    }
  }
  private approach(p: XZ, goal: XZ) {
    const nav = this.w.trail.nav,
      yaw = this.w.rig.viewHeading
    const test = new T.Vector3()
    for (const a of [-2.11, 2.1, -2.62, 2.6, -1.64, 1.68, Math.PI]) {
      const target: XZ = [p[0] + Math.sin(yaw + a) * 5.78, p[1] - Math.cos(yaw + a) * 5.78]
      if (!this.safe(target) || room(target) || !nav.straight(target, goal)) continue
      test.set(target[0], surface(...target) + 1, target[1]).project(this.w.camera)
      if (test.z < 1 && test.z > 0 && Math.abs(test.x) < 1.17 && Math.abs(test.y) < 1.17) continue
      return target
    }
    return goal
  }
  private home(dt: number, d: number) {
    const arrived = () => {
      this.returning = false
      this.path = []
      this.pos = L.deerLake
      this.facing = this.aim = -0.92
      this.speed = 0
    }
    if (this.bow > 0) return
    if (d > 35 || gap(this.pos, L.deerLake) < 0.36) {
      arrived()
      return
    }
    while (this.path.length && gap(this.pos, this.path[0]) < 0.18) this.path.shift()
    if (this.blocked > 1.12 || !this.path.length) {
      this.path = this.w.trail.nav.path(this.pos, L.deerLake).slice(1)
      this.blocked = 0
      if (!this.path.length) {
        arrived()
        return
      }
    }
    const to = this.path[0]
    this.aim = heading(this.pos, to)
    const pace = smooth(2.16, 0.45, Math.abs(angle(this.aim - this.facing)))
    this.speed = damp(this.speed, pace * 4.86, 7, dt)
    const k = clamp((this.speed * dt) / Math.max(0.0001, gap(this.pos, to)))
    const q: XZ = [mix(this.pos[0], to[0], k), mix(this.pos[1], to[1], k)]
    const y = surface(...q)
    const solids = this.w.collision
    if (this.safe(q, 0.302) && !room(q)) {
      this.pos = q
      this.blocked = 0
    } else if (!room(q) && y > solids.water(...q) - 0.15 && !solids.inside(q[0], y + 0.74, q[1], 0.288, true)) {
      this.pos = q
    } else {
      this.speed = 0
      this.blocked += dt
      if (this.blocked > 0.89 && d > 13) arrived()
    }
  }
  private accompany(dt: number, p: XZ, d: number) {
    const player = this.w.player
    const v = player.speed
    this.refresh -= dt
    if (room(p) || (player.wet && player.pos.y < this.w.collision.water(...p) - 0.22)) {
      this.speed = 0
      this.resting = true
      this.path = []
      this.refresh = 0
      return
    }
    if (this.resting) {
      this.resting = false
      this.finding = d > 8
    }
    if (
      this.refresh <= 0 &&
      (d > 3.64 || this.finding || d < 1.12 || this.blocked > 1.3 || (v > 0.5 && d > 2.66) || this.path.length > 0)
    ) {
      this.refresh = 0.46
      const goal = this.find(p, player.facing, v > 0.5)
      const nav = this.w.trail.nav
      if (!goal) {
        this.path = []
        this.speed = 0
        return
      }
      if (this.finding || d > 23 || this.blocked > 3.4) {
        this.finding = false
        this.pos = this.recalled ? this.approach(p, goal) : goal
        this.recalled = false
        this.facing = this.aim = heading(this.pos, p)
        this.refresh = 0
        this.offsetX = 0
        this.offsetZ = 0
        this.speed = 0
        this.blocked = 0
        this.path = []
        this.tail = 0
        return
      }
      this.path = nav.straight(this.pos, goal) ? [goal] : nav.path(this.pos, goal).slice(1)
      if (!this.path.length) this.blocked += 0.47
    }
    if (this.finding) return
    while (this.path.length && gap(this.pos, this.path[0]) < 0.18) this.path.shift()
    const to = this.path[0]
    if (!to || (v < 0.35 && d >= 1.55 && d < 2.82)) {
      this.speed = 0
      this.path = []
      this.aim = heading(this.pos, p) + 0.47
      return
    }
    const distance = gap(this.pos, to)
    const pace = clamp((d - 2.1) * 1.46 + v * 0.93, 1.61, 7.39)
    this.speed = damp(this.speed, Math.min(pace, distance * 6 + 0.33), 8, dt)
    this.aim = heading(this.pos, to)
    const k = clamp((this.speed * dt) / distance)
    const q: XZ = [mix(this.pos[0], to[0], k), mix(this.pos[1], to[1], k)]
    if (!this.safe(q, 0.328) || room(q)) {
      this.blocked += dt
      this.speed = 0
      return
    }
    this.pos = q
    this.blocked = 0
  }
  private guide(dt: number, p: XZ, d: number) {
    const h = this.save!.memory.hart
    if (!h || h.progress >= 1) {
      this.speed = 0
      if (d < 6.57 && d > 0.63) this.aim = heading(this.pos, p) + 0.38
      return
    }
    const way = deerTrail[h.leg - 1]
    const left = way.length * (1 - h.progress)
    const ahead = gap(p, way.point(1)) < left
    const lag = ahead ? 1 : smooth(8.04, 4.52, d)
    const pace = ahead ? 5.39 : 3.37 + 1.74 * smooth(3.21, 0.83, d)
    const motion = Math.min(pace * lag, 1.27 + 4 * left)
    this.speed = damp(this.speed, motion, motion === 0 ? 10 : 5.7, dt)
    if (this.speed < 0.045 && motion < 0.045) {
      this.speed = 0
      this.aim = heading(this.pos, p) + 0.37
      return
    }
    const then = this.pos
    h.progress = clamp(h.progress + (dt * this.speed) / way.length)
    this.pos = way.point(h.progress)
    this.aim = heading(then, way.point(h.progress + 0.023))
    if (h.progress === 1) {
      this.speed = 0
      this.bow = 0.96
    }
  }
  /** 站定或跑到她前面时让开半步，近身时优先留出头和鹿角的空间。 */
  private yieldPath(p: XZ, d: number, dt: number) {
    let x = 0,
      z = 0
    if (d < 1.46) {
      const theta = d < 0.02 ? this.facing + 1.57 : heading(p, this.pos)
      const clearance = 1.13 + 0.28 * Math.abs(Math.cos(theta - this.facing))
      const step = Math.max(0, clearance - d)
      for (const delta of [0, 0.83, -0.83, 1.53, -1.53]) {
        const a = step * Math.sin(theta + delta),
          b = -step * Math.cos(theta + delta)
        if (this.safe([this.pos[0] + a, this.pos[1] + b], 0.51)) {
          x = a
          z = b
          break
        }
      }
    }
    const rate = d < 1.46 ? 16 : 6
    this.offsetX = damp(this.offsetX, x, rate, dt)
    this.offsetZ = damp(this.offsetZ, z, rate, dt)
  }
  step(dt: number) {
    if (!this.active || !this.save || !nearLand(this.save)) return
    const { pos: q } = this.w.player,
      p: XZ = [q.x, q.z]
    const d = gap(this.pos, p)
    this.wait = this.speed === 0 ? this.wait + dt : 0
    if (this.beside) this.accompany(dt, p, d)
    else if (this.returning) this.home(dt, d)
    else this.guide(dt, p, d)
    this.yieldPath(p, gap(this.pos, p), dt)
    this.near = d
    this.tail = 1
  }
  /** 读取当前骨骼的蹄底接地点，离地后再次着地才留印；快跑成对落蹄时合并声音。 */
  private imprint(time: number, speed: number) {
    const player = this.w.player.pos
    const yaw = this.w.rig.viewHeading
    for (const foot of this.feet) {
      const p = foot.bone.localToWorld(this.contact.set(0, -8.34, -3.97))
      const lift = p.y - surface(p.x, p.z)
      if (lift > 0.041) foot.lifted = true
      if (!foot.lifted || lift > 0.024) continue
      foot.lifted = false
      if (this.leading || this.near < 12) this.w.prints.hart(p.x, p.z, this.facing, time)
      if (time - this.soundAt < 0.082) continue
      this.soundAt = time
      const x = p.x - player.x,
        z = p.z - player.z
      const d = Math.hypot(x, z)
      const pan = (x * Math.cos(yaw) + z * Math.sin(yaw)) / Math.max(1.7, d)
      const level = (0.24 + 0.4 * smooth(0.3, 5, speed)) * smooth(11.9, 1.26, d)
      if (level > 0.025) this.onHoof?.(pan * 0.88, level)
    }
  }
  frame(dt: number, time: number, night: number) {
    const root = this.root,
      p = this.w.player.pos
    if (!this.save || !this.active || !nearLand(this.save) || this.resting || this.finding) {
      root.visible = false
      return
    }
    const role = this.onStage
    const x = role?.at[0] ?? this.pos[0] + this.offsetX,
      z = role?.at[1] ?? this.pos[1] + this.offsetZ
    const d = Math.hypot(x - p.x, z - p.z)
    const eye = this.w.camera.position
    root.visible = d < 43 && Math.hypot(x - eye.x, z - eye.z, eye.y - surface(x, z) - 1) > 0.72
    if (!root.visible) return
    const speed = role?.speed ?? (this.tail ? this.speed : 0)
    this.tail = 0
    this.elapsed += dt
    this.bow = Math.max(0, this.bow - dt)
    this.facing += clamp(angle(this.aim - this.facing), -dt * 4.35, dt * 4.35)
    root.position.set(x, surface(x, z), z)
    root.rotation.y = -(role?.facing ?? this.facing)
    const graze = this.wait > 3.42 && this.near > 3.62 && Math.sin(this.elapsed * 0.63) > 0.05
    const mode: HartPose['mode'] =
      speed > 2.34
        ? 'run'
        : speed > 0.22
          ? 'walk'
          : this.bow > 0
            ? 'bow'
            : graze
              ? 'graze'
              : this.near < 5.53
                ? 'gaze'
                : 'idle'
    this.model.update({ time, dt, night, speed, mode: role?.mode ?? mode, ground: surface })
    if (!role && d < 13 && speed > 0.12) this.imprint(time, speed)
    const child = this.w.cast.girlCue
    if (child?.reaching && this.head) {
      this.head.localToWorld(this.pair[0].set(11.07, 24.27, -3.18))
      this.head.localToWorld(this.pair[1].set(-11.37, 23.71, -2.87))
      const rise = this.pair[0].y - child.at.y
      if (rise < 1.135 && rise > 0.638) child.cuddle = this.pair
    }
  }
}
