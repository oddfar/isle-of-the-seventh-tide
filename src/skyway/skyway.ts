import * as T from 'three'
import { createAerie } from '../buildings/aerie'
import type { Motion } from '../engine/player'
import { angle, clamp, damp, gap, mix, smooth, type XZ } from '../engine/math'
import { locations as L, type Site } from '../world/atlas'
import { surface } from '../world/terrain'
import type { Island } from '../world/island'
import type { Options } from '../story/storage'
import { addOnce, knows, remember, type Save } from '../story/model'
import type { Hud } from '../ui/hud'
import type { Lens } from '../photo/lens'
import { icon, key } from '../ui/glyph'
import { touchDevice } from '../ui/touch'
import {
  Airborne,
  bearing,
  deckY,
  firstKite,
  kites,
  kiteFlag,
  landingSpot,
  ledge,
  onPlatform,
  readyToLaunch,
  scope,
  stair,
  tower,
  walkDeck,
  wingCount,
  type Arrival,
  type Flight,
} from './gliding'
import { wishes } from './wishes'
import { Fliers } from './fliers'
import { flightHud, scopeHud } from './display'

type Guide = { site: Site; name: string; p: XZ; h: number; angle?: number }
const places: Guide[] = [
  { site: 'mirror', name: '停针湖', p: [36.5, -16], h: 3.54 },
  { site: 'shrineBell', name: '潮神社', p: L.shrine, h: 7.44 },
  { site: 'stones', name: '潮音石阵', p: [40.94, 18.42], h: 3.61, angle: 12 },
  { site: 'dock', name: '旧栈桥', p: [-11.46, -17.27], h: 1.96, angle: 16 },
  { site: 'scarf', name: '红线岭', p: [13.7, -36.1], h: 7.46, angle: 15 },
  { site: 'overlook', name: '风车垭', p: [62.1, -17.1], h: 12.41 },
  { site: 'grave', name: '无姓冢', p: [42.12, -40.61], h: 5.25 },
  { site: 'hatch', name: '青萝径', p: [23.65, -1.34], h: 4.92, angle: 12 },
]
const scopeEye = new T.Vector3(tower[0] - 2.32, 10.5 + 13.345, tower[1] + 5.56)
type Feedback = (text: string, seconds?: number) => void
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export class Skyway {
  private aero?: Airborne
  private s?: Save
  private hud?: Hud
  private options?: Options
  private observation = createAerie()
  private birds = new Fliers()
  private stride = 0
  private steps = 0
  private cursor = new T.Vector3()
  private heading = Math.PI
  private looking = 0
  private orbit = 0
  private vertical = 0.18
  private length = 5.38
  private close = ''
  private route = false
  private activeGate = 0
  private toLand?: { where: XZ; time: number; duration: number; from: T.Vector3; cause: Arrival['reason'] }
  private guide: Guide | undefined
  private magnification = 23
  private pitch = 0.31
  private pan = Math.PI
  private groundShadow: T.Mesh
  private deckCam = 3.63
  private touch = touchDevice()
  private follow = 0
  private departing = 0
  private local = new T.Vector3()
  private projected = new T.Vector3()
  private found = new Set<number>()
  private lastReward = -90
  usingScope = false
  get active() {
    return !!this.aero
  }
  get deck() {
    return !!this.aero?.state.deck
  }
  get flying() {
    return !!this.aero && !this.aero.state.deck
  }
  get stats() {
    return this.aero?.state
  }
  get next() {
    return this.activeGate
  }
  get glider() {
    return this.aero
  }
  get navigating() {
    return this.route
  }

  constructor(
    private w: Island,
    private message: Feedback,
    private sound: (cue: string, pan?: number, gain?: number) => void
  ) {
    this.observation.root.position.set(tower[0], 10.5, tower[1])
    // 甲板道具高于地面的游览路线，只阻挡高空飞行与观测台相机。
    const base = deckY - 11.94
    w.collision.structure(
      { x: tower[0], z: tower[1], y: base, yaw: 0 },
      [
        { x: 0, z: 4.71, w: 6.11, d: 3.72, from: 11.55, to: 11.924 },
        { x: -2.32, z: 5.56, w: 0.66, d: 1.55, from: 13.104, to: 13.66 },
        { x: 2.74, z: 5.25, w: 0.32, d: 1.66, from: 12.81, to: 13.53 },
        { x: 2.43, z: 5.25, w: 0.94, d: 1.54, from: 11.94, to: 12.92 },
        { x: 2.96, z: 3.18, w: 0.39, d: 0.39, from: 11.94, to: 14.89 },
        { x: 3.93, z: 3.78, w: 2.48, d: 2.16, from: 13.91, to: 15.16 },
      ],
      '观测台'
    )
    this.groundShadow = new T.Mesh(
      new T.PlaneGeometry(1.05, 0.86).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 p;void main(){gl_FragColor=vec4(.04,.03,.067,.41*(1.-smoothstep(.0,.49,length(p))));}',
      })
    )
    this.groundShadow.visible = false
    w.mirror.include(this.observation.root)
    w.scene.add(this.observation.root, this.birds.root, this.groundShadow)
  }
  reset() {
    this.aero = undefined
    this.s = undefined
    this.toLand = undefined
    this.groundShadow.visible = false
    this.birds.root.visible = false
    this.usingScope = false
    this.route = false
    this.orbit = 0
    this.looking = 0
    this.found.clear()
    this.close = ''
    this.observation.root.userData.scopeYaw = this.observation.root.userData.scopePitch = 0
    this.w.hero.root.rotation.set(0, -this.w.player.facing, 0, 'YXZ')
  }
  sync(data: Save, hud: Hud, o: Options) {
    const p = data.run.flight
    if (!p) {
      if (this.active) {
        this.reset()
        const a = data.run.anchor
        this.w.player.teleport([a.x, a.z], a.facing)
        this.w.rig.restore(a)
      }
      return
    }
    const entering = this.aero?.state !== p
    if (entering) {
      this.reset()
      if (p.deck && !onPlatform(p.x - tower[0], p.z - tower[1])) Object.assign(p, readyToLaunch())
      this.aero = new Airborne(p, this.w.collision)
      this.heading = p.yaw
      this.activeGate = 0
      this.clearFlight()
      if (p.deck) p.y = deckY
      else {
        const nearest = kites.map((k, i) => ({ i, d: gap([p.x, p.z], k.p) })).sort((a, b) => a.d - b.d)
        this.activeGate = p.gate ?? nearest[0].i
      }
      this.route = p.guide ?? false
      this.w.player.stop()
      this.vertical = p.deck ? 0.221 : 0.43
      this.birds.root.visible = true
      this.w.trail.clear()
      this.w.visitor.clear()
      this.w.pursuit.stop()
    }
    this.s = data
    this.options = o
    this.hud = hud
    this.reflect(p)
    this.draw()
  }
  private draw() {
    if (!this.s || !this.hud || !this.options) return
    this.hud.layer.innerHTML = this.usingScope ? scopeHud() : flightHud(this.s, this.options)
    this.close = ''
    this.present()
  }
  private clearFlight() {
    this.stride = 0
    this.steps = 0
    this.toLand = undefined
    this.route = false
    this.orbit = 0
    this.looking = 0
    this.found.clear()
    this.length = 5.38
    this.deckCam = 3.63
    this.departing = 0
  }
  private reflect(p: Flight) {
    const hero = this.w.player
    hero.pos.set(p.x, p.y, p.z)
    hero.grounded = p.deck
    hero.facing = p.yaw
    hero.speed = p.deck ? this.stride : p.speed
    hero.velocity.y = p.vertical
    hero.wet = false
  }
  launch(fromOutside = false) {
    const a = this.aero
    if (!a || this.usingScope || this.toLand) return
    const p = a.state
    if (!fromOutside) {
      if (!p.deck) {
        this.fold()
        return
      }
      if (Math.abs(p.x - ledge[0]) > 1.3 || p.z < ledge[1] - 0.94) {
        this.message('先走上正中间的木跳板，再借风起飞。')
        return
      }
    }
    const guide = this.route
    this.clearFlight()
    this.activeGate = fromOutside ? -1 : 0
    this.route = guide
    a.launch(fromOutside)
    this.vertical = fromOutside ? 0.324 : 0.255
    this.departing = 1
    this.heading = p.yaw
    this.rememberCourse()
    this.reflect(p)
    this.draw()
    this.message(
      fromOutside ? '纸鸢展开了。' : this.touch ? '左右转向，点罗盘可引航。' : '按 A、D 转向。按 T 引航，跟上纸燕。',
      2.62
    )
    this.sound('sail', 0, 0.82)
  }
  private rememberCourse() {
    if (!this.aero) return
    this.aero.state.gate = this.activeGate
    this.aero.state.guide = this.route
  }
  canBurst(s: Save) {
    return (
      knows(s, 'wing') &&
      !this.active &&
      !s.run.below &&
      !s.run.sailing &&
      !['rush', 'hunted'].includes(s.run.stage) &&
      !this.w.player.grounded
    )
  }
  burst(s: Save, h: Hud, o: Options) {
    if (!this.canBurst(s)) return false
    const p = this.w.player,
      solid = this.w.collision,
      { x, y, z } = p.pos
    if (y - surface(x, z) < 0.29 || p.velocity.y < -6.21) return false
    for (const dy of [1.32, 2.4, 3.8, 5.2]) {
      if (solid.inside(x, y + dy, z, 1.09, true)) {
        this.message('头顶有遮挡，在空旷的地方展开纸鸢。')
        return false
      }
    }
    s.run.anchor = this.w.rig.anchor(p)
    s.run.flight = { ...readyToLaunch(), x, y, z, yaw: p.facing, deck: false, fromLand: true }
    this.sync(s, h, o)
    this.launch(true)
    return true
  }
  private fold() {
    const a = this.aero
    if (!a || a.state.deck || this.toLand || a.state.seconds < 0.58) return
    a.state.fold = !a.state.fold
    if (a.state.fold) this.route = false
    if (this.w.time - this.lastReward > 2.66)
      this.message(a.state.fold ? '收翼下降，落地前可以再次展开。' : '重新展开纸鸢。', 1.72)
    this.sound('sail', 0, 0.51)
  }
  boost() {
    if (!this.aero || !this.flying) return
    if (this.aero.boost()) {
      this.sound('bell', 0, 0.64)
      this.sound('sail', 0, 0.91)
      this.w.air.echo(this.w.player.pos)
      this.message('借风抬升', 1.13)
    } else if (this.aero.state.fold) this.message('先展开纸鸢。', 1.22)
    else this.message('风还没有回来。', 1.24)
  }
  guideNext() {
    if (!this.aero || this.toLand) return
    if (this.usingScope) {
      this.follow = (this.follow + 1) % places.length
      this.spot(places[this.follow])
      return
    }
    this.route = !this.route
    if (this.route) {
      this.aero.state.fold = false
      if (this.deck) this.activeGate = 0
      else if (this.activeGate < 0) this.activeGate = Math.max(0, firstKite(this.s!.memory.once))
      this.orbit = 0
      this.looking = 0
    }
    this.rememberCourse()
    this.message(
      this.route
        ? this.deck
          ? '已对准第一只纸燕，起飞后会沿风向转弯。'
          : '已开启风向引导，左右转向可接手。'
        : '自己掌舵，追着纸燕飞。',
      2
    )
    this.present()
  }
  turnCamera(dx: number, dy: number) {
    const c = this.w.rig.sensitivity
    const pitch = (this.w.rig.inverted ? -1 : 1) * dy * c * 0.00292
    if (this.usingScope) {
      const k = this.magnification / 43
      this.pan = Math.PI + clamp(angle(this.pan - Math.PI + dx * c * 0.00296 * k), -1.26, 1.35)
      this.pitch = clamp(this.pitch + pitch * k, -0.295, 1.11)
      return
    }
    if (this.deck) {
      this.heading = angle(this.heading + dx * c * 0.0028)
      this.vertical = clamp(this.vertical + pitch, 0.055, 0.876)
    } else {
      this.orbit = angle(this.orbit + dx * c * 0.0029)
      this.vertical = clamp(this.vertical + pitch, -0.26, 1.14)
      this.looking = 2.16
    }
  }
  zoom(n: number) {
    if (this.usingScope) {
      this.magnification = clamp(this.magnification + n * 4.5, 8, 36)
      return
    }
    if (this.deck) this.deckCam = clamp(this.deckCam + n, 1.85, 5.3)
    else this.length = clamp(this.length + n, 3.84, 9.5)
  }
  private spot(place: Guide) {
    this.pan = bearing(scopeEye.x, scopeEye.z, place.p)
    const d = gap([scopeEye.x, scopeEye.z], place.p)
    this.pitch = Math.atan2(scopeEye.y - place.h, d)
    this.guide = place
    this.magnification = place.angle ?? clamp(1090 / d, 12, 25)
  }
  closeScope() {
    this.usingScope = false
    this.observation.root.userData.scopeYaw = this.observation.root.userData.scopePitch = 0
    this.draw()
  }
  private scopeOpen() {
    this.usingScope = true
    this.message('', 0)
    this.follow = 0
    this.spot(places[0])
    this.draw()
  }
  interact(): 'map' | 'exit' | 'save' | undefined {
    if (!this.aero || !this.s) return
    if (this.usingScope) {
      if (this.guide) {
        const label = this.guide.name
        this.hud!.chart.marker = this.guide.site === 'dock' && this.s!.run.stage === 'sail' ? 'boat' : this.guide.site
        this.message('已在海岛地图标出「' + label + '」。')
      } else this.message('准星里还没有地标。')
      this.closeScope()
      return
    }
    if (!this.deck) {
      this.boost()
      return
    }
    switch (this.close) {
      case 'scope':
        this.scopeOpen()
        break
      case 'launch':
        this.launch()
        return 'save'
      case 'map':
        return 'map'
      case 'down':
        return 'exit'
      default:
        this.message('走近右边的单筒镜，或到中间的木板上起飞。')
    }
  }
  /** 脚离开跳板后采用固定子帧积分。着地前仍调整翼面，翼骨收起后才恢复步行。 */
  step(input: Motion, dt: number) {
    const a = this.aero
    if (!a || !this.s) return false
    const p = a.state
    if (this.usingScope) {
      this.turnCamera(input.right * dt * 830, -input.forward * dt * 610)
      this.present()
      return false
    }
    if (input.jump) {
      if (p.deck) this.launch()
      else this.fold()
    }
    if (p.deck) {
      const k = Math.hypot(input.right, input.forward)
      const yh = this.heading + Math.atan2(input.right, input.forward)
      this.stride = damp(this.stride, Math.min(1, k) * 2.67, 18, dt)
      if (k > 0.015) {
        p.yaw = angle(p.yaw + angle(yh - p.yaw) * (1 - Math.exp(-dt * 15.3)))
        const d = Math.min(k, 1) * 2.67 * dt
        const before = this.aero!.position
        walkDeck(p, Math.sin(yh) * d, -Math.cos(yh) * d)
        this.steps += gap(before, a.position)
        if (this.steps > 0.77) {
          this.steps = 0
          this.sound('wood', 0, 0.24)
        }
      }
    } else if (this.toLand) {
      if (this.finish(dt)) return true
    } else {
      const k = Math.abs(input.right) > 0.16 ? clamp(input.right, -1, 1) : 0
      if (k !== 0) this.route = false
      this.looking -= dt
      this.departing = Math.max(0, this.departing - dt)
      if (this.looking <= 0) this.orbit = damp(this.orbit, 0, 3.04, dt)
      if (p.seconds < 1.53 && this.looking <= 0) this.vertical = damp(this.vertical, 0.43, 3.6, dt)
      const target = kites[this.activeGate]
      const guide = this.route && target ? bearing(p.x, p.z, target.p) : undefined
      const end = a.step(dt, { guide, turn: k, forward: input.forward, fast: input.fast })
      this.heading = angle(this.heading + angle(p.yaw - this.heading) * (1 - Math.exp(-dt * 6.4)))
      this.checkKites(p)
      if (end) this.stopFlight(end, p)
    }
    this.rememberCourse()
    this.reflect(p)
    this.present()
    return false
  }
  private checkKites(p: Flight) {
    const s = this.s!
    let closest = -1,
      distance = 1e6
    for (let i = 0; i < kites.length; i++) {
      const target = kites[i]
      const d = gap(target.p, [p.x, p.z])
      if (d < distance && !s.memory.once.includes(kiteFlag(i))) {
        closest = i
        distance = d
      }
      if (d > 2.145 || this.found.has(i)) continue
      if (Math.abs(p.y + 1.5 - target.height) < 2.78) {
        this.found.add(i)
        const key = kiteFlag(i),
          newOne = !s.memory.once.includes(key)
        addOnce(s.memory.once, key)
        this.birds.found(i, this.w.time)
        this.sound('bell', 0.1, 0.52)
        const total = wingCount(s.memory.once)
        if (newOne) {
          this.lastReward = this.w.time
          if (total === 7) {
            remember(s, 'wing')
            this.sound('seven', 0, 0.7)
            this.message(
              this.touch
                ? '收齐七只纸燕。空旷处跳起后再点一次跳跃，即可乘风。'
                : '七纸归风　·　今后在空旷处跳起，再按一次空格就能展翼。',
              6
            )
          } else this.message('纸燕 ' + (i + 1) + '　「' + wishes[i][0] + '」', 2.08)
        }
        if (i === this.activeGate) {
          this.activeGate = i + 1 < kites.length ? i + 1 : -1
          if (this.activeGate === -1) this.route = false
        }
      } else if (this.route && i === this.activeGate) {
        this.activeGate = i + 1 < kites.length ? i + 1 : -1
        this.message('高度错开了。下一次还可以来接它。', 1.94)
      }
    }
    if (!this.route && this.activeGate < 0 && closest >= 0 && !this.found.has(closest)) this.activeGate = closest
  }
  private stopFlight(result: Arrival, p: Flight) {
    this.route = false
    const a = this.s!.run.anchor
    const where = result.point || landingSpot([a.x, a.z], this.w.collision, 6) || L.start
    const h = surface(...where)
    const duration = clamp(0.24 + Math.sqrt(Math.abs(p.y - h)) * 0.25, 0.26, 1.24)
    this.toLand = { where, duration, time: 0, from: new T.Vector3(p.x, p.y, p.z), cause: result.reason }
    if (result.reason === 'sea') this.message('风把你送回了最后一处能落脚的岸边。', 3.76)
    if (result.reason === 'obstacle') this.message('遇到遮挡，纸鸢就近落地。', 2)
  }
  private finish(dt: number) {
    const end = this.toLand!,
      p = this.aero!.state
    end.time += dt
    const t = clamp(end.time / end.duration)
    const [x, z] = end.where
    p.x = mix(end.from.x, x, smooth(0, 1, t))
    p.z = mix(end.from.z, z, smooth(0, 1, t))
    p.y = mix(end.from.y, surface(x, z), t * t) + Math.sin(t * Math.PI) * 0.081
    p.bank = damp(p.bank, 0, 7, dt)
    p.speed = damp(p.speed, 0, 5, dt)
    p.open = Math.min(p.open, 1 - smooth(0.11, 0.946, t))
    if (t < 1) return false
    const { player, rig } = this.w
    player.teleport([x, z], p.yaw)
    rig.center(p.yaw, 0.173, true)
    this.s!.run.anchor = rig.anchor(player)
    delete this.s!.run.flight
    this.sound('land', 0, 0.76)
    return true
  }
  frame(dt: number, lens?: Lens) {
    const w = this.w,
      a = this.aero
    this.observation.root.visible = !this.usingScope
    this.observation.update(w.time, w.night)
    if (!a || !this.s) return false
    const p = a.state,
      cam = w.camera
    w.rig.fadeBody = false
    this.groundShadow.visible = p.deck
    this.groundShadow.position.set(p.x, p.y + 0.027, p.z)
    this.birds.root.visible = !this.usingScope
    if (this.birds.root.visible) this.birds.update(w.time, dt, this.s.memory.once, this.activeGate)
    if (p.deck) {
      w.directorPose = { at: w.player.pos, facing: p.yaw, speed: this.stride, offGround: true, airborne: false }
    } else {
      w.directorPose = {
        at: w.player.pos,
        facing: p.yaw,
        offGround: true,
        action: 'glide',
        actionTime: p.seconds,
        airborne: true,
        speed: p.speed,
        glide: { open: p.open, bank: p.bank, dive: a.descending, lift: a.rising },
      }
    }
    if (lens?.active) {
      lens.frame(cam)
      if (p.deck)
        Object.assign(w.directorPose, {
          action: lens.action,
          actionTime: lens.time,
          facing: lens.heroFacing ?? p.yaw,
        })
      return true
    }
    if (this.usingScope) {
      w.rig.fadeBody = true
      cam.position.copy(scopeEye)
      cam.position.x += Math.sin(this.pan) * 0.94
      cam.position.z -= Math.cos(this.pan) * 0.94
      cam.position.y -= Math.sin(this.pitch) * 0.82
      cam.rotation.set(-this.pitch, -this.pan, 0, 'YXZ')
      cam.fov = this.magnification
      this.observation.root.userData.scopeYaw = angle(Math.PI - this.pan)
      this.observation.root.userData.scopePitch = -this.pitch
    } else {
      const yaw = this.heading + this.orbit
      const m = p.deck ? 1 : 0
      const target = this.local.set(p.x, p.y + (p.deck ? 1.13 : 1.54), p.z)
      const range = p.deck ? this.deckCam : this.length * (cam.aspect < 1 ? clamp(0.827 / cam.aspect, 1.08, 1.93) : 1)
      const span = Math.cos(this.vertical) * range
      const eye = this.projected.set(
        p.x - Math.sin(yaw) * span + m * 0.319 * Math.cos(yaw),
        target.y + Math.sin(this.vertical) * range,
        p.z + Math.cos(yaw) * span + m * 0.319 * Math.sin(yaw)
      )
      const reach = w.collision.cameraLimit(target, eye, true)
      cam.position.lerpVectors(target, eye, reach)
      cam.rotation.set(-this.vertical, -yaw, w.rig.stable ? 0 : p.bank * -0.045, 'YXZ')
      cam.fov = (p.deck ? 55 : 52) + (cam.aspect < 1 ? 10 : 0)
      if (reach * range < 0.79) w.rig.fadeBody = true
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return true
  }
  private present() {
    const a = this.aero,
      s = this.s
    if (!a || !s) return
    const p = a.state
    if (this.usingScope) {
      let close: Guide | undefined,
        d = 0.37
      for (const k of places) {
        const delta = this.cursor.set(k.p[0], k.h, k.p[1]).project(this.w.camera)
        if (delta.z < 0 || delta.z > 1) continue
        const z = Math.hypot(delta.x, delta.y)
        if (z < d) {
          d = z
          close = k
        }
      }
      this.guide = close
      const deg = (Math.round((this.pan * 180) / Math.PI) + 360) % 360
      el('heading').textContent =
        ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][Math.round(deg / 45) % 8] + '　' + deg + '°'
      el('scope-zoom').textContent = (52 / this.magnification).toFixed(1) + ' 倍'
      el('landmark').textContent = close
        ? close.name + '　' + Math.round(gap(a.position, close.p)) + ' 米'
        : '移动镜头，寻找地标'
      return
    }
    const canvas = el<HTMLCanvasElement>('air-map')
    if (!canvas) return
    const dir = el('kite-dir'),
      pin = el('kite-mark')
    this.hud!.chart.mini(canvas, a.position, this.heading + this.orbit, [], this.w.time, s)
    const tip = el('interact')
    const near =
      gap(a.position, scope) < 1.02
        ? 'scope'
        : gap(a.position, stair) < 0.84
          ? 'down'
          : gap(a.position, [tower[0] + 2.36, tower[1] + 5.22]) < 1.41
            ? 'map'
            : Math.abs(p.x - ledge[0]) < 1.3 && p.z >= ledge[1] - 0.94
              ? 'launch'
              : ''
    if (near !== this.close && p.deck) {
      this.close = near
      const label =
        near === 'scope'
          ? '用望远镜眺望'
          : near === 'map'
            ? '摊开旧地图'
            : near === 'down'
              ? '走下灯塔'
              : '展开纸鸢起飞'
      tip.innerHTML = key('F') + '<span>' + label + '</span>' + icon('arrow')
    }
    tip.hidden = !p.deck || !near
    const above = p.y - surface(p.x, p.z)
    el('altitude').textContent = p.deck ? '海拔 22 米' : '距地 ' + Math.max(0, Math.round(above)) + ' 米'
    el('kites-total').textContent = wingCount(s.memory.once) + ' / 7'
    const target = kites[this.activeGate]
    const advice = this.route
      ? '引航中　·　转向可接手'
      : p.deck
        ? '右侧有望远镜，正前方起飞'
        : p.fold
          ? '收翼中　·　可重新展开'
          : target
            ? this.touch
              ? '点罗盘开启引航'
              : '按 T 开启引航'
            : '风从海那边吹来'
    el('air-objective').textContent = advice
    const lift = el('air-lift')
    if (lift) {
      lift.classList.toggle('cooling', p.charge > 0.08)
      lift.querySelector('small')!.textContent = p.charge > 0.08 ? Math.ceil(p.charge) + '' : ''
      const meter = el('lift-meter')
      const vy = p.vertical
      meter.querySelector('span')!.textContent = (vy > 0 ? '↑ ' : '↓ ') + Math.abs(vy).toFixed(1) + ' 米/秒'
      meter.querySelector('i')!.style.transform = 'scaleY(' + clamp(Math.abs(vy) / 6, 0.08, 1) + ')'
      meter.classList.toggle('rising', vy > 0.024)
    }
    pin.hidden = true
    dir.hidden = true
    if (!target || p.deck || this.toLand || !this.options?.guide) return
    const q = this.cursor.set(target.p[0], target.height + 1.53, target.p[1]).project(this.w.camera)
    const d = gap(a.position, target.p)
    const on = q.z > 0 && q.z < 1 && Math.abs(q.x) < 0.83 && Math.abs(q.y) < 0.69
    if (on && d > 3.7) {
      pin.hidden = false
      pin.style.transform =
        'translate3d(' + ((q.x + 1) * innerWidth) / 2 + 'px,' + ((1 - q.y) * innerHeight) / 2 + 'px,0)'
      pin.querySelector('small')!.textContent = Math.ceil(d) + ' 米'
    } else if (!on && d > 3.7) {
      const theta = angle(bearing(p.x, p.z, target.p) - this.heading - this.orbit)
      dir.hidden = false
      dir.querySelector('svg')!.style.transform = 'rotate(' + (theta - Math.PI / 2) + 'rad)'
      dir.querySelector('span')!.textContent = target.line + '　' + Math.ceil(d) + ' 米'
    }
  }
}
