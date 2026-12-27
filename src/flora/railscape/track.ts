import { Workshop, type Point } from '../../buildings/workshop'
import { gauge, graphite, railTop, rim, timber, trackZ } from '../../buildings/rail/shared'
import { land, sea, worldEnd, worldStart } from './terrain'
import type { RideWorld } from './world'

const ash = 0x665c62,
  steel = 0x465262,
  paint = 0x994832,
  pale = 0xd59f70
const old = [0xa48068, 0x89756a, 0x987964, 0x887568, 0x957367, 0x937461]
const stone = [0xe7be90, 0xc79978, 0xccab87, 0xdeb38b, 0xc79273]
const bridgeStart = 418,
  span = 24,
  arches = 9,
  n = 22
const slab = -1.73

function roadbed(w: RideWorld) {
  // 站内道床已延至 ±131 米。枕木以第 162 根接上，保持同一轨距和节距。
  function bed(from: number, end: number) {
    const b = new Workshop('窗下 · 正线', 34021)
    const length = end - from,
      x = (from + end) * 0.5
    b.box([x, railTop - 0.428, trackZ], [length, 0.357, 3.651], 0x725d52)
    for (const sign of [-1, 1]) {
      const z = trackZ + sign * gauge * 0.5
      b.box([x, railTop - 0.153, z], [length, 0.05, 0.193], graphite)
      b.box([x, railTop - 0.092, z], [length, 0.105, 0.045], 0x755548)
      b.box([x, railTop - 0.031, z], [length, 0.062, 0.089], 0x786d67)
      b.box([x, railTop - 0.002, z], [length, 0.01, 0.083], 0xf0cd91)
      b.quad(
        [from, -1.677, trackZ + sign * 2.474],
        [end, -1.677, trackZ + sign * 2.474],
        [end, -1.413, trackZ + sign * 1.797],
        [from, -1.413, trackZ + sign * 1.797],
        0x79625b
      )
    }
    b.box([x, -1.712, trackZ], [length, 0.103, 4.923], ash)
    w.batch(b, from, end, 482)
  }
  bed(worldStart, -131)
  bed(131, worldEnd)
  const ties = new Workshop('道床 · 承台与护坡', 1759)
  for (const [x, sign] of [
    [bridgeStart, -1],
    [bridgeStart + n * span, 1],
  ]) {
    ties.box([x + sign * 2.67, -3.66, trackZ], [6.71, 3.86, 5.79], 0x716159)
    for (const s of [-1, 1]) {
      const z = trackZ + s * 2.84
      for (let j = 0; j < 4; j++) {
        ties.box([x + sign * (1.9 + 3.1 * j), -2.37, z], [3.16, 1.42, 0.51], ties.pick(old))
        ties.box([x + sign * (1.9 + 3.1 * j), -1.53, z], [3.11, 0.22, 0.69], ties.pick(stone))
      }
      ties.beam([x - 1.27 * sign, -1.62, z], [x - 8.28 * sign, -4.41, z + 1.79 * s], 0.32, 0.62, 0x92745e)
      ties.quad(
        [x - 1.27 * sign, -1.63, z],
        [x - 8.28 * sign, -4.41, z + 1.79 * s],
        [x - 8.28 * sign, -7.6, z + 1.79 * s],
        [x - 1.27 * sign, -6.8, z],
        0x716055
      )
    }
  }
  w.batch(ties, 396, 965, 456)
  const rail = w.model('枕木', (b) => {
    b.box([0, railTop - 0.223, 0], [0.246, 0.145, 2.573], 0x935c39)
    for (const sign of [-1, 1]) {
      b.box([0, railTop - 0.151, sign * gauge * 0.5], [0.194, 0.05, 0.363], 0x3c3937)
      if (!w.low) b.box([0, railTop - 0.122, sign * (gauge * 0.5 + 0.122)], [0.062, 0.037, 0.064], rim)
    }
  })
  const place = w.copies('窗下 · 枕木与道钉', rail, w.low ? 121 : 188, 87)
  for (let i = -656; i < 2179; i++) {
    if (Math.abs(i) < 162) continue
    place(
      i * 0.719,
      0,
      trackZ,
      0,
      1,
      1,
      1 + 0.034 * Math.sin(i * 3.71),
      0.91 + 0.14 * Math.cos(i * 1.32),
      0.041 * Math.sin(i * 34.7)
    )
  }
}

