import * as T from 'three'
import type { Motion } from '../engine/player'
import type { FollowCamera } from '../engine/camera'
import { angle, clamp, gap, mix, type XZ } from '../engine/math'
import { Navigation } from '../engine/routes'
import type { Site } from './atlas'
import type { Collision } from '../engine/collision'

/** 按下寻路键时才出现的流光。只绘制脚下最近的一段，让远景保持干净。 */
export class ShellTrail {
  readonly nav: Pick<Navigation, 'path' | 'straight' | 'clearCache' | 'init'>
  readonly mesh: T.Points
  private count = 190
  private data = new Float32Array(this.count * 3)
  private positions = new T.BufferAttribute(this.data, 3).setUsage(T.DynamicDrawUsage)
  private life = 0
  private path: XZ[] = []
  private leg = 1
  private auto = false
  private waiting = false
  private blocked = 0
  private last: XZ = [0, 0]
  get leading() {
    return this.auto
  }
  get site() {
    return this.destination
  }
  private elapsed = 0
  private origin: XZ = [0, 0]
  private destination?: Site | XZ
  constructor(
    private solids: Collision,
    nav?: ShellTrail['nav']
  ) {
    this.nav = nav || new Navigation(solids)
    const g = new T.BufferGeometry()
    g.setAttribute('position', this.positions)
    g.setAttribute(
      'progress',
      new T.Float32BufferAttribute(
        Array.from({ length: this.count }, (_, i) => i),
        1
      )
    )
    this.mesh = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: { time: { value: 0 }, ink: { value: new T.Color() }, alpha: { value: 0 }, scale: { value: 1 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `
        uniform float time;
        uniform float alpha;
        uniform float scale;
        attribute float progress;
        varying float opacity;
        void main(){
          float power=.5+.5*cos(progress*.73-time*5.36);
          vec3 p=position;p.y+=.057*power;
          vec4 eye=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          float d=distance(cameraPosition,p);
          gl_PointSize=clamp(scale*(.086+.054*power)/d,2.,23.);
          opacity=(.37+.62*power)*alpha*(1.-smoothstep(10.,23.,d))*smoothstep(1.,3.,d);
        }`,
        fragmentShader: `
        varying float opacity;
        uniform vec3 ink;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          float v=abs(uv.x)+abs(uv.y);
          float o=1.-smoothstep(.21,.57,v);
          vec3 color=mix(ink,vec3(1.,.992,.85),o*.6);
          gl_FragColor=vec4(color,(o+.48*(1.-smoothstep(.12,1.,v)))*opacity);
        }`,
      })
    )
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 8
  }
  mark(from: XZ, dest: Site | XZ, main = true) {
    this.origin = from
    this.destination = dest
    this.path = this.nav.path(from, dest)
    this.life = 11.2
    this.elapsed = 0
    this.leg = 1
    this.blocked = 0
    this.last = from
    const mat = this.mesh.material as T.ShaderMaterial
    mat.uniforms.ink.value.setRGB(...((main ? [1, 0.72, 0.24] : [0.22, 0.91, 0.94]) as [number, number, number]))
    let count = 0,
      s = 0
    for (let i = 0; i < this.path.length - 1 && count < this.count; i++) {
      const a = this.path[i],
        b = this.path[i + 1],
        length = gap(a, b)
      while (s < length && count < this.count) {
        const x = mix(a[0], b[0], s / length),
          z = mix(a[1], b[1], s / length)
        this.positions.setXYZ(count++, x, this.solids.ground(x, z) + 0.137, z)
        s += 0.46
      }
      s -= length
    }
    this.positions.needsUpdate = true
    this.mesh.geometry.setDrawRange(0, count)
    this.mesh.visible = count > 1
    return this.path[1]
  }
  align(enable: boolean) {
    this.auto = enable && this.path.length > 1
    this.waiting = false
  }
  /** 沿途转镜可以接管方向。已在目标前停住后，允许环顾四周，松开前进再走。 */
  freeLook() {
    if (!this.waiting) this.align(false)
  }
  /** 玩家仍然控制启停和跑步。明显横移、后退或跳跃始终能接管移动。 */
  steer(p: XZ, input: Motion, rig: FollowCamera, dt: number, close: boolean) {
    if (!this.auto) return
    if (Math.abs(input.right) > 0.18 || input.forward < -0.08 || input.jump) {
      this.align(false)
      return
    }
    if (this.waiting || close) {
      if (input.forward < 0.08) this.clear()
      else {
        // 持续按住前进时保留停步，防止足迹淡出后又沿原方向走下栈桥。
        this.waiting = true
        this.life = Math.max(this.life, 2)
        input.forward = 0
        input.right = 0
      }
      return
    }
    if (input.forward < 0.08) return
    this.life = Math.max(this.life, 2)
    if (gap(this.last, p) < 0.12) this.blocked += dt
    else {
      this.last = p
      this.blocked = 0
    }
    if (this.blocked > 1.14) {
      this.align(false)
      return
    }
    const route = this.path
    while (this.leg < route.length - 1) {
      const next = route[this.leg + 1]
      const d = gap(route[this.leg], p)
      if (d > 0.32 && (d > 1.38 || !this.nav.straight(p, next))) break
      this.leg++
    }
    const point = route[this.leg]
    if (!point) return
    const yaw = Math.atan2(point[0] - p[0], p[1] - point[1])
    const distance = gap(p, point)
    if (this.leg === route.length - 1 && distance < 0.28) {
      this.waiting = true
      input.forward = 0
      input.right = 0
      return
    }
    rig.steer(yaw, dt)
    input.heading = yaw
    input.forward *=
      clamp(distance / (input.fast ? 0.94 : 0.55), 0.41, 1) *
      clamp(1.38 - Math.abs(angle(yaw - rig.heading)) * 0.56, 0.19, 1)
  }
  clear() {
    this.align(false)
    this.life = 0
    this.mesh.visible = false
    this.destination = undefined
  }
  update(dt: number, time: number, focus: T.Vector3, height: number) {
    if (this.life <= 0) return
    this.life -= dt
    this.elapsed += dt
    if (this.life <= 0) {
      this.clear()
      return
    }
    const u = (this.mesh.material as T.ShaderMaterial).uniforms
    u.time.value = time
    u.alpha.value = Math.min(1, this.life * 1.5, this.elapsed * 5)
    u.scale.value = height
    if (this.destination && gap(this.origin, [focus.x, focus.z]) > 12) {
      const old = this.life
      this.mark([focus.x, focus.z], this.destination, u.ink.value.r > 0.9)
      this.life = old
      this.elapsed = 1
    }
  }
}
