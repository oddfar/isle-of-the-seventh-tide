import * as T from 'three'
import { Workshop, type Point } from '../../buildings/workshop'
import { rng, smooth, TAU } from '../../engine/math'
import { tree } from './canopy'
import type { RideWorld } from './world'

type Light = (x: number, y: number, z: number, size: number, tint: number) => void
const rail = 0x385150,
  steel = 0x233440,
  glass = 0xffbc66,
  brick = 0x836254

/** 港北的灯街沿坡走，灯池逐点贴合路面。只有一张顶点透明度网格，不添加动态点光源。 */
export function marketRoad(w: RideWorld, light: Light) {
  const b = new Workshop('港北 · 夜归灯街', 34792)
  const rand = rng(61853)
  const z = (x: number) => -15.93 + 0.57 * Math.sin(x * 0.087) - 6.71 * (1 - smooth(923, 936, x))
  const h = (x: number, v: number) => w.soil.at(x, v) + 0.14
  const road = (x: number, q: number): Point => [x, h(x, z(x) + q), z(x) + q]
  for (let i = 0; i < 167; i++) {
    const x = 923 + i * 2.08,
      u = x + 2.08
    for (const s of [-1, 1]) {
      const a = road(x, 1.73 * s),
        q = road(u, 1.73 * s)
      b.quad(road(x, 0), road(u, 0), q, a, b.pick([0x806a61, 0x897062, 0x906e60]), 0.86, 1)
      b.beam(a, q, 0.24, 0.21, brick)
      b.quad(a, q, [u, q[1] - 0.96, q[2]], [x, a[1] - 0.96, a[2]], 0x62544c, 0.91, 0.54)
    }
    if (i % 4 === 0) {
      const base = road(x, 0.44)
      b.box(base, [0.61, 0.086, 0.341], 0xb29571)
    }
  }
  const pos: number[] = [],
    colors: number[] = []
  function pool(x: number, y: number, v: number) {
    const p = (j: number, t: number): Point => {
      const a = (TAU * j) / 22,
        u = x + t * 4.64 * Math.cos(a),
        q = v - t * 1.01 + t * 2.89 * Math.sin(a)
      return [u, Math.max(h(u, q), y - 0.83) + 0.051, q]
    }
    function write(a: Point, alpha: number) {
      pos.push(...a)
      colors.push(0.98, 0.451, 0.114, alpha)
    }
    for (let j = 0; j < 22; j++) {
      write(p(0, 0), 0.57)
      write(p(j, 0.41), 0.29)
      write(p(j + 1, 0.41), 0.29)
      write(p(j, 0.41), 0.29)
      write(p(j, 1), 0)
      write(p(j + 1, 1), 0)
      write(p(j, 0.41), 0.29)
      write(p(j + 1, 1), 0)
      write(p(j + 1, 0.41), 0.29)
    }
  }
  const hedges = w.copies('港北 · 滨街矮篱', tree('bush', true), 131, 78)
  const cypress = w.copies('港北 · 细叶柏', tree('poplar', true), 223, 91)
  for (let i = 0; i < 20; i++) {
    const x = 934 + i * 15.37
    const v = z(x) + 0.611,
      y = h(x, v)
    b.at([x, y, v], 0, () => {
      b.lathe(
        [0, 0, 0],
        [
          [-0.86, 0.22],
          [0.56, 0.22],
          [0.67, 0.147],
          [3.36, 0.097],
          [3.49, 0.136],
        ],
        rail,
        7
      )
      b.beam([0, 3.33, 0], [0, 3.54, -1.06], 0.11, 0.12, steel)
      b.beam([0, 2.88, 0], [0, 3.46, -0.71], 0.071, 0.071, rail)
      b.lathe(
        [0, 3.48, -1.06],
        [
          [-0.31, 0.394],
          [-0.23, 0.37],
          [0.02, 0.16],
          [0.09, 0.064],
        ],
        steel,
        8
      )
      b.lit(() =>
        b.lathe(
          [0, 3.48, -1.06],
          [
            [-0.69, 0.097],
            [-0.55, 0.27],
            [-0.29, 0.29],
          ],
          glass,
          8
        )
      )
    })
    light(x, y + 3.09, v - 1.01, 3.77, 0xffac49)
    pool(x, y, v - 1.19)
    for (let j = 0; j < 6; j++) {
      const u = x + 3.34 + 1.42 * j,
        q = z(u) + 2.53
      const scale = 0.54 + 0.28 * rand()
      hedges(u, w.soil.at(u, q) - 0.19, q, rand() * TAU, scale * 1.36, scale, scale, 1.23)
      w.soil.shade(u, q, 1.73 * scale, 0.52)
    }
    if (i % 3 !== 1) {
      const q = road(x + 7.13, -2.14),
        s = 0.37 + 0.15 * rand()
      cypress(q[0], q[1] - 0.21, q[2], rand() * TAU, s, 0.74 * s, s, 0.79, 0.07)
      w.soil.shade(q[0], q[2], 1.7, 0.74)
    }
  }
  w.batch(b, 915, 1275, 248)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetUnits: -2,
    polygonOffsetFactor: -0.12,
  })
  const glow = new T.Mesh(g, mat)
  glow.name = '港北 · 街灯落地'
  w.place(glow, 915, 1275, 256)
  w.animations.push(({ night }) => {
    mat.opacity = 0.91 * smooth(0.28, 0.92, night)
  })
}
