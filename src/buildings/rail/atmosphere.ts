import * as T from 'three'
import { tau } from '../workshop'
import { type SetPiece, smooth, trackZ, trainOffset } from './shared'

// 蒸汽和飘过站台的麦芒共用一组面向镜头的薄片，每帧只更新两组四维参数。
export const vertexShader = `
  attribute vec4 centerSize;
  attribute vec4 detail;
  varying vec2 vPoint;
  varying vec4 vState;
  void main() {
    vec4 eye = modelViewMatrix * vec4(centerSize.xyz, 1.);
    float a = detail.z;
    vec2 local = position.xy;
    local.y *= mix(1., .16 + .34 * abs(sin(a * 1.715)), step(1.5, detail.w));
    mat2 roll = mat2(cos(a), sin(a), -sin(a), cos(a));
    eye.xy += roll * local * centerSize.w;
    gl_Position = projectionMatrix * eye;
    vPoint = position.xy;
    vState = detail;
    vState.x *= smoothstep(.44, 1.18, -eye.z);
  }
`
export const fragmentShader = `
  varying vec2 vPoint;
  varying vec4 vState;
  void main() {
    vec2 p = vPoint;
    float k = length(p);
    float phase = vState.z;
    vec3 tint;
    float opacity = vState.x;
    if (vState.w > 1.5) {
      // 麦芒的亮面只在旋过光线时显现，方向与麦田一致。
      tint = mix(vec3(1., .54, .085), vec3(1., .973, .643), vState.y);
      opacity *= 1. - smoothstep(.24, .89, k);
    } else {
      float a = atan(p.y, p.x + .00001);
      float billow = sin(5. * a + phase) * .064 + sin(9. * a - phase * 1.36) * .034;
      k *= 1. + billow + .032 * sin(11.351 * p.y - phase * 2.373);
      float density = 1. - smoothstep(.17, .903, k);
      opacity *= density * (.86 + .14 * sin(5.384 * p.x + 1.261 * phase));
      float side = .63 * vState.y + .32 * (.5 - .5 * p.y);
      if (vState.w < .5) {
        tint = mix(vec3(.64, .512, .454), vec3(1., .93, .804), side + .19);
      } else {
        tint = mix(vec3(.72, .761, .847), vec3(1., .938, .847), side);
      }
    }
    gl_FragColor = vec4(tint, opacity);
    #include <colorspace_fragment>
  }
`

const fract = (x: number) => x - Math.floor(x)
const drift = (i: number) => fract(Math.sin(29.714 * i + 0.1783) * 15713.732)

