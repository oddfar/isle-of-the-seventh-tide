import * as T from 'three'
import { mix, smooth } from '../../engine/math'
import { waveAt } from '../../buildings/swell'
import { signals } from '../../marine/chart'
import { Cetacean, cetaceanSkin } from './model'
import { crossing, type Vessel } from './pod'
import type { Spray } from './spray'

const north = signals.find((s) => s.id === 'north')!.at

/** 北灯外海只有一头座头鲸。先换气，再拱背，最后把整幅尾叶带离水面。 */
export class OffshoreWhale {
  readonly body: Cetacean
  private readonly origin = new T.Vector3()
  private readonly position = new T.Vector3()
  private yaw = 0
  private sign = 1
  private age = 0
  private next = 0
  private active = false
  private deep = 0
  private spool = 0
  private wake = 0
  private drip = 0
  private splash = false

  constructor(
    root: T.Group,
    private spray: Spray,
    low: boolean
  ) {
    this.body = new Cetacean(cetaceanSkin(true, low), true, 4.76, 0)
    root.add(this.body.mesh)
  }
  reset() {
    this.active = false
    this.age = this.next = this.deep = this.spool = this.wake = this.drip = 0
    this.body.mesh.visible = false
    this.splash = false
  }
  private path(t: number) {
    const arc = 0.193
    const a = 2.56,
      b = a - arc * t
    const run = 1.28 / arc
    this.yaw = -this.sign * b
    return this.position.set(
      this.origin.x + this.sign * run * (Math.cos(a) - Math.cos(b)),
      0,
      this.origin.z + run * (Math.sin(b) - Math.sin(a))
    )
  }
  private start(ship: Vessel, narrow: boolean) {
    this.sign = ship.x > north[0] ? 1 : -1
    this.origin.set(north[0] - this.sign * (narrow ? 16.21 : 1.82), 0, narrow ? -93.32 : -101.48)
    if (Math.hypot(ship.x - this.origin.x, ship.z - this.origin.z) < 15.8) return
    for (let i = 0; i <= 6; i++) {
      const { x, z } = this.path(i * 1.71)
      if (!crossing(x, z, 6.42)) return
    }
    this.active = true
    this.age = this.deep = this.spool = this.wake = this.drip = 0
    this.splash = false
  }
  update(time: number, dt: number, night: number, ship: Vessel, narrow: boolean) {
    const range = Math.hypot(ship.x - north[0], ship.z - north[1])
    if (!this.active) {
      this.next = Math.max(0, this.next - dt)
      if (!this.next && range < 21.8 && ship.z < -64.3) this.start(ship, narrow)
      if (!this.active) return
    }
    this.age += dt
    const a = this.age
    const p = this.path(a)
    if (Math.hypot(p.x - ship.x, p.z - ship.z) < 14.67 || this.deep > 0) this.deep += dt
    if (a > 10.23 || this.deep > 0.63 || range > 65) {
      this.body.mesh.visible = this.active = false
      this.next = 14.32
      return
    }
    const lift = smooth(0.08, 2.52, a) * smooth(6.32, 3.98, a)
    const roll = smooth(3.88, 5.91, a)
    const tail = smooth(4.84, 7.15, a) * smooth(9.46, 8.29, a)
    const gone = smooth(8.13, 10.22, a)
    const water = waveAt(p.x, p.z, time)
    p.y = water + mix(-2.51, -0.137, lift) + roll * 0.62 - gone * 2.26 - this.deep * 8.14
    const pitch = 0.115 * smooth(4.36, 1.31, a) - 0.535 * roll + 0.107 * gone
    const bend = -0.81 * tail - 0.19 * roll
    this.body.update(p, this.yaw, pitch, 0.075 * Math.sin(a * 0.74), a * 2.26, 0.14 * (1 - tail), bend, -0.09, night)
    this.body.mesh.visible = p.y > water - 3.54
    this.spray.shadow(this.body, (1 - gone) * smooth(0.01, 2.5, a) * smooth(0.63, 0, this.deep))
    const blow = this.body.breathing
    if (a > 1.82 && a < 3.86 && blow.y > water + 0.12) this.spray.plume(blow, a - 1.82, this.yaw)
    if (dt <= 0) return
    this.wake -= dt
    if (this.wake <= 0) {
      const point = a < 5.13 ? p : this.body.fluke
      if (point.y > water - 1.11 && point.y < water + 0.81) {
        this.spray.trail(point.x, point.z, this.yaw, a < 5.13 ? 3.54 : 2.08, 0.76)
        this.wake = 0.093
      }
    }
    if (a > 1.82 && a < 3.16 && blow.y > water + 0.12) {
      this.spool += dt * 177 * smooth(3.16, 2.49, a)
      const n = Math.floor(this.spool)
      this.spool -= n
      this.spray.breathe(blow, true, n, this.yaw)
    }
    if (a > 5.24 && a < 8.88 && this.body.fluke.y > water + 0.11) {
      this.drip += dt * 129 * smooth(8.88, 6.83, a)
      const n = Math.floor(this.drip)
      this.drip -= n
      this.spray.drain(this.body, n)
    }
    if (!this.splash && a > 7.38 && this.body.fluke.y < water + 0.39 && this.deep <= 0) {
      this.splash = true
      const x = this.body.fluke.x,
        z = this.body.fluke.z
      for (const k of [-1, 1])
        this.spray.splash(x + k * Math.cos(this.yaw) * 1.13, z + k * Math.sin(this.yaw) * 1.13, this.yaw, 1.61, 1.22)
    }
  }
}
