import * as T from 'three'
import { LakeDoor } from './lakeDoor'
import { createTerminus } from '../buildings/terminus'
import { trainOffset } from '../buildings/rail/shared'
import { createActor } from '../actors'
import { createSky } from '../world/sky'
import { clamp, smooth } from './math'
import type { Island } from '../world/island'

type P = [number, number, number]

/** 迷雾散去后，海岛之外还有一座站台。场景独立，避免列车与岛上物体同时参与渲染。 */
export class Departure {
  private lake?: LakeDoor
  exchange(t: number, dt: number) {
    this.lake ??= new LakeDoor(this.w)
    this.lake.frame(this, t, dt)
  }
  leaveLake() {
    this.lake?.close()
  }
  private scene = new T.Scene()
  private station = createTerminus()
  private passenger = createActor('hero')
  private friend = createActor('granny')
  private sky: ReturnType<typeof createSky>
  private camera = new T.PerspectiveCamera(42, 16 / 9, 0.048, 450)
  private focus = new T.Vector3()
  private lantern = new T.PointLight('#ffbb78', 4, 7)
  private lastZ = 6
  private lastTime = 0
  private label = ''
  constructor(private w: Island) {
    this.sky = createSky(this.scene, w.renderer)
    this.sky.water.root.visible = false
    this.sky.clouds.scale.y = 0.57
    this.sky.clouds.rotation.z = 0.026
    this.sky.sun.shadow.mapSize.copy(w.sky.sun.shadow.mapSize)
    this.scene.add(this.passenger.root, this.friend.root, this.lantern, this.station.root)
    this.lantern.position.set(0, 2.06, -1.73)
    this.sky.fog.density = 0.00748
  }
  private lens(eye: P, aim: P, fov: number) {
    const cam = this.camera
    cam.aspect = this.w.camera.aspect
    cam.position.set(...eye)
    cam.lookAt(...aim)
    cam.fov = fov + clamp(1.33 - cam.aspect, 0, 0.94) * 20
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.focus.set(...aim)
  }
  private captions(t: number, pair: boolean) {
    const line =
      t < 1.6
        ? ''
        : t < 5.4
          ? '海声远了。铁轨在脚下轻轻震动。'
          : t < 8.9
            ? pair
              ? '「这趟车，载得下两个我吗？」'
              : '「姑娘，回城吗？」'
            : t < 11.82
              ? pair
                ? '「能。今天我买了两张票。」'
                : '「嗯。我要回家。」'
              : pair
                ? '两张车票。都是单程。'
                : '这一次，身后没有多出来的脚步。'
    if (this.label !== line) {
      const o = document.getElementById('reel-text')
      if (o) o.textContent = line
      this.label = line
    }
  }
  render(t: number, time: number, dt: number, pair: boolean) {
    this.passenger.root.visible = true
    const z = 6 - 3.98 * smooth(0, 7.35, t) - 1.44 * smooth(8.7, 10.65, t) - 3.58 * smooth(10.65, 13.85, t)
    const speed =
      t > this.lastTime && t - this.lastTime < 0.3 ? Math.abs(z - this.lastZ) / Math.max(t - this.lastTime, 0.001) : 0
    this.lastTime = t
    this.lastZ = z
    this.station.update(t, time)
    const walk = { time, dt, speed: Math.min(3.2, speed), turn: 0, vy: 0, airborne: false, night: 0 }
    const theta = smooth(7.08, 7.78, t) * (1 - smooth(8.41, 8.94, t))
    const foot = z < -1.29 ? 0.04 : 0.008
    const handLink = pair ? { x: 0.0025, y: foot + 0.802, z: z + 0.015 } : undefined
    this.lantern.intensity = 4 * smooth(8.43, 9.48, t)
    this.passenger.root.position.set(pair ? -0.345 : 0, foot, z)
    this.passenger.root.rotation.y = 0
    this.passenger.update({
      ...walk,
      handLink,
      lookYaw: pair ? -0.72 * theta : 0.45 * theta,
      expression: pair ? 'smile' : t < 4.2 ? 'surprise' : 'calm',
      speaking: t > 8.85 && t < 11.2,
    })
    this.friend.root.visible = pair
    if (pair) {
      this.friend.root.position.set(0.35, z < -1.29 ? 0.04 : 0.008, z + 0.06)
      this.friend.root.rotation.y = 0
      this.friend.update({
        ...walk,
        handLink,
        lookYaw: 0.72 * theta,
        action: 'reveal',
        speaking: t > 5.33 && t < 8.41,
        expression: 'smile',
      })
    }
    if (t < 2.77) {
      this.lens([1.37 - 0.27 * t, 1.93 + 0.092 * t, 11.75 - 0.59 * t], [-0.821 - 0.166 * t, 1.38, -0.45], 45.5)
    } else if (t < 5.06) {
      const u = (t - 2.77) / 2.29,
        x = trainOffset(t) + 17.61
      this.lens([x + 8.217 - u * 2.744, 1.836 - u * 0.543, 0.23 - u * 0.186], [x - 3.904, 1.182, -3.861], 45.5)
    } else if (t < 8.9) {
      const u = (t - 5.06) / 3.84
      this.lens([-3.16 + 0.86 * u, 1.69, 6.65 - u * 1.66], [0, 1.36, -0.94], 42.22)
    } else if (t < 11.18) {
      const u = t - 8.9
      this.lens([1.18 - u * 0.11, 1.62, 5.21 - 0.56 * u], [0, 1.29, -1.87], 40)
    } else if (t < 13.63) {
      this.lens([-0.12, 1.53, -3.96], [0.13, 1.09, 2.1], 57.5)
    } else {
      const k = t - 13.63
      this.lens([0.756 + 0.55 * k, 2.04 + 0.48 * k, 7.29 + 0.511 * k], [0.937, 1.43, -1.52], 40.8 + 0.77 * k)
    }
    this.light(time)
    this.captions(t, pair)
    this.w.renderer.render(this.scene, this.camera)
  }
  private light(time: number) {
    this.sky.update(time, 0.454, this.camera, this.focus)
    this.sky.fog.color.set('#ffd2ab')
    this.sky.fog.density = 0.0081
    this.sky.sun.color.set('#ffca87')
    this.sky.sun.position.set(-36, 21, -24).add(this.focus)
    this.sky.sun.intensity = 2.91
    this.sky.ambient.intensity = 1.51
    this.sky.ambient.color.set('#ffe3c3')
    this.sky.ambient.groundColor.set('#9b91bd')
  }

