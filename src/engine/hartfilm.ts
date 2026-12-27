import * as T from 'three'
import { luggageTicket } from './luggage'
import { clamp, mix, smooth, type XZ } from './math'
import type { Station } from '../story/hart'
import { locations as L } from '../world/atlas'
import { surface } from '../world/terrain'
import type { Island } from '../world/island'

function floor(at: XZ, h = 0) {
  return new T.Vector3(at[0], surface(...at) + h, at[1])
}
function turn(a: XZ, b: XZ) {
  return Math.atan2(b[0] - a[0], a[1] - b[1])
}

/** 只借用原场景的角色表演，角色的实际站位和存档不随过场移动。 */
export class HartFilm {
  private ticket?: ReturnType<typeof luggageTicket>
  private station?: Station
  private line = 0
  private then = 0
  private now = 0
  constructor(private w: Island) {}
  set(id: Station | undefined, index: number) {
    if (id !== this.station) this.then = this.w.time
    this.station = id
    this.line = index
    this.now = this.w.time
    if (this.ticket) this.ticket.visible = false
    this.w.hart.onStage = undefined
    this.w.cast.girlCue = undefined
  }
  frame() {
    if (!this.station) return
    const site = this.station
    const w = this.w,
      cam = w.camera,
      i = this.line,
      t = w.time - this.now
    const eye = cam.position
    const wide = cam.aspect >= 1.02
    const motion = w.rig.stable ? 0 : smooth(0, 3.8, t)
    w.rig.fadeBody = false
    const shot = (from: T.Vector3, at: T.Vector3, fov: number) => {
      eye.copy(from)
      cam.lookAt(at)
      cam.fov = wide ? fov : fov + clamp((1.22 - cam.aspect) * 33, 11, 30)
    }
    if (site === 'deerLake') {
      const u = i > 0 ? 1 : smooth(0, 1.25, w.time - this.then)
      const deer: XZ = [45.86, -7.62],
        child: XZ = [mix(44.8, 45.98, u), mix(-10.35, -9.03, u)]
      const heroine: XZ = [45.26, -10.47]
      const look = i === 0 || i === 4
      w.hart.onStage = { at: deer, facing: 0.09, mode: look ? 'gaze' : 'bow' }
      w.cast.girlCue = {
        at: floor(child),
        facing: turn(child, deer) - 0.06,
        speed: u >= 1 ? 0 : 1.55,
        reaching: !look,
        smile: i === 0 || i === 5,
      }
      w.directorPose = {
        at: floor(heroine),
        facing: turn(heroine, deer) - 0.44,
        speed: 0,
        speaking: i === 4,
        action: i === 4 ? 'talk' : undefined,
        expression: i === 2 || i === 3 ? 'sad' : 'smile',
      }
      const focus = floor(deer, 0.92)
      focus.z = -8.72
      eye.copy(focus)
      if (i === 4) {
        const girl = floor(heroine, 1.2)
        shot(girl.clone().add(new T.Vector3(1.81, 0.12, 1.5)), girl, 40)
      } else if (i === 0) {
        shot(focus.clone().add(new T.Vector3(3.43 - motion * 0.16, 0.51, 0.5)), focus, 45)
      } else if (i === 2 || i === 3 || i === 5) {
        w.rig.fadeBody = true
        focus.set(45.96, surface(...child) + 0.939, -8.89)
        shot(focus.clone().add(new T.Vector3(1.54 - 0.1 * motion, 0.073, i === 3 ? 0.52 : 0.25)), focus, 42)
      } else {
        shot(focus.clone().add(new T.Vector3(2.61 - 0.08 * motion, 0.36, -0.09)), focus, 46)
      }
      return
    }
    const a = site === 'deerGrove' ? -1.36 : site === 'deerPost' ? -1.86 : -2.1
    const deer = site === 'deerGrove' ? ([9.12, -0.56] as XZ) : L[site]
    const axis = new T.Vector3(Math.sin(a), 0, -Math.cos(a))
    const side = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const mare = floor(deer)
    const heroine = mare.clone().addScaledVector(axis, site === 'deerGrove' ? (i === 0 ? 1.18 : 1.47) : 2.08)
    heroine.y = surface(heroine.x, heroine.z)
    const close = site === 'deerGrove' ? i !== 1 : i !== 2 && i !== 3
    const bend = site === 'deerGrove' ? i !== 1 : site === 'deerWind' && i < 2
    const face = a + (site === 'deerWind' && i === 3 ? 1.59 : 0.16)
    w.hart.onStage = {
      at: deer,
      facing: face,
      mode: site === 'deerGrove' && i === 0 ? 'graze' : bend ? 'bow' : 'gaze',
    }
    const reach = site === 'deerGrove' && i === 2
    w.directorPose = {
      at: heroine,
      facing: a + Math.PI - 0.19,
      speed: 0,
      speaking: !close,
      action: close ? undefined : 'talk',
      expression: !close ? 'surprise' : 'smile',
      handLink: reach
        ? mare
            .clone()
            .addScaledVector(axis, 1.12)
            .addScaledVector(side, -0.11)
            .setY(1.19 + mare.y)
        : undefined,
    }
    if (site === 'deerWind' && i === 1) {
      if (!this.ticket) {
        this.ticket = luggageTicket()
        w.scene.add(this.ticket)
      }
      const card = this.ticket
      card.visible = true
      const yaw = a + Math.PI - 0.19
      const forward = new T.Vector3(Math.sin(yaw), 0, -Math.cos(yaw))
      const right = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw))
      const center = heroine.clone().addScaledVector(forward, 0.435).addScaledVector(right, 0.071)
      center.y += 1.182 + Math.sin(w.time * 1.6) * 0.003
      const from = center.clone().addScaledVector(forward, -0.247).addScaledVector(right, -0.042)
      from.y += 0.286
      card.position.copy(center)
      card.lookAt(from)
      card.rotateZ(-0.07 + Math.sin(w.time) * 0.013)
      const fingertip = new T.Vector3(0.14, -0.024, -0.011).applyQuaternion(card.quaternion).add(center)
      w.directorPose.parcel = {
        at: fingertip,
        fingers: [-0.57, 0.61, -0.72],
        palm: [-0.8, -0.25, -0.12],
        bend: [0.48, -0.89, 0.14],
        grip: 0.34,
      }
      shot(from, center.clone().add(new T.Vector3(0, -0.038, 0)), wide ? 35 : 53)
      return
    }
    const q = mare.clone().addScaledVector(axis, close ? 0.84 : 0.99)
    q.y += close ? (bend ? 0.65 : 1.09) : 0.89
    if (site === 'deerGrove' && !i) {
      q.y -= 0.45
      q.addScaledVector(axis, 0.23)
    }
    const sign = site === 'deerPost' ? -1 : 1
    const dist =
      (close ? (site === 'deerGrove' ? (i === 0 ? 1.54 : 1.75) : 2.45) : 3.19) +
      (wide ? 0 : close ? 0.62 : 1.36) -
      motion * 0.09
    const pos = q
      .clone()
      .addScaledVector(side, sign * dist)
      .addScaledVector(axis, close ? 0.64 : -0.1)
    pos.y += close ? 0.38 : 0.63
    if (site === 'deerGrove' && !i) pos.y += 0.13
    if (w.collision.cameraLimit(q, pos, true) < 0.8) {
      pos.addScaledVector(side, -sign * dist * 2)
    }
    shot(pos, q, close ? 45 : 44)
  }
}
