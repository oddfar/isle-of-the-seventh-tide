import type { Strand, XYZ } from './shape'

export type PortraitHand = 'victory' | 'heart' | 'breeze' | 'rain'
export const heartSpan = 9.31
const cross = 0.25,
  depth = Math.sqrt(1 - cross * cross)
const slope = 0.46,
  rise = Math.sqrt(1 - slope * slope)

/** 两手共用一套心形轮廓。食指的相切点和拇指的相切点都落在手腕中线。 */
export function heartAxes(s: number): { palm: XYZ; fingers: XYZ } {
  return { palm: [-cross * s, 0, -depth], fingers: [-s * slope * depth, rise, slope * cross] }
}

/** 在相机正面画出两根手指的关节，再转回腕骨局部。其余手指向手心收拢。 */
function heart(s: number, x: number, y: number, z: number, r: number, d = r): Strand {
  const offset = x - heartSpan
  return [
    s * (cross * offset + depth * z),
    slope * depth * offset - rise * y - slope * cross * z,
    rise * depth * offset + slope * y - rise * cross * z,
    r,
    d,
  ]
}

export function posingFinger(mode: PortraitHand, s: number, i: number, z: number, len: number): Strand[] {
  const base: Strand = [0.04, -6.89, z, 0.96, 0.93]
  if (mode === 'victory') {
    if (i < 2) {
      const spread = i === 0 ? -2.41 : 2.48
      return [
        base,
        [-0.09 * s, -8.56, z + spread * 0.19, 0.89, 0.82],
        [-0.07 * s, -8.21 - len * 0.38, z + spread * 0.47, 0.769, 0.68],
        [-0.21 * s, -7.76 - len * 0.81, z + spread * 0.82, 0.64, 0.59],
        [-0.36 * s, -7.51 - len, z + spread, 0.46, 0.39],
        [-0.47 * s, -7.91 - len, z + spread * 1.03, 0.024, 0.021],
      ]
    }
    return [
      base,
      [-0.87 * s, -8.86, z - 0.01, 0.88, 0.81],
      [-2.64 * s, -9.41, z - 0.13, 0.84, 0.74],
      [-4.07 * s, -8.59, z - 0.26, 0.69, 0.66],
      [-4.34 * s, -7.39 + (len - 5.3), z - 0.31, 0.51, 0.49],
      [-4.21 * s, -6.94 + (len - 5.3), z - 0.39, 0.09, 0.07],
    ]
  }
  if (mode === 'heart') {
    if (i === 0)
      return [
        heart(s, 4.96, 3.98, 1.27, 1.11, 1.14),
        heart(s, 4.35, 6.66, 1.14, 0.91, 0.85),
        heart(s, 3.17, 8.06, 0.53, 0.79, 0.74),
        heart(s, 1.69, 8.11, 0.51, 0.72, 0.67),
        heart(s, 0.592, 7.32, 0.314, 0.56, 0.54),
        heart(s, 0.004, 6.65, 0.21, 0.002, 0.001),
      ]
    const d = i - 1,
      x = 5.84 + d * 1.51
    return [
      base,
      heart(s, x, 6.91 + d * 0.23, 0.24 - d * 0.37, 0.85, 0.82),
      heart(s, x - 0.04, 7.74 - d * 0.136, -1.24 - d * 0.51, 0.79, 0.74),
      heart(s, x - 0.13, 6.68 - d * 0.16, -2.81 - d * 0.51, 0.72, 0.68),
      heart(s, x - 0.06, 4.94 + d * 0.25, -2.94 - d * 0.52, 0.49, 0.42),
      heart(s, x + 0.09, 4.51 + d * 0.27, -2.76 - d * 0.56, 0.031, 0.03),
    ]
  }
  // 接雨时指尖微拢，拢发时指腹沿发束梳向耳后，两种姿态的指节弯曲顺序不同。
  const cup = mode === 'rain'
  const spread = (i - 1.42) * (cup ? 0.58 : 0.76)
  const bend = cup ? 1.91 + 0.12 * i : 0.92 + 0.21 * i
  return [
    base,
    [0.01, -8.71, z + spread * 0.22, 0.83, 0.8],
    [-s * bend * 0.17, -8.28 - len * 0.46, z + spread * 0.44, 0.76, 0.71],
    [-s * bend * 0.49, -7.36 - len * 0.91, z + spread * 0.82, 0.65, 0.59],
    [-s * bend * 0.92, -7.31 - len, z + spread, 0.48, 0.43],
    [-s * bend, -7.69 - len, z + spread, 0.066, 0.049],
  ]
}

export function posingThumb(mode: PortraitHand, s: number): Strand[] {
  const base: Strand = [-0.03 * s, -1.13, -1.56, 0.54, 0.67]
  if (mode === 'victory')
    return [
      base,
      [-0.98 * s, -2.14, -2.41, 1.08, 1.4],
      [-2.57 * s, -3.39, -2.33, 1.12, 1.26],
      [-3.79 * s, -4.68, -1.74, 1.01, 1.03],
      [-4.49 * s, -5.24, 0.19, 0.91, 0.86],
      [-4.71 * s, -5.37, 1.33, 0.08, 0.07],
    ]
  if (mode === 'heart')
    return [
      base,
      heart(s, 6.31, 1.32, 0.41, 1.08, 1.26),
      heart(s, 4.54, 2.02, 0.42, 1.03, 1.13),
      heart(s, 2.82, 0.81, 0.23, 0.99, 0.97),
      heart(s, 0.903, -0.872, 0.06, 0.86, 0.79),
      heart(s, 0.004, -1.46, 0, 0.003, 0.003),
    ]
  const lift = mode === 'rain' ? 1.72 : 0.96
  return [
    base,
    [-0.57 * s, -2.21, -2.41, 1.13, 1.31],
    [-1.12 * s, -3.8, -3.62, 1.08, 1.28],
    [-s * lift, -5.67, -4.87, 1.02, 1.03],
    [-s * lift * 1.44, -7.11, -5.44, 0.89, 0.87],
    [-s * lift * 1.61, -7.91, -5.6, 0.083, 0.061],
  ]
}
