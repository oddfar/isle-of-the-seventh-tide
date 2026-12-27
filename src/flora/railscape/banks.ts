import { Workshop, type Point } from '../../buildings/workshop'
import { trackZ } from '../../buildings/rail/shared'
import { rng, smooth, TAU } from '../../engine/math'
import { land, river, sea } from './terrain'
import type { RideWorld } from './world'

/** 岩石由不等距的风化断层构成，深色基岩之上有较亮的干石和苔衣。 */
export function outcrop(w: RideWorld, moss: boolean) {
  return w.model(moss ? '苔岩' : '层岩', (b) => {
    const n = w.low ? 6 : 9
    const base: Point[] = [],
      rim: Point[] = [],
      face: Point[] = [],
      top: Point[] = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const x = Math.cos(a) * b.rand(0.874, 1.134),
        z = Math.sin(a) * b.rand(0.91, 1.07)
      const y = 0.819 + b.rand(-0.14, 0.11) + 0.17 * x - 0.06 * z
      base.push([x * 1.13, -1.27, z * 1.13])
      rim.push([x * 1.06, 0.16 + 0.217 * x + 0.11 * z, z * 1.063])
      face.push([x * 0.881 + 0.13, y * 0.79, z * 0.91])
      top.push([x * 0.624 + 0.183, y, z * 0.719])
    }
    const colors = [0x696068, 0x807171, 0xa08c7f, 0x8c7c75]
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n
      b.quad(base[i], base[j], rim[j], rim[i], b.pick(colors), 0.41, 0.84)
      b.quad(rim[i], rim[j], face[j], face[i], b.pick(colors), 0.71, 1.06)
      b.quad(face[i], face[j], top[j], top[i], moss ? 0x758749 : 0x9e8e7c, 0.71, 1.12)
      b.tri(top[i], top[j], [0.13, 0.913, 0.043], moss ? 0xa9a948 : 0xbba48d, 0.87, 1.02, 1.14)
    }
  })
}

/** 远岸的小石桥是河谷纵深参照，溪流从三个拱孔穿过。 */
function distanceBridge(w: RideWorld) {
  const b = new Workshop('旧县道 · 花岗岩三孔桥', 18493)
  const z = 68.43,
    x = river(z),
    y = sea + 8.37
  const gap = 21.76
  for (let i = -1; i <= 1; i++) {
    const mid = x + gap * i
    const arc = (j: number, k: number, z: number): Point => {
      const a = (Math.PI * j) / 13
      return [mid + (gap * 0.457 + k) * Math.cos(a), y - 6.99 + (5.33 + k) * Math.sin(a), z]
    }
    for (const s of [-1, 1]) {
      const depth = z + 2.36 * s
      b.box([mid, y + 0.173, depth], [gap, 0.53, 0.44], 0xbe9d7c)
      b.box([mid, y + 1.12, depth], [gap, 0.23, 0.26], 0x83573c)
      for (let j = 0; j < 13; j++) {
        const a = arc(j, 0, depth),
          q = arc(j + 1, 0, depth)
        b.quad(a, q, [q[0], y, depth], [a[0], y, depth], 0x987e68, 0.78, 1.03)
        const face = depth + s * 0.049
        b.quad(
          arc(j, 0, face),
          arc(j + 0.97, 0, face),
          arc(j + 0.97, 0.62, face),
          arc(j, 0.62, face),
          0xd3b092,
          0.86,
          1.03
        )
        if (s < 0) b.quad(a, q, arc(j + 1, 0, z + 2.36), arc(j, 0, z + 2.36), 0x6a5246, 0.51, 0.73)
      }
      for (let j = 0; j < 7; j++) {
        const px = mid - gap * 0.5 + (j * gap) / 7
        b.box([px, y + 0.76, depth], [0.21, 0.93, 0.21], 0x87553a)
      }
    }
    b.box([mid, y - 0.24, z], [gap, 0.56, 4.76], 0x796456)
  }
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    const px = x + j * gap
    b.box([px, y - 6.9, z], [2.46, 13.8, 5.37], 0x997861)
    b.box([px, sea + 0.76, z], [3.27, 1.07, 5.9], 0x806758)
    b.box([px, y - 6.67, z], [3.09, 0.49, 5.92], 0xba987a)
    b.box([px, y + 0.82, z - 2.56], [0.46, 1.93, 0.44], 0x74513c)
    b.lit(() => b.box([px, y + 2.1, z - 2.56], [0.61, 0.71, 0.58], 0xffdf8d))
  }
  for (const s of [-1, 1]) {
    let last: Point = [x + s * 1.5 * gap, y - 0.17, z]
    for (let j = 1; j <= 20; j++) {
      const end: Point = [x + s * (1.5 * gap + 1.41 * j), y - 0.17 + j * 0.502, z]
      const floor = land(end[0], z)
      b.beam(last, end, 0.64, 4.82, 0x916858)
      if (end[1] > floor)
        b.box([end[0], floor - 3.1 + (end[1] - floor) * 0.5, z], [1.68, 6.2 + end[1] - floor, 4.61], 0x8c6b51)
      last = end
    }
  }
  w.mirror(w.batch(b, x - 72, x + 72, 371))
}

