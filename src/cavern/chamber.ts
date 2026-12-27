import * as T from 'three'
import { createActor } from '../actors'
import { createPostwoman } from '../actors/postwoman'
import { createPost, createLocker } from '../buildings/post'
import { FollowCamera } from '../engine/camera'
import { Collision } from '../engine/collision'
import { Player } from '../engine/player'
import { Navigation } from '../engine/routes'
import { clamp, damp, mix, smooth } from '../engine/math'
import { footShadow } from '../world/occlusion'
import { ShellTrail } from '../world/trail'
import type { Options } from '../story/storage'
import type { Line, SceneID } from '../story/dialogue'
import type { Save } from '../story/model'
import { boxes, filled, generator, isBox, isLetter } from './letters'
import {
  floorY,
  firstStep,
  locker,
  post,
  prepareFloor,
  quay,
  roomFactor,
  rough,
  walkway,
  waterHigh,
  waterLow,
} from './layout'
import { geology } from './stone'
import { lightChamber } from './illumination'
import { Reservoir, cascade } from './reservoir'
import { relics, resting } from './relics'

type Point = [number, number, number]
type Query = { id: SceneID; line: Line; index: number }
const labels = ['stampBefore', 'stampNow', 'stampAfter']
const sceneAngle = new T.Vector3()

