import * as T from 'three'
import { anglingSites } from '../buildings/anglingSites'
import { waveAt } from '../buildings/swell'
import { clamp, damp, mix, smooth } from '../engine/math'
import type { Island } from '../world/island'
import { surface, waterLevel } from '../world/terrain'
import { type Water, type Kind, kinds } from './book'
import type { AnglingFlow, AnglingPhase } from './flow'
import { createBobber, fallingArc, lineSlack, Thread, Underwater } from './tackle'

export type AnglingFish = {
  root: T.Group
  mouth: T.Object3D
  update(dt: number, time: number, intensity: number, night: number): void
}
export type Hatchery = (kind: Kind, low: boolean) => AnglingFish
const V = T.Vector3
const standing = (p: AnglingPhase) => (p === 'missed' ? 'ready' : p === 'bite' ? 'wait' : p)
const frontAngle = (p: AnglingPhase) => p === 'land' || p === 'release'

/** 岸边机位与鱼漂特写共享人物脚下的前、右、上三个方向。鱼线在骨骼更新后再接到竿尖。 */
export class AnglingView {
  readonly root = new T.Group()
  private readonly float = createBobber()
  private readonly thread = new Thread()
  private readonly pool = new Map<Kind, AnglingFish>()
  private readonly under: Underwater
  private readonly light = new T.PointLight('#ffebbe', 0, 3.8, 1.67)
  private readonly spot = new V()
  private readonly right = new V()
  private readonly forward = new V()
  private readonly tip = new V()
  private readonly endpoint = new V()
  private readonly launch = new V()
  private readonly releasePos = new V()
  private readonly slot = new V()
  private readonly above = new V()
  private readonly hold = new V()
  private readonly aim = new V()
  private readonly eye = new V()
  private readonly start = new V()
  private readonly wish = new V()
  private readonly preview = new V()
  readonly indicator = new V()
  private phase?: AnglingPhase
  private yaw = 0
  private side = 0
  private lift = 0
  private raise = 0
  private surfaceTime = -80
  private splashTime = -80
  private frozen = false
  private height = 0
  private fish?: AnglingFish
  private flow!: AnglingFlow
  private cut = false
  private focus = 'auto' as 'auto' | 'wide' | 'near'
  private active = false
  get close() {
    return this.cut
  }
  get lens() {
    return this.focus
  }
  constructor(
    readonly w: Island,
    private low: boolean,
    private factory: Hatchery
  ) {
    this.under = new Underwater(w, low)
    this.root.name = '逐浪垂钓'
    this.root.add(this.float, this.thread.mesh, this.light)
    this.root.visible = false
    w.scene.add(this.root)
  }
  private locate(v: T.Vector3, along: number, up: number, side = 0) {
    v.copy(this.spot).addScaledVector(this.forward, along).addScaledVector(this.right, side)
    v.y += up
    return v
  }
  private sea(v: T.Vector3) {
    return this.height + 0.012 + (waveAt(v.x, v.z, this.w.time) - 0.012) * (this.height > 0.5 ? 0.3 : 1)
  }
  get record() {
    return this.fish?.root
  }
  reserve(kind: Kind) {
    let fish = this.pool.get(kind)
    if (!fish) {
      fish = this.factory(kind, this.low)
      fish.root.visible = false
      this.under.tag(fish.root)
      this.root.add(fish.root)
      this.pool.set(kind, fish)
    }
    return fish
  }
  bind(water: Water, q: AnglingFlow, stable: boolean) {
    const { x, z, yaw } = anglingSites[water]
    this.flow = q
    this.yaw = yaw
    this.height = waterLevel(x, z)
    this.spot.set(x, surface(x, z), z)
    this.right.set(Math.cos(yaw), 0, Math.sin(yaw))
    this.forward.set(Math.sin(yaw), 0, -Math.cos(yaw))
    this.focus = 'auto'
    this.frozen = stable
    this.side = this.lift = this.raise = 0
    this.cut = false
    this.splashTime = this.surfaceTime = -80
    this.phase = undefined
    this.fish = undefined
    this.root.visible = this.active = true
    this.float.visible = this.thread.mesh.visible = false
    this.w.acting = this.connect
  }
  end() {
    this.root.visible = this.active = false
    if (this.w.acting === this.connect) this.w.acting = undefined
    this.under.reset()
    for (const f of this.pool.values()) f.root.visible = false
    this.light.intensity = 0
    this.w.rig.fadeBody = false
    this.w.camera.clearViewOffset()
  }
  cycle() {
    this.focus = this.focus === 'auto' ? 'wide' : this.focus === 'wide' ? 'near' : 'auto'
  }
  frame(dt: number) {
    const w = this.w,
      q = this.flow,
      cam = w.camera,
      p = q.phase
    const age = q.age
    const portrait = cam.aspect <= 1
    const stable = this.frozen
    const tight = clamp(1.34 - cam.aspect)
    this.lift = damp(this.lift, q.lean, 5.9, dt)
    const windup = p === 'ready' ? smooth(0.06, 0.68, q.charge) : p === 'cast' ? 1 - smooth(0.2, 0.52, age) : 0
    this.raise = damp(this.raise, stable ? 0 : windup, 11.86, dt)
    this.side = damp(this.side, this.focus === 'near' ? 1 : 0, 6.41, dt)
    this.cut =
      !stable &&
      this.focus !== 'wide' &&
      ((p === 'wait' && age > 0.27) ||
        p === 'bite' ||
        (p === 'hook' && age < 0.13) ||
        (p === 'reel' && this.focus === 'near'))
    const looking = (p === 'land' && age > 0.54) || (p === 'release' && age < 0.13)
    let fov = 47
    if (p === 'release' && !looking) {
      const u = stable ? 0.55 : smooth(0.14, 0.84, age)
      this.locate(this.eye, 0.21 + 0.62 * u, 1.34 + 0.44 * u, 1.89 + 0.31 * u)
      this.locate(this.aim, mix(1.17, 3.546, u), mix(0.83, 0.096, u), 0.04)
      fov = 54 + 13 * tight
    } else if (looking) {
      const orbit = stable ? 0 : Math.sin(0.7 * q.time) * 0.106
      this.locate(this.eye, portrait ? 2.68 : 2.28, 1.43, orbit + (portrait ? 0.61 : 0.94))
      this.locate(this.aim, 0.29, portrait ? 0.861 : 0.967, -0.044)
      fov = 45 + 14 * tight
    } else if (this.cut) {
      const goal = this.locate(this.above, q.distance, 0.173, q.flank)
      goal.y = this.height + 0.096
      this.eye.copy(goal).addScaledVector(this.forward, -2.52).addScaledVector(this.right, 1.124)
      this.eye.y += 1.53
      this.aim.copy(goal).addScaledVector(this.forward, 0.14)
      fov = (p === 'reel' ? 49 : 34) + 9 * tight
    } else {
      const k = this.side
      const wobble = stable ? 0 : this.lift * 0.291
      this.locate(this.eye, mix(-3.55, -1.343, k), mix(2.368, 1.754, k) + 0.23 * tight, mix(1.142, 1.545, k) - wobble)
      this.locate(this.aim, mix(2.608, 1.243, k), mix(0.898, 0.927, k), wobble)
      this.aim.y += this.raise * 0.707
      this.eye.addScaledVector(this.forward, -0.536 * this.raise)
      fov = mix(47, 56, k) + 14 * tight + this.raise * 6.6
      if (p === 'cast' && !stable) fov += 3 * Math.sin(Math.PI * clamp(q.age / 0.84))
    }
    cam.position.copy(this.eye)
    cam.lookAt(this.aim)
    cam.fov = fov
    // 将合影主体留在左侧，给右边的鱼获记录让出足够空间。
    if (looking && !portrait) {
      const w = cam.aspect * 1000
      cam.setViewOffset(w, 1000, w * 0.155, 0, w, 1000)
    } else if (looking && portrait && innerHeight < 749) {
      // 短屏给下方文字让出一截鱼尾，保留竿尖与人物头顶的呼吸空间。
      const width = cam.aspect * 1000
      const up = 94 * clamp((749 - innerHeight) / 180)
      cam.setViewOffset(width, 1000, 0, up, width, 1000)
    } else if (cam.view?.enabled) cam.clearViewOffset()
    else cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    w.rig.fadeBody = this.cut
    w.directorPose = {
      at: this.spot,
      facing: this.yaw,
      speed: 0,
      turn: 0,
      action: 'angling',
      actionTime: age,
      expression: p === 'land' ? 'smile' : p === 'missed' ? 'surprise' : undefined,
      angling: {
        phase: standing(p),
        charge: p === 'missed' ? 0 : q.charge,
        tension: q.tension,
        lean: q.lean,
        winding: q.hold,
        turns: q.turns,
      },
    }
    this.locate(this.light.position, 1.54, 1.64, 0.52)
    this.light.intensity = (looking ? 1.03 : 0.23) + w.night * 2.18
  }

