import { vapour } from './vapour'
import { Workshop, type Point, add, pi, dark, timber, iron, brass } from './workshop'

const tiles = [0xcb4232, 0xc13e32, 0xdd5735, 0xe4643e, 0xcf472b, 0xe2573b, 0xc9372d, 0xeb663d, 0xdf5538]
const lightTiles = [0xf08b4c, 0xf57b42, 0xe45f3a, 0xef7348, 0xf68b57]
const ash = [0x416078, 0x37536c, 0x436a80, 0x4d6376, 0x365977, 0x536e7d]

/** 琉璃瓦由低低隆起的脊槽、阴面和突出檐头组成，屋瓦逐排压叠。 */
function tilesOnPlane(b: Workshop, length: number, depth: number, blue: boolean, scale: number, offset = 0) {
  const pitch = Math.ceil(length / (0.573 * scale))
  const columns = Math.ceil(depth / (0.482 * scale))
  const dx = length / pitch
  const dz = depth / columns
  const d = depth / 2
  const palette = blue ? ash : tiles
  b.box([length / 2, -0.051 * scale, 0], [length, 0.118 * scale, depth], 0x693b37)
  b.box([length - 0.104 * scale, -0.087 * scale, 0], [0.147 * scale, 0.205 * scale, depth + 0.05], dark)
  for (let j = 0; j < columns; j++) {
    const z = -d + j * dz
    for (let i = 0; i < pitch; i++) {
      const color = i === pitch - 1 && !blue ? b.pick(lightTiles) : b.pick(palette)
      const x0 = i * dx - 0.018 * scale
      const x1 = x0 + dx + b.rand(0.036, 0.085) * scale
      const k = b.rand(0.038, 0.063) * scale
      const points: [number, number, number][] = [
        [0, 0.039, -0.036],
        [0.21, 0, -0.002],
        [0.72, 0.014, 0.017],
        [0.87, 0.111, 0.037],
        [1.01, 0.081, -0.026],
      ]
      const a: Point[] = [],
        c: Point[] = [],
        f: Point[] = []
      for (const [u, h, lip] of points) {
        const y = h * scale
        a.push([x0, 0.012 * scale + y, z + u * dz])
        c.push([x1 + lip * scale, k + y, z + u * dz])
        f.push([x1 + lip * scale, Math.min(0.012 * scale, k + y - 0.042 * scale), z + u * dz])
      }
      for (let q = 1; q < points.length; q++) {
        b.quad(a[q - 1], a[q], c[q], c[q - 1], color, 0.67, q === 3 ? 1.16 : 1)
        b.quad(f[q], c[q], c[q - 1], f[q - 1], color, 0.55, 0.86)
      }
      if (j === 0 || j === columns - 1) {
        // 末排瓦片的挡水边向外探出少许，与后面的封檐木错开。
        const z1 = (j === 0 ? -1 : 1) * (d + (0.008 + 0.003 * (i % 2)) * scale)
        const q = j === 0 ? 0 : points.length - 1
        b.quad([x0, -0.077 * scale, z1], [x1, -0.077 * scale, z1], c[q], a[q], color, 0.47, 0.85)
      }
    }
  }
  for (let i = 0; i < pitch; i++) {
    for (const side of [-1, 1]) {
      const z = side * (d + (0.018 + offset) * scale)
      b.box(
        [(i + 0.5) * dx, 0.021 * scale, z],
        [dx - 0.002 * scale, 0.186 * scale, 0.094 * scale],
        b.pick(blue ? ash : lightTiles)
      )
    }
  }
}