/** 入口与洞中角色控制共享同一套加速度、跳跃、避障和相机算法，地面和水位独立采样。 */
export class Chamber {
  scene = new T.Scene()
  level = waterHigh
  power = 0
  solids = new Collision(floorY, () => this.level)
  private office = createPost()
  private engine = createLocker()
  private hero = createActor('hero')
  private clerk = createPostwoman()
  private shade = footShadow(floorY)
  private shadow = footShadow(floorY)
  private illumination: ReturnType<typeof lightChamber>
  private store: ReturnType<typeof relics>
  private pool: Reservoir
  private waterfall: ReturnType<typeof cascade>
  player: Player
  rig = new FollowCamera(this.solids, roomFactor)
  camera = this.rig.camera
  trail = new ShellTrail(this.solids, new Navigation(this.solids, rough, walkway))
  private powered = false
  private draining = 0
  private s?: Save
  private dialogue?: Query
  private moment = 0
  private lastChange = 0
  private view?: { eye: Point; aim: Point; fov: number }
  private paperTime = 0
  private handTime = 0
  private listen = 0
  private clock = 0
  private start = new T.Vector3()
  private nearFocus = new T.Vector3()
  photo?: { time: number; action: string; heroFacing?: number; frame: (cam: T.PerspectiveCamera) => void }
  constructor(
    public renderer: T.WebGLRenderer,
    public low = false
  ) {
    prepareFloor()
    this.scene.add(geology(this.solids, low))
    this.store = relics(this.solids)
    this.pool = new Reservoir(low)
    this.waterfall = cascade(low)
    const postY = quay
    this.office.root.position.set(post[0], postY, post[1])
    this.engine.root.position.set(locker[0], floorY(...locker), locker[1])
    this.solids.structure({ x: post[0], z: post[1], y: postY, yaw: 0 }, this.office.blocks, '候潮邮局')
    this.solids.structure({ x: locker[0], z: locker[1], y: floorY(...locker), yaw: 0 }, this.engine.blocks, '转轮机')
    this.solids.circle({ x: 32, z: -25.62, radius: 0.289, base: quay, top: quay + 1.6 }, '人物')
    this.clerk.root.position.set(32, quay, -25.62)
    this.clerk.root.rotation.y = Math.PI
    this.shade.update(this.clerk.root.position)
    this.scene.add(
      this.hero.root,
      this.clerk.root,
      this.office.root,
      this.engine.root,
      this.shade.mesh,
      this.shadow.mesh,
      this.trail.mesh,
      this.store.root,
      this.pool.root,
      this.waterfall.root
    )
    this.illumination = lightChamber(this.scene, low)
    this.player = new Player(this.solids)
    this.resize()
  }
  resize() {
    this.rig.resize(innerWidth, innerHeight)
  }
  configure(o: Options) {
    this.rig.stable = o.reduce
    this.rig.inverted = o.inverted
    this.rig.sensitivity = o.sensitivity
  }
  reset() {
    this.s = undefined
    this.dialogue = undefined
    this.view = undefined
    this.trail.clear()
    this.player.stop()
    this.photo = undefined
    this.clock = 0
  }
  sync(s: Save, snap: boolean) {
    this.s = s
    const on = s.memory.once.includes(generator)
    if (snap) {
      this.clock = 0
      this.listen = 0
      this.level = on ? waterLow : waterHigh
      this.power = on ? 1 : 0
      this.draining = on ? 10 : 0
      this.trail.nav.clearCache()
      const a = s.run.below!.anchor
      const safe =
        floorY(a.x, a.z) > this.level - 0.41 && !this.solids.inside(a.x, floorY(a.x, a.z) + 0.6, a.z, 0.205)
      const where = safe ? a : firstStep()
      this.player.teleport([where.x, where.z], where.facing)
      this.rig.restore(where)
      this.rig.update(this.player, 0.01, 0, true)
      this.dialogue = undefined
      this.lastChange = 0
      this.paperTime = 0
    } else if (on && !this.powered) {
      this.draining = 0
      this.engine.root.userData.starts = (this.engine.root.userData.starts || 0) + 1
    }
    this.powered = on
    this.office.root.userData.received = boxes.map((id) => filled(s.memory.once, id))
  }
  show(id: SceneID, line: Line, index: number) {
    this.player.stop()
    this.trail.clear()
    if (this.dialogue?.id !== id) {
      this.moment = 0
      this.paperTime = 0
    }
    if (!(id === 'receipt' && index === 0 && this.dialogue?.line.pose === 'deliver')) this.handTime = 0
    this.dialogue = { id, index, line }
    this.lastChange = 0
  }
  release() {
    this.dialogue = undefined
    this.moment = 0
    this.paperTime = 0
    this.lastChange = 0
  }
  survey(eye: Point, aim: Point, fov = 51) {
    this.view = { eye, aim, fov }
  }
  clearSurvey() {
    this.view = undefined
  }
  get depth() {
    return this.level
  }
  get flooded() {
    return this.level > 0.41
  }
  get active() {
    return !!this.s
  }
  private angle(eye: Point, aim: Point, fov: number, hide = true) {
    const c = this.camera
    c.position.set(...eye)
    c.lookAt(...aim)
    c.fov = fov + clamp(1.34 - c.aspect, 0, 0.98) * 21
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.rig.fadeBody = hide
  }
  private read(q: Query, t: number) {
    const id = q.id
    if (id === 'up') {
      this.angle([33.6, 7.99, 17.41], [32, 7.52, 22.64], 46)
      return
    }
    if (id === 'mailwoman' || id === 'receipt' || (id === 'mailBack' && q.line.who === '阿沅')) {
      if (id === 'receipt' && q.index !== 0) {
        this.overShoulder()
        return
      }
      const wide = q.line.pose === 'deliver'
      this.angle(
        [31.62, quay + 1.52, wide ? -22.48 : -23.37],
        [32.02, quay + (wide ? 1.12 : 1.28), -25.56],
        wide ? 35 : 34
      )
    } else if (id === 'mailBack') this.overShoulder()
    else if (id === 'dynamo') {
      this.angle([54.35, 4.87, -1.29], [55.46, 4.17, -4.75], 42)
    } else if (id === 'wetNote') {
      const u = smooth(0.03, 3.8, t)
      this.angle([39.57 - 1.6 * u, 5.67, 4.74], [32.17, 0.82 + 0.23 * u, -1.51], 46)
    } else if (isBox(id) || labels.includes(id) || id === 'stampError') {
      if (id === 'stampBefore' && t > 2.12) {
        this.angle([33.993, quay + 0.57, -19.883], [33.959, quay + 0.047, -20.192], 40)
        return
      }
      if (id === 'stampNow' && t > 1.92) {
        this.angle([31.36, quay + 1.72, -23.3], [32.04, quay + 1.09, -25.25], 42)
        return
      }
      this.angle([34.76, quay + 1.738, -17.14], [35.4, quay + 1.077, -20.872], 39)
    } else if (isLetter(id)) {
      if (q.index > 0 || q.line.pose === 'letter') {
        this.overShoulder()
        return
      }
      const [x, y, z] = resting[id]
      // 从鲸肋之间的空隙俯看信封，避开斜穿画面的骨突。其余两处循着箱边略微推近。
      const u = smooth(0, 3.2, t)
      if (id === 'rib') this.angle([x - 0.84 + 0.09 * u, y + 0.89, z + 0.56], [x, y - 0.046, z], 41 - 2 * u)
      else this.angle([x + 0.59, y + 0.84, z + 0.9 - 0.06 * u], [x, y - 0.054, z], 40 - 2 * u)
    }
  }
  private overShoulder() {
    const a = this.player.facing
    const p = this.player.pos
    const eye = this.start.copy(p).addScaledVector(sceneAngle.set(Math.cos(a), 0, Math.sin(a)), -0.407)
    eye.x += Math.sin(a) * 0.013
    eye.z -= Math.cos(a) * 0.013
    eye.y += 1.646
    const at = this.nearFocus.copy(p)
    at.x += Math.sin(a) * 0.337
    at.z -= Math.cos(a) * 0.337
    at.y += 1.081
    const limit = this.solids.cameraLimit(at, eye, true)
    if (limit < 0.82) {
      eye.addScaledVector(sceneAngle, 0.828)
      const other = this.solids.cameraLimit(at, eye, true)
      this.angle(eye.lerpVectors(at, eye, Math.max(0.66, other)).toArray(), at.toArray(), 53, false)
    } else this.angle(eye.lerpVectors(at, eye, limit).toArray(), at.toArray(), 48, false)
  }
  private lastStamp(t: number) {
    if (t < 2.8) {
      this.angle([31.71, quay + 1.55, -22.73], [31.99, quay + 1.06, -25.17], 34)
    } else {
      const k = smooth(2.8, 8.33, t)
      this.angle([30.8 + 3.46 * k, quay + 1.74 + 4.25 * k, -14.5 + 8.76 * k], [32, quay + 1.82 + 2.18 * k, -24], 48)
    }
  }
  update(time: number, dt: number, film = 0) {
    if (!this.s) return
    this.clock += dt
    this.lastChange += dt
    this.moment += dt
    const q = this.dialogue,
      reading = q?.line.pose === 'letter'
    if (q?.line.pose === 'deliver' || (q?.id === 'receipt' && q.index === 0)) this.handTime += dt
    if (reading && !(q?.id === 'receipt' && q.index === 0)) this.paperTime += dt
    else this.paperTime = 0
    if (this.powered) {
      const was = this.flooded
      this.draining += dt
      this.power = smooth(0, 1.33, this.draining)
      this.level = mix(waterHigh, waterLow, smooth(0.39, 4.23, this.draining))
      if (was && !this.flooded) this.trail.nav.clearCache()
    }
    this.rig.update(this.player, dt, time)
    if (this.view) this.angle(this.view.eye, this.view.aim, this.view.fov, false)
    else if (film > 0) this.lastStamp(film)
    else if (q) this.read(q, this.moment)
    if (this.photo) this.photo.frame(this.camera)
    const p = this.player,
      body = this.hero.root,
      head = this.clerk.root.position
    body.visible = !this.rig.fadeBody
    body.position.copy(p.pos)
    body.rotation.y = -(this.photo?.heroFacing ?? p.facing)
    const handing = q?.line.pose === 'deliver' || (q?.id === 'receipt' && q.index === 0) || film > 0
    const actorAction = handing ? 'deliver' : q?.line.who === '阿沅' ? 'talk' : undefined
    const actionTime = film || (handing ? this.handTime : this.lastChange)
    const vec = Math.atan2(p.pos.x - head.x, p.pos.z - head.z)
    this.listen = damp(this.listen, clamp(vec, -0.45, 0.45), 4.3, dt)
    this.clerk.update({
      time,
      dt,
      night: 0.48,
      speed: 0,
      turn: 0,
      airborne: false,
      vy: 0,
      action: actorAction,
      actionTime,
      lookYaw: this.listen,
      speaking: q?.line.who === '阿沅' && actionTime < 2.7,
      expression: handing || q?.line.pose === 'smile' ? 'smile' : 'calm',
    })
    this.hero.update({
      time,
      dt,
      night: 0.62,
      speed: p.speed,
      vy: p.velocity.y,
      turn: p.turn,
      airborne: !p.grounded,
      action: this.photo ? this.photo.action : reading || q?.id === 'mailBack' ? 'letter' : undefined,
      actionTime: this.photo?.time ?? this.paperTime,
      ground: floorY,
      expression: reading ? 'sad' : 'calm',
      speaking: q?.line.who === '许汐' && this.lastChange < 2.7,
    })
    this.shadow.mesh.visible = body.visible
    if (body.visible) this.shadow.update(body.position)
    this.office.update(time, this.power, handing ? smooth(0.14, 1.43, actionTime) : 0)
    this.engine.update(time, this.power)
    this.store.update(time, dt, this.power, this.s.memory.once, reading ? q?.id : undefined, q?.id)
    const px = this.renderer.domElement.height
    this.illumination.update(time, this.power, p.pos, px)
    this.waterfall.update(time, this.level, px)
    this.trail.update(dt, time, p.pos, px)
    this.pool.update(time, this.level, this.renderer, this.scene, this.camera)
    this.renderer.render(this.scene, this.camera)
  }
}
