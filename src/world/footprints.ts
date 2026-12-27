import * as T from 'three'
import { gap, TAU, type XZ } from '../engine/math'
import { height, pathDistance, slope, surface, waterLevel } from './terrain'

type Dot = readonly [number, number, number, number]
/** 靴跟与前掌分开，另一串足迹有足弓和五个趾印。宽度、长度均为米。 */
const boot: Dot[] = [
  [0, -0.047, 0.052, 0.084],
  [0, 0.081, 0.043, 0.039],
  [-0.012, 0.013, 0.028, 0.046],
]
const hoof: Dot[] = [
  [-0.026, 0.018, 0.024, 0.046],
  [0.026, 0.018, 0.024, 0.046],
  [-0.018, -0.024, 0.016, 0.034],
  [0.018, -0.024, 0.016, 0.034],
]
const unknown: Dot[] = [
  [-0.004, -0.064, 0.09, 0.078],
  [0.022, 0.028, 0.052, 0.116],
  [0.008, 0.119, 0.059, 0.078],
  [-0.067, -0.16, 0.031, 0.038],
  [-0.008, -0.174, 0.023, 0.032],
  [0.039, -0.161, 0.02, 0.027],
  [0.077, -0.137, 0.017, 0.024],
  [0.103, -0.113, 0.016, 0.018],
]
const sides = 9,
  slots = 46,
  slice = unknown.length * sides * 3

/** 足迹的每一个顶点分别投到真实地表，避免一张平面在起伏的沙地中穿插。 */
export class Footprints {
  private pos = new T.BufferAttribute(new Float32Array(slots * slice * 3), 3).setUsage(T.DynamicDrawUsage)
  private age = new T.BufferAttribute(new Float32Array(slots * slice * 3).fill(-100), 3).setUsage(T.DynamicDrawUsage)
  private fx = { time: { value: 0 }, night: { value: 0 } }
  private index = 0
  private count = 0
  private right = 1
  private last = -100
  private lastPos: XZ = [-100, -100]
  private chance = -100
  private target = new T.Vector3()
  readonly mesh: T.Mesh
  constructor() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', this.pos)
    g.setAttribute('deposit', this.age)
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: this.fx,
        depthWrite: false,
        transparent: true,
        side: T.DoubleSide,
        vertexShader: `
        attribute vec3 deposit;
        uniform float time;
        varying float opacity;
        varying float seal;
        varying float ghost;
        varying float depth;
        void main(){
          float t=time-deposit.x;
          seal=deposit.y;
          ghost=deposit.z;
          depth=t;
          opacity=smoothstep(.0,.125,t)*(1.-smoothstep(6.6,13.,t));
          if(ghost>.5)opacity=smoothstep(0.,.39,t)*(1.-smoothstep(5.3,8.52,t));
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
        fragmentShader: `
        uniform float night;
        varying float seal;
        varying float ghost;
        varying float opacity;
        varying float depth;
        void main(){
          float rim=smoothstep(.71,.91,seal);
          vec3 tone=mix(vec3(.325,.161,.064),vec3(.039,.066,.136),night);
          float weight=.45+night*.22;
          if(ghost>1.5){
            weight=.73;
            float light=(1.-smoothstep(.0,2.4,depth))*(.94+.06*cos(depth*5.4));
            tone=mix(vec3(.26,.26,.154),vec3(.39,.91,.87),.86*light+night*.14);
            tone+=vec3(.37,.14,.08)*rim*light;
          }else if(ghost>.5){
            weight=.92;
            tone=mix(vec3(.018,.056,.091),vec3(.51,.89,1.),rim*(.77+.22*sin(depth*3.1)));
            tone+=vec3(.19,.62,.75)*(1.-smoothstep(.0,.84,depth));
          }
          gl_FragColor=vec4(tone,opacity*weight*(1.-smoothstep(.86,1.,seal)));
        }`,
      })
    )
    this.mesh.name = '两步之外'
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 3
    this.mesh.visible = false
  }
  clear() {
    this.index = this.count = 0
    this.last = -100
    this.chance = -100
    this.mesh.visible = false
    this.lastPos = [-100, -100]
  }
  private stamp(x: number, z: number, yaw: number, side: number, time: number, spirit = false, stag = false) {
    const sx = Math.sin(yaw),
      cx = Math.cos(yaw)
    const p0 = this.index * slice
    let j = p0
    const put = (u: number, v: number, t: number) => {
      const a = x + cx * u * side - sx * v,
        b = z + sx * u * side + cx * v
      this.pos.setXYZ(j, a, surface(a, b) + 0.023, b)
      this.age.setXYZ(j, time, t, stag ? 2 : spirit ? 1 : 0)
      j++
    }
    const dots = stag ? hoof : spirit ? unknown : boot
    for (const [x0, z0, w, d] of dots) {
      for (let i = 0; i < sides; i++) {
        const a = (TAU * i) / sides,
          b = (TAU * (i + 1)) / sides
        put(x0, z0, 0)
        put(x0 + w * Math.cos(a), z0 + d * Math.sin(a), 1)
        put(x0 + w * Math.cos(b), z0 + d * Math.sin(b), 1)
      }
    }
    for (; j < p0 + slice; j++) this.pos.setXYZ(j, 0, 0, 0)
    this.index = (this.index + 1) % slots
    this.count = Math.min(slots, this.count + 1)
    this.mesh.geometry.setDrawRange(0, this.count * slice)
    for (const field of [this.pos, this.age]) {
      field.addUpdateRange(p0 * 3, slice * 3)
      field.needsUpdate = true
    }
    this.last = time
  }
  hart(x: number, z: number, yaw: number, time: number) {
    if (slope(x, z) > 0.68 || height(x, z) < waterLevel(x, z) + 0.02) return
    this.stamp(x, z, yaw, 1, time, false, true)
  }
  walk(p: T.Vector3, yaw: number, time: number) {
    this.right *= -1
    const a = yaw + this.right * 0.098
    const x = p.x + this.right * 0.122 * Math.cos(yaw),
      z = p.z + this.right * 0.122 * Math.sin(yaw)
    if (gap([x, z], this.lastPos) < 0.2 || slope(x, z) > 0.65) return
    if (height(x, z) < waterLevel(x, z) + 0.035 || Math.abs(height(x, z) - p.y) > 0.15) return
    if (pathDistance(x, z) > 0.27 && p.y > 1.3) return
    this.stamp(x, z, a, this.right, time)
    this.lastPos = [x, z]
  }
  haunt(p: T.Vector3, yaw: number, time: number) {
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1
      const d = 1.81 - i * 0.69,
        lateral = 0.63 + side * 0.157
      const x = p.x - Math.sin(yaw) * d + Math.cos(yaw) * lateral,
        z = p.z + Math.cos(yaw) * d + Math.sin(yaw) * lateral
      this.stamp(x, z, yaw - 0.26, side, time + i * 0.42, true)
      this.target.set(x, surface(x, z) + 0.07, z)
    }
    this.chance = time
  }
  get phantom() {
    return this.fx.time.value - this.chance < 7.36 ? this.target : undefined
  }
  update(time: number, night: number) {
    this.mesh.visible = this.count > 0 && time - this.last < 13
    this.fx.time.value = time
    this.fx.night.value = night
  }
}
