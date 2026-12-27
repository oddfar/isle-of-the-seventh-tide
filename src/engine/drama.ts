import * as T from 'three'
import { createActor, type Actor } from '../actors'
import { waveAt } from '../buildings/swell'
import { driftwood } from '../actors/cinematicProps'
import { swallow } from '../skyway/fliers'
import { WaitingLine } from '../world/waiting'
import { TidalMirror } from '../world/mirror'
import type { SceneID } from '../story/dialogue'
import type { Island } from '../world/island'
import { clamp, mix, smooth, TAU } from './math'
import { surface, waterLevel } from '../world/terrain'
import { LAKE, locations, atPier } from '../world/atlas'

const face = (from: T.Vector3, to: T.Vector3) => Math.atan2(to.x - from.x, from.z - to.z)
const front = (angle: number) => new T.Vector3(Math.sin(angle), 0, -Math.cos(angle))
const right = (angle: number) => new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
const y = (a: T.Vector3, n: number) => a.clone().add(new T.Vector3(0, n, 0))
const floor = (p: T.Vector3) => Math.max(surface(p.x, p.z), waterLevel(p.x, p.z))

/** 同一场景里的惊吓、举火和镜中人。取景依据地形选方向，不能把摄影机塞进房子。 */
export class Drama {
  readonly root = new T.Group()
  private apparition?: Actor
  private speculum?: TidalMirror
  private queue?: WaitingLine
  private bird?: ReturnType<typeof swallow>
  knownMirror = false
  private light = new T.PointLight('#80e7fa', 0, 4.35, 1.38)
  private begin = 0
  private origin = new T.Vector3()
  private forward = new T.Vector3()
  private side = new T.Vector3()
  private angle = 0
  private id?: SceneID
  private sceneBegin = 0
  private adrift?: T.Group
  private detached = 0
  private index = 0
  private burst = false
  allowScares = true

