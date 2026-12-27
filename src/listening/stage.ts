import * as T from 'three'
import { clamp, damp, rng } from '../engine/math'
import type { Deck } from './deck'
import { records } from './discs'

export type Machine = {
  root: T.Group
  update(state: {
    time: number
    dt: number
    track: number
    angle: number
    position: number
    lift: number
    change: number
    energy: number
  }): void
}
type Table = { root: T.Group; update(time: number, dt: number, night: number, energy: number): void }
type Vista = { root: T.Group; update(time: number, dt: number, night: number, energy: number, track: number): void }

export const weatherNames = ['随唱片变化', '晴昼', '深夜'] as const
export const lensNames = ['窗前全景', '唱针特写', '黄铜号口', '临海木窗　·　听潮'] as const

// 相机与物件都使用桌面坐标。前两个角度保留曲柄的轮廓，第三个机位观察喇叭的内壁。
const poses = [
  { eye: [0.87, 0.91, 1.53], look: [-0.035, 0.429, 0], fov: 42, ratio: 1.26 },
  { eye: [0.36, 0.74, 0.54], look: [0.075, 0.27, 0.078], fov: 37, ratio: 1.14 },
  { eye: [-0.73, 0.92, 0.91], look: [-0.37, 0.69, 0.01], fov: 43, ratio: 1.13 },
  { eye: [0.29, 1.06, 1.47], look: [-0.15, 0.72, -0.63], fov: 44, ratio: 1.31 },
]

function dust() {
  const rand = rng(6212),
    count = 124,
    vertices = new Float32Array(count * 3)
  const g = new T.BufferGeometry()
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i] = rand() * 3 - 1.6
    vertices[i + 1] = rand() * 1.8
    vertices[i + 2] = rand() * 1.45 - 0.98
  }
  g.setAttribute('position', new T.BufferAttribute(vertices, 3))
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, glow: { value: 1 }, pixels: { value: 1 } },
    vertexShader: `
    uniform float clock;
    uniform float pixels;
    varying float alpha;
    void main(){
      vec3 p=position;
      float age=position.x*17.+position.y*3.1+clock*.54;
      p.x+=.12*sin(age*.46);
      p.y+=.083*cos(age*.67);
      p.z+=.08*sin(age*.39);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(pixels*(.86+.25*sin(age))/(-view.z),1.,4.);
      alpha=smoothstep(.15,.95,cos(age))*smoothstep(.75,1.2,-view.z)*smoothstep(0.,.31,p.y);
    }
  `,
    fragmentShader: `
    varying float alpha;
    uniform float glow;
    void main(){
      float f=1.-smoothstep(.11,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(1.,.86,.51,alpha*glow*f);
    }`,
  })
  return new T.Points(g, m)
}

