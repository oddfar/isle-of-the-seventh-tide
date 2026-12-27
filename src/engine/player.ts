import { Vector3 } from 'three'
import { angle, clamp, damp, type XZ } from './math'
import type { Collision } from './collision'

export interface Motion {
  forward: number
  right: number
  fast: boolean
  jump: boolean
  heading: number
}
export const still = (): Motion => ({ forward: 0, right: 0, fast: false, jump: false, heading: 0 })
export type StepEffect = 'step' | 'land' | 'jump' | 'deep' | 'water' | 'plunge' | 'swim'
export type Anchor = { x: number; z: number; facing: number; heading: number; pitch: number; range: number }

/** 角色以米和秒计算，只保存安全落地状态，避免读档停在半空或墙内。 */
export class Player {
  readonly pos = new Vector3()
  readonly velocity = new Vector3()
  readonly safe = new Vector3()
  facing = 0.24
  turn = 0
  stride = 0
  speed = 0
  distance = 0
  grounded = true
  wet = false
  swimming = false
  swimTime = 0
  swimArea?: (x: number, z: number) => boolean
  private paddleBeat = 0
  private coyote = 0.12
  private queuedJump = 0
  private depthWarning = 0
  onEffect: (event: StepEffect) => void = () => {}
  constructor(
    readonly collision: Collision,
    private readonly lip = 0
  ) {
    this.teleport([0, 0], 0.24)
  }
  teleport([x, z]: XZ, facing: number) {
    this.pos.set(x, this.collision.ground(x, z), z)
    this.collision.resolve(this.pos)
    this.pos.y = this.collision.platform(this.pos.x, this.pos.z, this.pos.y).floor
    this.facing = facing
    this.stop()
    this.wet = false
    this.swimming = false
    this.swimTime = 0
    this.coyote = 0.11
    this.grounded = true
    this.safe.copy(this.pos)
  }
  stop() {
    this.velocity.set(0, 0, 0)
    this.turn = 0
    this.speed = 0
    this.stride = 0
    this.queuedJump = 0
    this.depthWarning = 0
  }
  face(point: XZ) {
    this.facing = Math.atan2(point[0] - this.pos.x, this.pos.z - point[1])
    this.turn = 0
  }
  update(dt: number, input: Motion) {
    if (dt <= 0) return
    dt = Math.min(0.1, dt)
    if (input.jump && !this.swimming) this.queuedJump = 0.135
    const startX = this.pos.x,
      startZ = this.pos.z,
      initial = this.facing
    const n = Math.ceil(dt * 120)
    for (let i = 0; i < n; ++i) this.move(dt / n, input)
    const travelled = Math.hypot(this.pos.x - startX, this.pos.z - startZ)
    this.distance += travelled
    this.speed = damp(this.speed, travelled / dt, 23, dt)
    this.turn = clamp(angle(this.facing - initial) / dt, -10, 10)
    if (this.swimming) {
      this.swimTime += dt
      this.paddleBeat += dt * (0.74 + 0.4 * this.speed)
      if (this.paddleBeat > 1 && this.speed > 0.18) {
        this.paddleBeat %= 1
        this.onEffect('swim')
      }
    } else if (this.grounded) {
      this.stride += travelled
      const step = this.speed > 4.3 ? 1.64 : 1.04
      if (this.stride > step) {
        this.stride %= step
        this.onEffect(this.wet ? 'water' : 'step')
      }
      if (this.speed < 0.18) this.stride = 0.58
    }
  }

