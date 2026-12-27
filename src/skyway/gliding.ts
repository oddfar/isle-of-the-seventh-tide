import type { Collision } from '../engine/collision'
import { angle, clamp, damp, gap, mix, smooth, type XZ } from '../engine/math'
import { locations } from '../world/atlas'
import { coastDistance, slope, surface, waterLevel } from '../world/terrain'

export const tower = locations.lighthouse
export const deckY = 10.5 + 11.94
export const scopeLocal: XZ = [-2.32, 4.63]
export const launchLocal: XZ = [0, 5.56]
export const liftLocal: XZ = [0, 2.95]
export const deckPoint = (p: XZ): XZ => [tower[0] + p[0], tower[1] + p[1]]
export const scope = deckPoint(scopeLocal)
export const ledge = deckPoint(launchLocal)
export const stair = deckPoint(liftLocal)
export const breeze = [
  { p: [27, -28.3], radius: 7.7, lift: 1.64 },
  { p: [42.2, -12.58], radius: 7.75, lift: 2.86 },
  { p: [65.3, 20], radius: 7.65, lift: 2.82 },
  { p: [63.5, -8.51], radius: 7.84, lift: 2.86 },
  { p: [5.43, 5.36], radius: 6.43, lift: 3.57 },
  { p: [35.42, 28.91], radius: 7.5, lift: 2.99 },
] as const
export const kites = [
  { p: [24, -33], height: 23.79, line: '第一只　·　出岬' },
  { p: [38, -15], height: 21.75, line: '第二只　·　掠过停针湖' },
  { p: [62, -9], height: 20.81, line: '第三只　·　风车垭' },
  { p: [72, 14], height: 19.63, line: '第四只　·　老周的鱼篓' },
  { p: [49, 32], height: 16.87, line: '第五只　·　望乡台' },
  { p: [24, 26], height: 15.42, line: '第六只　·　望见折桅' },
  { p: [6, 6], height: 11.92, line: '第七只　·　给昨日的你' },
] as const
export const kiteFlag = (index: number) => 'wing-' + index
export const wingCount = (flags: string[]) => kites.filter((_, i) => flags.includes(kiteFlag(i))).length
export const firstKite = (flags: string[]) => kites.findIndex((_, i) => !flags.includes(kiteFlag(i)))
export type Flight = {
  deck: boolean
  fromLand: boolean
  gate?: number
  guide?: boolean
  x: number
  y: number
  z: number
  yaw: number
  speed: number
  vertical: number
  bank: number
  open: number
  fold: boolean
  seconds: number
  charge: number
}
export function readyToLaunch(): Flight {
  return {
    x: ledge[0],
    z: ledge[1],
    y: deckY,
    yaw: Math.PI,
    speed: 0,
    vertical: 0,
    bank: 0,
    deck: true,
    fromLand: false,
    open: 0,
    fold: false,
    seconds: 0,
    charge: 0,
  }
}
export const bearing = (x: number, z: number, p: XZ) => Math.atan2(p[0] - x, z - p[1])
export function onPlatform(u: number, v: number) {
  if (v < 2.8 || v > 7.23 || Math.abs(u) > 2.85 || (v > 6.48 && Math.abs(u) > 1.05)) return false
  if (v < 2.94 && Math.abs(u) > 0.55) return false
  if (Math.hypot(u + 2.32, v - 5.56) < 0.8 || Math.hypot(u - 2.92, v - 3.18) < 0.56) return false
  if (Math.abs(u - 2.43) < 0.89 && Math.abs(v - 5.28) < 0.906) return false
  return true
}
export function walkDeck(d: Flight, dx: number, dz: number) {
  const u = d.x - tower[0],
    v = d.z - tower[1]
  if (onPlatform(u + dx, v + dz)) {
    d.x += dx
    d.z += dz
  } else if (onPlatform(u + dx, v)) d.x += dx
  else if (onPlatform(u, v + dz)) d.z += dz
}
export function windLift(p: XZ) {
  let force = 0
  for (const area of breeze) force += area.lift * smooth(area.radius, area.radius * 0.1, gap(p, area.p))
  return force
}
export function grounded(x: number, z: number, solid: Collision) {
  const y = surface(x, z)
  return (
    y >= waterLevel(x, z) + 0.02 &&
    slope(x, z) < 0.89 &&
    !solid.inside(x, y + 0.24, z, 0.395) &&
    !solid.inside(x, y + 1.24, z, 0.38) &&
    !solid.inside(x, y + 1.66, z, 0.31)
  )
}
export function landingSpot(p: XZ, solid: Collision, maxRange = 5): XZ | undefined {
  if (grounded(...p, solid)) return p
  for (let dist = 0.375; dist <= maxRange; dist += 0.375)
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI * 0.125
      const x = p[0] + Math.sin(a) * dist,
        z = p[1] + Math.cos(a) * dist
      if (grounded(x, z, solid)) return [x, z]
    }
}

export type FlightCommand = { turn: number; forward: number; fast: boolean; guide?: number }
export type Arrival = { point?: XZ; reason: 'land' | 'obstacle' | 'sea' | 'wind' }

