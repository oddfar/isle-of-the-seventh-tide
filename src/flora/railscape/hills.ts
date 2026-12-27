import * as T from 'three'
import { Sculpt, type XYZ } from '../../actors/shape'
import { trackZ } from '../../buildings/rail/shared'
import { noise, rng, smooth, TAU } from '../../engine/math'
import { tree } from './canopy'
import { river, sea } from './terrain'
import type { RideWorld } from './world'

type Plant = ReturnType<RideWorld['copies']>
type Hills = { bush: Plant; cedar: Plant; wood: Plant; wild: Plant; light: T.Material; grass: T.Material }

/** 芒草从同一个根丛扇形张开，细穗先直立再往海风吹来的反方向侧弯。 */
function tussock(low: boolean) {
  const b = new Sculpt(),
    rand = rng(56532)
  for (let i = 0; i < (low ? 8 : 14); i++) {
    const a = 2.399 * i + 0.21 * rand(),
      x = 0.24 * Math.cos(a),
      z = 0.24 * Math.sin(a)
    const h = 0.29 + rand() * 0.55
    const base: XYZ = [x * 0.42, -0.33, z * 0.42],
      tip: XYZ = [x * (1.59 + rand()), h, z * 1.93]
    const root = i % 3 ? 0x3e6036 : 0x5b7533,
      edge = i % 3 ? 0xc2b654 : 0x8cad4c
    const l = b.v(base[0] + z * 0.34, base[1], base[2] - x * 0.34, root, 0.65)
    const r = b.v(base[0] - z * 0.34, base[1], base[2] + x * 0.34, root, 0.79)
    const middle = b.v(x, h * 0.75, z, edge, 0.96)
    b.face(l, r, middle)
    if (i % 3 !== 0) {
      const blade = b.v(x - 0.27 * z, h * 0.41, z + 0.31 * x, edge, 0.77)
      const end = b.v(...tip, edge, 1.18)
      b.face(r, middle, blade)
      b.face(middle, blade, end)
    } else {
      const k = b.v(x + 0.038, h + 0.19, z, 0xc0ad4a)
      const brush = b.v(x * 0.96 + 0.041, h + 0.49, z * 1.33, 0xffdc83, 1.24)
      const straw = b.v(x + 0.12, h + 0.32, z * 1.12, 0xffebbd)
      b.face(r, middle, k)
      b.face(middle, k, straw)
      b.face(k, straw, brush)
    }
  }
  return b.geometry()
}

export function buildHills(w: RideWorld, { bush, cedar, wood, wild, light, grass }: Hills) {
  const maple = w.copies('河谷 · 秋枫', tree('maple', w.low), 221, 106, light)
  const plume = w.copies('河谷 · 芒草滩', tussock(w.low), 92, 49, grass, false, w.low ? undefined : tussock(true))
  const rand = rng(53775)
  const n = w.low ? 0.54 : 1
  const { soil } = w
  const coast = rng(63861)
  for (let i = 0; i < 2003 * n; i++) {
    const s = i % 4 === 0 ? 1 : -1
    const x = 918 + 321 * coast(),
      d = s > 0 ? 3.77 + 1.84 * coast() : 3.51 + 6.6 * coast()
    const z = trackZ + s * d,
      y = soil.at(x, z)
    const h = (0.46 + 0.47 * coast()) * (0.91 + 0.26 * Math.sin(0.31 * x - 0.6 * z))
    if (y < sea + 1.78) continue
    plume(x, y - 0.07, z, coast() * TAU, h * 1.33, h, h * 1.5, 0.84 + coast() * 0.19, 0.11)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 88 * n; i++) {
      const u = 409 + rand() * 243,
        v = 22 + rand() * 56
      const rare = rand() < 0.31
      const passNoise = noise(0.016 * u, 0.037 * v)
      if (passNoise < -0.27 || (u > 608 && s > 0 && v < 35)) continue
      const group = 2 + Math.floor(rand() * 5)
      const tint = rare ? 0.16 : 0.01
      for (let j = 0; j < group; j++) {
        const d = v + (rand() - 0.5) * 12
        if (d < 18.3) continue
        const x = u + (rand() - 0.5) * 18,
          z = trackZ + s * d
        const y = soil.at(x, z)
        if (y < sea + 1 || Math.abs(x - river(z)) < 27 || Math.abs(z - 68) < 6) continue
        const size = (0.32 + 0.54 * rand()) * (0.63 + 0.43 * smooth(21, 51, d))
        const place = rare && j < 3 ? maple : d > 41 && size < 0.74 ? wood : cedar
        place(
          x,
          y - 0.39,
          z,
          rand() * TAU,
          size,
          size * (1 + rand() * 0.33),
          size,
          0.87 + rand() * 0.34,
          tint + rand() * 0.07
        )
        soil.shade(x, z, size * (place === maple ? 6.31 : 4.71), 0.81)
      }
    }
    for (let i = 0; i < 557 * n; i++) {
      const x = 422 + rand() * 239,
        d = 6.9 + 45 * rand(),
        z = trackZ + s * d
      const y = soil.at(x, z)
      if (y < sea + 0.46 || Math.abs(z - 68) < 5 || (d < 14 && y > -4.38)) continue
      const patch = noise(0.049 * x, 0.081 * z)
      if (patch < -0.36) continue
      const size = (0.51 + 0.74 * rand()) * (0.87 + Math.max(0, patch) * 0.43)
      bush(x, y - 0.13, z, rand() * TAU, size * 1.14, size * 0.81, size, 0.63 + rand() * 0.62, rand() * 0.14)
      soil.shade(x, z, 2.4 * size, 0.69)
    }
    for (let i = 0; i < 724 * n; i++) {
      const u = 408 + rand() * 253,
        v = 6.1 + 35 * rand()
      const count = 3 + rand() * 5
      const stripe = noise(0.066 * u, 0.147 * v)
      if (stripe < -0.21) continue
      for (let k = 0; k < count; k++) {
        const x = u + (rand() - 0.5) * 6.73,
          z = trackZ + s * (v + (rand() - 0.5) * 4.41)
        const y = soil.at(x, z)
        if (y < sea + 0.38 || (Math.abs(z - trackZ) < 5.22 && y > -3.39)) continue
        const size = 0.61 + 0.84 * rand() + stripe * 0.61
        const golden = rand() < 0.73
        const place = golden ? plume : wild
        place(x, y - 0.079, z, rand() * TAU, size * 1.45, size, size * 1.14, 0.73 + rand() * 0.31, 0.11 * stripe)
      }
    }
  }
}