export function buildBanks(w: RideWorld) {
  const land = w.soil.at
  const stone = w.copies('海岸 · 层叠岩', outcrop(w, false), 303, 91)
  const green = w.copies('海岸 · 覆苔石', outcrop(w, true), 279, 92)
  const random = rng(173846)
  const density = w.low ? 0.63 : 1
  function group(x: number, z: number, size: number, count: number, shore = false) {
    for (let i = 0; i < count; i++) {
      const u = x + (random() - 0.5) * size * 2.86,
        v = z + (random() - 0.5) * size * 2.71
      if (Math.abs(v - trackZ) < 6.31 + size) continue
      if (u > 905 && v < -13.73) continue
      const h = land(u, v),
        r = size * (0.29 + random() * 0.91)
      if (!shore && h < sea - 1.57) continue
      const y = shore ? Math.max(h, sea - 0.84) : h
      const top = random() < 0.5 && y > sea + 0.2 ? green : stone
      top(
        u,
        y - 0.19 * r,
        v,
        random() * TAU,
        r,
        r * (0.58 + 0.74 * random()),
        r * (0.61 + random() * 0.38),
        0.74 + 0.381 * random(),
        0.11 * random()
      )
      w.soil.shade(u, v, 2.02 * r, 0.87)
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 226 * density; i++) {
      const t = i / (225 * density)
      const z = trackZ + side * (4 + t * 126.7),
        d = Math.abs(z - trackZ)
      const width = 15.3 + 3.16 * Math.sin(0.091 * z) + 5.24 * smooth(0, 86, d)
      const x = river(z) + (i % 2 === 0 ? 1 : -1) * (width - 0.74 + random() * 11)
      group(x, z, 0.71 + 2.12 * random(), 3, true)
    }
    for (let i = 0; i < 131 * density; i++) {
      const x = 428 + 208 * random(),
        z = trackZ + side * (8.1 + random() * 58.7)
      if (land(x, z) < sea + 1.47) continue
      group(x, z, 0.81 + 2.12 * random(), 3)
    }
    for (let i = 0; i < 57 * density; i++) {
      const x = (random() < 0.58 ? 622 : 847) + random() * 87
      const z = trackZ + side * (6.8 + random() * 42)
      group(x, z, 0.73 + 2.09 * random(), 3)
    }
    for (let i = 0; i < 140 * density; i++) {
      const x = 34 + random() * 390,
        z = trackZ + side * (4.17 + random() * 3.24)
      const r = random() * 0.48 + 0.196
      stone(x, land(x, z) - 0.13, z, random() * TAU, r * 1.26, r * 0.92, r, 0.85 + random() * 0.23)
    }
    for (let i = 0; i < 82 * density; i++) {
      const x = 925 + random() * 297,
        z = trackZ + side * (11 + random() * 9)
      group(x, z, 1.19 + random() * 1.27, 2)
    }
  }
  for (const [x, z, r] of [
    [647, 15, 3.1],
    [652, 26, 4.4],
    [668, 66, 8.4],
    [681, 62, 6.74],
    [695, 79, 6.34],
    [694, 109, 4.72],
    [860, 149, 7.93],
    [889, 126, 6.97],
    [910, 97, 5.67],
    [944, 66, 7.32],
    [975, 29, 5.46],
    [958, 39, 4.56],
    [728, -51, 6.4],
    [768, -44, 7.4],
    [795, -22, 5.4],
  ])
    group(x, z, r, 7, true)
  distanceBridge(w)
}