/** 瓦房山墙沿 Z 向布置；传入屋脊中点、含出檐的总宽和总深。 */
export function gabledRoof(
  b: Workshop,
  p: Point,
  width: number,
  depth: number,
  rise: number,
  blue = false,
  scale = 1
) {
  const radius = width / 2
  const angle = Math.atan2(rise, radius)
  const length = Math.hypot(radius, rise)
  for (const yaw of [0, pi]) {
    b.at(
      p,
      yaw,
      () => {
        // 两坡的收边在屋脊下前后搭接，近看不露重叠的侧面。
        const lap = yaw === 0 ? 0 : 0.004
        tilesOnPlane(b, length, depth, blue, scale, lap)
        for (const side of [-1, 1]) {
          b.box(
            [0.49 * length, -0.154 * scale, (depth / 2 - 0.044 * scale) * side],
            [length + 0.075 * scale, 0.235 * scale, 0.188 * scale],
            0x754533,
            0.024 * scale
          )
          b.box(
            [0.49 * length, -0.144 * scale, (depth / 2 + (0.05 + lap) * scale) * side],
            [length + 0.071 * scale, 0.094 * scale, 0.018 * scale],
            0xa8724e
          )
        }
        const ribs = Math.round(depth / scale / 0.84)
        for (let j = 0; j <= ribs; j++) {
          const z = (j / ribs - 0.5) * (depth - 0.42 * scale)
          b.box(
            [length / 2, -0.169 * scale, z],
            [length - 0.092 * scale, 0.159 * scale, 0.149 * scale],
            b.pick(timber)
          )
        }
      },
      0,
      -angle
    )
  }
  const ridge = Math.round(depth / (0.52 * scale))
  for (let i = 0; i < ridge; i++) {
    const z = depth * (i / ridge - 0.5)
    b.rod(
      add(p, [0, 0.069 * scale, z]),
      add(p, [0, 0.069 * scale, z + depth / ridge + 0.032 * scale]),
      0.175 * scale,
      b.pick(blue ? ash : lightTiles),
      8,
      0.21 * scale
    )
  }
  for (const side of [-1, 1]) {
    b.at(
      add(p, [0, 0, (side * depth) / 2]),
      side === -1 ? pi : 0,
      () => {
        b.rod([0, 0.064, -0.036], [0, 0.1, 0.172], 0.217, blue ? 0x769fa6 : 0xe2673d, 8, 0.19)
        b.rod([0, 0.1, 0.171], [0, 0.107, 0.199], 0.122, 0x673a2d, 8)
        b.rod([0, 0.104, 0.195], [0, 0.107, 0.226], 0.081, brass, 8)
      },
      0,
      0,
      scale
    )
  }
}

/** 朴素的单坡小棚，挂在侧墙外。 */
export function leanTo(b: Workshop) {
  b.at(
    [-3.8, 2.77, -0.11],
    pi,
    () => {
      const length = Math.hypot(1.75, 0.49)
      tilesOnPlane(b, length, 5.79, false, 0.9)
      b.box([length - 0.12, -0.158, 0], [0.18, 0.16, 5.8], 0x693c32)
      for (const z of [-2.64, -0.86, 0.86, 2.64]) {
        b.box([length / 2, -0.116, z], [length + 0.068, 0.225, 0.136], 0x935a45)
      }
    },
    0,
    -Math.atan2(0.49, 1.75)
  )
  for (const z of [-2.72, 0.04, 2.52]) {
    b.box([-5.34, 1.03, z], [0.174, 2.4, 0.193], 0x87523b, 0.022)
    b.box([-5.34, 0.082, z], [0.248, 0.52, 0.258], 0x746e71, 0.029)
    b.beam([-5.34, 1.62, z], [-4.7, 2.33, z], 0.133, 0.11, 0x795044)
    b.block(-5.34, z, 0.23, 0.24, -0.16, 2.18)
  }
  b.block(-4.68, -0.11, 1.75, 5.82, 2.07, 2.86)
}

export function chimney(b: Workshop) {
  const x = 2.36,
    z = -1.26
  const stone = [0xaca19a, 0x99827b, 0xa69282, 0xb79983, 0xb68970, 0xac8977, 0x93786d]
  b.at([x, 0, z], 0, () => {
    b.box([0, 4.81, 0], [0.771, 2.57, 0.786], 0x604e50)
    for (let j = 0; j < 9; j++) {
      const y = 4.055 + j * 0.235
      b.at([0, y, 0], ((j % 2) * pi) / 2, () => {
        for (const side of [-1, 1]) {
          b.box([0.29 * side, 0, 0.121 * side], [0.25, 0.227, 0.565], b.pick(stone))
          b.box([0.118 * side, 0, -0.29 * side], [0.574, 0.224, 0.253], b.pick(stone))
        }
      })
    }
    b.box([0, 6.076, 0], [0.916, 0.128, 0.936], 0x786057, 0.018)
    b.box([0, 6.201, 0], [1.003, 0.134, 1.024], 0xb69072, 0.032)
    b.box([0, 6.276, 0], [0.691, 0.023, 0.662], 0x3c3036)
    b.box([0, 5.336, 0], [0.858, 0.075, 0.86], iron)
    b.box([0, 4.472, 0], [0.858, 0.075, 0.86], iron)
  })
  b.block(x, z, 0.88, 0.88, 4.2, 6.35)

  vapour(b, [x, 6.24, z], [2.119, 0.881, -1.943])
}
