import * as T from 'three'
import { Sculpt, cubic } from '../../actors/shape'
import { clamp, smooth, TAU } from '../../engine/math'
import { pose } from '../fauna/shared'
import type { RideWorld } from './world'

const ivory = 0xfffae7,
  light = 0xe6ecf1,
  ash = 0xb4c5d5,
  flight = 0x30404f,
  ink = 0x1f2431,
  beak = 0xe7a329

function gull(low: boolean) {
  const b = new Sculpt()
  // 躯干纵剖面。双翅与身体共用一个实例，单独记录每个翼尖的骨段权重。
  const body = [
    [-23.14, 4.91, 0.013, 0.013],
    [-21.74, 5.48, 2.77, 3.57],
    [-19.36, 5.47, 4.36, 4.84],
    [-16.41, 5.12, 4.78, 5.07],
    [-13.43, 3.13, 4.49, 5.43],
    [-10.39, 1.34, 5.53, 5.86],
    [-5.99, 0.23, 6.47, 6.58],
    [-2.08, 0.14, 6.73, 6.54],
    [2.93, 0.31, 5.89, 6.31],
    [7.89, 0.83, 4.61, 4.83],
    [12.68, 1.21, 3.74, 3.37],
    [15.4, 1.91, 2.46, 1.68],
    [16.21, 2.11, 0.073, 0.065],
  ]
  b.grid(
    low ? 10 : 16,
    low ? 15 : 24,
    (u, t) => {
      const a = TAU * u,
        h = Math.cos(a),
        z = cubic(body, t, 0)
      const x = Math.sin(a) * cubic(body, t, 2),
        y = cubic(body, t, 1) + h * cubic(body, t, 3)
      const tint = h > 0.19 && z > -8 ? ash : ivory
      b.v(x, y, z, tint, 0.86 + t * 0.11 + h * 0.086)
    },
    true,
    true
  )
  b.stroke(
    beak,
    [
      [0, 5.01, -20.71, 2.51, 1.01],
      [0, 4.86, -23.79, 1.63, 0.93],
      [0, 4.67, -27.92, 0.91, 0.68],
      [0, 3.91, -29.07, 0.08, 0.23],
    ],
    [1, 0, 0],
    low ? 5 : 8,
    2
  )
  b.stroke(
    0xd76b22,
    [
      [0, 4.39, -21.89, 1.86, 0.57],
      [0, 4.21, -25.23, 1.17, 0.43],
      [0, 4.01, -28.76, 0.11, 0.14],
    ],
    [1, 0, 0],
    6,
    1
  )
  for (const s of [-1, 1]) {
    b.oval(ink, 4.16 * s, 6.32, -19.83, 0.64, 0.91, 0.91, low ? 6 : 9, low ? 4 : 6)
    if (!low) b.oval(ivory, 4.722 * s, 6.68, -20.02, 0.16, 0.253, 0.22, 6, 3)
    for (let i = 0; i < 3; i++) {
      const n = (i + 0.5) * s
      b.stroke(
        light,
        [
          [n * 0.66, 1.54, 10.31, 1.42, 0.51],
          [n * 2.67, 1.91, 23.98 - i * 0.73, 1.49, 0.33],
          [n * 3.1, 1.31, 27.34 - i * 0.47, 0.11, 0.097],
        ],
        [1, 0, 0],
        5,
        1
      )
    }
    if (!low) {
      b.line(
        beak,
        0.39,
        [
          [2.71 * s, -2.62, 8.56],
          [2.53 * s, -1.27, 12.41],
          [3.16 * s, -0.17, 16.91],
        ],
        4
      )
      b.oval(beak, 3.16 * s, -0.23, 16.39, 0.76, 0.41, 1.48, 7, 3)
    }
  }
  const first = b.count
  const wing = [
    [3.3, -7.12, 8.91, 2.43],
    [10.61, -7.24, 10.71, 3.32],
    [19.17, -7.64, 11.91, 3.77],
    [28.21, -9.41, 9.12, 4.24],
    [34.43, -10.07, 6.43, 3.91],
    [40.6, -7.97, 7.11, 2.71],
    [48.16, -3.32, 10.54, 1.53],
    [57.21, 2.97, 13.89, 0.41],
    [63.84, 8.76, 16.49, -1.16],
    [70.51, 15.77, 17.41, -2.41],
    [73.47, 18.64, 18.71, -2.7],
  ]
  for (const s of [-1, 1]) {
    const steps = low ? 14 : 28
    b.grid(
      steps,
      low ? 4 : 7,
      (u, t) => {
        const x = cubic(wing, u, 0)
        const z = cubic(wing, u, 1) * (1 - t) + cubic(wing, u, 2) * t + 0.87 * Math.sin(61 * u) * t ** 4
        const y = cubic(wing, u, 3) + 1.62 * Math.sin(Math.PI * t) - 0.7 * t * t
        const color = u > 0.726 + 0.11 * t ? flight : t > 0.64 ? ivory : t < 0.28 ? light : ash
        b.v(x * s, y, z, color, 0.82 + 0.21 * Math.sin(t * Math.PI) + 0.14 * t)
      },
      false,
      s > 0
    )
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const x = 45.61 + 3.46 * i,
        d = 3.63 + 2.01 * i
      b.stroke(
        i < 2 ? light : flight,
        [
          [x * s, 2.24 - 0.49 * i, d, 0.81, 0.47],
          [(x + 4.18) * s, 0.82 - 0.48 * i, d + 5.73, 2.19, 0.33],
          [(x + 7.61) * s, -0.53 - 0.47 * i, d + 8.67, 0.16, 0.13],
        ],
        [1, 0, 0],
        low ? 4 : 5,
        1
      )
    }
  }
  const geo = b.geometry()
  const weights = new Float32Array(b.count * 2)
  for (let i = first; i < b.count; i++) {
    const x = b.xyz[i * 3],
      d = Math.abs(x)
    weights[i * 2] = (d - 3.23) * Math.sign(x)
    weights[i * 2 + 1] = Math.max(0, d - 35.64) * Math.sign(x)
  }
  geo.setAttribute('wings', new T.BufferAttribute(weights, 2))
  return geo
}

