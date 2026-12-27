import * as T from 'three'
import { createActor, type Actor, type ActorPose } from '../actors'
import type { Station } from '../buildings/afterstation/shared'
import { createTrainRide } from '../flora/trainride'
import { FollowCamera } from '../engine/camera'
import { Collision } from '../engine/collision'
import { Player, type Motion } from '../engine/player'
import { clamp, damp, gap, mix, smooth, type XZ } from '../engine/math'
import { createSky } from '../world/sky'
import { ShellTrail } from '../world/trail'
import { footShadow } from '../world/occlusion'
import type { Options } from '../story/storage'
import { PlatformRoute } from './navigation'
import { initialStation, kinematics, rideCamera, stopKeys, type RailState, type Stop } from './trip'
import type { RailLine } from './lines'

const chair = new T.Vector3(2.295, 0.036, -2.108)
const windowMoon = new T.Vector3(0.23, 0.303, 0.96).normalize()
const indoor = (x: number, z: number) =>
  Math.max(smooth(2.38, 1.49, Math.abs(z + 3)) * smooth(6.7, 3.8, x), smooth(5.6, 8.5, z) * smooth(15, 12, z))
const radius = (v: Stop) =>
  v === 'seat'
    ? 0.89
    : v === 'board'
      ? 1.13
      : v === 'aisle'
        ? 0.93
        : v === 'gate'
          ? 1.25
          : v === 'ticket'
            ? 1.71
            : 1.55
// 引路落点在适合正面观看的位置，自由走到实物下方或背后时也可以调查。
const exhibits: Partial<Record<Stop, XZ>> = {
  clock: [-5.612, 1.059],
  sign: [3.665, 0.917],
  bench: [-9.078, 3.82],
}
type Shot = [number, number, number]