export function atmosphere(): SetPiece {
  const root = new T.Group()
  root.name = '车站的风'
  const g = new T.InstancedBufferGeometry()
  const chimney = 57,
    nozzle = 24,
    threshold = 18,
    pollen = 132
  const n = chimney + 2 * (nozzle + threshold) + pollen
  const centers = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4).setUsage(T.DynamicDrawUsage)
  const detail = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4).setUsage(T.DynamicDrawUsage)
  g.instanceCount = n
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setAttribute('centerSize', centers)
  g.setAttribute('detail', detail)
  const mat = new T.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.name = '汽笛、制动排汽和麦芒'
  mesh.renderOrder = 2
  root.add(mesh)
  const grains = Array.from({ length: pollen }, (_, i) => ({
    u: drift(i),
    v: drift(i + 381),
    life: 19 + 27 * drift(i - 55),
    z: -16.37 + 27.1 * drift(i + 47),
    radius: 0.012 + 0.037 * drift(i + 451),
    y: 0.343 + 4.12 * drift(i - 398),
  }))
  return {
    root,
    update(elapsed, time) {
      let j = 0
      // 以吐汽时的车头坐标为起点。刹车后新汽会自然聚拢，先前的汽团仍留在轨道上方。
      for (let i = 0; i < chimney; i++) {
        const age = fract(elapsed / 3.353 + i / chimney)
        const born = elapsed - 3.353 * age
        const phase = i * 2.35 + age * 1.319
        const idle = smooth(6.7, 8.86, born)
        const x = trainOffset(born) + 16.747 - age * (3.997 + Math.cos(phase) * 0.816)
        const y = 2.91 + age * (4.72 + 0.494 * Math.sin(phase) - idle * 1.34)
        const z = trackZ + age * (-0.614 + Math.sin(phase * 2.3))
        const size = (0.36 + 2.33 * Math.pow(age, 0.732)) * (0.94 + Math.sin(phase) * 0.155 - idle * 0.25)
        const pulse = 0.734 + 0.263 * Math.cos(born * (11.417 - 3.113 * idle))
        const fade = smooth(0, 0.04, age) * (1 - smooth(0.114, 1, age))
        centers.setXYZW(j, x, y, z, size)
        detail.setXYZW(j++, fade * pulse * (0.551 - 0.39 * idle), age, phase, 0)
      }
      for (const sign of [-1, 1]) {
        for (let i = 0; i < nozzle; i++) {
          const age = fract(elapsed / 1.493 + i / nozzle + sign * 0.061)
          const born = elapsed - age * 1.493
          const phase = 2.387 * i + age * 1.314
          const stop = smooth(6.451, 7.374, born) * (1 - smooth(8.427, 9.168, born))
          const power = 0.129 * (1 - smooth(3.535, 6.29, born)) + 0.391 * stop
          const x = trainOffset(born) + 15.953 - age * (1.275 + 0.526 * Math.cos(phase))
          const y = -0.472 + age * (1.084 + Math.sin(phase) * 0.416)
          const z = trackZ + sign * (1.231 + age * (1.021 + Math.cos(phase * 1.212) * 0.359))
          centers.setXYZW(j, x, y, z, 0.186 + age * (0.93 + 0.393 * stop))
          detail.setXYZW(j++, power * smooth(0, 0.079, age) * (1 - smooth(0.171, 1, age)), age, phase, 1)
        }
        // 站台门两侧有微弱余汽。中间保留干净的登车通道。
        for (let i = 0; i < threshold; i++) {
          const age = fract(elapsed / 1.501 + i / threshold + 0.031 * sign)
          const born = elapsed - age * 1.501
          const phase = 2.483 * i + age * 1.351
          const power = smooth(8.387, 8.975, born) * (1 - smooth(9.481, 10.232, born))
          const x = trainOffset(born) + sign * (0.944 + age * (1.194 + 0.413 * Math.cos(phase)))
          const y = 0.004 + age * (0.371 + Math.sin(phase) * 0.167)
          const z = -1.401 + age * (0.487 + 0.148 * Math.cos(phase * 3.413))
          centers.setXYZW(j, x, y, z, 0.144 + age * 0.543)
          detail.setXYZW(j++, 0.158 * power * smooth(0, 0.081, age) * (1 - smooth(0.09, 1, age)), age, phase, 1)
        }
      }
      for (const seed of grains) {
        const phase = seed.v * tau + time * 0.667
        const age = fract(seed.u + time / seed.life)
        const x = 17.724 - age * 35.448
        const y = seed.y + 0.331 * Math.cos(phase) + 0.127 * Math.sin(phase * 2.774)
        const z = seed.z - 0.441 * Math.sin(phase * 1.315)
        const flash = 0.31 + 0.63 * Math.pow(0.5 + 0.5 * Math.sin(phase * 3.753), 3)
        const fade = smooth(0, 0.11, age) * (1 - smooth(0.881, 1, age))
        const clear = smooth(1.683, 2.118, Math.abs(z - trackZ))
        centers.setXYZW(j, x, y, z, seed.radius)
        detail.setXYZW(j++, fade * flash * clear, seed.v, phase * 2.026, 2)
      }
      centers.needsUpdate = detail.needsUpdate = true
    },
  }
}