  constructor(private w: Island) {
    w.scene.add(this.root, this.light)
  }
  get ghost() {
    if (!this.apparition) {
      this.apparition = createActor('ghost')
      this.root.add(this.apparition.root)
    }
    return this.apparition
  }
  private clear() {
    if (this.apparition) this.apparition.root.visible = false
    if (this.adrift) this.adrift.visible = false
    this.w.millStopped = false
    if (this.bird) this.bird.r.visible = false
    this.w.sky.water.uniforms.memory.value.set(0, 0, 0)
    this.w.sky.water.uniforms.quay.value.set(0, 0)
    this.w.sky.water.uniforms.breaker.value.set(0, 0, 0, 0)
    if (this.w.pursuit.active) this.w.pursuit.root.visible = true
    this.light.intensity = 0
  }
  set(id?: SceneID, index = 0) {
    this.clear()
    if (this.id === 'coconut') this.w.props.coconut.pose(0, 0)
    const previous = this.id
    this.id = id
    this.index = index
    this.begin = this.w.time
    this.burst = false
    const isFollowUp = (id === 'scorched' && previous === 'backpack') || previous === id
    if (!isFollowUp) {
      this.sceneBegin = this.begin
      this.origin.copy(this.w.player.pos)
      if (id === 'wake' || id === 'haunt' || id === 'backpack') this.findOpening()
    }
    if (id === 'wake' || id === 'haunt') this.w.phase = 1
    if (id === 'float' && index === 0) this.detached = 0
  }
  private findOpening() {
    const { player, collision, rig } = this.w
    const p = this.origin
    let best = -1e9,
      theta = player.facing
    // 预先权衡双人的场地、高差、镜头摇臂和来向。
    for (let i = 0; i < 24; i++) {
      const a = rig.heading + Math.PI + (i * TAU) / 24,
        f = front(a),
        r = right(a)
      const g = p.clone().addScaledVector(f, 2.14)
      g.y = floor(g)
      const aim = y(p, 1.1).addScaledVector(f, 0.83)
      const eye = y(p, 1.62).addScaledVector(f, 0.73).addScaledVector(r, 3.55)
      const score =
        collision.cameraLimit(aim, eye, true) * 4 +
        Math.cos((i * TAU) / 24) * 0.76 -
        (collision.inside(g.x, g.y + 0.9, g.z, 0.46, true) ? 7 : 0) -
        Math.abs(g.y - p.y) * 1.5 +
        (collision.visible(y(p, 1.36), y(g, 1.46)) ? 2.36 : -5)
      if (score > best) {
        best = score
        theta = a
      }
    }
    this.angle = theta
    this.forward.copy(front(theta))
    this.side.copy(right(theta))
  }
  private shot(eye: T.Vector3, point: T.Vector3, fov: number, dutch = 0) {
    const { camera: cam, rig } = this.w
    cam.position.copy(eye)
    cam.lookAt(point)
    if (!rig.stable) cam.rotateZ(dutch)
    cam.fov = fov + clamp(1.34 - cam.aspect, 0, 0.9) * 21
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  private stare(dt: number, elapsed: number, haunt: boolean) {
    const { time, rig } = this.w
    const g = this.ghost,
      p = this.origin
    const sudden = this.allowScares && !rig.stable
    const t = elapsed
    const lunge = sudden ? smooth(0.09, 0.26, t) * (1 - smooth(0.61, 1.54, t)) : 0
    const d = mix(2.42, 1.81, lunge)
    const at = p.clone().addScaledVector(this.forward, d)
    at.y = floor(at) + 0.084
    g.root.visible = true
    g.root.position.copy(at)
    g.root.rotation.y = -face(at, p)
    g.update({ dt, time, night: 1, vy: 0, turn: 0, airborne: false, speed: 1.75, action: 'lunge', actionTime: lunge })
    const head = g.root.getObjectByName('垂首')
    const q = head?.localToWorld(new T.Vector3(0, 10.5, -7)) || y(at, 1.5)
    this.light.color.set('#81dcea')
    this.light.position.copy(q).addScaledVector(this.forward, -0.45)
    this.light.position.y -= 0.24
    this.light.intensity = 0.59 + lunge * 0.57
    const eye = y(q, -0.04 + 0.013 * Math.sin(time * 7))
      .addScaledVector(this.forward, -mix(1.86, 0.775, lunge))
      .addScaledVector(this.side, haunt ? -0.083 : 0.072)
    if (this.allowScares) eye.addScaledVector(this.side, 0.022 * Math.cos(21 * time) * lunge)
    rig.fadeBody = true
    this.shot(eye, y(q, -0.215 + 0.171 * lunge), mix(51, 47, lunge), lunge * 0.063)
  }
  private confrontation(dt: number, t: number, fire: boolean) {
    const { time, pursuit } = this.w
    const p = this.origin,
      g = this.ghost
    if (pursuit.active) pursuit.root.visible = false
    const burn = fire ? (this.index === 0 ? smooth(0.36, 1.32, t) : 1) : 0
    const at = p.clone().addScaledVector(this.forward, fire ? 1.26 : 1.94 + 0.28 * Math.cos(time * 0.97))
    at.y = floor(at) + 0.036
    const reach = fire || Math.sin(time * 2.7) > 0.52
    g.root.position.copy(at)
    g.root.rotation.y = -face(at, p)
    g.root.visible = burn < 0.995
    g.root.scale.setScalar(1)
    g.root.scale.y = Math.max(0.015, 1 - burn * burn)
    g.root.position.y += burn * 0.36
    g.update({
      dt,
      time,
      night: 1,
      vy: 0,
      turn: 0,
      airborne: false,
      speed: 1.86,
      action: reach ? 'attack' : undefined,
    })
    this.light.color.set(fire ? '#ff8b38' : '#a7f5ff')
    this.light.position.copy(y(at, 1.3)).addScaledVector(this.forward, -0.63)
    this.light.intensity = fire ? 1.62 * (1 - burn) + 0.6 : 0.62
    this.w.directorPose = {
      facing: this.angle,
      speed: 0,
      action: fire ? 'light' : 'fear',
      actionTime: t,
      expression: fire ? 'surprise' : 'fear',
    }
    this.w.rig.fadeBody = false
    if (fire && this.index === 0 && t > 0.29 && !this.burst) {
      this.w.air.ignite(y(at, 1.04))
      this.burst = true
    }
    const distance = (fire ? 2.2 : 3.26) + 0.057 * Math.sin(t * 0.78)
    const eye = y(p, fire ? 1.29 : 1.56)
      .addScaledVector(this.forward, fire ? 0.27 : 0.62)
      .addScaledVector(this.side, distance)
    const aim = y(p, fire ? 1.08 : 1.04).addScaledVector(this.forward, fire ? 0.61 : 1.39)
    const arm = this.w.collision.cameraLimit(aim, eye, true)
    if (arm > 0.48) eye.lerpVectors(aim, eye, arm)
    this.shot(eye, aim, fire ? 47 : 44, fire ? 0 : 0.026 * Math.cos(t * 1.6))
  }
  private wakeUp(dt: number, t: number) {
    const { time, rig, player } = this.w
    const p = player.pos
    this.w.directorPose = {
      action: this.index === 0 ? 'sleep' : 'sit',
      expression: this.index === 0 ? 'calm' : 'fear',
      facing: player.facing,
      actionTime: t,
    }
    const q = y(p, 0.39)
    const d = this.index === 0 ? 3.04 : 2.33
    const eye = y(p, this.index === 0 ? 2.97 : 1.45)
      .addScaledVector(this.side, d)
      .addScaledVector(this.forward, 0.74)
    const arm = this.w.collision.cameraLimit(q, eye, true)
    if (arm > 0.49) eye.lerpVectors(q, eye, arm)
    rig.fadeBody = false
    if (this.index === 1) {
      const g = this.ghost
      g.root.visible = t > 0.48
      const k = clamp(t / 4)
      g.root.position.copy(p).addScaledVector(this.forward, 2.6 - 0.81 * k)
      g.root.position.y = floor(g.root.position) + 0.28
      g.root.rotation.y = -face(g.root.position, p)
      g.update({ dt, time, night: 1, vy: 0, turn: 0, airborne: false, speed: 1.21 })
    }
    this.shot(eye, q.addScaledVector(this.forward, this.index === 0 ? 0.04 : 0.58), 46)
  }
  private atMill(t: number) {
    const { rig, time, camera } = this.w
    const elapsed = time - this.sceneBegin
    this.w.millStopped = elapsed > 0.76 || this.index > 0
    const u = rig.stable ? 1 : smooth(0, 4.32, elapsed)
    const close = this.index > 1
    const eye = close
      ? new T.Vector3(68.74, 9.97, -18.54)
      : new T.Vector3(76.4 - u, 10.74 + u * 0.44, -11.57 - u * 1.35)
    const target = close ? new T.Vector3(66.34, 8.74, -16.73) : new T.Vector3(62.72, 14.18, -17.1)
    this.shot(eye, target, (close ? 43 : 58) + (camera.aspect < 1 ? 17 : 0))
    const [x, z] = locations.overlook
    this.w.directorPose = {
      at: new T.Vector3(x, surface(x, z), z),
      facing: close ? 0.8 : -1.6,
      speed: 0,
      expression: close ? 'smile' : 'surprise',
      action: close ? 'wave' : undefined,
      actionTime: t,
    }
    if (!this.bird) {
      this.bird = swallow(7)
      this.root.add(this.bird.r)
    }
    const { r, halo, knot } = this.bird
    const show = this.index > 0 ? smooth(0, 0.37, t) : smooth(0.53, 1.31, t)
    r.visible = true
    const v = close ? Math.min(1, t / 1.26) : smooth(0.5, 2.4, elapsed)
    r.position.set(
      close ? 66.77 + 0.22 * v : 64.84 + 2.03 * v,
      close ? 9.42 + 0.079 * Math.cos(time * 2.15) : 15.95 - 5 * v + 0.169 * Math.cos(time * 2),
      close ? -17.26 + 0.56 * v : -18.36 + 1.57 * v
    )
    r.rotation.set(-0.19 + 0.11 * Math.cos(time * 3.19), close ? -0.45 : 1.04, 0.23 * Math.sin(time * 1.51), 'YXZ')
    knot.rotation.x = 0.24 * Math.sin(time * 3.1)
    r.scale.setScalar((close ? 0.26 : 0.48) * show)
    halo.material.uniforms.amount.value = 0.16
    rig.fadeBody = false
  }
  private atDock(t: number) {
    const { rig, camera } = this.w
    const still = rig.stable || !this.allowScares
    const close = this.index === 2
    const pan = still ? 0 : 0.24 * Math.sin((this.w.time - this.sceneBegin) * 0.31)
    const lunge = still ? 0 : smooth(0, 0.39, t)
    const [ex, ez] = atPier(close ? -10.62 : -8.63, -0.52 + pan)
    const [tx, tz] = atPier(close ? -12.24 : -14.16, -0.56)
    const eye = new T.Vector3(ex, close ? 1.27 - lunge * 0.46 : 3.26, ez)
    const target = new T.Vector3(tx, close ? -0.812 : -1.255, tz)
    this.shot(eye, target, (close ? 45 : 49) + (camera.aspect < 1 ? (close ? 15 : 31) : 0))
    rig.fadeBody = true
    this.queue ??= new WaitingLine(this.w)
    this.queue.show(this.index, t, still)
  }
  private coconutShot(t: number) {
    const w = this.w,
      fruit = w.props.coconut
    fruit.pose(this.index, t)
    if (this.index < 2) {
      const o = fruit.root.position,
        open = this.index === 1
      const u = this.w.rig.stable ? 0.5 : smooth(0, open ? 1.32 : 2.48, t)
      const eye = o.clone()
      eye.x += open ? -0.064 - 0.098 * u : 0.273 - 0.128 * u
      eye.y += open ? 0.744 - 0.094 * u : 0.504 + 0.042 * u
      eye.z += open ? 0.591 - 0.093 * u : 0.626 - 0.087 * u
      const focus = o.clone()
      focus.y += open ? 0.071 : 0.057
      focus.x += 0.018
      w.rig.fadeBody = true
      this.shot(eye, focus, open ? 38.5 : 35.6, open ? -0.026 * Math.exp(-5 * t) : 0)
      return
    }
    const p = w.player.pos,
      theta = w.player.facing
    // 饮口在前，侧拍闭眼的神态。沿圆弧转向来声，落在回头时的视线上。
    const u = w.rig.stable ? 0.31 : smooth(0.95, 2.62, t)
    const turn = mix(1.177, 0.368, u),
      length = mix(1.714, 1.779, u)
    const camera = p
      .clone()
      .addScaledVector(front(theta), Math.cos(turn) * length)
      .addScaledVector(right(theta), -Math.sin(turn) * length)
    camera.y += 1.46 - 0.092 * u
    const target = p.clone().addScaledVector(front(theta), 0.114 - 0.037 * u)
    target.y += 1.298 - 0.029 * u
    w.rig.fadeBody = false
    w.directorPose = {
      action: 'drink',
      actionTime: t,
      facing: theta,
      speed: 0,
      turn: 0,
      expression: t > 1.82 ? 'surprise' : 'calm',
    }
    this.shot(camera, target, 37.7)
  }
  private mirrorShot(dt: number, t: number) {
    const { rig, time } = this.w
    const [x, z] = locations.mirror
    const eye = new T.Vector3(x - 0.14, LAKE.y + 2.69, z + 0.26)
    const target = new T.Vector3(x + 1.91, LAKE.y, z - 0.19)
    this.shot(eye, target, 46.6)
    rig.fadeBody = true
    this.speculum ??= TidalMirror.forScene(this.w)
    this.speculum.render(time, dt, t, this.index, this.knownMirror)
  }
  private floatShot(t: number) {
    const { rig, time } = this.w
    const elapsed = time - this.sceneBegin
    const travel = 12 * (1 - Math.exp(-elapsed * 0.19))
    const [x, z] = [-27 - travel * 0.73, -24 - travel * 0.87]
    const wave = waveAt(x, z, time)
    const p = new T.Vector3(x, wave, z)
    const swim = this.index === 2 || (this.index === 1 && t > 0.49)
    if (swim && !this.detached) this.detached = time
    const since = time - this.detached
    const peak = this.index === 1 ? Math.sin(smooth(0, 1.18, t) * Math.PI) : 0
    const swell = peak * 0.12
    const actor = y(p, -1.05 + swell)
    this.w.directorPose = {
      at: actor,
      facing: Math.PI - 0.41,
      speed: 0,
      action: swim ? 'swim' : 'drift',
      actionTime: swim ? since : elapsed,
      offGround: true,
    }
    const tide = this.w.sky.water.uniforms.breaker.value
    tide.set(x, z, peak, this.index === 1 ? t : 0)
    if (swim) {
      if (!this.adrift) {
        this.adrift = driftwood(this.root)
        this.adrift.scale.setScalar(0.01)
      }
      this.adrift.visible = true
      const k = 1 - Math.exp(-since * 0.45)
      this.adrift.position.set(x + 0.17 + k * 5, 0, z + 0.34 + k * 1.17)
      this.adrift.position.y =
        waveAt(this.adrift.position.x, this.adrift.position.z, time) + 0.041 + 0.36 * Math.sin(peak * 2)
      this.adrift.rotation.set(0.04, 0.41 - Math.PI + 0.91 * k, 0.076 * Math.sin(time * 1.42))
    }
    rig.fadeBody = false
    const orbit = rig.stable ? 0 : 0.28 * Math.sin(elapsed * 0.42)
    if (this.index === 0) {
      this.shot(new T.Vector3(x + 1.93 + orbit, 0.81 + 0.061 * Math.cos(t * 2.35), z + 2.67), y(p, 0.18), 39)
    } else if (this.index === 1) {
      this.shot(
        new T.Vector3(x + 0.76, 1.02 + Math.sin(2.4 * t) * 0.15, z + 1.45),
        y(p, 0.19 - 0.1 * swell),
        47,
        swell * 0.36
      )
    } else {
      const k = clamp(t / 2.5)
      const eye = new T.Vector3(x - 2.37, 2.13 + k, z + 2.51)
      this.shot(eye, y(p, 0.22), 45, -0.04)
    }
  }

  update(dt: number) {
    const t = Math.max(0, this.w.time - this.begin)
    switch (this.id) {
      case 'coconut':
        this.coconutShot(t)
        return true
      case 'float':
        this.floatShot(t)
        return true
      case 'wake':
        if (this.index === 2) this.stare(dt, t, false)
        else this.wakeUp(dt, t)
        return true
      case 'haunt':
        if (this.index === 1) this.stare(dt, t, true)
        else if (this.index === 2) this.confrontation(dt, t, false)
        else return false
        return true
      case 'backpack':
        this.confrontation(dt, t, false)
        return true
      case 'scorched':
        this.confrontation(dt, t, true)
        return true
      case 'overlook':
        this.atMill(t)
        return true
      case 'dock':
        this.atDock(t)
        return true
      case 'mirror':
        this.mirrorShot(dt, t)
        return true
    }
    return false
  }
}