function abutment(b: Workshop, x: number) {
  const bottom = Math.min(land(x, trackZ) - 2.15, sea - 2.37)
  const y = slab - 1.11
  b.box([x, (y + bottom) * 0.5, trackZ], [2.12, y - bottom, 4.52], 0x8e7567)
  b.box([x, slab - 0.877, trackZ], [3.32, 0.82, 5.38], 0x78615c)
  b.box([x, slab - 0.866, trackZ], [3.36, 0.782, 5.51], 0x7d6158)
  b.box([x, slab - 1.4, trackZ], [2.97, 0.56, 5.51], 0xc69b74, 0.079)
  b.box([x, slab - 1.81, trackZ], [2.31, 0.27, 4.94], 0x875d4a)
  b.box([x, sea - 0.48, trackZ], [3.17, 2.73, 5.87], 0x624f49)
  b.box([x, sea + 0.92, trackZ], [3.35, 0.24, 6.11], 0xaa8067)
  for (const s of [-1, 1]) {
    const z = trackZ + s * 2.29
    b.quad([x - 1.23, bottom, z], [x + 1.23, bottom, z], [x + 0.67, y, z], [x - 0.67, y, z], 0xb29576, 0.48, 0.96)
    b.box([x, slab - 4.1, z], [0.34, 4.19, 0.25], 0xc59874)
    b.box([x, slab - 4.05, z + s * 0.18], [0.22, 0.84, 0.085], 0x675349)
  }
}

/** 山谷段采用券石拱。每块拱砖都顺着内外两条椭圆拱线布置。 */
function arch(b: Workshop, mid: number, low: boolean) {
  const height = slab - 8.8
  const steps = low ? 12 : 19
  function at(i: number, m: number, z: number): Point {
    const a = (i / steps) * Math.PI
    return [mid + (10.97 + m) * Math.cos(a), height + (6.78 + m) * Math.sin(a), z]
  }
  for (const s of [-1, 1]) {
    const z = trackZ + 2.28 * s
    for (let i = 0; i < steps; i++) {
      const lo = at(i, 0, z),
        hi = at(i + 1, 0, z)
      b.quad(lo, hi, [hi[0], slab - 0.31, z], [lo[0], slab - 0.31, z], b.pick(old), 0.66, 0.94)
      const rz = z + s * 0.094
      b.quad(
        at(i, 0.02, rz),
        at(i + 0.983, 0.02, rz),
        at(i + 0.983, 0.75, rz),
        at(i, 0.75, rz),
        b.pick(stone),
        0.92,
        1.14
      )
      if (s > 0) b.quad(lo, hi, at(i + 1, 0, trackZ - 2.28), at(i, 0, trackZ - 2.28), 0x6a5246, 0.51, 0.73)
    }
    b.box([mid, slab - 1.79, z + 0.12 * s], [0.74, 1.56, 0.227], 0xe8c69b, 0.083)
    b.box([mid, slab - 0.68, z + 0.09 * s], [span, 0.19, 0.21], 0xbaa085)
    for (let j = 0; j < 7; j++) {
      const x = mid - 9.9 + 3.3 * j,
        y = slab - 1.33
      if (Math.abs(j - 3) < 2) continue
      b.box([x, y, z + s * 0.08], [0.64, 1.34, 0.14], 0x756050)
      b.box([x, y + 0.72, z + s * 0.11], [0.89, 0.16, 0.29], pale)
    }
  }
}

function truss(b: Workshop, mid: number) {
  const left = mid - span * 0.5,
    right = mid + span * 0.5
  const y = slab - 0.74
  for (const side of [-1, 1]) {
    const z = trackZ + side * 2.37
    b.box([mid, y, z], [span, 0.46, 0.53], paint)
    b.box([mid, y - 2.71, z], [span, 0.34, 0.43], paint)
    b.box([mid, y - 2.87, z], [span, 0.13, 0.51], 0x633f3c)
    for (let i = 0; i < 6; i++) {
      const x = left + i * 4
      b.beam([x, y, z], [x + 2, y - 2.71, z], 0.211, 0.25, 0xaf5838)
      b.beam([x + 2, y - 2.71, z], [x + 4, y, z], 0.211, 0.25, 0xaf5838)
      b.box([x, y - 1.33, z], [0.17, 2.72, 0.31], paint)
      b.box([x + 2, y - 2.64, z], [0.58, 0.44, 0.49], 0x7d4639)
      b.box([x, y, z], [0.59, 0.67, 0.64], 0xc46847)
      if (side > 0) b.box([x, y - 2.69, trackZ], [0.21, 0.2, 4.9], 0x633f3c)
    }
    b.beam([left, y - 2.67, z], [left + 3, y, z], 0.29, 0.34, paint)
    b.beam([right, y - 2.67, z], [right - 3, y, z], 0.29, 0.34, paint)
  }
}

