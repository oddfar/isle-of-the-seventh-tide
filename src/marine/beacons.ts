import * as T from 'three'
import { clamp, rng, smooth, TAU } from '../engine/math'
import { waveAt } from '../buildings/swell'
import { Carving } from '../world/shapes'
import { channel, gate, isLit, signals, allLights } from './chart'

function tower(index: number) {
  const b = new Carving(),
    brass = '#e9b86c',
    timber = '#81553c',
    jade = '#1c5f6b'
  const root = new T.Group()
  b.rod([0, -0.7, 0], [0, 0.27, 0], 0.54, 0.87, jade, 10)
  b.rod([0, 0.27, 0], [0, 0.36, 0], 0.89, 0.9, '#b63631', 10)
  b.rod([0, 0.36, 0], [0, 0.47, 0], 0.86, 0.75, '#f3e4bf', 10)
  b.rod([0, 0.46, 0], [0, 0.55, 0], 0.75, 0.7, timber, 10)
  b.rod([0, 0.54, 0], [0, 0.93, 0], 0.45, 0.29, brass, 8)
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4 + Math.PI * 0.25
    const x = Math.sin(a),
      z = Math.cos(a)
    b.rod([0.56 * x, 0.53, 0.56 * z], [0.294 * x, 1.58, 0.294 * z], 0.073, 0.063, timber, 6)
    b.rod([0.56 * x, 0.51, 0.56 * z], [0.537 * x, 0.62, 0.537 * z], 0.09, 0.08, brass, 6)
    b.rod([0.314 * x, 1.52, 0.314 * z], [0.34 * x, 2.52, 0.34 * z], 0.043, 0.038, brass, 6)
  }
  b.rod([0, 1.53, 0], [0, 1.67, 0], 0.49, 0.47, jade, 8)
  b.rod([0, 1.64, 0], [0, 1.71, 0], 0.483, 0.458, brass, 8)
  b.rod([0, 2.47, 0], [0, 2.54, 0], 0.624, 0.63, brass, 8)
  b.rod([0, 2.54, 0], [0, 2.88, 0], 0.63, 0.18, jade, 8)
  b.rod([0, 2.88, 0], [0, 3.54, 0], 0.047, 0.034, timber, 7)
  b.gem([0, 3.54, 0], [0.077, 0.094, 0.077], brass, 9)
  const c = ['#d74836', '#e9c165', '#4f9eae', '#e68a48'][index]
  b.tri([0, 3.46, 0], [-0.87, 3.21, 0.04], [0, 3.04, 0], c)
  const cage = new Carving()
  cage.gem([0, 2.078, 0], [0.313, 0.417, 0.311], '#ffd06e', 23, 0.01, 8, 6)
  const lens = cage.mesh(false, false, new T.MeshBasicMaterial({ vertexColors: true }))
  const light = new T.Mesh(
    new T.PlaneGeometry(3, 3),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { intensity: { value: 0 } },
      vertexShader: `varying vec2 p;void main(){p=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 p;uniform float intensity;void main(){float v=pow(max(0.,1.-length(p)),2.6);gl_FragColor=vec4(1.,.61,.17,v*intensity);}`,
    })
  )
  light.position.y = 2.1
  const mesh = b.mesh()
  root.add(mesh, lens, light)
  const [x, z] = signals[index].at
  root.position.set(x, 0, z)
  return {
    root,
    update(time: number, lit: boolean) {
      root.position.y = waveAt(x, z, time) + 0.068 * Math.sin(index + time * 1.41)
      root.rotation.z = 0.049 * Math.sin(time * 1.61 + index)
      root.rotation.x = 0.066 * Math.cos(time * 1.17 + index)
      const m = lens.material as T.MeshBasicMaterial
      if (lit) m.color.setRGB(1.38, 1.3, 1.19)
      else m.color.setRGB(0.147, 0.22, 0.37)
      light.material.uniforms.intensity.value = lit ? 1 + 0.13 * Math.cos(time * 4) : 0
      light.visible = lit
    },
  }
}
function soulLight() {
  const b = new Carving()
  b.rod([0, 0.064, 0], [0, 0.15, 0], 0.247, 0.286, '#764331', 6)
  b.rod([0, 0.15, 0], [0, 0.18, 0], 0.29, 0.29, '#f9b359', 6)
  b.rod([0, 0.18, 0], [0, 0.51, 0], 0.168, 0.167, '#ffb537', 6, true, '#fff5b4')
  b.rod([0, 0.51, 0], [0, 0.55, 0], 0.176, 0.176, '#b0552d', 6)
  b.gem([0, 0.569, 0], [0.046, 0.108, 0.046], '#fff5cb', 79)
  for (let j = 0; j < 3; j++) {
    const a = (TAU * j) / 3
    b.rod(
      [0.159 * Math.sin(a), 0.18, 0.159 * Math.cos(a)],
      [0.159 * Math.sin(a), 0.52, 0.159 * Math.cos(a)],
      0.011,
      0.011,
      '#9b582d',
      4
    )
  }
  return b.geom()
}
function spirits() {
  const rand = rng(618)
  const gifts = new T.InstancedMesh(soulLight(), new T.MeshBasicMaterial({ vertexColors: true }), 37)
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(3.2, 3.2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,.37,0.,1.);p.xy+=position.xy*length(instanceMatrix[1].xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(1.,.52,.085,pow(max(0.,1.-length(v)),3.1)*.84);}`,
    }),
    37
  )
  const origin = Array.from({ length: 37 }, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (3.45 + rand() * 1.28),
    z: 17 - i * 1.13 + rand() * 0.46,
    phase: rand() * 8,
  }))
  gifts.frustumCulled = halos.frustumCulled = false
  const transform = new T.Object3D()
  return {
    gifts,
    halos,
    update(time: number, progress: number) {
      for (let i = 0; i < origin.length; i++) {
        const p = origin[i],
          u = clamp((progress - i * 0.046) / 3.3)
        const spread = smooth(5.4, 11.8, Math.abs(p.z))
        const [x, z] = channel(
          p.x * (1 + u * (0.12 + spread * 0.41)) + Math.sin(time * 0.67 + p.phase) * 0.49,
          p.z + 0.58 * Math.sin(time * 0.41 + p.phase) + Math.sign(p.z) * u * 1.72
        )
        transform.position.set(x, waveAt(x, z, time) + 0.043 + u * u * (6.05 + p.phase * (0.22 + spread * 0.5)), z)
        transform.rotation.set(
          0.039 * Math.cos(time * 1.3 + p.phase),
          time * 0.16 + p.phase,
          0.062 * Math.sin(time * 0.82 + p.phase)
        )
        transform.scale.setScalar(0.91 + 0.14 * Math.cos(p.phase))
        transform.updateMatrix()
        gifts.setMatrixAt(i, transform.matrix)
        halos.setMatrixAt(i, transform.matrix)
      }
      halos.instanceMatrix.needsUpdate = gifts.instanceMatrix.needsUpdate = true
    },
  }
}

export class Lanterns {
  root = new T.Group()
  private lights = signals.map((_, i) => tower(i))
  private spirits = spirits()
  constructor() {
    for (const light of this.lights) this.root.add(light.root)
    this.root.add(this.spirits.gifts, this.spirits.halos)
  }
  update(time: number, flags: string[], x: number, z: number, release = 0) {
    const near = Math.hypot(x - gate[0], z - gate[1]) < 81
    const ready = near && allLights(flags)
    this.spirits.gifts.visible = this.spirits.halos.visible = ready
    if (ready) this.spirits.update(time, release)
    for (let i = 0; i < this.lights.length; i++) {
      const t = this.lights[i]
      t.root.visible = (x - signals[i].at[0]) ** 2 + (z - signals[i].at[1]) ** 2 < 120 ** 2
      if (t.root.visible) t.update(time, isLit(flags, signals[i].id))
    }
  }
}