/** 白鸟掠过山坳后短暂伴车，到海岬外侧俯冲。航迹可按绝对里程重建。 */
export function buildGulls(w: RideWorld) {
  const geo = gull(w.low)
  const n = w.low ? 12 : 20
  const rhythm = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('rhythm', rhythm)
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.homeNight = w.night
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 wings; attribute vec3 rhythm;')
      .replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        float arm=sign(wings.x)*rhythm.x;
        float hand=arm+sign(wings.x)*rhythm.y;
        float joint=mix(arm,hand,smoothstep(.04,6.,abs(wings.y)));
        float sn=sin(joint),cs=cos(joint);
        objectNormal.xy=mat2(cs,sn,-sn,cs)*objectNormal.xy;
      `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float proximal=wings.x-wings.y;
        transformed.x+=proximal*(cos(arm)-1.)+wings.y*(cos(hand)-1.);
        transformed.y+=proximal*sin(arm)+wings.y*sin(hand);
        transformed.z+=abs(wings.y)*rhythm.z;
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float homeNight;')
      .replace(
        '#include <opaque_fragment>',
        `
        outgoingLight+=diffuseColor.rgb*vec3(.132,.156,.186)*(.43+.61*homeNight);
        #include <opaque_fragment>
      `
      )
  }
  material.customProgramCacheKey = () => 'ride-gulls-1'
  w.air.apply(material)
  const birds = new T.InstancedMesh(geo, material, n)
  birds.name = '归途 · 同行的白鸟'
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  birds.frustumCulled = false
  birds.visible = false
  w.root.add(birds)
  const mx = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Vector3()
  function place(phase: number, t: number, size: number, steer: number) {
    const k = birds.count++
    if (k >= n) {
      birds.count = n
      return
    }
    const beat = TAU * t * (2.76 + 0.15 * Math.sin(phase)) + phase
    const flap = smooth(-0.62, 0.49, Math.cos(0.94 * t + phase)) * 0.87 + 0.083
    const arm = 0.097 + 0.668 * flap * Math.sin(beat)
    const wrist = -0.137 - 0.219 * flap * (0.57 + 0.49 * Math.cos(beat - 0.12)) + 0.23 * flap * Math.sin(beat - 1.27)
    rhythm.setXYZ(k, arm, wrist, 0.184 * flap * (0.6 + 0.4 * Math.sin(beat - 0.513)))
    const yaw = Math.atan2(q.x - p.x, p.z - q.z)
    const pitch = clamp(Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)), -0.71, 0.71)
    const roll = steer + 0.123 * Math.sin(t * 1.73 + phase)
    p.y -= 0.064 * flap * Math.sin(beat)
    pose(mx, p, yaw, pitch, roll, size)
    birds.setMatrixAt(k, mx)
  }
  function escort(i: number, d: number, t: number, out: T.Vector3) {
    const u = (d - 646) / 20
    const phase = i * 2.14
    if (i === 0) {
      const come = smooth(628, 706, d),
        outward = smooth(768, 839, d),
        swoop = smooth(796, 906, d)
      out.set(
        -14.6 + 19.2 * come + 1.36 * Math.sin(u * 0.87) + 2.36 * outward - 18 * swoop,
        7.81 - 6.19 * come + 0.614 * Math.sin(t * 1.14) + 1.4 * outward - 9.83 * swoop + 4.71 * smooth(874, 938, d),
        15.71 - 12.31 * come + 0.73 * Math.sin(u * 0.93) + 14 * outward + 35 * swoop
      )
      return
    }
    const come = smooth(625, 711, d)
    const dip = smooth(778 + i * 7, 869 + i * 5, d)
    out.set(
      -19.1 + 23.4 * come + 2.73 * Math.sin(u * 0.87 + phase) + (i % 3) * 1.78 - 24 * dip,
      7.3 - 5.73 * come + 0.87 * Math.sin(t * 1.09 + phase) + 0.47 * i - 9.83 * dip + 4.71 * smooth(874, 938, d),
      12.21 + i * 3.61 + 3.21 * Math.sin(u * 0.71 + phase) + 58 * dip
    )
  }
  w.animations.push(({ time: t, distance: d, speed }) => {
    birds.count = 0
    if (d > 606 && d < 952) {
      for (let i = 0; i < (w.low ? 3 : 5); i++) {
        const s = smooth(606, 653, d) * smooth(952, 887, d)
        if (s < 0.037) continue
        escort(i, d, t, p)
        escort(i, d + 0.61, t + 0.031, q)
        q.x += 0.61
        place(0.48 + 2.14 * i, t, (0.91 + 0.096 * Math.cos(i)) * s, 0.17 * Math.cos(0.047 * d + i * 2.4))
      }
    }
    if (d > 142 && d < 1006) {
      const open = d > 542
      const center = open ? 752 : 268
      const visible = 1 - smooth(open ? 137 : 61, open ? 207 : 123, Math.abs(d - center))
      if (visible > 0.01)
        for (let i = 0; i < (w.low ? 5 : 9); i++) {
          const phase = 2.21 * i + 0.72
          const x = (center - d) * 0.61 + (i - 4.1) * 4.37 + 3.83 * Math.sin(0.53 * t + phase)
          const y =
            (open ? 5.36 : 14.21 + 4.41 * (1 - smooth(213, 264, d))) +
            1.426 * Math.sin(0.49 * t + phase) +
            0.61 * (i % 4)
          const z = 34.81 + (open ? 16.82 : 0) + 10.41 * Math.cos(0.31 * t + phase) + Math.abs(i - 4) * 3.11
          p.set(x, y, z)
          q.set(
            x + Math.max(7, speed * 0.39) + 2.03 * Math.cos(0.53 * t + phase),
            y + 0.7 * Math.cos(0.49 * t + phase),
            z - 3.23 * Math.sin(0.31 * t + phase)
          )
          place(phase, t, (1.02 + 0.138 * Math.sin(phase)) * visible, 0.371 * Math.sin(0.31 * t + phase))
        }
    }
    birds.visible = birds.count > 0
    if (birds.visible) rhythm.needsUpdate = birds.instanceMatrix.needsUpdate = true
  })
}