/** 站内和车上共用坐标。停车时按真实障碍行走，列车出发后相机和角色随车厢，窗外风景向后移动。 */
export class RailRoom {
  readonly scene = new T.Scene()
  readonly hero = createActor('hero')
  readonly shadow: ReturnType<typeof footShadow>
  readonly solids: Collision
  readonly rig: FollowCamera
  readonly player: Player
  readonly trail: ShellTrail
  readonly sky: ReturnType<typeof createSky>
  readonly camera: T.PerspectiveCamera
  readonly trainRide: ReturnType<typeof createTrainRide>
  readonly route: PlatformRoute
  readonly keyLight = new T.PointLight(0xffdcb6, 2.1, 5.1, 1.74)
  readonly windowLight = new T.PointLight(0x9bd3fa, 0, 4.6, 1.55)
  state!: RailState
  near?: Stop
  speech?: RailLine
  subject?: Stop
  actionTime = 0
  private opening = -1
  private goodbye = -1
  private dial = 0
  private theta = 0
  private pitch = 0
  private sway = 0
  private readonly look = new T.Vector3()
  private time = 0
  private lastShot = -1
  panelOpen = false
  paused = false
  settings!: Options
  get yaw() {
    return this.rig.heading
  }
  get window() {
    return this.dial
  }
  get openingPane() {
    return this.opening >= 0
  }
  get current() {
    return this.openingPane ? 2 : rideCamera(this.state)
  }
  get location() {
    return this.state.stage === 'walk'
      ? this.player.pos.z < -1.3
        ? '归乡号'
        : '归乡站'
      : this.state.stage === 'seated'
        ? '七号车厢'
        : this.state.stage === 'arrival'
          ? '故乡的灯'
          : '归乡途中'
  }
  constructor(
    readonly renderer: T.WebGLRenderer,
    readonly station: Station,
    readonly clerk: Actor,
    low: boolean
  ) {
    this.solids = new Collision(station.ground, () => -100)
    this.solids.structure({ x: 0, y: 0, z: 0, yaw: 0 }, station.blocks, '归乡站')
    this.solids.circle({ x: -7.6, z: 10.89, radius: 0.28, base: 0, top: 1.7 }, '人物')
    this.route = new PlatformRoute(this.solids)
    this.trail = new ShellTrail(this.solids, this.route)
    this.rig = new FollowCamera(this.solids, indoor)
    this.camera = this.rig.camera
    this.camera.far = 785
    this.rig.resize(innerWidth, innerHeight)
    // 站台到车厢地板有 3.6 厘米高差，慢走时也要能跨过去。
    this.player = new Player(this.solids, 0.044)
    this.trainRide = createTrainRide(low)
    this.sky = createSky(this.scene, renderer)
    this.sky.sun.shadow.mapSize.setScalar(low ? 1024 : 2048)
    this.sky.water.root.visible = false
    // 远峰的轮廓应当遮住云底，云团太近会和针叶林互相穿插。
    this.sky.clouds.scale.y = 0.61
    this.sky.clouds.scale.multiplyScalar(1.68)
    this.sky.clouds.rotation.z = 0.047
    this.shadow = footShadow(station.ground)
    this.scene.add(
      this.sky.sun,
      this.keyLight,
      this.windowLight,
      this.station.root,
      this.trainRide.root,
      this.hero.root,
      this.clerk.root,
      this.shadow.mesh,
      this.trail.mesh
    )
    this.windowLight.position.set(2.56, 1.45, -1.03)
    this.clerk.root.position.set(-7.6, 0, 10.89)
  }
  bind(r: RailState, o: Options) {
    this.state = r
    this.settings = o
    this.configure(o)
    this.time = 0
    this.theta = 0
    this.pitch = 0
    this.opening = -1
    this.goodbye = -1
    this.lastShot = -1
    this.dial = r.open ? 1 : 0
    this.speech = undefined
    this.subject = undefined
    this.actionTime = 0
    this.panelOpen = false
    this.paused = false
    this.trail.clear()
    const { x, z } = r.anchor
    const origin = initialStation()
    if (!this.validSpot(x, z)) {
      r.anchor = origin
      r.entranceWalk = 0
    }
    const a = r.anchor
    this.player.teleport([a.x, a.z], a.facing)
    this.player.distance = r.entranceWalk ?? (Math.hypot(a.x - origin.x, a.z - origin.z) > 0.1 ? 3 : 0)
    this.rig.restore(a)
    this.rig.update(this.player, 0, this.time, true)
    this.closest()
  }
  configure(o: Options) {
    this.rig.sensitivity = o.sensitivity
    this.rig.inverted = o.inverted
    this.rig.stable = o.reduce
  }
  private validSpot(x: number, z: number) {
    const deck = x >= -25.82 && x <= 3.81 && Math.abs(z + 3) < 1.32
    const platform = Math.abs(x) <= 18 && z >= -1.42 && z <= 5.74
    const building = Math.abs(x) <= 14.9 && z >= 5.45 && z <= 23.84
    const door = Math.abs(x) <= 0.79 && z >= -2.37 && z <= -0.82
    return (deck || platform || building || door) && this.station.ground(x, z) > -0.59
  }
  write() {
    if (this.state.stage === 'walk') {
      this.state.anchor = this.rig.anchor(this.player)
      this.state.entranceWalk = Math.min(3, this.player.distance)
    }
  }
  rotate(dx: number, dy: number) {
    if (this.state.stage === 'walk') {
      this.trail.freeLook()
      this.rig.rotate(dx, dy)
      return
    }
    const k = this.settings.sensitivity * 0.002
    this.theta = clamp(this.theta + dx * k, -0.68, 0.68)
    this.pitch = clamp(this.pitch + dy * k * (this.settings.inverted ? -1 : 1), -0.29, 0.38)
  }
  clearLook() {
    this.pitch = this.theta = 0
  }
  face(point: XZ) {
    this.player.face(point)
    this.rig.point(this.player, point)
  }
  get here(): XZ {
    return [this.player.pos.x, this.player.pos.z]
  }
  hint() {
    const dest =
      this.state.destination ?? (this.state.checked ? (this.player.pos.z < -1.27 ? 'seat' : 'board') : 'ticket')
    const q = this.station.locations[dest]
    if (this.trail.leading) {
      this.trail.clear()
      return false
    }
    const aim = this.trail.mark(this.here, q)
    this.trail.align(!!aim)
    this.rig.point(this.player, aim ?? q)
    return !!aim
  }
  closest() {
    const a = this.here
    let best = 99
    this.near = undefined
    const inside = a[1] < -1.42
    for (const id of stopKeys) {
      if (id === 'gate' && this.state.destination !== 'gate' && this.player.distance < 3) continue
      const inTrain = ['seat', 'diner', 'bag', 'tail', 'aisle'].includes(id)
      if (inTrain !== inside) continue
      const p = this.station.locations[id]
      const extra = exhibits[id]
      const d = extra ? Math.min(gap(a, p), gap(a, extra)) : gap(a, p)
      const score = d - (this.state.destination === id ? 0.41 : 0)
      if (d < radius(id) && score < best) {
        this.near = id
        best = score
      }
    }
  }
  speak(id?: Stop, line?: RailLine) {
    this.actionTime = 0
    this.subject = id
    this.speech = line
    this.player.stop()
    this.trail.clear()
    if (id === 'ticket') this.player.face([-7.6, 10.89])
    if (id === 'seat') this.player.face([chair.x, chair.z])
  }
  openPane() {
    if (this.opening >= 0 || this.state.open) return false
    this.opening = 0
    this.state.open = true
    return true
  }
  wave() {
    this.goodbye = 0
  }
  move(dt: number, motion: Motion) {
    this.rig.inputStep(dt)
    motion.heading = this.rig.heading
    motion.jump = false
    if (this.trail.leading)
      this.trail.steer(this.here, motion, this.rig, dt, !!this.near && this.near === this.state.destination)
    if (this.player.pos.z < -1.35) {
      motion.fast = false
      motion.forward *= 0.65
      motion.right *= 0.65
    }
    const before = this.player.pos.clone()
    this.player.update(dt, motion)
    if (!this.validSpot(this.player.pos.x, this.player.pos.z)) {
      this.player.pos.copy(before)
      this.player.stop()
    }
    this.closest()
  }
  private shot(eye: Shot, target: Shot, fov: number, vertical = 16) {
    const cam = this.camera
    cam.position.set(...eye)
    this.look.set(...target)
    cam.lookAt(this.look)
    cam.fov = fov + clamp(1.29 - cam.aspect, 0, 1) * vertical
  }
  private kiosk() {
    const t = this.actionTime
    this.rig.fadeBody = true
    const vertical = this.camera.aspect < 1
    if (this.speech?.cue === 'punch') {
      const u = this.rig.stable ? 0.5 : smooth(1.14, 2.16, t)
      const reach = this.rig.stable ? 0.55 : smooth(1.63, 2.24, t)
      this.shot(
        [-7.45 + 0.16 * u, 1.312 + 0.119 * u, 9.941 - 0.451 * u],
        [-7.624 - 0.034 * u + 0.047 * reach, 1.115 - 0.17 * u, 10.512 - 0.211 * u - 0.37 * reach],
        this.rig.stable ? 49 : 33 + 5 * u,
        21
      )
    } else if (this.speech?.who === '许汐') {
      this.shot([-8.29, 1.57, 10.71], [-7.57, 1.274, 9.12], 44)
      this.rig.fadeBody = false
    } else {
      this.shot([-7.39, 1.534, vertical ? 8.78 : 9.12], [-7.6, 1.29, 10.89], 40, 17)
    }
  }
  private walkCamera(dt: number) {
    const { rig, player, subject } = this
    rig.update(player, dt, this.time)
    const p = player.pos
    // 列车狭窄处靠墙拉近时，切到眼睛高度，避免镜头被发带和木板夹住。
    if (
      p.z < -1.6 &&
      (this.camera.position.distanceTo(p) < 1.88 ||
        (Math.abs(this.camera.position.z + 3) > 1.228 && Math.abs(this.camera.position.x) > 0.58))
    ) {
      this.camera.position.set(p.x, p.y + 1.496, p.z)
      this.camera.rotation.set(-rig.pitch, -rig.heading, 0, 'YXZ')
      rig.fadeBody = true
    }
    if (!this.speech || !subject) return
    if (subject === 'ticket') {
      this.kiosk()
      return
    }
    if (subject === 'seat') {
      this.shot([3.321, 1.288, -3.23], [2.329, 0.803, -2.143], 47)
      rig.fadeBody = true
      return
    }
    if (subject === 'board') {
      if (!this.state.checked && this.speech?.cue === 'page') {
        this.shot([0.873, 1.482, -0.138], [1.365, 1.257, -1.333], 36, 24)
        rig.fadeBody = true
        return
      }
      this.shot([3.44, 1.45, 3.54], [-0.03, 1.04, -1.62], 46)
      rig.fadeBody = false
      return
    }
    const x = this.actionTime
    const u = this.rig.stable ? 0 : smooth(0, 3.8, x)
    const vertical = this.camera.aspect < 1
    const opened = this.state.seen.includes('case') || this.speech.cue === 'glass'
    const close: Partial<Record<Stop, [Shot, Shot, number]>> = {
      sign: this.speech.words.includes('膝盖')
        ? [[2.15, 1.05, -0.51], [2.45, 0.885, 0.689], 43]
        : [[3.856, 1.246, vertical ? -1.287 : -0.686], [3.681, 1.065, 0.822], vertical ? 55 : 43],
      clock: [[-5.166, 2.36, 3.54], [-5.612, 2.81, 1.059], 42],
      bench: [[-8.976, 1.037, 2.982], [-9.078, 0.804, 4.031], vertical ? 51 : 32],
      case: opened
        ? [[-2.518, 1.099, 3.273], [-2.676, 0.421, 2.645], 42]
        : [[-2.423, 0.492, 3.664], [-2.762, 0.353, 2.77], 38],
      mail: [[-3.13, 1.447, 8.794], [-3.052, 1.047, 9.233], 44],
      tea: this.speech.words.includes('钱')
        ? [[6.632, 1.412, 9.968], [6.22, 1.023, 10.89], 44]
        : [[7.331, 1.473, vertical ? 9.015 : 9.487], [7.405, 1.083, 11.021], vertical ? 53 : 46],
      bag: [[-5.835, 1.26, -2.69], [-5.991, 1.615, -3.865], 44],
      diner: [
        [-15.17, 1.562, vertical ? -2.116 : -2.45],
        [-15.283, vertical ? 1.394 : 1.335, -4.067],
        vertical ? 54 : 48,
      ],
      tail: [[-24.41, 1.54, -2.99], [-28.46, 1.47, -3], 49],
    }
    const detail = close[subject]
    if (detail) {
      this.shot(detail[0], detail[1], detail[2] - u * 2.7, 21)
      rig.fadeBody = true
      return
    }
    if (subject === 'engine') {
      this.shot([18.73, 2.056, 4.38], [12.68, 1.36, -2.67], 51)
      rig.fadeBody = true
      return
    }
    if (subject === 'wheat') {
      if (this.speech.words.includes('鹿角')) {
        rig.fadeBody = true
        this.shot([-2.852, 1.158, 20.893], [-2.978, 1.305, 24.109], vertical ? 36.5 : 23.4, 0)
      } else if (this.speech.words.includes('麻雀')) {
        rig.fadeBody = true
        this.shot([1.786, 0.387, 18.112], [1.777, 0.124, 19.354], vertical ? 64 : 28.2, 0)
      } else {
        this.shot([4.3, 1.643, 21.454], [0.1, 1.14, 16.3], 41)
      }
      return
    }
  }
  private rideShot(dt: number) {
    const { state: r, camera: cam, rig } = this
    const seconds = r.seconds,
      view = this.current
    if (view !== this.lastShot) {
      this.clearLook()
      this.lastShot = view
    }
    const u = this.rig.stable ? 0 : Math.sin(0.21 * this.time)
    const sep = cam.aspect < 1
    const k = kinematics(seconds)
    const motion = this.rig.stable ? 0 : k.speed / 20
    const glide = Math.sin(this.time * 0.86) * 0.04 * motion
    this.sway = damp(this.sway, 0.004 * Math.sin(this.time * 9.34) * motion, 10, dt)
    rig.fadeBody = false
    switch (view) {
      case 1:
        rig.fadeBody = true
        this.shot([2.37, 1.28 + this.sway, -2.15], [2.72 + u * 0.078, 1.318 + glide, -1.15], 49, 9)
        break
      case 2:
        this.shot([3.557 + 0.03 * u, 1.325 + this.sway, -1.869], [2.311, 1.201, -2.134], 41, 16)
        break
      case 3:
        this.shot([3.302 + 0.048 * u, 1.354 + this.sway, -0.777], [2.306, 1.224, -2.127], 41, 16)
        break
      case 4:
        this.shot([27.87 + 1.68 * u, 2.86 + glide * 6, -14.24], [sep ? 13.77 : 10.23, 0.86, -3.04], 43, 22)
        break
      case 5:
        this.shot(
          [-37.1 + u * 0.68, 6.84 + glide * 8, mix(1.76, 5.86, smooth(20, 66, k.distance))],
          [sep ? -13.86 : 9.78, 0.78, -4.92],
          47,
          18
        )
        break
    }
    if (view === 1 || view === 4 || view === 5) {
      cam.rotateY(-this.theta)
      cam.rotateX(-this.pitch)
    }
  }
  private animate(dt: number, night: number, distance: number) {
    const { time, player: p, hero, clerk, state: r } = this
    const acting = r.stage !== 'walk'
    const speaking = this.speech?.who
    const punch = this.speech?.cue === 'punch'
    const atTicket = this.subject === 'ticket'
    const pose: ActorPose = {
      dt,
      time,
      speed: acting ? 0 : p.speed,
      turn: acting ? 0 : p.turn,
      night,
      airborne: false,
      vy: 0,
      ground: this.station.ground,
    }
    hero.root.visible = !this.rig.fadeBody
    if (acting) {
      hero.root.position.copy(chair)
      hero.root.rotation.y = -Math.PI * 0.5
      const raising = this.opening >= 0,
        bye = this.goodbye >= 0 && this.goodbye < 2.8
      hero.update({
        ...pose,
        ground: undefined,
        action: raising ? 'openWindow' : bye ? 'farewell' : 'trainSeat',
        actionTime: raising ? this.opening : bye ? this.goodbye : time,
        windowOpen: this.dial,
      })
    } else {
      hero.root.position.copy(p.pos)
      hero.root.rotation.y = -p.facing
      if (atTicket) hero.root.position.set(-7.6, 0, 9.12)
      const action = this.speech?.cue === 'wave' ? 'wave' : speaking === '许汐' ? 'talk' : undefined
      hero.update({
        ...pose,
        action,
        actionTime: this.actionTime,
        speaking: speaking === '许汐',
        expression: this.speech?.cue === 'smile' ? 'smile' : undefined,
      })
    }
    this.shadow.mesh.visible = hero.root.visible && !acting
    if (this.shadow.mesh.visible) this.shadow.update(hero.root.position)
    clerk.root.position.x = -7.6 - distance
    clerk.root.visible = distance < 37
    if (clerk.root.visible) {
      clerk.root.rotation.y = 0
      clerk.update({
        ...pose,
        speed: 0,
        turn: 0,
        ticketChecked: r.checked,
        action: punch ? 'punchTicket' : speaking === '乔姨' ? 'talk' : distance > 0 ? 'wave' : undefined,
        speaking: speaking === '乔姨' && !punch,
        actionTime: punch ? this.actionTime : acting ? r.seconds : time,
        expression: 'smile',
      })
    }
  }
  render(dt: number) {
    const step = this.paused ? 0 : dt
    this.time += step
    this.actionTime += step
    if (this.opening >= 0) {
      this.opening += step
      this.dial = smooth(0.56, 1.69, this.opening)
      if (this.opening >= 2.46) this.opening = -1
    }
    if (this.goodbye >= 0) this.goodbye += step
    const { state: r, camera: cam, station, trainRide, player, renderer, sky, time } = this
    if (cam.aspect !== innerWidth / innerHeight) this.rig.resize(innerWidth, innerHeight)
    const { speed, distance, phase } = kinematics(r.seconds)
    const night = smooth(0.51, 0.937, phase)
    if (r.stage === 'walk') this.walkCamera(step)
    else this.rideShot(step)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const focus = r.stage === 'walk' ? player.pos : chair
    sky.update(time, phase, cam, focus)
    sky.skyLight.set(0.73, 0.18, 0.54).normalize().lerp(windowMoon, night).normalize()
    sky.sun.position.copy(sky.sun.target.position).addScaledVector(sky.skyLight, 52)
    sky.sun.position.y = Math.max(22, sky.sun.position.y)
    sky.fog.density = mix(0.0038, 0.0048, night)
    const data = station.root.userData
    data.windowOpen = this.dial
    data.distance = distance
    data.speed = speed
    data.checked = r.checked
    data.seated = r.stage !== 'walk'
    data.tea = r.seen.includes('tea')
    data.reply = r.reply
    data.caseOpened = r.seen.includes('case') || (this.subject === 'case' && this.speech?.cue === 'glass')
    data.wheat =
      this.subject === 'wheat' && this.speech?.words.includes('鹿角')
        ? 'deer'
        : this.subject === 'wheat' && this.speech?.words.includes('麻雀')
          ? 'bird'
          : ''
    data.whistle = this.subject === 'engine' && this.speech?.cue === 'rustle'
    data.doorOpen = r.stage === 'walk' || r.stage === 'seated' ? 1 : 1 - smooth(0, 1.35, r.seconds)
    station.update(time, step, night)
    trainRide.update({ time, night, dt: step, distance, speed })
    this.animate(step, night, distance)
    this.keyLight.position.copy(focus)
    this.keyLight.position.y += 1.84
    this.keyLight.position.z -= 0.44
    this.keyLight.intensity = r.stage === 'walk' ? 1.11 + night : 1.04 + night * 0.29
    if (this.subject === 'ticket') {
      this.keyLight.position.set(-7.56, 1.96, 9.91)
      this.keyLight.intensity = 2.18
    }
    this.windowLight.intensity = 0.54 + night * 0.32
    this.trail.update(step, time, player.pos, renderer.domElement.height)
    renderer.render(this.scene, cam)
  }
}