/** 滑翔不是从一枚纸鸢插值到下一枚。机翼倾角决定转弯，空速决定下沉率，风柱给出向上的速度。 */
export class Airborne {
  private roll = 0
  private safe?: XZ
  private grace = 0.2
  private jumpStart = false
  private boosted = -10
  constructor(
    public state: Flight,
    private solids: Collision
  ) {
    const p = state
    this.jumpStart = p.fromLand
    if (!p.deck && p.charge > 7.1) this.boosted = p.seconds + p.charge - 8.5
    this.safe = landingSpot([p.x, p.z], solids, 2)
  }
  get position(): XZ {
    return [this.state.x, this.state.z]
  }
  get surge() {
    return 1 - smooth(0.05, 1.41, this.state.seconds - this.boosted)
  }
  get rising() {
    return clamp(windLift(this.position) / 3.2 + this.surge)
  }
  get descending() {
    return clamp((this.state.speed - 9) / 5)
  }
  launch(field = false) {
    const p = this.state
    p.deck = false
    p.fold = false
    p.seconds = 0
    p.fromLand = field
    p.open = field ? 0.23 : 0.07
    p.charge = field ? 8.5 : 0
    p.yaw = field ? p.yaw : Math.PI
    p.speed = field ? 5.4 : 6.8
    p.vertical = field ? 9.8 : 2.16
    p.bank = 0
    this.grace = field ? 0.46 : 0.39
    this.jumpStart = field
    if (field) this.boosted = 0
  }
  boost() {
    const p = this.state
    if (p.deck || p.charge > 0.02 || p.y > 30 || p.fold) return false
    this.boosted = p.seconds
    p.vertical = Math.max(5.77, p.vertical + 6.6)
    p.charge = 8.5
    return true
  }
  step(dt: number, input: FlightCommand): Arrival | undefined {
    const n = Math.max(1, Math.ceil(dt * 90))
    for (let i = 0; i < n; i++) {
      const o = this.integrate(Math.min(0.112, dt) / n, input)
      if (o) return o
    }
  }
  private integrate(dt: number, { turn, forward, fast, guide }: FlightCommand): Arrival | undefined {
    const p = this.state
    this.grace -= dt
    p.seconds += dt
    p.charge = Math.max(0, p.charge - dt)
    const open = p.fold ? 0 : 1
    p.open = clamp(p.open + Math.sign(open - p.open) * dt * 2.35)
    const sail = smooth(0, 1, p.open)
    const air = windLift(this.position)
    const distToCoast = coastDistance(p.x, p.z)
    let steering = guide === undefined ? turn : clamp(angle(guide - p.yaw) * 1.61, -1, 1)
    if (distToCoast < -5.3) steering = clamp(angle(bearing(p.x, p.z, [34, -5]) - p.yaw) * 2, -1, 1)
    const reserve = smooth(0.03, 0.52, p.seconds)
    const brake = clamp(-forward),
      dive = fast ? 1 : 0
    const targetSpeed = 8.62 + clamp(forward) * 0.93 - brake * 4.38 + dive * 4.33
    p.speed = damp(p.speed, mix(4.81, targetSpeed, sail), 2.13, dt)
    this.roll = damp(this.roll, clamp(steering, -1, 1), 6.36, dt)
    p.bank = damp(p.bank, this.roll, 11.3, dt)
    const turnRate = 1.48 * (0.58 + 0.42 * sail) * (1 - 0.18 * dive + 0.21 * brake)
    p.yaw = angle(p.yaw + this.roll * turnRate * dt * reserve)
    const sink = 1.29 + 0.036 * (p.speed - 9.37) ** 2 + 0.47 * p.bank * p.bank + 0.84 * dive
    const targetVy = (air - sink + this.surge * (this.jumpStart ? 4.63 : 2.25)) * sail
    const vy = damp(p.vertical, targetVy, 1.54, dt)
    p.vertical = mix(Math.max(-10, p.vertical - 13.35 * dt), vy, this.grace > 0 ? 0.96 : sail)
    const y = clamp(p.y + p.vertical * dt, -1, 34)
    if (y >= 34) p.vertical = Math.min(0, p.vertical)
    const x = p.x + Math.sin(p.yaw) * dt * p.speed,
      z = p.z - Math.cos(p.yaw) * dt * p.speed
    const h = surface(x, z)
    if (this.grace <= 0 && y < Math.max(h, waterLevel(x, z)) + 0.08) {
      if (h < waterLevel(x, z) - 0.35) return { point: this.safe, reason: 'sea' }
      return { point: landingSpot([x, z], this.solids, 2.34) || this.safe, reason: 'land' }
    }
    const margin = 0.24 + 0.39 * sail
    if (this.grace <= 0 && (this.solids.inside(x, y + 0.5, z, 0.29) || this.solids.inside(x, y + 1.47, z, margin))) {
      return { point: landingSpot(this.position, this.solids, 1.23) || this.safe, reason: 'obstacle' }
    }
    if (x < -23 || x > 105 || z < -78 || z > 58) return { point: this.safe, reason: 'wind' }
    p.x = x
    p.y = y
    p.z = z
    if (grounded(x, z, this.solids)) this.safe = [x, z]
    return undefined
  }
}
