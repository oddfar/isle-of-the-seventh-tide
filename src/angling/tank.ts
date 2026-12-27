import * as T from 'three'
import { clamp, damp, rng, TAU } from '../engine/math'
import { createReefFish } from '../flora/reefFish'
import type { Kind } from './book'

/** 只在查看鱼谱时使用的观察池。把关节鱼放进真实景深里，左右拖动可以观察鳍和背面的花纹。 */
export class TidePool {
  private readonly scene = new T.Scene()
  private readonly camera = new T.PerspectiveCamera(36, 1, 0.05, 12)
  private readonly empty = new T.MeshBasicMaterial({ color: '#0b2936', side: T.DoubleSide })
  private readonly display = new T.Scene()
  private readonly cache = new Map<Kind, ReturnType<typeof createReefFish>>()
  private readonly glow = { time: { value: 0 }, at: { value: new T.Vector2(0.33, 0.51) }, aspect: { value: 1 } }
  private readonly dust: T.Points
  private time = 0
  private yaw = 0
  private delta = 0
  private model?: ReturnType<typeof createReefFish>
  private kind?: Kind
  private stable = false
  constructor(
    private renderer: T.WebGLRenderer,
    private low: boolean
  ) {
    const sheet = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: this.glow,
        vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}
      `,
        fragmentShader: `
      uniform float time;
      uniform float aspect;
      uniform vec2 at;
      varying vec2 v;
      void main(){
        vec2 p=(v-at)*vec2(aspect,1.);
        float d=length(p);
        float beam=(v.x+.29*v.y+.018*sin(time*.27+3.1*v.y));
        float taper=pow(v.y,2.4);
        float l=pow(abs(sin(29.*beam+sin(7.*beam+.16*time))),5.);
        float m=pow(abs(cos(45.*beam-1.6*sin(.14*time-33.*beam))),3.);
        vec3 pigment=mix(vec3(.021,.065,.132),vec3(.068,.237,.263),v.y*.84);
        pigment+=vec3(.035,.232,.213)*exp(-6.*d*d);
        pigment+=vec3(.18,.31,.29)*(.51*l+.27*m)*taper;
        float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.945,65.11)))*6729.564)-.5;
        gl_FragColor=vec4(pigment+.012*g,1.);
      }`,
      })
    )
    sheet.frustumCulled = false
    sheet.renderOrder = -5
    this.scene.add(sheet)
    const r = rng(6432),
      b = new Float32Array(390 * 3)
    for (let i = 0; i < b.length; i += 3) {
      b[i] = (r() - 0.5) * 8
      b[i + 1] = (r() - 0.5) * 3
      b[i + 2] = r() * 1.75 - 1.55
    }
    this.dust = new T.Points(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(b, 3)),
      new T.PointsMaterial({ color: '#bbf2e3', size: 0.009, transparent: true, opacity: 0.43, depthWrite: false })
    )
    this.scene.add(this.dust)
    const main = new T.DirectionalLight('#fff4e2', 2.45)
    const rim = new T.DirectionalLight('#9cf6ed', 1.68)
    main.position.set(-2.44, 4.27, 3.8)
    rim.position.set(1.7, 1.66, -3.3)
    this.display.add(new T.HemisphereLight('#e5f8ff', '#b1c8d7', 1.82), main, rim)
    this.camera.position.z = 2.66
    this.camera.updateMatrixWorld()
  }
  show(kind: Kind, revealed: boolean, stable: boolean) {
    if (this.model) this.model.root.visible = false
    let fish = this.cache.get(kind)
    if (!fish) {
      fish = createReefFish(kind, this.low)
      this.cache.set(kind, fish)
      this.display.add(fish.root)
    }
    this.model = fish
    this.kind = kind
    this.yaw = this.delta = 0
    this.stable = stable
    fish.root.visible = true
    this.display.overrideMaterial = revealed ? null : this.empty
  }
  rotate(distance: number) {
    this.delta = (this.delta + distance * 0.013) % TAU
    if (this.delta < 0) this.delta += TAU
  }
  render = (dt: number) => {
    const { renderer: r, camera: cam, model: fish } = this
    if (!fish) return false
    this.time += this.stable ? 0 : dt
    const t = this.time
    const a = (cam.aspect = r.domElement.width / r.domElement.height)
    const vertical = a <= 1
    cam.updateProjectionMatrix()
    this.glow.aspect.value = a
    this.glow.time.value = t
    this.glow.at.value.set(vertical ? 0.5 : 0.316, vertical ? 0.698 : 0.533)
    this.dust.rotation.z = 0.011 * t
    const width = cam.position.z * 2 * Math.tan((cam.fov * Math.PI) / 360) * a
    const height = width / a
    const size = vertical ? Math.min(0.73 * width, 0.51 * height) : Math.min(0.43 * width, 0.868 * height)
    fish.root.scale.setScalar(size)
    fish.root.position.set(
      width * (vertical ? 0 : -0.184),
      height * (vertical ? 0.198 : 0.033) + 0.012 * Math.sin(1.18 * t),
      0
    )
    const d = Math.atan2(Math.sin(this.delta - this.yaw), Math.cos(this.delta - this.yaw))
    this.yaw += d * damp(0, 1, 18, clamp(dt, 0, 0.1))
    fish.root.rotation.set(
      0.03 * Math.cos(t * 1.03),
      Math.PI * 0.514 + this.yaw + 0.207 * Math.sin(t * 0.6),
      this.kind === 'mist' ? 0.5 : 0.071 * Math.sin(t * 0.9),
      'YXZ'
    )
    fish.update(this.stable ? 0 : dt, t, 0.182, 0.2)
    const clear = r.autoClear
    try {
      r.render(this.scene, cam)
      r.autoClear = false
      r.clearDepth()
      r.render(this.display, cam)
    } finally {
      r.autoClear = clear
    }
    return true
  }
}