  /** 门面左下角映射到站台的同一个点。按观众位置偏移视锥，移动时能看见门框背后的车厢。 */
  beyond(
    t: number,
    time: number,
    dt: number,
    eye: T.Vector3,
    door: T.Vector3,
    width: number,
    height: number,
    arrival: number,
    target: T.WebGLRenderTarget
  ) {
    const cam = this.camera,
      renderer = this.w.renderer
    const near = cam.near,
      distance = Math.max(eye.distanceTo(door) * 0.03, door.x - eye.x)
    const horizontal = eye.z - door.z,
      vertical = eye.y - door.y
    const bank = 3.65,
      ratio = near / distance
    cam.position.set(horizontal, vertical, bank + distance)
    cam.rotation.set(0, 0, 0)
    cam.projectionMatrix.makePerspective(
      (-width / 2 - horizontal) * ratio,
      (width / 2 - horizontal) * ratio,
      (height - vertical) * ratio,
      -vertical * ratio,
      near,
      cam.far
    )
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    this.focus.set(0, 1.15, 0)
    this.passenger.root.visible = false
    this.friend.root.visible = arrival > -0.18
    this.station.update(3.21 + t, time)
    if (this.friend.root.visible) {
      this.friend.root.position.set(0, 0.018, bank - arrival)
      this.friend.root.rotation.y = 0
      const pose = { time, dt, speed: 1.28, turn: 0, vy: 0, airborne: false, night: 0, action: 'reveal', homeCape: 1 }
      this.friend.update(pose)
    }
    this.lantern.intensity = 2.7
    this.light(time)
    const old = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(this.scene, cam)
    } finally {
      renderer.setRenderTarget(old)
    }
  }
}
