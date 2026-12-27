import { HartFilm } from './hartfilm'
import { isStation } from '../story/hart'
import { Vector3 } from 'three'
import { clamp, mix, smooth } from './math'
import type { Island } from '../world/island'
import type { Line, SceneID } from '../story/dialogue'
import type { Site } from '../world/atlas'
import { Drama } from './drama'
import { coord } from '../ui/hud'

// 刻字面与地面的薄纸都必须从正面读。目标在实物碰撞体内部时，环绕探测会把相机推回主角身后。
const inscriptions = {
  grave: [0.19, 1.14, 1.64, 0.762, 0.154, 44],
  oath: [0.31, 1.14, 2.21, 0.757, 0.558, 43],
  token: [0.15, 1.07, 0.518, 0.126, 0, 36],
  note: [0.16, 1.56, 1.25, 1.39, -0.294, 36],
  cove: [0.39, 1.14, 0.827, 0.11, 0, 36],
  bell: [-1.213, 2.095, 1.95, 2.748, 0, 36],
} as const

const hasFixedView = (site: Site | undefined): site is keyof typeof inscriptions =>
  !!site && Object.hasOwn(inscriptions, site)
type Framing = 'title' | 'conversation' | 'fishing' | 'play' | 'ending'

/** 现场取景。对话靠近说话者，结束后保留玩家开口前的观察方向。 */
export class Cinema {
  type: Framing = 'title'
  site?: Site
  line?: Line
  id?: SceneID
  private a = new Vector3()
  private to = new Vector3()
  private desired = new Vector3()
  private point = new Vector3()
  private focus = new Vector3()
  private back = new Vector3()
  hideHero = false
  drama: Drama
  private deer: HartFilm
  constructor(private world: Island) {
    this.drama = new Drama(world)
    this.deer = new HartFilm(world)
  }
  set(type: Framing, site?: Site, id?: SceneID, line?: Line, index = 0) {
    this.drama.set(id, index)
    this.deer.set(isStation(id) ? id : undefined, index)
    this.world.ferry.direct(id, index)
    this.type = type
    this.site = site
    this.line = line
    this.id = id
  }
  pet(time: number) {
    const { camera: cam, player, collision, rig } = this.world
    const a = player.facing,
      f = this.a.set(Math.sin(a), 0, -Math.cos(a)),
      r = this.back.set(Math.cos(a), 0, Math.sin(a))
    const p = player.pos
    const center = this.point.copy(p).addScaledVector(f, 0.34)
    center.y += 0.51
    const q = this.to.copy(p).addScaledVector(f, 1.14).addScaledVector(r, 1.54)
    q.y += 0.84
    const limit = collision.cameraLimit(center, q, true)
    if (limit < 0.59) return
    const k = rig.stable ? 1 : smooth(0, 0.31, time) * (1 - smooth(1.95, 2.38, time))
    rig.fadeBody = false
    const forward = this.desired
    cam.getWorldDirection(forward)
    const previous = this.focus.copy(cam.position).addScaledVector(forward, 2.6)
    cam.position.lerp(q.lerpVectors(center, q, limit), k)
    cam.lookAt(previous.lerp(center, k))
    cam.fov = mix(cam.fov, cam.aspect < 1 ? 60 : 47, k)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  update(dt: number) {
    const { camera: cam, player, collision, cast, time, rig } = this.world
    const p = player.pos,
      at = this.site
    this.hideHero = false
    const type = this.type
    if (this.world.ferry.shot() || this.drama.update(dt)) return
    if (type === 'title') {
      const u = rig.stable ? 0 : Math.sin(time * 0.141)
      const w = clamp(cam.aspect, 1.08, 2)
      const shift = cam.aspect < 1 ? 0.06 : 0.18 * w
      const range = cam.aspect < 1 ? 4.75 : 3.8
      cam.position.set(-1.08 + 0.088 * u, p.y + 1.81 + 0.026 * Math.cos(time * 0.17), range)
      cam.rotation.set(-0.084, -0.338 + shift * 0.9 - 0.008 * u, 0, 'YXZ')
      cam.fov = cam.aspect < 1 ? 64 : 51.25
    } else if (type === 'conversation' && isStation(at)) {
      this.deer.frame()
    } else if (type === 'conversation' && at === 'moor') {
      cam.position.set(82.65, 3.49, 8.63)
      cam.lookAt(88.03, 1.88, 3.66)
      cam.fov = cam.aspect < 1 ? 71 : 51
      rig.fadeBody = false
    } else if (type === 'conversation' && hasFixedView(at)) {
      const [dx, h, dz, y2, z2, fov] = inscriptions[at]
      const q = coord(at)
      cam.position.set(q.x + dx, q.y + h, q.z + dz)
      cam.lookAt(q.x, q.y + y2, q.z + z2)
      cam.rotateX(-0.075)
      cam.fov = cam.aspect < 1 ? 61 : fov
      this.hideHero = true
    } else if (type === 'conversation' && at) {
      const actor = cast.actorAt(at)
      const item = ['cape', 'desk', 'logbook', 'bottle', 'lens', 'scarf', 'stones'].includes(at)
      if (actor || item) {
        const height = actor
          ? at === 'girl'
            ? 1.09
            : at === 'granny' || at === 'indoor' || at === 'trust'
              ? 1.34
              : 1.55
          : (
              {
                cape: 0.82,
                desk: 1.02,
                logbook: 0.91,
                bottle: 0.32,
                lens: 0.22,
                scarf: 1.1,
                stones: 0.29,
              } as Partial<Record<Site, number>>
            )[at] || 0.87
        const q = actor ? actor.root.position.clone().add(new Vector3(0, height, 0)) : coord(at, height)
        const dir = this.a.subVectors(p, q)
        dir.y = 0
        if (dir.lengthSq() < 0.001) dir.set(0, 0, 1)
        dir.normalize()
        const distance = actor ? (this.id === 'truth' ? 1.28 : 2.05) : 1.39
        const right = this.back.set(dir.z, 0, -dir.x)
        const rise = actor ? 0.074 : 0.94
        this.desired
          .copy(q)
          .addScaledVector(dir, distance)
          .addScaledVector(right, actor ? -0.47 : 0.02)
        this.desired.y += rise
        this.focus.copy(q)
        if (actor) this.focus.y -= this.id === 'truth' ? 0.17 : 0.245
        this.focus.addScaledVector(right, actor ? 0.041 : 0)
        const limit = collision.cameraLimit(q, this.desired, true)
        if (limit > 0.51) {
          this.desired.lerpVectors(q, this.desired, limit)
          this.hideHero = true
          cam.position.copy(this.desired)
          cam.lookAt(this.focus)
          cam.fov = actor ? 40 : 48
          if (actor) {
            cam.rotateY(-0.057)
            cam.rotateX(-0.04)
          }
        }
      }
    } else if (type === 'fishing') {
      cam.position.set(-8.81, 2.56, 13.3)
      cam.lookAt(-11, 0.023, 9.79)
      cam.fov = cam.aspect < 0.82 ? 43 : cam.aspect > 1.92 ? 34 : 31
      cam.rotateX(-(cam.aspect < 0.82 ? 0.12 : cam.aspect > 1.92 ? 0.165 : 0.114))
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    if (this.hideHero) rig.fadeBody = true
  }
}