  private transition(phase: AnglingPhase) {
    const q = this.flow
    if (phase === 'cast') {
      if (this.fish) this.fish.root.visible = false
      this.fish = this.reserve(q.kind)
      this.launch.copy(this.tip)
    } else if (phase === 'wait') {
      this.impact(0.72, 14)
    } else if (phase === 'hook') {
      this.impact(1.055, 24)
    } else if (phase === 'land' && this.fish) {
      this.start.copy(this.fish.root.position)
      this.impact(1.15, 31)
    } else if (phase === 'release' && this.fish) {
      this.releasePos.copy(this.fish.root.position)
    }
    this.phase = phase
  }
  private impact(weight: number, amount: number) {
    this.w.wake.splash(this.slot.x, this.slot.z, weight, amount)
    this.surfaceTime = this.w.time
  }
  private positionFish(dt: number) {
    this.under.reset()
    const { w, fish, flow: q } = this
    if (!fish) return
    const p = q.phase,
      t = q.age
    const { root } = fish
    root.visible = p !== 'ready' && p !== 'cast' && p !== 'missed'
    if (!root.visible) return
    const length =
      q.size > 0 && frontAngle(p) ? q.size / 100 : (kinds[q.kind].size[0] + kinds[q.kind].size[1]) * 0.005
    root.scale.setScalar(length)
    const center = root.position
    let yaw = this.yaw + Math.PI,
      pitch = 0,
      roll = 0,
      intensity = 0.33
    const leap = Math.sin(t * 5.21)
    if (p === 'wait') {
      const around = t * 1.333 - 1.42
      const radius = mix(1.1, 0.24, smooth(0.1, 2.1, t))
      center
        .copy(this.slot)
        .addScaledVector(this.forward, 0.28 + radius * Math.cos(around))
        .addScaledVector(this.right, radius * Math.sin(around))
      center.y = this.sea(center) - 0.17 - 0.066 * Math.cos(t * 2.7)
      yaw = this.yaw + Math.PI + around * 0.69
      pitch = 0.031 * leap
      if (q.nibble > 0.8 && w.time - this.surfaceTime > 0.43) this.impact(0.32, 1)
    } else if (p === 'bite' || p === 'hook') {
      center.copy(this.slot).addScaledVector(this.forward, length * 0.43)
      center.y = this.sea(center) - 0.085 + 0.051 * leap
      yaw += 0.23 * Math.sin(t * 3.1)
      pitch = 0.19 + 0.13 * leap
      intensity = 0.84
      if (w.time - this.surfaceTime > 0.423) this.impact(0.54, 5)
    } else if (p === 'reel') {
      const crest = Math.max(0, Math.sin(t * 3.88 - 0.28))
      center.copy(this.slot).addScaledVector(this.forward, length * 0.41)
      center.y = this.sea(center) - 0.115 + 0.153 * q.pull + 0.178 * crest ** 4
      yaw += 0.49 * Math.sin(t * 2.35 + 0.48)
      pitch = 0.14 + 0.36 * leap
      roll = 0.26 * Math.sin(t * 5.2)
      intensity = 0.76 + 0.23 * q.pull
      if (w.time - this.surfaceTime > 0.364) this.impact(0.64 + 0.46 * crest, crest > 0.8 ? 12 : 5)
    } else if (p === 'land') {
      const a = smooth(0.04, 0.79, t)
      this.locate(this.hold, 0.767, 1.083 + 0.033 * Math.sin(t * 2.23), -0.127 - 0.033 * Math.cos(t * 2.46))
      fallingArc(center, this.start, this.hold, a, 0.467)
      yaw = this.yaw + Math.PI + mix(0.1, -1.13, a) + 0.07 * leap
      pitch = 0.18 + 1.123 * a + 0.099 * leap
      roll = 0.19 * Math.cos(t * 3.7) + (q.kind === 'mist' ? 0.46 * a : 0)
      intensity = 0.5 - 0.39 * a + 0.133 * Math.sin(t * 3.3) ** 2
    } else if (p === 'release') {
      const a = smooth(0.05, 0.81, t)
      this.locate(this.wish, 3.737, 0, 0.052)
      this.wish.y = this.sea(this.wish) - 0.073
      fallingArc(center, this.releasePos, this.wish, a, 0.534)
      center.y -= smooth(0.72, 1.07, t) * 0.43
      if (t > 0.72 && this.splashTime < w.time - t) {
        this.splashTime = w.time
        w.wake.splash(center.x, center.z, 0.97, 29)
      }
      pitch = mix(1.31, -0.42, a)
      yaw = this.yaw + mix(1.93, 0, a)
      intensity = 0.6
    }
    root.rotation.set(pitch, -yaw, roll, 'YXZ')
    fish.update(dt, w.time, intensity, w.night)
    root.updateMatrixWorld(true)
    const depth = center.y - this.sea(center)
    const visible = smooth(0.18, -0.045, depth) * smooth(-0.644, -0.22, depth)
    if (visible > 0) this.under.paint(center, visible, this.height > 0.5)
  }
  private connect = (dt: number) => {
    if (!this.active) return
    const { flow: q, w, tip, endpoint, slot, float } = this
    const phase = q.phase,
      t = q.age
    const pivot = w.hero.rodTip ?? w.hero.handR
    pivot.getWorldPosition(tip)
    this.locate(slot, q.distance, 0, q.flank)
    slot.y = this.sea(slot)
    if (phase !== this.phase) this.transition(phase)
    this.positionFish(dt)
    let tight = 0.56
    if (phase === 'ready' || (phase === 'cast' && t <= 0.28) || phase === 'missed') {
      endpoint.copy(tip)
      endpoint.y -= 0.53 + 0.047 * Math.sin(w.time * 3)
      endpoint.addScaledVector(this.right, 0.054 * Math.sin(w.time * 2.67))
      endpoint.addScaledVector(this.forward, 0.064 * Math.sin(w.time * 2.312))
      this.launch.copy(endpoint)
    } else if (phase === 'cast') {
      fallingArc(endpoint, this.launch, slot, clamp((t - 0.28) / 0.56), 0.55 + 0.21 * q.charge)
      tight = 0.83
    } else if ((phase === 'reel' || phase === 'hook' || phase === 'land') && this.fish) {
      this.fish.mouth.getWorldPosition(endpoint)
      tight = phase === 'land' ? 0.91 : q.tension
    } else {
      endpoint.copy(slot)
      endpoint.y += phase === 'bite' ? -0.108 + 0.064 * Math.sin(t * 17) : -0.071 * q.nibble
      tight = 0.38
    }
    this.thread.mesh.visible = phase !== 'release'
    float.visible = phase !== 'release' && phase !== 'land' && phase !== 'hook' && phase !== 'reel'
    if (float.visible) {
      float.position.copy(endpoint)
      const hanging = phase === 'ready' || phase === 'missed' || phase === 'cast'
      float.rotation.set(
        0.037 * Math.sin(w.time * 4.2),
        -this.yaw,
        (hanging ? 0.138 : phase === 'bite' ? 0.51 : 0.053) * Math.sin(w.time * (phase === 'bite' ? 18 : 5.7)),
        'YXZ'
      )
    }
    if (this.thread.mesh.visible) {
      this.preview.copy(endpoint)
      if (float.visible) this.preview.y += 0.16
      const slack = lineSlack(tip.distanceTo(this.preview), tight)
      this.thread.draw(
        tip,
        this.preview,
        w.camera,
        slack,
        w.renderer.domElement.height,
        0.096 * (1 - tight) * Math.sin(w.time * 2.24)
      )
    }
    this.indicator.copy(slot)
    if (phase === 'ready') this.indicator.y += 0.05
    else this.indicator.copy(endpoint)
    this.indicator.project(w.camera)
  }
}
