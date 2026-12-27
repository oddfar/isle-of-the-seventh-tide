import { Vector3 } from 'three'
import type { Strand } from '../shape'

/** 以检票钳自身为基准，掌根和五个指节都跟着两条木柄转动。 */
export const toolGrip = new Vector3(11.04, 0.18, 0.345)
export const toolFingers = new Vector3(-0.137, -0.61, -0.79).normalize()
export const toolPalm = new Vector3(0.083, -0.79, 0.61)
const z = new Vector3().crossVectors(toolPalm, toolFingers).normalize()
const y = toolFingers.clone().negate()
const x = new Vector3().crossVectors(y, z).normalize()
const sample = new Vector3()

function local(a: number, b: number, c: number, r: number, d: number): Strand {
  sample.set(a, b, c).sub(toolGrip)
  return [sample.dot(x) - 3.08, sample.dot(y) - 7.03, sample.dot(z) - 0.74, r, d]
}

export function clipFinger(i: number, rootZ: number, pressed: boolean): Strand[] {
  const grip = 9.16 + i * 1.52
  const side = 0.742 + (grip - 3.76) * (pressed ? -0.005 : 0.077)
  const curl = [0.029, 0.132, 0.093, -0.31][i]
  return [
    [0.04, -6.89, rootZ, 0.96, 0.93],
    local(grip + 0.091, 1.21, -side - 1.42, 0.89, 0.81),
    local(grip, -0.63, -side - 1.533, 0.77, 0.71),
    local(grip - 0.034, -1.639, -side - 0.81, 0.67, 0.67),
    local(grip - 0.083, -1.71, -side + 0.091 + curl, 0.51, 0.48),
    local(grip - 0.107, -1.44, -side + 0.61 + curl, 0.08, 0.08),
  ]
}

export function clipThumb(pressed: boolean, apart = false): Strand[] {
  if (apart)
    return [
      [-0.03, -1.13, -1.56, 0.54, 0.67],
      local(9.78, 4.79, 3.37, 1.16, 1.29),
      local(8.67, 3.21, 3.43, 1.23, 1.19),
      local(8.27, 1.35, 3.89, 1.05, 1.05),
      local(8.36, -0.37, 4.17, 0.891, 0.863),
      local(9.21, -0.97, 4.58, 0.114, 0.137),
    ]
  const edge = pressed ? 0.718 : 1.123
  return [
    [-0.03, -1.13, -1.56, 0.54, 0.67],
    local(9.78, 4.79, edge + 1.86, 1.16, 1.29),
    local(8.67, 3.21, edge + 1.71, 1.23, 1.19),
    local(8.33, 1.35, edge + 1.71, 1.05, 1.05),
    local(8.51, -0.39, edge + 1.733, 0.891, 0.863),
    local(9.27, -1.46, edge + 1.074, 0.114, 0.137),
  ]
}

/** 手掌搭在膝上时，四指朝膝盖外弧松弛，拇指顺着中间的褶线落下。 */
export function lapFinger(i: number, z: number, s: number, length: number): Strand[] {
  const flex = (s > 0 ? [2.81, 3.48, 3.71, 3.69] : [3.17, 3.66, 3.83, 3.48])[i]
  return [
    [0.04, -6.89, z, 0.96, 0.93],
    [-0.11 * s, -8.91, z + 0.073 * (i - 1), 0.84, 0.786],
    [-s * (0.22 + 0.21 * flex), -8.14 - length * 0.46, z + 0.11 * (i - 1), 0.77, 0.71],
    [-s * (flex - 0.57), -7.31 - length * 0.886, z + 0.124 * (i - 1.6), 0.658, 0.61],
    [-s * flex, -7.28 - length, z + 0.147 * (i - 1.7), 0.472, 0.418],
    [-s * (flex + 0.39), -7.57 - length, z + 0.151 * (i - 1.7), 0.067, 0.056],
  ]
}

export function lapThumb(s: number): Strand[] {
  const flex = s > 0 ? 0.824 : 1.074
  return [
    [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
    [-0.47 * s, -2.36, -2.31, 1.12, 1.43],
    [-0.89 * s, -4.19, -3.39, 1.22, 1.21],
    [-flex * s, -5.69, -4.31, 1.04, 1.09],
    [-(flex + 0.03) * s, -7.23, -4.75, 0.88, 0.84],
    [-flex * s, -8.07, -4.96, 0.07, 0.07],
  ]
}

/** 窗栓直径 3.4 厘米，横穿掌心。四指从外侧绕下缘收拢，拇指从另一侧相向扣住。 */
export function latchFinger(i: number, z: number, hook: boolean): Strand[] {
  const flex = [0.86, 1, 0.97, 0.68][i]
  const u = [0.94, 1, 0.97, 0.76][i]
  const base: Strand = [0.04, -6.89, z, 0.96, 0.93]
  if (!hook)
    return [
      base,
      [-0.031, -8.74, z - 0.017, 0.87, 0.79],
      [-0.013, -9.67 - 1.11 * u, z + 0.019, 0.81, 0.76],
      [-0.09, -10.71 - 2.06 * u, z + 0.071, 0.67, 0.61],
      [-0.16, -11.16 - 2.48 * u, z + 0.085, 0.46, 0.39],
      [-0.21, -11.24 - 2.81 * u, z + 0.087, 0.037, 0.036],
    ]
  return [
    base,
    [-0.47, -8.66, z - 0.017, 0.897, 0.798],
    [-2.021, -9.514, z + 0.011, 0.798, 0.736],
    [-4.151, -9.176, z + 0.067, 0.69, 0.66],
    [-5.37, -8.948 + 1.381 * flex, z + 0.086, 0.488, 0.476],
    [-5.45, -8.767 + 1.79 * flex, z + 0.091, 0.046, 0.039],
  ]
}

export function latchThumb(hook: boolean): Strand[] {
  return [
    [-0.03, -1.17, -1.56, 0.54, 0.67],
    [-0.51, -2.36, -2.37, 1.12, 1.43],
    [-1.27, -3.66, -3.41, 1.18, 1.2],
    [hook ? -2.84 : -2.36, hook ? -4.12 : -3.67, -4.01, 1.04, 1.08],
    [hook ? -4.33 : -3.31, hook ? -4.61 : -3.79, -3.96, 0.89, 0.82],
    [hook ? -5.13 : -3.99, hook ? -5.48 : -3.92, -3.44, 0.084, 0.071],
  ]
}
