import * as T from 'three'
import { clamp, rng, smooth } from '../engine/math'
import { Carving, type P3 } from '../world/shapes'
import { surface } from '../world/terrain'
import { breeze, kiteFlag, kites, ledge } from './gliding'

/** 纸燕沿折痕保留硬边，在风柱里摇摆。正反面都能看见中线、金边和分叉尾羽。 */
export function swallow(j: number) {
  const b = new Carving(),
    gold = '#ffba4a',
    paper = '#fff4c2',
    ink = '#186577',
    seal = '#d7482d'
  const center: P3 = [0, 0.043, 0]
  for (const s of [-1, 1]) {
    const tip: P3 = [s * 0.973, 0.41, -0.04]
    const shoulder: P3 = [s * 0.221, 0.16, 0.28]
    const bow: P3 = [0, 0.066, 0.519]
    const primary: P3 = [s * 0.743, 0.319, 0.006]
    const back: P3 = [s * 0.41, 0.186, -0.246]
    const crease: P3 = [s * 0.61, 0.299, 0.113]
    b.tri(center, shoulder, bow, gold, paper, seal)
    b.tri(center, primary, shoulder, '#ffb035', paper, paper)
    b.tri(center, primary, back, ink, ink, '#55b59a')
    b.tri(shoulder, crease, primary, '#f9c14c', gold, ink)
    b.tri(primary, crease, tip, ink, gold, paper)
    b.tri(back, tip, primary, ink, '#183853', gold)
    b.tri(shoulder, [s * 0.153, 0.17, 0.492], bow, paper, '#fffada', gold)
    b.tri(center, [s * 0.101, 0.065, -0.194], [s * 0.346, 0.08, -0.684], seal, gold, '#a93228')
    b.rod(shoulder, tip, 0.014, 0.006, '#fdfcee', 4)
    for (let i = 0; i < 3; i++) {
      const x = 0.279 + i * 0.121,
        y = 0.12 + 0.055 * i,
        z = -0.047 + i * 0.037
      b.tri([s * x, y, z], [s * (x + 0.1), y + 0.08, z - 0.155], [s * (x + 0.088), y + 0.08, z - 0.01], paper)
    }
  }
  b.rod([0, 0.076, 0.525], [0, 0.105, -0.336], 0.046, 0.026, '#e0882f', 5)
  b.gem([0, 0.14, 0.01], [0.148, 0.109, 0.213], paper, 145, 0.08, 6, 3)
  b.rod([0, -0.018, 0.04], [0, -0.255, 0.02], 0.021, 0.021, '#dd4727', 5)
  b.rod([0, -0.392, 0.02], [0, -0.238, 0.02], 0.081, 0.031, gold, 7)
  const r = new T.Group()
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const bird = b.mesh(false, false, mat)
  bird.name = '天上的纸燕 ' + (j + 1)
  r.add(bird)
  const tail = new Carving()
  for (const s of [-1, 1]) {
    let a: P3 = [s * 0.021, 0, 0],
      c: P3 = [s * 0.092, 0, 0]
    for (let i = 1; i <= 13; i++) {
      const t = i / 13
      const x = s * (0.038 + 0.36 * t + 0.092 * Math.sin(t * 7.7))
      const q: P3 = [x, -t * 0.86, -t * 0.76],
        e: P3 = [x + s * 0.083, -t * 0.86 + 0.045, -t * 0.76]
      tail.quad(a, c, e, q, i === 9 ? gold : i > 11 ? '#efba64' : seal)
      a = q
      c = e
    }
  }
  const knot = tail.mesh(false, false, mat)
  knot.position.set(0, -0.396, 0.02)
  r.add(knot)
  const halo = new T.Mesh(
    new T.PlaneGeometry(3.55, 3.55),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { amount: { value: 0.4 } },
      vertexShader: `
      varying vec2 rel;
      void main(){
        rel=uv-.5;
        vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `
      uniform float amount;varying vec2 rel;
      void main(){
        float d=length(rel)*2.;
        gl_FragColor=vec4(1.,.71,.19,pow(max(.0,1.-d),2.46)*amount);
      }`,
    })
  )
  r.add(halo)
  return { r, mat, knot, halo }
}

/** 旋转的叶子和长短不同的白色细丝标出上升气流。统一上屏，避免给每片叶单独提交。 */
function thermals() {
  const rand = rng(317)
  const p: number[] = [],
    local: number[] = [],
    tint: number[] = []
  for (const area of breeze) {
    const [x, z] = area.p,
      y = surface(x, z)
    for (let n = 0; n < 34; n++) {
      const phase = rand() * 6.2,
        speed = 0.38 + rand() * 0.31,
        radius = area.radius * (0.1 + rand() * 0.61)
      const length = n % 3 === 0 ? 1.77 : 0.24 + 0.46 * rand()
      const light = n % 5 === 0 ? [1, 0.86, 0.27] : [0.67, 0.97, 1]
      const count = n % 3 === 0 ? 9 : 3
      for (let j = 0; j < count; j++) {
        const a = j / count,
          b = (j + 1) / count
        const write = (t: number, s: number) => {
          p.push(x, y + 0.44, z)
          local.push(phase + t * length, s * Math.sin(t * Math.PI) * (count === 9 ? 0.061 : 0.139), radius, speed)
          tint.push(light[0], light[1], light[2], 0.2 + 0.63 * rand())
        }
        write(a, -1)
        write(a, 1)
        write(b, 1)
        write(a, -1)
        write(b, 1)
        write(b, -1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('local', new T.Float32BufferAttribute(local, 4))
  g.setAttribute('tint', new T.Float32BufferAttribute(tint, 4))
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      attribute vec4 local;
      attribute vec4 tint;
      varying vec4 pigment;
      void main(){
        float u=time*local.w;
        float age=fract(u*.26+local.w*23.);
        float d=local.z*(.66+.48*age);
        float a=u+local.x;
        vec3 p=position+vec3(cos(a)*d,16.*age+.44*local.x+local.y,sin(a)*d);
        vec4 eye=viewMatrix*vec4(p,1.);
        pigment=vec4(tint.rgb,tint.w*sin(age*3.141592)*smoothstep(1.7,7.8,-eye.z)*(1.-smoothstep(27.,62.,-eye.z)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `varying vec4 pigment;void main(){gl_FragColor=pigment;}`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  return { mesh, material }
}

export class Fliers {
  root = new T.Group()
  private birds = kites.map((_, i) => swallow(i))
  private winds = thermals()
  private pops = new Float32Array(7)
  private particles: T.Points
  private pulse = { center: { value: new T.Vector3() }, t: { value: 1 } }
  constructor() {
    const a = Array.from({ length: 288 }, (_, i) => Math.sin(i * 31.6124 + 0.145) * 0.5 + 0.5)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    this.particles = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: this.pulse,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        uniform float t;uniform vec3 center;varying vec3 tint;
        void main(){
          float a=position.x*6.283;
          vec3 point=center+vec3(cos(a),position.z*2.-.65,sin(a))*(1.-pow(1.-t,2.1))*(1.+2.61*position.y);
          vec4 eye=viewMatrix*vec4(point,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(54.*(1.-t)/-eye.z,1.,17.);
          tint=mix(vec3(.33,.86,1.),vec3(1.,.71,.24),position.z);
        }`,
        fragmentShader: `
        uniform float t;varying vec3 tint;
        void main(){
          vec2 uv=abs(gl_PointCoord-.5);
          gl_FragColor=vec4(tint,(1.-smoothstep(.17,.49,uv.x+uv.y))*(1.-t));
        }`,
      })
    )
    this.particles.frustumCulled = false
    this.root.add(this.winds.mesh, this.particles, ...this.birds.map((o) => o.r))
    this.root.visible = false
    this.pops.fill(-100)
  }
  found(i: number, time: number) {
    this.pops[i] = time
    const k = kites[i]
    this.pulse.center.value.set(k.p[0], k.height, k.p[1])
    this.pulse.t.value = 0
  }
  update(time: number, dt: number, flags: string[], aim: number) {
    this.winds.material.uniforms.time.value = time
    this.pulse.t.value = clamp(this.pulse.t.value + dt / 1.26)
    this.particles.visible = this.pulse.t.value < 1
    for (let i = 0; i < this.birds.length; i++) {
      const { r, mat, knot, halo } = this.birds[i],
        k = kites[i]
      const saved = flags.includes(kiteFlag(i))
      const pop = smooth(0.04, 0.44, time - this.pops[i])
      const [x, z] = k.p
      const from = i ? kites[i - 1].p : ledge
      r.position.set(x, k.height + Math.sin(time * 1.6 + i) * 0.15 + (saved ? 0.53 * (1 - pop) : 0), z)
      r.rotation.set(
        -0.31 + 0.092 * Math.sin(time * 1.7 + i),
        Math.atan2(from[0] - x, from[1] - z),
        0.14 * Math.sin(i + time * 1.31),
        'YXZ'
      )
      r.scale.setScalar(saved && aim !== i ? 1 - 0.91 * pop : 1.04)
      knot.rotation.x = 0.24 * Math.sin(time * 3.1 + i)
      knot.rotation.z = 0.23 * Math.cos(time * 2.7 + i)
      mat.color.set(saved ? '#6a9bba' : '#ffffff')
      halo.material.uniforms.amount.value = (i === aim ? 0.72 : 0.26) + 0.08 * Math.sin(time * 3 + i)
    }
  }
}
