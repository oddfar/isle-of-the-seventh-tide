import { PerspectiveCamera, Vector3 } from 'three'
import { angle, clamp, damp, mix, smooth, type XZ } from './math'
import type { Anchor, Player } from './player'
import type { Collision } from './collision'
import { HOUSE } from '../world/atlas'
import { toLocal } from './math'

function cottageRoom(px: number, pz: number) {
  const [x, z] = toLocal(px, pz, HOUSE.x, HOUSE.z, HOUSE.yaw)
  return smooth(5.72, 3, Math.max(Math.abs(x) - 0.85, Math.abs(z)))
}

export class FollowCamera {
  readonly camera = new PerspectiveCamera(49, 16 / 9, 0.048, 450)
  heading = -0.007
  pitch = 0.109
  range = 4.29
  sensitivity = 1
  inverted = false
  stable = false
  shake = 0
  fadeBody = false
  glance = false
  viewHeading = 0
  private rear = 0
  private boom = 1
  private targetY = 0
  private focus = new Vector3()
  private end = new Vector3()
  private desiredYaw = this.heading
  private desiredPitch = this.pitch
  private realRange = this.range
  private field = 49
  constructor(
    readonly collision: Collision,
    private narrow = (x: number, z: number) => cottageRoom(x, z)
  ) {}
  resize(width: number, height: number) {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }
  rotate(dx: number, dy: number) {
    const rate = 0.00267 * this.sensitivity
    this.desiredYaw = angle(this.desiredYaw + dx * rate)
    this.desiredPitch = clamp(this.desiredPitch + dy * rate * (this.inverted ? -1 : 1), -0.64, 1.21)
  }
  center(yaw: number, pitch = 0.109, immediate = false) {
    this.desiredYaw = yaw
    this.desiredPitch = pitch
    if (immediate) {
      this.heading = yaw
      this.pitch = pitch
      this.boom = 1
    }
  }
  zoom(amount: number) {
    this.range = clamp(this.range + amount, 2.4, 7.35)
  }
  anchor(player: Player): Anchor {
    const { x, z } = player.grounded && !player.wet ? player.pos : player.safe
    return { x, z, facing: player.facing, heading: this.heading, pitch: this.pitch, range: this.range }
  }
  restore(saved: Anchor) {
    this.realRange = this.range = clamp(saved.range, 2.4, 7.35)
    this.center(saved.heading, saved.pitch, true)
  }
  point(player: Player, place: XZ, instant = false) {
    const dir = Math.atan2(place[0] - player.pos.x, player.pos.z - place[1])
    this.center(dir, 0.126, instant)
  }
  steer(heading: number, dt: number) {
    const delta = angle(heading - this.desiredYaw)
    this.desiredYaw = angle(this.desiredYaw + clamp(delta * (1 - Math.exp(-dt * 9.5)), -dt * 3.4, dt * 3.4))
  }
  inputStep(dt: number) {
    this.heading = angle(this.heading + angle(this.desiredYaw - this.heading) * (1 - Math.exp(-dt * 39)))
    this.pitch = damp(this.pitch, this.desiredPitch, 37, dt)
  }
  update(player: Player, dt: number, time: number, snap = false) {
    const p = player.pos,
      cam = this.camera
    const room = this.narrow(p.x, p.z)
    const speed = smooth(3.55, 6.1, player.speed)
    const targetRange = mix(
      (player.swimming ? Math.min(4.05, this.range) : this.range) + (this.stable ? 0 : speed * 0.37),
      Math.min(2.42, this.range),
      room
    )
    this.realRange = snap ? targetRange : damp(this.realRange, targetRange, 7, dt)
    this.targetY = snap ? p.y : damp(this.targetY, p.y, player.grounded ? 19 : 12, dt)
    this.targetY = clamp(this.targetY, p.y - 0.41, p.y + 0.5)
    this.field = damp(
      this.field,
      49 + room * 10 + (this.stable ? 0 : speed * 4.65) + Math.min(8, Math.max(0, 1.22 - cam.aspect) * 13),
      9,
      dt
    )
    cam.fov = this.field
    cam.updateProjectionMatrix()
    this.shake = damp(this.shake, 0, 6.3, dt)
    const shake = this.stable ? 0 : this.shake
    const glance = this.glance ? 1 : 0
    this.rear = snap || this.stable ? glance : damp(this.rear, glance, 13.8, dt)
    const yaw = this.heading + smooth(0, 1, this.rear) * Math.PI + Math.sin(time * 43) * shake * 0.015
    this.viewHeading = angle(yaw)
    const pitch =
      mix(player.swimming ? Math.max(-0.063, this.pitch) : this.pitch, 0.173, this.rear) +
      Math.cos(time * 51) * shake * 0.018
    const horizontal = Math.cos(pitch) * this.realRange,
      vertical = Math.sin(pitch) * this.realRange
    const right = mix(0.56, 0.24, room) * clamp(cam.aspect / 1.49, 0.47, 1)
    this.focus.set(p.x, this.targetY + mix(1.58, 1.48, room) - 0.28 * smooth(0.28, 0.92, pitch), p.z)
    this.end.set(
      p.x - Math.sin(yaw) * horizontal + Math.cos(yaw) * right,
      this.focus.y + vertical,
      p.z + Math.cos(yaw) * horizontal + Math.sin(yaw) * right
    )
    const limit = this.collision.cameraLimit(this.focus, this.end)
    this.boom = snap || limit < this.boom ? limit : Math.min(limit, damp(this.boom, limit, 9, dt))
    cam.position.lerpVectors(this.focus, this.end, this.boom)
    cam.rotation.set(-pitch, -yaw, shake * 0.013 * Math.cos(time * 27), 'YXZ')
    cam.updateMatrixWorld()
    this.fadeBody = this.boom * this.realRange < 0.84
  }
}
