import * as T from 'three'
import { tau } from '../workshop'
import { vertexShader, fragmentShader } from '../rail/atmosphere'
import { smooth, trackZ } from '../rail/shared'

const unit = (x: number) => x - Math.floor(x)
const seed = (i: number) => unit(Math.sin(i * 37.19 + 0.3387) * 27451.272)

/** 以加减速曲线的积分求蒸汽离开烟囱时的真实位置。回放、暂停与镜头跳转都不依赖上帧。 */
function run(distance: number) {
  const d = distance < 100 ? distance : 1080 - distance
  if (d >= 100) return (distance + 100) / 20
  let lo = 0,
    hi = 1
  for (let i = 0; i < 17; i++) {
    const t = (lo + hi) * 0.5
    if (200 * t * t * t * (1 - 0.5 * t) > d) hi = t
    else lo = t
  }
  return distance < 100 ? 5 * (lo + hi) : 64 - 5 * (lo + hi)
}

function position(elapsed: number) {
  if (elapsed <= 0) return 0
  if (elapsed >= 64) return 1080
  if (elapsed >= 10 && elapsed <= 54) return 20 * elapsed - 100
  const p = (elapsed < 10 ? elapsed : 64 - elapsed) * 0.1
  const d = 200 * p * p * p * (1 - 0.5 * p)
  return elapsed < 10 ? d : 1080 - d
}

export function plume(low: boolean) {
  const g = new T.InstancedBufferGeometry()
  const chimney = low ? 51 : 83,
    jet = low ? 17 : 31,
    threshold = low ? 12 : 19,
    pollen = low ? 68 : 155
  const count = chimney + 2 * (jet + threshold) + pollen
  const centers = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const detail = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setAttribute('centerSize', centers)
  g.setAttribute('detail', detail)
  const light = { value: 1 }
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader:
      'uniform float steamLight;\n' +
      fragmentShader.replace('vec4(tint, opacity)', 'vec4(tint*mix(vec3(.47,.59,.78),vec3(1.),steamLight), opacity)'),
    uniforms: { steamLight: light },
    transparent: true,
    depthWrite: false,
  })
  const root = new T.Mesh(g, material)
  root.frustumCulled = false
  root.name = '归乡号·出发蒸汽与麦芒'
  root.renderOrder = 2
  const motes = Array.from({ length: pollen }, (_, i) => ({
    a: seed(i - 15),
    phase: tau * seed(i + 4),
    z: seed(i + 441) * 22.5 - 0.711,
    h: seed(i + 231) * 3.94 + 0.299,
    r: seed(i + 864) * 0.032 + 0.014,
    life: 19.2 + 29.7 * seed(i - 562),
  }))
  let signal = -100,
    held = false
  return {
    root,
    update(time: number, night: number, distance: number, speed: number, door: number, whistle: boolean) {
      if (whistle && !held) signal = time
      if (time < signal) signal = -100
      held = whistle
      const moving = smooth(0.04, 19.1, speed)
      const journey = run(distance)
      const past = (age: number) => distance - position(journey - age)
      let k = 0
      light.value = 1 - night * 0.957
      for (let i = 0; i < chimney; i++) {
        const age = unit(time / 3.417 + i / chimney)
        const phase = i * 2.35 + age * 1.713
        const x = 16.747 - past(3.417 * age) - age * (3.681 + 0.778 * Math.cos(phase))
        const t = time - signal - age * 3.417
        const puff = smooth(0, 0.15, t) * (1 - smooth(0.25, 0.68, t))
        const y = 2.91 + age * (4.41 + 0.834 * Math.sin(phase) + 0.63 * moving + 1.07 * puff)
        const z = trackZ + age * (-0.821 + 1.062 * Math.sin(phase * 1.671))
        const size = (0.285 + Math.pow(age, 0.72) * 2.445) * (0.928 + 0.157 * Math.sin(phase) + 0.193 * moving)
        const pulse = 0.846 + 0.153 * Math.cos((time - age * 3.417) * 7.482 - past(3.417 * age) * 1.463)
        const fade = smooth(0, 0.026, age) * (1 - smooth(0.127, 1, age))
        centers.setXYZW(k, x, y, z, size)
        detail.setXYZW(k++, fade * pulse * (0.136 + 0.382 * moving + 0.534 * puff), age, phase, 0)
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < jet; i++) {
          const age = unit(time / 1.398 + i / jet + s * 0.164)
          const phase = 2.38 * i + age * 1.401
          const t = time - signal - age * 1.398
          const blow = smooth(0, 0.041, t) * (1 - smooth(0.41, 0.672, t))
          const power =
            0.093 +
            0.23 * smooth(0.611, 0.934, Math.cos((time - 1.398 * age) * 1.669 + s * 0.681)) +
            0.042 * moving +
            0.723 * blow
          const x = 15.953 - past(1.398 * age) - age * (1.298 + 0.414 * Math.cos(phase))
          const y = -0.472 + age * (1.446 - 0.5 * moving + 0.294 * Math.sin(phase) + 1.159 * blow)
          const z = trackZ + s * (1.231 + age * (0.868 + 0.369 * Math.cos(phase * 1.221) + 1.537 * blow))
          centers.setXYZW(k, x, y, z, 0.192 + (0.922 + 0.611 * blow) * age)
          detail.setXYZW(k++, power * smooth(0, 0.068, age) * (1 - smooth(0.168, 1, age)), age, phase, 1)
        }
      }
      if (distance < 3.41)
        for (const s of [-1, 1]) {
          for (let i = 0; i < threshold; i++) {
            const age = unit(time / 1.503 + i / threshold + 0.113 * s)
            const phase = 2.131 * i + 1.395 * age
            const puff =
              (0.032 + 0.061 * (1 - door) + 0.05 * smooth(0.688, 0.947, Math.sin(time * 0.728))) *
              (1 - smooth(0.014, 3.376, distance))
            const x = s * (0.956 + age * (1.274 + 0.41 * Math.cos(phase))) - past(1.503 * age)
            const y = 0.004 + age * (0.446 + 0.172 * Math.sin(phase))
            const z = -1.396 + age * (0.573 + 0.136 * Math.sin(phase * 2.254))
            centers.setXYZW(k, x, y, z, 0.117 + 0.489 * age)
            detail.setXYZW(k++, puff * smooth(0, 0.133, age) * (1 - smooth(0.106, 1, age)), age, phase, 1)
          }
        }
      if (distance < 51)
        for (const m of motes) {
          const age = unit(time / m.life + m.a)
          const phase = m.phase + time * 0.714
          const x = 19.93 - 40 * age - distance
          const y = m.h + 0.246 * Math.sin(phase * 1.164) + 0.224 * Math.cos(phase * 1.736)
          const z = m.z - 0.356 * Math.sin(phase * 1.436)
          const flash = 0.243 + 0.676 * (0.5 + 0.5 * Math.sin(phase * 3.864)) ** 3
          const fade = smooth(0, 0.126, age) * (1 - smooth(0.855, 1, age)) * (1 - smooth(31, 51, distance))
          centers.setXYZW(k, x, y, z, m.r)
          detail.setXYZW(k++, flash * fade, m.a, phase * 1.654, 2)
        }
      g.instanceCount = k
      centers.needsUpdate = detail.needsUpdate = true
    },
  }
}
