import * as T from 'three'
import { waveAt } from '../../buildings/swell'
import { mix, smooth, TAU } from '../../engine/math'

/** 除海水外，停针湖只承受三成涌浪。常量偏移不参与衰减。 */
export function shoalWater(x: number, z: number, t: number, level: number) {
  return level + 0.012 + (waveAt(x, z, t) - 0.012) * (level > 0.5 ? 0.3 : 1)
}

/** 离水、入水和飞溅水珠共用一张透明网格，不为单颗水珠创建对象。 */
export function shoalSpray(low: boolean, capacity = low ? 592 : 2980) {
  const p = new T.BufferAttribute(new Float32Array(3 * capacity), 3).setUsage(T.DynamicDrawUsage)
  const c = new T.BufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage)
  const f = new T.BufferAttribute(new Uint16Array(6 * capacity), 1).setUsage(T.DynamicDrawUsage)
  const g = new T.BufferGeometry()
  g.setAttribute('position', p)
  g.setAttribute('color', c)
  g.setIndex(f)
  g.boundingSphere = new T.Sphere(new T.Vector3(), 4.3)
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      transparent: true,
      side: T.DoubleSide,
      vertexColors: true,
      depthWrite: false,
      forceSinglePass: true,
    })
  )
  mesh.renderOrder = 5
  mesh.name = '鱼跃 · 水环与落珠'
  mesh.visible = false
  let count = 0,
    indices = 0,
    clock = 0,
    water = 0,
    red = 1,
    green = 1,
    blue = 1

  function begin(time: number, level: number, night: number) {
    count = indices = 0
    clock = time
    water = level
    red = mix(0.89, 0.18, night)
    green = mix(0.996, 0.61, night)
    blue = mix(1, 0.83, night)
  }
  function v(x: number, y: number, z: number, a: number, k = 1) {
    p.setXYZ(count, x, y, z)
    c.setXYZW(count, red * k, green * k, blue * k, a)
    return count++
  }
  function tri(a: number, b: number, d: number) {
    f.array[indices++] = a
    f.array[indices++] = b
    f.array[indices++] = d
  }
  function drop(x: number, y: number, z: number, r: number, h: number, dx: number, dz: number, opacity: number) {
    const id = v(x + dx, y + h, z + dz, opacity)
    v(x - dx, y - h, z - dz, opacity * 0.69, 0.88)
    const levels = low ? 1 : 2
    for (let i = 0; i < levels; i++) {
      const t = low ? 0 : i === 0 ? -0.3 : 0.43
      const u = x + t * dx,
        w = z + t * dz,
        j = y + t * h
      v(u + r, j, w, opacity, 0.54 + 0.31 * t)
      v(u, j, w + r, opacity, 0.73 + 0.19 * t)
      v(u - r, j, w, opacity, 1.08 + 0.21 * t)
      v(u, j, w - r, opacity, 0.68 + 0.23 * t)
    }
    for (let i = 0; i < 4; i++) {
      const a = id + 2 + i,
        b = id + 2 + ((i + 1) % 4)
      if (low) tri(id, a, b)
      else {
        tri(id, a + 4, b + 4)
        tri(a, a + 4, b)
        tri(a + 4, b + 4, b)
      }
      tri(id + 1, b, a)
    }
  }
  function splash(x: number, z: number, age: number, phase: number, landing: boolean, size: number) {
    if (age < 0 || age > 0.932) return
    const fan = landing ? 1 : 0.76
    const power = fan * size
    const span = low ? 13 : 24
    for (let i = 0; i < (low ? 1 : 2); i++) {
      const t = (age - i * 0.12) / 0.81
      if (t < 0 || t >= 1) continue
      const r = (0.057 + 0.61 * t ** 0.68) * power
      const fade = (1 - t) * (0.87 - 0.31 * i) * smooth(0, 0.039, t)
      for (let j = 0; j <= span; j++) {
        const a = (TAU * j) / span
        const surge = Math.sin(5 * a + phase + t * 2.7) * 0.34 + Math.sin(3 * a + phase + t) * 0.36
        const dx = Math.cos(a),
          dz = Math.sin(a)
        const q = r * (1 + 0.063 * surge)
        const u = x + q * dx,
          w = z + q * dz
        const y = shoalWater(u, w, clock, water) + 0.016
        const width = power * (0.043 - 0.024 * t) * (0.95 + surge)
        const id = v(u, y, w, fade * (0.73 + 0.32 * surge))
        v(u + dx * width, y + 0.004, w + dz * width, fade * 0.11)
        if (j) {
          tri(id - 2, id - 1, id)
          tri(id - 1, id + 1, id)
        }
      }
    }
    if (!low && age < 0.214) {
      // 吻部破水先牵起一圈短暂的薄水冠，随后分成大小不一的水滴。
      const q = age / 0.214,
        peak = Math.sin(q * Math.PI)
      const r = (0.038 + 0.123 * q) * power
      for (let j = 0; j <= 16; j++) {
        const a = (TAU * j) / 16
        const u = Math.cos(a),
          v1 = Math.sin(a)
        const h = power * peak * (0.074 + 0.042 * Math.sin(5 * a + phase) + 0.025 * Math.cos(3 * a + phase))
        const b = shoalWater(x + r * u, z + r * v1, clock, water)
        const id = v(x + r * u, b + 0.013, z + r * v1, 0.42 * peak, 0.81)
        v(x + (r + 0.055) * u, b + 0.013 + h, z + (r + 0.055) * v1, 0.69 * peak)
        if (j) {
          tri(id - 2, id - 1, id)
          tri(id - 1, id + 1, id)
        }
      }
    }
    if (age > 0.61) return
    // 每颗水珠都有独立的出射速度，回到当帧的浪面就消失。
    const origin = shoalWater(x, z, clock - age, water)
    for (let i = 0; i < (low ? 5 : 11); i++) {
      const a = phase + i * 2.391
      const t = age - 0.031 * (i % 3)
      if (t < 0) continue
      const vel = (0.791 + 0.41 * Math.sin(i * 3.86 + phase)) * power
      const rise = (1.74 + 0.61 * Math.cos(i * 1.78 + phase)) * fan
      const dx = Math.cos(a) * vel,
        dz = Math.sin(a) * vel
      const u = x + dx * t,
        w = z + dz * t,
        y = origin + 0.009 + rise * t - 4.9 * t * t
      if (y < shoalWater(u, w, clock, water)) continue
      const r = (0.0094 + 0.005 * Math.cos(i * 3.42)) * (1 - 0.76 * t) * size
      const streak = (rise - 9.8 * t) * 0.0085
      drop(u, y, w, r, r + Math.abs(streak), dx * streak, dz * streak, 0.82)
    }
  }
  /** 衔接真实鱼身与不透明海面。随鱼跃起，水下淡影略微散开。 */
  function silhouette(x: number, z: number, yaw: number, alt: number, weight: number, scale: number) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const w = scale * (1 + alt * 1.38)
    const opacity = weight * (0.49 - 1.11 * alt)
    const cx = x + 0.026 + 0.078 * alt,
      cz = z - 0.01
    const id = v(cx, shoalWater(cx, cz, clock, water) + 0.007, cz, opacity)
    shadowColor(id)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      const dx = Math.cos(a) * w * 0.101,
        dz = Math.sin(a) * w * 0.238
      const u = cx + dx * c + dz * s,
        t = cz + dx * s - dz * c
      const next = v(u, shoalWater(u, t, clock, water) + 0.007, t, 0)
      shadowColor(next)
      tri(id, next, id + 1 + ((i + 1) % 12))
    }
  }
  function shadowColor(i: number) {
    c.setXYZ(i, 0.004, 0.067, 0.135)
  }

  /** 浅滩游鱼两侧的薄水纹。与飞沫同批绘制，光泽衰减后收进海面。 */
  function wake(x: number, z: number, yaw: number, age: number, weight: number, scale: number) {
    if (weight < 0.018) return
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 0; j <= 6; j++) {
        const t = j / 6
        const d = (0.085 - 0.346 * t) * scale
        const ripple = Math.sin(6.7 * t + age * 7.61 + side)
        const r = (0.013 + 0.109 * t ** 0.68 + 0.013 * ripple * t) * scale
        const u = x + d * s + side * c * r,
          w = z - d * c + side * s * r
        const h = shoalWater(u, w, clock, water) + 0.015
        const alpha = weight * Math.sin(t * Math.PI) * (0.73 + 0.23 * ripple)
        const width = scale * (0.019 + 0.013 * (1 - t))
        const id = v(u, h, w, alpha)
        v(u + c * width * side, h + 0.001, w + s * width * side, alpha * 0.047)
        if (j) {
          tri(id - 2, id - 1, id)
          tri(id - 1, id + 1, id)
        }
      }
    }
  }
  function finish() {
    mesh.visible = indices > 0
    if (!mesh.visible) return
    for (const a of [p, c, f]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, a === f ? indices : count * a.itemSize)
      a.needsUpdate = true
    }
    g.setDrawRange(0, indices)
  }
  return { mesh, begin, splash, silhouette, wake, finish }
}
