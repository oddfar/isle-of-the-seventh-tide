import * as T from 'three'
import { angle, clamp, damp, gap, smooth, type XZ } from '../engine/math'
import type { Motion } from '../engine/player'
import type { SceneID } from '../story/dialogue'
import type { Save } from '../story/model'
import type { Options } from '../story/storage'
import type { Island } from '../world/island'
import { waveAt } from '../buildings/swell'
import { key, icon } from '../ui/glyph'
import {
  allLights,
  berth,
  channel,
  clearSea,
  gate,
  gateYaw,
  harbor,
  Helm,
  isLit,
  keel,
  launch,
  nextLight,
  plot,
  signalCount,
  signals,
} from './chart'
import { Lanterns } from './beacons'
import { seaHud, paintSeas } from './dial'
import { createPelagic } from '../flora/pelagic'
import { Wake } from './wake'

export type Cutter = {
  root: T.Group
  seat: T.Vector3
  update: (time: number, night: number, speed: number, turn: number) => void
}
type Bearing = { name: string; at: XZ; id: string }
const goal = (id: string): Bearing => {
  if (id === 'home') return { id, name: '东岸栈桥', at: harbor }
  if (id === 'gate') return { id, name: '天门崖', at: gate }
  return signals.find((s) => s.id === id) || signals[0]
}
const angleTo = (p: XZ, q: XZ) => Math.atan2(q[0] - p[0], p[1] - q[1])
const fwd = (a: number) => new T.Vector3(Math.sin(a), 0, -Math.cos(a))
const secondsAtArch = 6.5
const right = (a: number) => new T.Vector3(Math.cos(a), 0, Math.sin(a))

