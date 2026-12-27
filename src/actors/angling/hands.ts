import type { Strand } from '../shape'

/** 竿柄斜穿掌心，左手的梨木钮短一些。握住时手腕仍沿着小臂延长线。 */
export const rodHold = { tilt: 0.713, offset: 0.43 }
export const reelHold = { tilt: 0.467, offset: 0.009 }

function curl(s: number, x: number, u: number, n: number, w: number, h: number): Strand {
  const grip = s > 0 ? rodHold : reelHold
  const a = Math.sin(grip.tilt),
    b = Math.cos(grip.tilt)
  return [s * (x - 3.08 - grip.offset), -7.03 - a * u + b * n, -0.74 - b * u - a * n, w, h]
}

export function poleFinger(s: number, i: number, z: number, release = false): Strand[] {
  const u = 2.361 - 1.534 * i,
    r = s > 0 ? 1.478 : 1.206
  const span = [0.89, 1, 0.97, 0.839][i]
  const end = (r + 0.607) * span
  if (release)
    return [
      [0.04, -6.89, z, 0.96, 0.93],
      curl(s, r + 0.941, u + 0.128, -0.74 - 0.209 * i, 0.91, 0.809),
      curl(s, 1.861, u + 0.042, -2.337, 0.81, 0.753),
      curl(s, 1.521, u - 0.013, -3.419, 0.687, 0.669),
      curl(s, 1.16, u - 0.042, -4.267, 0.487, 0.453),
      curl(s, 0.917, u - 0.085, -4.871, 0.078, 0.061),
    ]
  return [
    [0.04, -6.89, z, 0.96, 0.93],
    curl(s, r + (s > 0 ? 1.013 : 0.847), u + 0.128, -0.63 - 0.23 * i, 0.91, 0.809),
    curl(s, 0.96, u + 0.042, -r - (s > 0 ? 0.864 : 0.773), 0.81, 0.753),
    curl(s, -0.84 * span, u - 0.013, -r - (s > 0 ? 0.682 : 0.636), 0.687, 0.669),
    curl(s, -end, u - 0.042, -1.47 + 0.628 * span, 0.487, 0.453),
    curl(s, -end - 0.102, u - 0.085, -1.117 + 0.952 * span, 0.078, 0.061),
  ]
}

export function poleThumb(s: number, release = false): Strand[] {
  const r = s > 0 ? 1.478 : 1.206
  if (release)
    return [
      [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
      curl(s, r + 1.073, -1.82, 4.14, 1.127, 1.376),
      curl(s, 1.816, -0.36, 3.643, 1.172, 1.213),
      curl(s, 1.513, 1.186, 3.831, 1.121, 1.021),
      curl(s, 1.219, 2.639, 4.381, 0.871, 0.827),
      curl(s, 0.826, 3.271, 4.874, 0.109, 0.106),
    ]
  return [
    [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
    curl(s, r + 1.073, -1.82, 4.14, 1.127, 1.376),
    curl(s, r - 0.218, -0.381, r + 1.571, 1.172, 1.213),
    curl(s, -0.037, 1.064, r + 1.087, 1.121, 1.021),
    curl(s, -0.915, 2.841, r + 0.786, 0.871, 0.827),
    curl(s, -1.319, 3.561, r + 0.23, 0.109, 0.106),
  ]
}
