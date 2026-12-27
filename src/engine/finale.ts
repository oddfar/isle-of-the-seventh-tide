import * as T from 'three'
import { createActor } from '../actors'
import type { Departure } from './departure'
import type { Ending } from '../story/endings'
import type { Island } from '../world/island'
import { surface } from '../world/terrain'
import { locations as L, PIER_YAW } from '../world/atlas'
import { clamp, mix, smooth, type XZ } from './math'

export const seconds: Record<Ending, number> = {
  '11': 4.14,
  '121': 3.3,
  '1222': 3.14,
  '12212': 3.7,
  '122111': 2.53,
  '122113': 2.53,
  '1221121': 5.38,
  '12211221': 4.4,
  '12211222': 2.96,
  tide: 2.86,
  keeper: 4.7,
  exchange: 12.84,
  dawn: 5.48,
  ferryman: 6.5,
  letter: 8.36,
}
type Sound = (cue: string, pan?: number, gain?: number) => void
const here = (p: XZ) => new T.Vector3(p[0], surface(p[0], p[1]), p[1])
const fwd = (a: number) => new T.Vector3(Math.sin(a), 0, -Math.cos(a))
const across = (a: number) => new T.Vector3(Math.cos(a), 0, Math.sin(a))
const yaw = (from: T.Vector3, to: T.Vector3) => Math.atan2(to.x - from.x, from.z - to.z)
const offset = (p: T.Vector3, side: number, h: number, depth: number) => p.clone().add(new T.Vector3(side, h, depth))