export class Sailing {
  helm?: Helm
  wake = new Wake()
  sea = new Lanterns()
  creatures: ReturnType<typeof createPelagic>
  private s?: Save
  private readonly coarse = matchMedia('(pointer:coarse)').matches
  private orbit = 0
  private pitch = 0.245
  private hold = false
  private filmEvent = -1
  private orbitTime = 0
  private camDist = 7.68
  private guidance = false
  private destination?: Bearing
  private lastPlot = 0
  private lastMini = 0
  private route: XZ[] = []
  private braking = 0
  private head = 0
  private light = new T.PointLight('#ffd18c', 0, 2.85, 1.92)
  private labels = { near: '', hint: '', distance: '' }
  private touch?: { name: string; id: SceneID }
  private lastPos: XZ = harbor
  private pulse = 0
  private readonly sit = () => this.seat()
  constructor(
    private w: Island,
    private boat: Cutter,
    private message: (text: string) => void,
    private sound: (cue: string, pan?: number, gain?: number) => void
  ) {
    this.creatures = createPelagic(w.sky.sun.shadow.mapSize.x < 2048)
    this.creatures.root.visible = false
    w.mirror.include(boat.root)
    w.scene.add(boat.root, this.sea.root, this.wake.root, this.light, this.creatures.root)
    this.sea.root.visible = false
    this.wake.clear()
    this.docked()
  }
  get active() {
    return !!this.helm
  }
  get path() {
    return this.route
  }
  get target() {
    return this.destination
  }
  get interaction() {
    return this.touch?.id
  }
  get heading() {
    return angle(this.head + this.orbit)
  }
  get phase() {
    if (!this.s || !this.helm) return 0
    const n = signalCount(this.s.memory.once)
    if (this.s.memory.clues.includes('homeward')) return 0.28
    return n === 4 ? 0.82 : n === 3 ? 0.61 : n === 2 ? 0.49 : n === 1 ? 0.29 : 0.12
  }
  private docked() {
    this.boat.root.position.set(berth[0], 0.02, berth[1])
    this.boat.root.rotation.set(0, 0, 0, 'YXZ')
  }
  reset() {
    this.helm = undefined
    this.s = undefined
    this.sea.root.visible = false
    this.creatures.reset()
    this.creatures.root.visible = false
    this.wake.clear()
    this.light.intensity = 0
    this.filmEvent = -1
    this.touch = undefined
    this.destination = undefined
    this.w.hero.root.rotation.set(0, -this.w.player.facing, 0, 'YXZ')
    this.w.acting = undefined
    this.docked()
    this.w.sky.water.uniforms.vessel.value.set(berth[0], berth[1], 0, 0)
    this.w.sky.water.uniforms.procession.value.w = 0
  }
  sync(s: Save, hud: HTMLElement, o: Options) {
    this.s = s
    let boat = s.run.sailing
    if (!boat) {
      if (this.helm) {
        this.reset()
        const a = s.run.anchor
        this.w.player.teleport([a.x, a.z], a.facing)
        this.w.rig.restore(a)
      }
      return
    }
    const entering = this.helm?.state !== boat
    if (entering) {
      if (!keel(boat.x, boat.z, boat.yaw)) s.run.sailing = boat = launch()
      this.helm = new Helm(boat)
      this.w.player.stop()
      this.head = boat.yaw
      this.orbit = 0
      this.pitch = 0.258
      this.hold = false
      this.braking = 0
      this.guidance = false
      this.lastPlot = -200
      this.lastMini = -200
      this.w.player.pos.set(boat.x, 0.37, boat.z)
      this.sea.root.visible = true
      this.wake.clear()
      this.creatures.reset()
      this.creatures.root.visible = true
      this.w.acting = this.sit
      this.w.phase = this.phase
      this.destination = undefined
    }
    if (
      !this.destination ||
      isLit(s.memory.once, this.destination.id) ||
      (s.memory.clues.includes('homeward') && this.destination.id === 'gate')
    ) {
      const nearest = nextLight([boat.x, boat.z], s.memory.once)
      this.destination = nearest || goal(s.memory.clues.includes('homeward') ? 'home' : 'gate')
    }
    this.plotNow()
    hud.innerHTML = seaHud(s, o)
    this.labels = { near: '', hint: '', distance: '' }
    this.lastMini = -200
    this.present()
  }
  private plotNow() {
    if (!this.helm || !this.destination) return
    this.route = plot(this.helm.position, this.destination.at)
    this.lastPlot = this.w.time
    this.lastPos = this.helm.position
  }
  select(id: string) {
    this.destination = goal(id)
    this.plotNow()
    this.guide(true)
  }
  guide(enable?: boolean) {
    this.hold = false
    this.guidance = enable ?? !this.guidance
    this.orbit = 0
    this.orbitTime = 0
    this.plotNow()
    this.message(this.guidance ? '引航已开　·　按住 W 扬帆，左右转舵可接手' : '已切换为手动掌舵')
  }
  stop() {
    this.guidance = false
    this.braking = 0
    this.hold = false
    if (this.helm) this.helm.speed = this.helm.turn = 0
  }
  brake() {
    this.braking = 0.67
  }
  ring() {
    this.w.air.echo(this.w.player.pos)
    this.sound('bell')
    this.orbit = 0
    this.orbitTime = 0
    this.head = this.helm?.state.yaw ?? this.head
    this.pulse = 1.5
  }
  turnCamera(dx: number, dy: number) {
    this.orbit = angle(this.orbit + dx * 0.0034 * this.w.rig.sensitivity)
    this.pitch = clamp(this.pitch + (this.w.rig.inverted ? -1 : 1) * dy * 0.0028, -0.028, 0.718)
    this.orbitTime = 2.34
  }
  zoom(v: number) {
    this.camDist = clamp(this.camDist + v, 5.6, 12.4)
  }
  step(input: Motion, dt: number) {
    const h = this.helm,
      s = this.s,
      dest = this.destination
    if (!h || !s || !dest) return
    if (input.jump) this.brake()
    this.braking = Math.max(0, this.braking - dt)
    this.orbitTime -= dt
    if (this.orbitTime <= 0 && Math.abs(h.speed) > 1) this.orbit = damp(this.orbit, 0, 2.7, dt)
    if (Math.abs(input.right) > 0.18 || input.forward < -0.22) this.guidance = false
    if (gap(h.position, this.lastPos) > 4.4 || this.w.time - this.lastPlot > 1.3) this.plotNow()
    const point = this.route[Math.min(1, this.route.length - 1)]
    const desired = angleTo(h.position, point)
    const error = Math.abs(angle(desired - h.state.yaw))
    const distance = gap(h.position, dest.at)
    const stopDist = dest.id === 'gate' ? 2.9 : 4.7
    const targetDistance = gap(h.position, point)
    const final = gap(point, dest.at) < 0.36
    if (input.forward <= 0.08 || Math.abs(input.right) > 0.18) this.hold = false
    let throttle = this.hold ? 0 : input.forward
    if (this.guidance) {
      throttle *= 1 - smooth(0.16, 0.85, error)
      throttle *= smooth(0, 3.8, distance - stopDist + 0.41)
      if (!final && targetDistance < 8.5) throttle *= 0.62
      if (distance < stopDist) {
        this.brake()
        this.guidance = false
        this.hold = true
      }
    }
    const old = h.hits
    h.update(dt, {
      helm: input.right,
      sail: throttle,
      fast: input.fast,
      align: this.guidance ? desired : undefined,
      brake: this.braking > 0 || (this.guidance && error > 0.62),
    })
    if (h.hits !== old) {
      this.message(h.warning)
      this.w.rig.shake = 0.53
      this.sound('wood')
      this.guidance = false
    }
    if (this.guidance && targetDistance < 3.64 && !final) this.route.splice(1, 1)
    this.head = angle(this.head + angle(h.state.yaw - this.head) * (1 - Math.exp(-dt * 5.64)))
    this.w.player.pos.set(h.state.x, 0.48, h.state.z)
    this.w.player.facing = h.state.yaw
    this.pulse = Math.max(0, this.pulse - dt)
    this.present()
  }
  private seat() {
    if (!this.helm) return
    const root = this.boat.root
    this.w.hero.root.position.copy(root.localToWorld(this.boat.seat.clone()))
    this.w.hero.root.quaternion.copy(root.quaternion)
  }
  private pose(x: number, z: number, yaw: number, speed: number, turn: number, time: number, night: number) {
    const pos = this.boat.root.position
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const center = waveAt(x, z, time)
    const fore = waveAt(x + s * 1.82, z - c * 1.82, time),
      aft = waveAt(x - s * 1.82, z + c * 1.82, time)
    const port = waveAt(x - c * 0.9, z - s * 0.9, time),
      starboard = waveAt(x + c * 0.9, z + s * 0.9, time)
    pos.set(x, center * 0.54 + (fore + aft) * 0.16 + (port + starboard) * 0.07 + 0.016, z)
    const lean = -0.054 * turn * clamp(Math.abs(speed) / 7)
    this.boat.root.rotation.set(Math.atan2(fore - aft, 3.64), -yaw, Math.atan2(starboard - port, 1.8) + lean, 'YXZ')
    this.boat.update(time, night, speed, turn)
    this.light.position.set(0.48, 1.24, 2.01).applyQuaternion(this.boat.root.quaternion).add(pos)
    this.light.intensity = night * 1.35
    this.w.sky.water.uniforms.vessel.value.set(x, z, yaw, Math.abs(speed))
  }
  frame(dt: number, film = 0, scene?: SceneID, compose?: (cam: T.PerspectiveCamera) => void) {
    const w = this.w,
      h = this.helm,
      boat = this.boat.root
    boat.visible = !!h || w.player.pos.distanceToSquared(boat.position) < 78 ** 2
    if (!h || !this.s) {
      if (boat.visible) this.pose(berth[0], berth[1], 0, 0, 0, w.time, w.night)
      return
    }
    const { x, z, yaw } = h.state
    this.pose(x, z, yaw, h.speed, h.turn, w.time, w.night)
    w.rig.fadeBody = false
    w.acting = this.sit
    w.directorPose = {
      action: 'helm',
      actionTime: h.state.seconds,
      helm: { turn: h.turn, speed: h.speed },
      at: boat.position,
      facing: yaw,
      offGround: true,
      speed: 0,
    }
    this.wake.update(x, z, yaw, h.speed, dt, w.time, w.night)
    this.sea.update(w.time, this.s.memory.once, x, z, film)
    const lights = allLights(this.s.memory.once) && !this.s.memory.clues.includes('homeward')
    w.sky.water.uniforms.procession.value.set(gate[0], gate[1], gateYaw, lights ? 1 - smooth(1.7, 5.9, film) : 0)
    if (!film) this.filmEvent = -1
    else if (this.filmEvent < 0) {
      this.sound('seven', -0.06, 0.75)
      this.filmEvent = 0
    } else if (this.filmEvent === 0 && film >= 2.6) {
      this.sound('waveHit', 0.31, 0.6)
      this.filmEvent = 1
    }
    const cam = w.camera
    const a = this.heading,
      k = clamp(Math.abs(h.speed) / 11)
    const r = right(a),
      f = fwd(a)
    const focus = new T.Vector3(x, 1.55, z).addScaledVector(r, -0.36)
    const desired = focus.clone().addScaledVector(f, -this.camDist * Math.cos(this.pitch))
    desired.y += Math.sin(this.pitch) * this.camDist
    const aim = focus.clone().addScaledVector(f, 1.3)
    if (film > 0) {
      // 镜头沿真实洞轴向后升起，两根石壁都留在取景框外侧。
      const u = smooth(0, secondsAtArch, film)
      const [ex, ez] = channel(1.3 - 2.24 * u, 13.2 + 6.6 * u)
      const [fx, fz] = channel(0.24, 1.3 - u * 1.14)
      desired.set(ex, 3.47 + 3.45 * u, ez)
      aim.set(fx, 1.75 + 5.36 * u, fz)
      cam.fov = 57.3 + u * 5.2
    } else if (scene && scene.startsWith('sea') && scene !== 'seaPort') {
      const b = signals.find((item) => 'sea' + item.id[0].toUpperCase() + item.id.slice(1) === scene)
      const mark = b?.at || gate
      const dir = angleTo(mark, h.position)
      if (b) {
        // 侧方拍摄以避开桅杆和帆索，让镜头里保留海灯顶部的风旗。
        aim.set(mark[0], 1.63, mark[1])
        desired.copy(aim).addScaledVector(fwd(dir), 1.96).addScaledVector(right(dir), 4.47)
        desired.y = 2.53
        cam.fov = 50
      } else {
        const [ex, ez] = channel(1.3, 13.2)
        const [fx, fz] = channel(0.24, 1.3)
        desired.set(ex, 3.47, ez)
        aim.set(fx, 1.75, fz)
        cam.fov = 57.3
      }
    } else {
      const p = focus.clone()
      for (let j = 1; j <= 20; ++j) {
        p.lerpVectors(focus, desired, j / 20)
        if (!clearSea(p.x, p.z, -0.37) && j > 6) {
          desired.lerpVectors(focus, desired, (j - 1) / 20)
          break
        }
      }
      cam.fov = 49 + k * 4
    }
    if (cam.aspect < 1) cam.fov += 11
    cam.position.copy(desired)
    cam.lookAt(aim)
    if (!w.rig.stable && !film) cam.rotateZ(k * h.turn * -0.014)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    compose?.(cam)
    this.creatures.update(w.time, dt, w.night, boat.position, yaw, h.speed, cam)
  }
  private present() {
    const b = this.helm,
      dest = this.destination,
      s = this.s
    if (!b || !dest || !s) return
    const p = b.position
    const d = gap(p, dest.at)
    const canvas = document.getElementById('nautical') as HTMLCanvasElement
    if (!canvas) return
    if (this.w.time - this.lastMini > 0.082 || this.lastMini < 0) {
      paintSeas(canvas, s, [p, ...this.route.slice(1)], true)
      this.lastMini = this.w.time
    }
    document.getElementById('course')!.hidden = d < 5.4
    const closest = signals.find((t) => gap(p, t.at) < 6.31)
    this.touch = undefined
    if (closest) {
      const id = ('sea' + closest.id[0].toUpperCase() + closest.id.slice(1)) as SceneID
      this.touch = { id, name: isLit(s.memory.once, closest.id) ? '再听一次' : '倾听引航灯' }
    } else if (allLights(s.memory.once) && gap(p, gate) < 5.51) this.touch = { id: 'seaGate', name: '翻开乘船簿' }
    else if (gap(p, harbor) < 5.16) this.touch = { id: 'seaPort', name: '靠岸' }
    const action = document.getElementById('interact')!
    const name = this.touch?.name || ''
    if (this.labels.near !== name) {
      this.labels.near = name
      action.innerHTML = key('F') + '<span>' + name + '</span>' + icon('arrow')
    }
    action.hidden = !name
    const course = document.getElementById('course')!
    const target = this.route[1] || dest.at
    const dir = angle(angleTo(p, target) - this.heading)
    course.querySelector('svg')!.style.transform = 'rotate(' + (dir - Math.PI / 2) + 'rad)'
    course.querySelector('span')!.textContent = dest.name + '　' + Math.ceil(d) + ' 米'
    const advice = this.coarse
      ? this.guidance
        ? '摇杆向前，跟随航线'
        : '点这里开启引航'
      : this.guidance
        ? '按住 W 沿引航线前进'
        : '按 T 开启引航'
    const label = document.getElementById('sea-goal')!
    if (label.textContent !== advice) label.textContent = advice
    const pin = document.getElementById('sea-pin')!
    const q = new T.Vector3(dest.at[0], dest.id === 'gate' ? 4.5 : 3.84, dest.at[1]).project(this.w.camera)
    pin.classList.toggle('calling', this.pulse > 0)
    pin.hidden = d < 5.24 || q.z > 1 || q.z < 0 || Math.abs(q.x) > 0.92 || Math.abs(q.y) > 0.73
    if (!pin.hidden) {
      pin.style.transform =
        'translate3d(' + ((q.x + 1) * innerWidth) / 2 + 'px,' + ((1 - q.y) * innerHeight) / 2 + 'px,0)'
      pin.querySelector('small')!.textContent = Math.ceil(d) + ' 米'
    }
    document.getElementById('knots')!.textContent = Math.abs(b.speed * 1.944).toFixed(1) + ' 节'
  }
}
