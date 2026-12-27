import * as T from 'three'
import { createActor, type Actor } from '../actors'
import { angle, clamp, rng, smooth, TAU } from '../engine/math'
import type { Collision } from '../engine/collision'
import { surface, waterLevel } from './terrain'

/** 除了夜奔中的追兵，岛上还有一位只会跟着走两步的乘客。
 *  他只在身后出现。等待被看见，受惊或听到铃声后散成萤火。
 */
export class Visitor {
  root = new T.Group()
  private body?: Actor
  private facing = 0
  private age = 0
  private observed = 0
  private fade = 0
  private h = 0
  private found = false
  private cursor = new T.Vector3()
  private random = rng(245331)
  private flame = new T.PointLight('#78e9ff', 0, 4.87, 1.9)
  private ash: T.Points
  private cooling = { progress: { value: 0 } }
  get present() {
    return this.root.visible && this.fade === 0
  }
  get point() {
    return this.present ? this.body?.root.position : undefined
  }
  get witnessed() {
    return this.found
  }
  constructor() {
    const geo = new T.BufferGeometry()
    const pos: number[] = []
    for (let i = 0; i < 142; i++) pos.push(this.random() * TAU, this.random(), this.random())
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    this.ash = new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms: this.cooling,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        uniform float progress;varying float alpha;
        void main(){
          float u=position.x;
          float d=.18+progress*(.46+position.z);
          vec3 a=vec3(cos(u+progress)*d,position.y*1.6+progress*progress*(.6+2.7*position.z),sin(u)*d);
          vec4 eye=modelViewMatrix*vec4(a,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(72.*(.16+.48*position.z)/-eye.z,1.,14.);
          alpha=sin(3.14159*progress)*(.33+position.z);
        }`,
        fragmentShader: `
        varying float alpha;
        void main(){
          float d=distance(gl_PointCoord,vec2(.5));
          gl_FragColor=vec4(.59,.87,1.,(1.-smoothstep(.0,.49,d))*alpha);
        }`,
      })
    )
    this.ash.frustumCulled = false
    this.root.add(this.ash, this.flame)
    this.root.visible = false
  }
  arrive(p: T.Vector3, heading: number, c: Collision) {
    this.clear()
    const eyes = p.clone()
    eyes.y += 1.36
    const direction = (this.random() > 0.5 ? 1 : -1) * 0.527
    for (const delta of [direction, -direction, 0.71, -0.68, 0.37, -0.31]) {
      const a = heading + delta,
        d = 4.48 + this.random() * 1.34
      const x = p.x - Math.sin(a) * d,
        z = p.z + Math.cos(a) * d,
        y = Math.max(surface(x, z), waterLevel(x, z))
      if (Math.abs(y - p.y) > 2.7 || c.inside(x, y + 1, z, 0.45) || !c.visible(eyes, this.cursor.set(x, y + 1.23, z)))
        continue
      if (!this.body) {
        this.body = createActor('ghost')
        this.root.add(this.body.root)
      }
      this.facing = a
      this.h = y
      this.body.root.position.set(x, y, z)
      this.body.root.rotation.set(0, -a, 0)
      this.root.visible = true
      this.body.root.visible = true
      this.found = false
      return
    }
  }
  clear() {
    this.root.visible = false
    this.ash.visible = false
    this.flame.intensity = 0
    this.age = 0
    this.observed = 0
    this.fade = 0
  }
  dismiss() {
    if (this.present) this.fade = 0.01
  }
  update(player: T.Vector3, cam: T.Camera, time: number, dt: number) {
    if (!this.root.visible || !this.body) return false
    this.age += dt
    const body = this.body.root,
      p = body.position
    const dist = p.distanceTo(player)
    if (this.age > 8.5 || dist < 2.8 || dist > 13.4) this.dismiss()
    if (this.fade > 0) {
      this.fade += dt
      this.ash.visible = true
      this.ash.position.set(p.x, this.h + 0.23, p.z)
      this.cooling.progress.value = clamp(this.fade / 1.32)
      if (this.fade > 1.32) {
        this.clear()
        return false
      }
    }
    const a = angle(Math.atan2(player.x - p.x, p.z - player.z) - this.facing)
    this.facing += a * (1 - Math.exp(-dt * 2.7))
    body.rotation.y = -this.facing
    const show = smooth(0.14, 0.83, this.age) * (1 - smooth(0.06, 0.68, this.fade))
    p.y = this.h + 0.17 + Math.sin(time * 1.91) * 0.082 - 2.34 * (1 - show)
    this.flame.position.copy(p)
    this.flame.position.y += 1.88
    this.flame.intensity = show * (0.95 + 0.24 * Math.cos(time * 4.77))
    this.body.update({
      time,
      dt,
      night: 1,
      speed: 0,
      turn: 0,
      airborne: false,
      vy: 0,
      action: this.observed > 1 ? 'attack' : undefined,
    })
    this.cursor.copy(p).y += 1.57
    this.cursor.project(cam)
    const seen =
      this.cursor.z < 1 && this.cursor.z > 0 && Math.abs(this.cursor.x) < 0.84 && Math.abs(this.cursor.y) < 0.79
    if (show > 0.57 && seen) this.observed += dt
    if (this.observed > 2.66) this.dismiss()
    if (!this.found && this.observed > 0.24) {
      this.found = true
      return true
    }
    return false
  }
}