/** 同一块画布上的独立场景。用视锥偏移把转盘留在歌单之外，避免缩小整幅三维背景。 */
export class RecordStage {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(42, 1, 0.024, 240)
  private sun = new T.DirectionalLight(0xffefd2, 2.1)
  private rim = new T.DirectionalLight(0xfff0d7, 1.58)
  private candle = new T.PointLight(0xffbd76, 0, 1.98, 1.65)
  private lamp = new T.PointLight(0xffb05a, 0.12, 2.65, 1.7)
  private sky = new T.HemisphereLight(0xfff3dd, 0x92755e, 1.74)
  private skyDay = new T.Color(0xfff7e6)
  private skyNight = new T.Color(0x84b0ea)
  private sunDay = new T.Color(0xffe6c1)
  private sunNight = new T.Color(0x93bdff)
  private air = dust()
  private view = 0
  private base = new T.Vector3()
  private look = new T.Vector3()
  private offset = new T.Vector3()
  private target = new T.Vector3()
  private goal = new T.Vector3()
  private direction = new T.Spherical()
  private ray = new T.Raycaster()
  private pointer = new T.Vector2()
  private yaw = 0
  private pitch = 0
  private zoom = 1
  private time = 0
  private x = 0
  private y = 0
  private fov = 0
  private darkness = 0
  private lastW = 0
  private lastH = 0
  private sceneArea = { left: 0, top: 0, right: 0, bottom: 0 }
  lightMode = 0
  constructor(
    private renderer: T.WebGLRenderer,
    private machine: Machine,
    room: Table,
    vista: Vista,
    low: boolean
  ) {
    this.room = room
    this.vista = vista
    this.scene.background = new T.Color(0xafd9ed)
    this.scene.add(
      room.root,
      vista.root,
      machine.root,
      this.sky,
      this.sun,
      this.sun.target,
      this.rim,
      this.lamp,
      this.candle,
      this.air
    )
    this.sun.position.set(-1.88, 3.18, 1.57)
    this.sun.target.position.set(0.03, 0.24, 0)
    this.sun.castShadow = true
    const side = low ? 512 : 1024
    this.sun.shadow.mapSize.set(side, side)
    Object.assign(this.sun.shadow.camera, {
      left: -1.55,
      right: 1.55,
      top: 1.55,
      bottom: -1.55,
      near: 0.25,
      far: 7.9,
    })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.bias = -0.00033
    this.sun.shadow.normalBias = 0.003
    this.sun.shadow.radius = 1.6
    this.rim.position.set(0.94, 1.67, -2.62)
    this.lamp.position.set(0.72, 0.54, -0.34)
    this.candle.position.set(-0.04, 1.08, 0.82)
    machine.root.traverse((o) => {
      if (o instanceof T.Mesh && !Array.isArray(o.material) && !o.material.transparent) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    room.root.traverse((o) => {
      if (o instanceof T.Mesh) o.receiveShadow = true
    })
    this.setView(0)
  }
  private room: Table
  private vista: Vista
  get night() {
    return this.darkness
  }
  get lens() {
    return this.view
  }
  fit(left: number, top: number, right: number, bottom: number) {
    this.sceneArea = { left, top, right, bottom }
  }
  reset() {
    this.setView(0)
    this.lightMode = 0
    this.lastW = 0
  }
  setView(n: number) {
    this.view = n % poses.length
    const p = poses[this.view]
    this.base.fromArray(p.eye)
    this.look.fromArray(p.look)
    this.yaw = this.pitch = 0
    this.zoom = 1
  }
  rotate(dx: number, dy: number) {
    this.yaw = clamp(this.yaw - dx * 0.006, -1.23, 0.9)
    this.pitch = clamp(this.pitch + dy * 0.004, -0.38, 0.67)
  }
  magnify(amount: number) {
    this.zoom = clamp(this.zoom * Math.exp(amount), 0.67, 1.52)
  }
  pick(x: number, y: number) {
    const anchors = this.machine.root.userData.phonograph as Record<string, T.Vector3> | undefined
    if (!anchors) return
    this.pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
    this.ray.setFromCamera(this.pointer, this.camera)
    const hit = (name: string, r: number) => anchors[name] && this.ray.ray.distanceToPoint(anchors[name]) < r
    if (hit('grip', 0.119) || hit('crank', 0.121)) return 'next'
    if (hit('disc', 0.257) || hit('needle', 0.09)) return 'play'
    if (hit('horn', 0.33)) return 'horn'
  }
  private frame(dt: number, reduced: boolean) {
    const width = innerWidth,
      height = innerHeight
    const { left, top, right, bottom } = this.sceneArea
    const stageW = Math.max(width - left - right, 180)
    const stageH = Math.max(height - top - bottom, 184)
    const pose = poses[this.view]
    const snap = !this.lastW || reduced || width !== this.lastW || height !== this.lastH
    this.lastW = width
    this.lastH = height
    const k = snap ? 1 : 1 - Math.exp(-9 * dt)
    this.direction.setFromVector3(this.offset.subVectors(this.base, this.look))
    this.direction.theta = clamp(this.direction.theta + this.yaw, -1.03, 1.25)
    this.direction.phi = clamp(this.direction.phi - this.pitch, 0.37, 1.54)
    this.direction.radius *= this.zoom
    this.goal.setFromSpherical(this.direction).add(this.look)
    this.goal.z = Math.max(this.goal.z, -0.24)
    this.goal.y = Math.max(this.goal.y, 0.2)
    this.camera.position.lerp(this.goal, k)
    this.target.lerp(this.look, k)
    this.camera.lookAt(this.target)
    const h = Math.tan((pose.fov * Math.PI) / 360) * Math.max(height / stageH, (pose.ratio * height) / stageW)
    const goalFov = clamp((360 / Math.PI) * Math.atan(h), 30, 112)
    this.fov += (goalFov - this.fov) * k
    this.x += ((right - left) * 0.5 - this.x) * k
    this.y += ((bottom - top) * 0.5 - this.y) * k
    this.camera.fov = this.fov
    this.camera.setViewOffset(width, height, this.x, this.y, width, height)
    this.camera.updateMatrixWorld()
  }
  update(dt: number, deck: Deck, reduced: boolean) {
    const m = deck.mechanism
    this.time += dt
    const darkness = this.lightMode === 0 ? records[m.track].night : this.lightMode === 1 ? 0 : 1
    this.darkness = reduced ? darkness : damp(this.darkness, darkness, 2.35, dt)
    const night = this.darkness
    this.sky.color.copy(this.skyDay).lerp(this.skyNight, night)
    this.sky.intensity = 1.8 - night * 1.04
    this.sun.intensity = 1.89 - night * 1.29
    this.sun.color.copy(this.sunDay).lerp(this.sunNight, night)
    this.rim.color.copy(this.skyDay).lerp(this.skyNight, night)
    this.rim.intensity = 1.38 - 0.63 * night
    this.lamp.intensity = 0.088 + night * (0.78 + 0.07 * deck.energy)
    this.candle.intensity = night * (0.6 + 0.028 * deck.energy)
    this.air.material.uniforms.clock.value = this.time
    this.air.material.uniforms.glow.value = 0.35 + 0.16 * night
    this.air.material.uniforms.pixels.value = this.renderer.domElement.height * 0.005
    this.air.visible = !reduced
    this.machine.update({
      time: this.time,
      dt,
      track: m.track,
      angle: m.angle,
      position: deck.position,
      lift: m.lift,
      change: m.height,
      energy: deck.energy,
    })
    this.room.update(this.time, dt, night, deck.energy)
    this.vista.update(this.time, dt, night, deck.energy, m.track)
    this.frame(dt, reduced)
    this.renderer.render(this.scene, this.camera)
  }
}