function crossing(w: RideWorld) {
  for (let x = bridgeStart; x < bridgeStart + n * span; x += 1.3) {
    w.soil.shade(x, trackZ, 3.8, 0.61, 6.45)
    w.soil.shade(x - 0.33, trackZ - 4.9, 6.6, 0.26, 6.89)
  }
  for (let j = 0; j < n; j++) {
    const x = bridgeStart + j * span,
      mid = x + span * 0.5
    const b = new Workshop(j < arches ? '高架 · 山涧石桥' : '高架 · 赤铜海桥', 7135 + j)
    abutment(b, x)
    w.soil.shade(x, trackZ, 4.36, 0.91, 6.51)
    if (j === n - 1) abutment(b, x + span)
    if (j < arches) arch(b, mid, w.low)
    else truss(b, mid)
    b.box([mid, slab - 0.324, trackZ], [span, 0.674, 5.53], j < arches ? 0x967965 : steel)
    for (const s of [-1, 1]) {
      const z = trackZ + s * 2.691
      b.box([mid, slab + 0.01, z], [span, 0.454, 0.43], j < arches ? 0xe1b98e : 0xaf633e)
      b.box([mid, -0.622, z], [span, 0.088, 0.088], steel)
      b.box([mid, -1.01, z], [span, 0.048, 0.047], steel)
      for (let i = 0; i < 8; i++) {
        b.box([x + 3 * i, -1.1, z], [0.087, 0.97, 0.087], steel)
        if (i === 0) b.box([x + 3 * i, -0.609, z], [0.154, 0.128, 0.154], pale)
      }
      if ((j % 2 === 0 ? 1 : -1) === s) {
        b.box([x, -0.943, z], [0.22, 1.32, 0.22], graphite)
        b.lit(() => b.box([x, -0.191, z], [0.182, 0.23, 0.184], 0xffcd6f))
        b.box([x, -0.031, z], [0.282, 0.102, 0.284], steel)
      }
    }
    w.batch(b, x - 3, x + span + 3, 573)
  }
}

function telegraph(w: RideWorld) {
  for (const side of [-1, 1]) {
    const b = new Workshop('稻香路 · 旧电线', 17218 + side)
    const spacing = side > 0 ? 39.54 : 44.37
    const z = trackZ + side * (side > 0 ? 9.83 : 13.6)
    let lastX = 0,
      lastY = 0
    for (let i = 0; i < (side > 0 ? 10 : 9); i++) {
      const x = (side > 0 ? 42.28 : 54.21) + i * spacing
      const y = land(x, z),
        top = y + b.rand(6.39, 7.84)
      b.rod([x, y - 1.32, z], [x, top + 0.33, z], 0.146, b.pick(timber), 7, 0.081)
      b.rod([x, y - 0.62, z], [x, y + 0.52, z], 0.214, 0xb49675, 7, 0.16)
      b.box([x, top, z], [0.14, 0.161, 1.85], 0x6e5144)
      b.box([x, top - 0.69, z], [0.108, 0.17, 1.37], 0x6e5144)
      for (const s of [-1, 1]) {
        b.beam([x, top - 0.63, z], [x, top, z + s * 0.83], 0.062, 0.079, steel)
        b.box([x, y + 1.37, z + s * 0.134], [0.179, 0.369, 0.021], s > 0 ? 0xc8492e : 0xffe9a1)
      }
      for (const k of [-1, 0, 1]) {
        const wire = z + k * 0.786
        const rise = k === 0 ? 0.261 : 0.079
        b.lathe(
          [x, top + rise, wire],
          [
            [0, 0.079],
            [0.074, 0.042],
            [0.132, 0.084],
            [0.162, 0.046],
          ],
          0x77bbaf,
          6
        )
        if (i > 0) {
          const path: Point[] = []
          for (let j = 0; j <= 9; j++) {
            const t = j / 9
            const base = lastY + (top - lastY) * t + rise + 0.12
            path.push([lastX + (x - lastX) * t, base - 3.71 * t * (1 - t), wire + 0.041 * Math.sin(t * 3)])
          }
          b.rope(path, 0.018, 0x4c423e, 4)
        }
      }
      lastX = x
      lastY = top
    }
    w.batch(b, 32, 423, 205, true)
  }
}
export function buildTrack(w: RideWorld) {
  roadbed(w)
  crossing(w)
  telegraph(w)
}