  private tryHorizontal(x: number, z: number, old: number) {
    const y = this.collision.ground(x, z)
    if (y < this.collision.water(x, z) - 0.48 && !this.swimArea?.(x, z)) {
      if (this.depthWarning <= 0) {
        this.onEffect('deep')
        this.depthWarning = 5
      }
      return false
    }
    const distance = Math.hypot(x - this.pos.x, z - this.pos.z)
    // 允许跨越实际矮阶，但不从海滩侧面吸到高架甲板，也不纵身跌出岛外。
    const feet = this.swimming ? Math.max(this.pos.y, old) : this.pos.y
    if (y - feet > Math.max(0.24, distance * 1.17) && y > old) return false
    if (this.grounded && y - old > Math.max(this.lip, distance * 1.32 + 0.003) && Math.abs(y - old) < 0.09)
      return false
    return true
  }
  private move(dt: number, input: Motion) {
    const p = this.pos,
      v = this.velocity
    this.queuedJump -= dt
    this.coyote -= dt
    this.depthWarning -= dt
    if (this.grounded) this.coyote = 0.11
    if (this.queuedJump > 0 && this.coyote > 0) {
      this.grounded = false
      this.coyote = -1
      this.queuedJump = 0
      v.y = 6.7
      this.onEffect('jump')
    }
    const length = Math.hypot(input.forward, input.right)
    const theta = input.heading + Math.atan2(input.right, input.forward)
    const pace =
      (this.swimming ? (input.fast ? 3.68 : 2.08) : (input.fast ? 6.72 : 3.34) * (this.wet ? 0.65 : 1)) *
      Math.min(1, length)
    if (length > 0.025) this.facing = angle(this.facing + angle(theta - this.facing) * (1 - Math.exp(-dt * 17.5)))
    const accel = this.swimming ? (length > 0 ? 5.8 : 5.1) : this.grounded ? (length > 0 ? 13.5 : 19) : 4.5
    v.x = damp(v.x, Math.sin(theta) * pace, accel, dt)
    v.z = damp(v.z, -Math.cos(theta) * pace, accel, dt)
    const px = p.x,
      pz = p.z,
      ground = this.collision.ground(px, pz),
      x = px + v.x * dt,
      z = pz + v.z * dt
    if (this.tryHorizontal(x, z, ground)) {
      p.x = x
      p.z = z
    } else if (this.tryHorizontal(x, pz, ground)) {
      p.x = x
      v.z = 0
    } else if (this.tryHorizontal(px, z, ground)) {
      p.z = z
      v.x = 0
    } else {
      v.x = 0
      v.z = 0
    }
    this.collision.resolve(p)
    const { floor, ceiling } = this.collision.platform(p.x, p.z, p.y)
    const water = this.collision.water(p.x, p.z),
      depth = water - floor
    if (!Number.isFinite(floor) || (depth > 0.51 && !this.swimArea?.(p.x, p.z))) {
      p.copy(this.safe)
      this.stop()
      this.swimming = false
      this.grounded = true
      this.wet = false
      return
    }
    // 在膝深到肩深间保留回差，浪头和浅滩的细小起伏不会来回切换姿势。
    if (depth > (this.swimming ? 0.774 : 0.942) && p.y < water - 0.69 && this.swimArea) {
      if (!this.swimming) {
        this.onEffect('plunge')
        this.swimTime = 0
        this.paddleBeat = 0
        this.stride = 0
        this.queuedJump = 0
        this.coyote = 0
      }
      this.swimming = true
      this.grounded = false
      this.wet = true
      p.y = Math.max(floor, damp(p.y, water - 1.05, 14, dt))
      v.y = 0
      return
    }
    if (this.swimming) {
      this.swimming = false
      this.onEffect('water')
      this.grounded = true
      p.y = floor
      v.y = 0
    }
    if (this.grounded && p.y - floor < 0.24) {
      p.y = floor
      v.y = 0
    } else {
      this.grounded = false
      v.y = Math.max(-28, v.y - (v.y > 0 ? 17.9 : 21.5) * dt)
      p.y += v.y * dt
      if (p.y + 1.62 > ceiling) {
        p.y = Math.max(floor, ceiling - 1.62)
        v.y = Math.min(0, v.y)
      }
      if (p.y <= floor) {
        if (v.y < -3.3) this.onEffect(floor < this.collision.water(p.x, p.z) ? 'water' : 'land')
        p.y = floor
        v.y = 0
        this.grounded = true
        this.stride = 0
      }
    }
    this.wet = p.y < water - 0.025
    if (
      this.grounded &&
      floor >= water + (this.swimArea ? 0.122 : 0) &&
      Math.abs(floor - this.collision.ground(p.x, p.z)) < 0.17
    )
      this.safe.copy(p)
  }
}