/** 当场演出结束前即已提交结局。切换标签、刷新或跳过镜头都不会再触发一次死亡。 */
export class Finale {
  id?: Ending
  t = 0
  ready = false
  private start = new T.Vector3()
  private forward = new T.Vector3()
  private lateral = new T.Vector3()
  private theta = 0
  private used = new Set<string>()
  private spot = new T.PointLight('#99f2ff', 0, 4.4, 1.52)
  private shade?: ReturnType<typeof createActor>
  private elder?: ReturnType<typeof createActor>
  private props = new T.Group()
  private nightBefore = 0
  mild = false
  private departure?: Departure
  private requested = false
  private problem = false
  prepare() {
    if (this.requested) return
    this.requested = true
    void import('./departure')
      .then(({ Departure }) => {
        this.departure = new Departure(this.w)
      })
      .catch(() => {
        this.problem = true
      })
  }
  private board(dt: number) {
    if (!this.departure) {
      if (!this.problem && this.t > 1.8) this.t -= dt
      return false
    }
    this.t += dt
    this.cue(0.04, 'railway')
    this.cue(8.7, 'bell', 0.18, 0.27)
    this.departure.render(this.t, this.w.time, dt, this.id === 'dawn')
    this.ready = this.t >= 15.8
    return true
  }
  constructor(
    private w: Island,
    private sound: Sound
  ) {
    this.props.add(this.spot)
    this.props.visible = false
    this.w.scene.add(this.props)
  }
  begin(id: Ending, scares: boolean) {
    this.stop()
    this.t = 0
    this.ready = false
    this.id = id
    this.mild = !scares
    this.nightBefore = this.w.phase
    this.used.clear()
    this.w.pursuit.stop()
    this.w.cast.talk()
    if (id === '12212' || id === 'keeper' || id === 'exchange') this.w.cast.root.visible = false
    if (id === '1222') this.w.cast.suppress = 'granny'
    if (id === '11') this.w.cast.emptyPlate = true
    this.start.copy(this.w.player.pos)
    this.theta = this.w.player.facing
    this.forward.copy(fwd(this.theta))
    this.lateral.copy(across(this.theta))
    this.props.visible = true
    if (id === '1221121') this.w.acting = () => this.seat()
    if (id === 'exchange') this.prepare()
    if (id === '12211221' || id === 'dawn') {
      this.prepare()
      this.w.alternate = (dt) => this.board(dt)
    }
  }
  stop() {
    if (!this.id) return
    if (this.id === 'exchange') this.departure?.leaveLake()
    if (this.id === '1221121') {
      const boat = this.w.built.get('boat')!.root
      boat.position.set(L.boat[0], 0, L.boat[1])
      boat.rotation.set(0, PIER_YAW + 1.63, 0, 'XYZ')
    }
    this.w.hero.root.rotation.set(0, -this.w.player.facing, 0, 'XYZ')
    this.w.acting = undefined
    this.w.alternate = undefined
    this.w.cast.root.visible = true
    this.w.cast.suppress = undefined
    this.w.cast.emptyPlate = false
    const woman = this.w.cast.actorAt('woman')
    if (woman) woman.root.position.copy(here(L.woman))
    this.props.visible = false
    this.spot.intensity = 0
    this.w.phase = this.nightBefore
    if (this.shade) this.shade.root.visible = false
    if (this.elder) this.elder.root.visible = false
    this.id = undefined
  }
  private cue(at: number, id: string, pan = 0, gain = 1) {
    const k = at + '.' + id
    if (this.t >= at && !this.used.has(k)) {
      this.used.add(k)
      this.sound(id, pan, gain)
    }
  }
  private shot(eye: T.Vector3, focus: T.Vector3, fov: number, dutch = 0, avoid = true) {
    const { rig, camera, collision } = this.w
    if (avoid) {
      const limit = collision.cameraLimit(focus, eye, true)
      if (limit > 0.42) eye.lerpVectors(focus, eye, limit)
    }
    camera.position.copy(eye)
    camera.lookAt(focus)
    camera.rotateZ(rig.stable ? 0 : dutch)
    camera.fov = fov + clamp(1.33 - camera.aspect, 0, 0.8) * 23
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  private local(s: number, h: number, f: number) {
    const p = this.start.clone().addScaledVector(this.forward, f).addScaledVector(this.lateral, s)
    p.y += h
    return p
  }

  private supper() {
    const t = this.t,
      loss = smooth(1.8, 3.8, t)
    this.cue(0.97, 'crack', -0.19, 0.34)
    this.cue(1.96, 'cold')
    this.cue(2.46, 'drop', 0.27)
    this.cue(3.28, 'land')
    this.w.directorPose = {
      action: t < 1.78 ? 'bite' : 'poison',
      actionTime: t < 1.78 ? t : t - 1.78,
      speed: 0,
      facing: this.theta,
    }
    const q = this.local(0, 1.33 - loss * 0.88, 0)
    if (t < 1.78) this.shot(this.local(1 - 0.12 * t, 1.47, 1.45 - 0.12 * t), q, 39)
    else
      this.shot(this.local(1.16 + loss * 0.94, 1.33 + 0.67 * loss, 1.49 + loss * 0.31), q, 40 + loss * 8, -loss * 0.1)
  }

  private graze(dt: number) {
    const id = this.id!,
      t = this.t,
      duration = seconds[id],
      u = t / duration
    const lunge = smooth(0.42, 0.83, u)
    this.w.phase = Math.max(this.nightBefore, smooth(0.0, 0.48, u))
    this.shade ??= createActor('ghost')
    const ghost = this.shade
    if (!ghost.root.parent) this.props.add(ghost.root)
    ghost.root.visible = true
    const item = id === '122111' || id === '122113'
    const d = id === '122113' ? mix(2.46, 0.92, smooth(0.22, 0.84, t)) : mix(2.65, this.mild ? 1.18 : 0.82, lunge)
    const p = this.local(id === '122113' ? 0.074 : -0.35 + 0.3 * lunge, 0, d)
    p.y = this.start.y + 0.05 + Math.sin(t * 5) * 0.084
    ghost.root.position.copy(p)
    ghost.root.rotation.y = -yaw(p, this.start)
    ghost.update({
      dt,
      time: this.w.time,
      night: 1,
      speed: 2.1,
      vy: 0,
      turn: 0,
      airborne: false,
      action: u > 0.34 && u <= 0.56 ? 'attack' : u > 0.56 ? 'lunge' : undefined,
      actionTime: lunge,
    })
    this.spot.position.copy(this.local(0.12, 1.27, d - 0.48))
    this.spot.intensity = 0.68 + lunge * 0.25
    this.spot.color.set('#78e6fe')
    this.w.directorPose = {
      facing: this.theta,
      action: item ? (id === '122111' ? 'candle' : 'knife') : id === '121' && u < 0.44 ? 'sleep' : 'fear',
      actionTime: t,
      speed: 0,
      expression: 'fear',
    }
    this.cue(0.17, 'rustle')
    this.cue(duration * 0.52, 'scare')
    if (!this.mild && u > 0.55) {
      this.w.rig.fadeBody = true
      const head = ghost.root.getObjectByName('垂首')!.localToWorld(new T.Vector3(0, 8, -9))
      const eye = head
        .clone()
        .addScaledVector(this.forward, -1.28 + 0.79 * lunge)
        .addScaledVector(this.lateral, 0.068)
      this.shot(eye, offset(head, 0, -0.074, 0), 49, -0.072 * lunge, false)
    } else {
      // 东岔路尽头的枯木正好挡住正侧面。先跟着她的肩膀，把海面留给来人。
      const eye =
        id === '12211222'
          ? this.local(1.61 - 0.49 * u, 1.58, -1.62 + 0.33 * u)
          : this.local(3.62 - 0.48 * u, 1.49, 0.62)
      const look = this.local(0, 1.04, 1.03)
      this.shot(eye, look, 45)
    }
  }

  private betrayal(dt: number) {
    const t = this.t,
      p = this.start
    const woman = this.w.cast.actorAt('woman')
    if (woman) {
      woman.root.position.lerpVectors(here(L.woman), this.local(0, 0, 0.66), smooth(0.64, 1.43, t))
      woman.root.rotation.y = -yaw(woman.root.position, p)
      this.w.acting = () => {
        woman.update({
          dt,
          time: this.w.time,
          speed: 0,
          airborne: false,
          vy: 0,
          turn: 0,
          night: 1,
          action: 'attack',
          expression: 'angry',
        })
      }
    }
    const turn = smooth(0.37, 1.25, t)
    this.w.directorPose = {
      action: t > 1.55 ? 'fall' : t > 0.94 ? 'fear' : undefined,
      actionTime: t > 1.55 ? t - 1.55 : Math.max(0, t - 0.94),
      facing: this.theta + Math.PI * turn,
      expression: 'fear',
      speed: 0,
    }
    const look = this.local(0, 1.26 - 0.36 * smooth(1.7, 2.9, t), 0.52)
    this.shot(this.local(2.25, 1.38, 0.26), look, 43, -turn * 0.062)
    this.cue(0.65, 'drop')
    this.cue(1.2, 'scare')
    this.cue(1.95, 'land')
  }

  private seat() {
    const boat = this.w.built.get('boat')!.root
    const hull = boat.getObjectByName(boat.name + '·构件') || boat
    const root = this.w.hero.root
    root.position.copy(hull.localToWorld(new T.Vector3(0.285, 0.092, 0.072)))
    hull.getWorldQuaternion(root.quaternion)
  }
  private shipwreck() {
    const t = this.t,
      sink = smooth(2.02, 5.26, t)
    const theta = 0.81 - 0.033 * t
    const boat = this.w.built.get('boat')!.root
    boat.position.set(-38 - Math.sin(theta) * 2 * t, -1.69 * sink * sink, -26 - Math.cos(theta) * 2 * t)
    boat.rotation.set(
      0.26 * sink + 0.084 * Math.sin(5.3 * t) * sink,
      theta,
      0.46 * sink + 0.11 * sink * Math.cos(4.2 * t),
      'YXZ'
    )
    const p = boat.position
    this.w.directorPose = {
      action: 'ride',
      actionTime: t,
      facing: -theta,
      at: p.clone(),
      speed: 0,
      offGround: true,
      expression: sink > 0.04 ? 'fear' : 'calm',
    }
    const eye = offset(p, 3.55 + 0.54 * t, 0, 3.4 - 0.49 * t)
    eye.y = 1.84 + 0.083 * Math.cos(this.w.time)
    const aim = offset(p, 0, 0.55, 0)
    aim.y = Math.max(0.08, aim.y)
    this.shot(eye, aim, 43, -0.057 * sink, false)
    this.cue(0.2, 'surf')
    this.cue(1.23, 'wood')
    this.cue(1.81, 'crack')
    this.cue(2.88, 'waveHit')
  }

  private goodbye(dt: number) {
    const t = this.t,
      end = this.id
    if (end === 'keeper') {
      this.w.phase = 0.46
      const p = here([4.714, -14.53])
      this.w.directorPose = { at: p, action: 'wave', actionTime: t, speed: 0, facing: -2.12, expression: 'smile' }
      // 借花坡上方的空隙横移，别让近景的灌木盖住挥手的人。
      const pull = smooth(0, 4.7, t)
      this.shot(
        offset(p, -1.49 - 0.88 * pull, 1.314 + 0.58 * pull, 2.38 + 0.92 * pull),
        offset(p, 0.066, 1.004, -0.197),
        44 + 2.4 * pull,
        0,
        false
      )
      this.cue(0.86, 'bell')
      return
    }
    if (end === 'exchange') {
      if (this.departure) {
        if (this.elder) this.elder.root.visible = false
        this.departure.exchange(t, dt)
        this.cue(0.32, 'bell', -0.19, 0.43)
        this.cue(2.46, 'surf')
        this.cue(3.84, 'departure')
        for (let i = 0; i < 7; i++) this.cue(3.22 + i * 0.863, 'bell', 0.14, 0.43 + 0.044 * i)
        this.cue(8.65, 'waveHit')
        return
      }
      // 低带宽下暂守在湖边，若站台无法载入，仍能以湖边的告别完成本结局。
      if (!this.problem) {
        this.t = 0
        this.w.rig.fadeBody = true
        const shore = here(L.mirror)
        this.shot(offset(shore, -0.76, 1.35, 1.21), offset(shore, 3.8, 0.22, -0.54), 46, 0, false)
        return
      }
      this.w.phase = 0.82
      const p = here(L.mirror)
      this.elder ??= createActor('granny')
      const old = this.elder
      if (!old.root.parent) this.props.add(old.root)
      old.root.visible = true
      old.root.position.copy(offset(p, 1.41, 0.03, -0.43))
      old.root.rotation.y = 1.79
      old.update({
        time: this.w.time,
        dt,
        night: 1,
        speed: 0,
        turn: 0,
        vy: 0,
        airborne: false,
        action: 'reveal',
        expression: 'sad',
      })
      this.w.directorPose = { at: p, facing: 1.26, speed: 0, action: 'wave', expression: 'sad', actionTime: t }
      this.shot(offset(p, 0.83, 1.89, 3.8 - 0.22 * t), offset(p, 0.79, 0.92, -0.13), 43)
      this.cue(0.57, 'bell')
      this.cue(2.36, 'waveHit')
      return
    }
    this.w.phase = mix(0.54, 0.24, smooth(0, 4, t))
    const p = this.local(0, 0, t * 1.35)
    p.y = surface(p.x, p.z)
    this.w.directorPose = { at: p, facing: this.theta, speed: 1.35, expression: 'smile' }
    this.shot(this.local(2.6, 2.52 + t * 0.29, -2.61 + t * 0.42), offset(p, 0, 1.24, 0), 47 + t * 0.75)
    this.cue(0.3, 'bell')
  }
  render(dt: number) {
    const id = this.id
    if (!id) return
    this.t += dt
    this.w.rig.fadeBody = false
    if (id === '11') this.supper()
    else if (id === '1221121') this.shipwreck()
    else if (id === '1222') this.betrayal(dt)
    else if (['keeper', 'exchange', '12211221', 'dawn'].includes(id)) this.goodbye(dt)
    else this.graze(dt)
    this.ready = this.t >= (id === 'exchange' && this.problem ? 4.47 : seconds[id])
  }
}
