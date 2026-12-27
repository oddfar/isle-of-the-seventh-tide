import * as T from 'three'
import { mix, rng, smooth, TAU } from '../engine/math'
import { passengerPacket } from './packet'
import { makeTraveler } from './waiting'
import { waveAt } from '../buildings/swell'
import { atPier } from './atlas'
import type { Island } from './island'
import type { SceneID } from '../story/dialogue'
import type { Save } from '../story/model'

const black = new T.Color(0x102336)
const teal = new T.Color(0x65b3b0)
const ivory = new T.Color(0xffddb5)
const anchor = -16.72
const seaLane = -28.26
const isCall = (id?: SceneID) => id === 'passage' || id === 'answerShip' || id === 'hideHand'

function manifest() {
  const fans = new T.Group()
  fans.name = '三十七位持票乘客'
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, emissive: 0x12263f })
  const random = rng(141736)
  const pose = new T.Object3D()
  const guests: { x: number; y: number; z: number; phase: number; scale: number; type: number }[] = []
  // 水下的三十七个乘客沿右舷站成三列。头朝下时看票，抬头时同时转向岸边。
  for (const [j, n] of [16, 9, 12].entries()) {
    for (let i = 0; i < n; i++) {
      const phase = random() * TAU
      const scale = (0.974 + random() * 0.198) * (i === 3 && j === 0 ? 0.81 : 1)
      const z =
        j === 0
          ? mix(-7.65, 7.27, i / (n - 1))
          : j === 1
            ? mix(-5.71, -0.859, i / (n - 1))
            : mix(-0.33, 7.13, i / (n - 1))
      guests.push({
        phase,
        scale,
        z,
        x: j === 0 ? 2.57 : j === 1 ? 1.77 : 1.04 + random() * 0.27,
        y: (j === 0 ? 1.55 : 3.85) + scale * 0.903,
        type: (i * 5 + j * 3 + 4) % 7,
      })
    }
  }
  const spans = Array.from({ length: 7 }, (_, i) => {
    const seats = guests.filter((v) => v.type === i)
    const mesh = new T.InstancedMesh(makeTraveler(i, false), material, seats.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.name = '靠岸的人 · ' + (i + 1)
    fans.add(mesh)
    return { seats, mesh }
  })
  function update(time: number, turn: number) {
    for (const { seats, mesh } of spans) {
      for (const [i, p] of seats.entries()) {
        const bob = 0.017 * Math.cos(1.37 * time + p.phase)
        pose.position.set(p.x, p.y + bob, p.z)
        pose.rotation.set(
          mix(-0.29, 0.168, turn),
          mix(0.21 + 0.11 * Math.cos(p.phase * 2), -Math.PI * 0.5, turn),
          bob * 0.76,
          'YXZ'
        )
        pose.scale.setScalar(0.01 * p.scale)
        pose.updateMatrix()
        mesh.setMatrixAt(i, pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    material.emissive.copy(black).lerp(teal, 0.042 * turn)
  }
  return { fans, update, seats: guests.length }
}

/** 舷灯的蓬光、烟囱白气和碎屑共用一批点精灵。只在视野内演出。 */
function mist() {
  const random = rng(710410)
  const coordinates: number[] = [],
    params: number[] = []
  const star = (x: number, y: number, z: number, kind: number, size: number) => {
    coordinates.push(x, y, z)
    params.push(kind, size, random(), random())
  }
  for (const z of [-8.35, 8.48]) {
    const h = z < 0 ? 10.51 : 8.19
    star(0, h + 0.075, z + 0.39, 0, 1.56)
    for (const s of [-1, 1]) star(s * 1.83, h - 1.74, z + 0.3, 0, 0.91)
  }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) star(1.91 * s, 2.77, -6.18 + i * 1.19, 0, 1.41)
  for (let i = 0; i < 36; i++) star(0, 7.7, 1.74, 1, 1 + random())
  for (let i = 0; i < 92; i++) star((random() - 0.5) * 8.2, 0.06, (random() - 0.5) * 24, 2, 2.5 + random() * 2.2)
  for (let i = 0; i < 182; i++)
    star((random() - 0.5) * 7.5, random() * 2, (random() - 0.5) * 24, 3, 0.033 + random() * 0.085)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coordinates, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(params, 4))
  const uniforms = { time: { value: 0 }, pixel: { value: 1 }, lit: { value: 1 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 seed;
      uniform float time;
      uniform float pixel;
      uniform float lit;
      varying vec4 pigment;
      void main(){
        float phase=fract(time*(.176+seed.w*.07)+seed.z);
        vec3 p=position;
        float size=seed.y;
        pigment=vec4(1.,.58,.22,.59*lit);
        if(seed.x>2.5){
          p.z+=phase*2.;
          p.y+=phase*3.;
          p.x+=sin(time*2.7+seed.w*6.28)*.14;
          pigment=vec4(.55,.95,1.,sin(phase*3.14)*.79);
        }else if(seed.x>1.5){
          p.x+=sin(phase*6.28)*1.3;
          p.y+=.36*phase;
          p.z+=phase*1.9;
          pigment=vec4(.38,.93,1.,sin(phase*3.14)*.22);
        }else if(seed.x>.5){
          p.x+=.66*sin(phase*5.+seed.w*3.)*phase;
          p.y+=phase*4.18;
          p.z+=phase*phase*7.+seed.w*.42;
          size+=phase*3.1;
          pigment=vec4(.38,.67,.84,sin(phase*3.14)*.1);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixel*size/max(.35,-eye.z),1.,186.);
      }`,
    fragmentShader: `
      varying vec4 pigment;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        float d=dot(uv,uv);
        float a=pow(clamp(1.-d,0.,1.),2.)*(.46+.54*exp(-d*11.));
        gl_FragColor=vec4(pigment.rgb,a*pigment.a);
      }`,
  })
  const mesh = new T.Points(g, shader)
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.name = '舷灯与汽雾'
  return { mesh, uniforms }
}

/** 夜里能从西岸望见归鸟轮。栈桥对白把它唤到岸边，结束后船仍会远行一段。 */
export class NightFerry {
  readonly root = new T.Group()
  private hull?: ReturnType<typeof passengerPacket>
  private actors?: ReturnType<typeof manifest>
  private fall?: ReturnType<typeof mist>
  private enabled = false
  private film?: SceneID
  private line = 0
  private since = 0
  private clock = 0
  private cooldown = 8
  private course = -1
  private leave = -1
  private soundReady = false
  private moored = false
  private near = false
  private onset = 0
  private hideAtStart = false
  private signaled = false
  sound?: (pan: number, gain: number) => void
  scare = true
  get count() {
    return this.actors?.seats ?? 0
  }
  get inFilm() {
    return isCall(this.film)
  }
  get landmark() {
    return this.root.visible && this.root.position.y > -0.51 ? this.root.position : undefined
  }
  constructor(private w: Island) {
    this.root.visible = false
    this.root.name = '归鸟轮 · 夜航'
  }
  sync(s: Save, hide: boolean) {
    const r = s.run
    this.enabled =
      !hide && !r.below && !r.sailing && !r.flight && !s.result && r.stage !== 'rush' && r.stage !== 'hunted'
    if (!this.enabled) {
      this.near = this.moored = this.signaled = false
      this.course = this.leave = -1
      this.root.visible = false
      this.cooldown = 5
    }
  }
  private fit() {
    if (this.hull) return
    this.hull = passengerPacket()
    this.actors = manifest()
    this.fall = mist()
    this.root.add(this.hull.root, this.actors.fans, this.fall.mesh)
    this.w.mirror.include(this.root)
  }
  signal() {
    const { x, z } = this.w.player.pos
    if (!this.enabled || this.w.night < 0.59 || x > 11 || z > 19 || z < -39) return false
    this.signaled = true
    this.cooldown = 0
    return true
  }
  direct(id: SceneID | undefined, index: number) {
    const old = this.inFilm
    this.film = id
    this.line = index
    this.since = this.w.time
    if (!old && this.inFilm) {
      this.fit()
      this.hideAtStart = !this.root.visible || Math.abs(this.root.position.z - anchor) > 10
      this.moored = true
      this.onset = this.w.time
      this.signaled = false
    }
    if (old && !this.inFilm) {
      this.moored = false
      if (this.enabled) {
        this.w.player.face([seaLane, anchor - 1.8])
        this.w.rig.center(this.w.player.facing, -0.023, true)
      }
      this.leave = 0
      this.course = -1
      this.cooldown = 77
    }
  }
  private ambient(dt: number) {
    const w = this.w,
      p = w.player.pos
    if (this.moored) return
    const here = w.night > 0.56 && p.x < 14.56 && p.z < 24 && p.z > -43
    if (!here && this.course < 0 && this.leave < 0) {
      this.near = false
      return
    }
    if (!this.near && !this.signaled) this.cooldown = Math.min(this.cooldown, 5.6)
    this.near = true
    this.cooldown -= dt
    if (this.leave >= 0) {
      this.leave += dt
      if (this.leave > 25) this.leave = -1
      return
    }
    if (this.course >= 0) {
      this.course += dt
      if (this.course > 42) {
        this.course = -1
        this.signaled = false
        this.cooldown = 86
      }
    } else if (this.cooldown < 0) {
      this.fit()
      this.course = 0
      this.soundReady = true
      this.signaled = false
    }
  }
  update(dt: number) {
    const w = this.w,
      { time, sky } = w
    this.root.visible = false
    const wake = sky.water.uniforms.packet.value
    wake.w = 0
    if (!this.enabled || (!this.moored && w.night < 0.32)) return
    this.clock += dt
    this.ambient(dt)
    if (!this.hull || !this.actors || !this.fall || (this.leave < 0 && this.course < 0 && !this.moored)) return
    const approach = this.moored
    const depart = this.leave >= 0
    const stable = w.rig.stable || !this.scare
    const t = time - this.onset
    const u = approach
      ? stable || !this.hideAtStart || this.line > 0 || this.film !== 'passage'
        ? 1
        : smooth(0, 2.4, t)
      : depart
        ? 1 - smooth(15, 25, this.leave)
        : smooth(0, 8, this.course) * (1 - smooth(34, 42, this.course))
    const rise = approach ? u : u * smooth(0.28, 0.64, w.night)
    if (rise < 0.008) return
    const speed = approach ? 0 : depart ? smooth(0, 6, this.leave) * 2.09 : 1.75
    const z = approach
      ? anchor + (1 - rise) * 3.49
      : depart
        ? anchor - speed * this.leave
        : 19.79 - 1.75 * this.course
    const x = seaLane - 1.58 * Math.sin((z - anchor) * 0.035)
    const offset = -10.89 * (1 - rise)
    const y = 0.054 + waveAt(x, z, time) * 1.18 + offset
    this.root.visible = true
    this.root.position.set(x, y, z)
    this.root.rotation.set(0.013 * Math.sin(time * 0.91), -0.054, 0.028 * Math.sin(time * 1.14), 'YXZ')
    if (!approach && this.soundReady && this.course > 2.65) {
      this.soundReady = false
      const p = w.player.pos,
        theta = w.rig.viewHeading
      const pan =
        (Math.cos(theta) * (x - p.x) + Math.sin(theta) * (z - p.z)) / Math.max(0.5, Math.hypot(x - p.x, z - p.z))
      this.sound?.(pan, 0.43)
    }
    const turn = this.film === 'hideHand' || (this.film === 'answerShip' && this.line > 0)
    const gaze = turn ? (this.line > 1 || stable ? 1 : smooth(0.05, 0.268, time - this.since)) : depart ? 1 : 0
    this.actors.update(time, gaze)
    const off = turn && !stable && this.line < 2 && time - this.since < 0.16
    const glow = off ? 0.06 : 0.93 + 0.055 * Math.sin(this.clock * 4.48)
    this.hull.pane.color
      .copy(ivory)
      .lerp(teal, gaze)
      .multiplyScalar(glow * 1.18)
    const fog = this.fall.uniforms
    fog.time.value = time
    fog.pixel.value = w.renderer.domElement.height
    fog.lit.value = glow
    wake.set(x, z, speed, rise)
  }
  shot() {
    if (!this.inFilm) return false
    const { camera: cam, rig, time } = this.w
    const i = this.line,
      id = this.film
    const seconds = time - this.since
    const u = rig.stable ? 0 : smooth(0, 4.05, seconds)
    const vertical = cam.aspect < 1
    const eye = cam.position
    rig.fadeBody = true
    if (id === 'passage' && i === 0) {
      eye.set(-11.82, 2.43 + u * 0.88, -10.07 - u * 2.9)
      cam.lookAt(seaLane, 3.54, anchor)
      cam.fov = vertical ? 85 : 55
    } else if ((id === 'passage' && i === 2) || (id === 'answerShip' && i === 0) || (id === 'hideHand' && i === 1)) {
      const [x, z] = atPier(-9.57, -0.02)
      const reach = id === 'answerShip'
      this.w.directorPose = {
        at: new T.Vector3(x, 0.76, z),
        facing: -1.38,
        speed: 0,
        expression: reach ? 'smile' : id === 'hideHand' ? 'fear' : 'surprise',
        speaking: true,
        action: reach ? 'wave' : 'talk',
        actionTime: seconds + 0.46,
      }
      eye.set(x - 2.2, 2.23, z + 0.38)
      cam.lookAt(x, 1.98, z)
      cam.fov = vertical ? 58 : 42
      rig.fadeBody = false
    } else if (id === 'passage' && i === 1) {
      eye.set(-18.21, 1.36, -23.65 + u * 1.51)
      cam.lookAt(seaLane, 4.29, anchor - 2.31)
      cam.fov = vertical ? 79 : 47
    } else if ((id === 'passage' && i === 3) || (id === 'answerShip' && i === 1) || (id === 'hideHand' && i === 0)) {
      const jump = id !== 'passage' && this.scare && !rig.stable
      const close = jump ? smooth(0.09, 0.31, seconds) : id === 'passage' ? 0 : 0.39
      const center = this.root.localToWorld(new T.Vector3(2.61, 2.672, -0.683))
      eye.set(center.x + mix(4.09, 1.31, close), center.y + 0.169, center.z + 0.079 + u * 0.133)
      center.y -= 0.097
      cam.lookAt(center)
      cam.fov = vertical ? 68 : 43
    } else {
      eye.set(-14.59, 2.76, -12.44 - u * 1.85)
      cam.lookAt(seaLane, 3.11, anchor + 0.9)
      cam.fov = vertical ? 78 : 54
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return true
  }
}
