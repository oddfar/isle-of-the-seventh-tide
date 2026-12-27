import { Workshop, type Point } from '../../buildings/workshop'
import { trackZ } from '../../buildings/rail/shared'
import { land, paddy } from './terrain'
import { porch } from './porch'
import type { RideWorld } from './world'

const ivory = 0xffdb9c,
  wood = 0x613e30,
  rail = 0x835434,
  umber = 0x67372b
const roof = [0xa63c2b, 0xb44b34, 0x366272, 0x995031, 0x596573, 0xbe5740, 0x557868, 0x5c5360]
const plaster = [0xf1bc7d, 0xc17c60, 0xe3aa64, 0xd4c19b, 0x9aa8a6, 0xb37453, 0xe2bc9e]
const lamp = [0xffd173, 0xffd885, 0xffeeaf, 0xffb258, 0xffa746, 0xfff1b3, 0xffd882]
type Plot = {
  x: number
  z: number
  y: number
  yaw: number
  w: number
  d: number
  floors: number
  near: boolean
  low: boolean
}

/** 房屋的坡屋面、三角山墙和屋檐各自成面。山坡的房基向下延伸，沿街两面有窗。 */
export function house(b: Workshop, p: Plot) {
  const { x, z, y, yaw, w, d, floors, near } = p
  const side = w * 0.5,
    front = d * 0.5
  const wall = b.pick(plaster),
    tile = b.pick(roof),
    height = 3.12 * floors + 0.47,
    ridge = height + 0.361 * d
  b.at([x, y, z], yaw, () => {
    porch(b, x, z, w, d, floors, near, p.low)
    b.box([0, (height - 1.6) * 0.5, 0], [w, height + 1.6, d], wall)
    b.box([0, -3.76, 0], [w + 0.28, 7.63, d + 0.27], 0x725f58)
    for (const s of [-1, 1]) {
      const eave = front + 0.41
      b.quad(
        [-side - 0.39, height, s * eave],
        [side + 0.39, height, s * eave],
        [side + 0.39, ridge, 0],
        [-side - 0.39, ridge, 0],
        tile,
        0.84,
        1.19
      )
      b.box([0, height - 0.07, s * eave], [w + 0.81, 0.167, 0.181], wood)
      b.tri([s * side, height, -front], [s * side, height, front], [s * side, ridge, 0], wall, 0.73, 0.77, 1)
      if (near) {
        b.beam([s * (side + 0.31), height, -eave], [s * (side + 0.31), ridge, 0], 0.17, 0.23, wood)
        b.beam([s * (side + 0.31), ridge, 0], [s * (side + 0.31), height, eave], 0.17, 0.23, wood)
        b.box([s * (side - 0.22), height * 0.49, -front - 0.088], [0.192, height, 0.226], rail)
      }
    }
    b.box([0, ridge + 0.08, 0], [w + 1, 0.228, 0.212], tile)
    const chimney = side * b.rand(-0.68, 0.73)
    b.box([chimney, ridge, 0.69], [0.66, 1.85, 0.61], 0x945f45)
    if (near) b.box([chimney, ridge + 0.86, 0.69], [0.89, 0.23, 0.81], wood)
    const count = Math.max(2, Math.floor(w / 2.39))
    for (let i = 0; i < floors; i++) {
      const window = 1.93 + i * 3.12
      const tint = b.pick(lamp)
      for (let j = 0; j < count; j++) {
        const u = ((j + 0.5) / count) * w - side
        if (near && i === 0 && j === 0) {
          b.box([u, 1.285, -front - 0.073], [1.49, 2.52, 0.184], wood)
          b.box([u, 1.161, -front - 0.172], [1.23, 2.26, 0.092], 0x456462)
          b.box([u, 2.624, -front - 0.472], [2.12, 0.19, 0.934], tile)
          continue
        }
        const light = b.random() > (near ? 0.24 : 0.162)
        const width = b.rand(0.58, 0.774)
        for (const s of near ? [-1, 1] : [-1]) {
          const a = s * (front + (near ? 0.036 : 0.142))
          const draw = () =>
            b.quad(
              [u - width, window - 0.72, a],
              [u + width, window - 0.72, a],
              [u + width, window + 0.712, a],
              [u - width, window + 0.712, a],
              light ? tint : 0x343d4b,
              0.73,
              1.27
            )
          if (light) b.lit(draw)
          else draw()
          if (near && s < 0) {
            b.box([u, window - 0.782, a - 0.03], [1.82, 0.166, 0.231], wood)
            b.box([u, window + 0.74, a - 0.017], [1.71, 0.12, 0.19], wood)
            b.box([u, window, a - 0.069], [0.082, 1.43, 0.041], wood)
            b.box([u, window + 0.177, a - 0.074], [width * 2, 0.067, 0.041], rail)
          }
        }
      }
      for (const sideSign of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const v = (j - 0.5) * d * 0.43,
            a = sideSign * (side + 0.126)
          const lit = b.random() > 0.35
          const draw = () =>
            b.quad(
              [a, window - 0.71, v - 0.61],
              [a, window - 0.71, v + 0.61],
              [a, window + 0.69, v + 0.61],
              [a, window + 0.69, v - 0.61],
              lit ? tint : 0x354953,
              0.68,
              1.21
            )
          if (lit) b.lit(draw)
          else draw()
        }
      }
      if (i > 0) b.box([0, i * 3.12 + 0.242, 0], [w + 0.23, 0.211, d + 0.23], near ? wood : 0x785859)
    }
  })
}

function mill(w: RideWorld, x: number, z: number, scale: number) {
  const y = w.soil.at(x, z)
  w.soil.shade(x, z, 7.23 * scale, 0.76)
  const b = new Workshop('风中磨坊', 5108)
  const teal = 0x235851,
    blue = 0x324760
  b.at(
    [x, y, z],
    0,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [-2.8, 4.76],
          [0.5, 4.48],
          [0.94, 4.54],
          [1.22, 4.22],
          [5.91, 3.54],
          [6.24, 3.71],
          [6.68, 3.45],
          [12.68, 2.91],
          [13.74, 2.57],
        ],
        [0x745a4c, wood, rail, 0xe9bf7e, rail, wood, 0xf5dba4, ivory],
        12
      )
      b.lathe(
        [0, 0, 0],
        [
          [12.79, 3.43],
          [13.24, 3.54],
          [14.58, 2.87],
          [15.42, 1.71],
          [16.51, 0.39],
          [17.12, 0.21],
        ],
        [wood, 0xb65432, 0xa8442a, 0x953226, blue],
        12
      )
      b.box([0, 1.92, -4.28], [2.11, 3.74, 0.292], teal)
      b.box([0, 3.91, -4.51], [2.91, 0.37, 1.22], umber)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        b.at([Math.sin(a) * 4.46, 6.32, Math.cos(a) * 4.46], a, () => {
          b.box([0, 0, 0], [1.97, 0.23, 1.41], wood)
          b.box([0, 1.11, 0.63], [2.03, 0.12, 0.127], rail)
          b.box([-0.906, 0.558, 0.61], [0.123, 1.14, 0.136], rail)
          b.beam([0, -1.23, -0.83], [0, -0.116, 0.41], 0.134, 0.136, wood)
          if (i % 2 === 0) {
            b.box([0, 2.29, -1.17], [1.19, 1.81, 0.179], teal)
            b.lit(() => b.box([0, 2.34, -1.061], [0.84, 1.43, 0.05], 0xffda73))
            b.box([0, 2.34, -1.024], [0.072, 1.45, 0.05], wood)
          }
        })
      }
      b.rod([0, 12.38, -2.14], [0, 12.38, -4.86], 0.31, blue, 8)
      b.rod([0, 16.91, 0], [0, 18.19, 0], 0.086, wood)
      b.tri([0, 18.11, 0], [-2.31, 17.92, 0], [0, 17.51, 0], 0xe65332)
    },
    0,
    0,
    scale
  )
  w.batch(b, x - 8, x + 8, 302, true)
  const vanes = new Workshop('磨坊 · 转动的帆', 599)
  vanes.rod([0, 0, 0.27], [0, 0, -0.62], 0.633, wood, 11)
  vanes.rod([0, 0, -0.62], [0, 0, -0.83], 0.283, 0xe19a3b, 11)
  for (let i = 0; i < 4; i++) {
    vanes.at(
      [0, 0, 0],
      0,
      () => {
        vanes.box([0, 4.43, 0], [0.263, 8.91, 0.26], wood)
        vanes.box([1.68, 5.63, 0.036], [0.127, 6.63, 0.165], wood)
        for (let j = 0; j < 6; j++) {
          const h = 2.41 + 1.053 * j
          vanes.quad(
            [0.05, h, 0.08],
            [1.72, h, -0.27],
            [1.72, h + 1.037, -0.28],
            [0.05, h + 1.037, 0.04],
            j === 4 ? 0xdb673d : 0xffe6bc,
            0.96,
            1.14
          )
          vanes.box([0.9, h, -0.26], [1.96, 0.07, 0.092], wood)
        }
        vanes.box([0.93, 8.79, -0.261], [1.93, 0.117, 0.127], wood)
      },
      0,
      i * Math.PI * 0.5
    )
  }
  const rotor = w.batch(vanes, x - 9, x + 9, 301, true)
  rotor.position.set(x, y + 12.38 * scale, z - 4.77 * scale)
  rotor.scale.setScalar(scale)
  w.animations.push(({ time }) => {
    rotor.rotation.z = 0.92 - 0.329 * time
  })
}

function paddies(w: RideWorld) {
  const b = new Workshop('稻岸 · 田埂与小渠', 17945)
  for (const s of [-1, 1]) {
    const z = (v: number) => trackZ + s * v
    for (const d of [10.26, 20.84, 34.53, 43.46, 52.13]) {
      b.box([312.01, paddy - 0.17, z(d)], [148.61, 0.62, 0.741], 0x7d6533)
      b.box([312.01, paddy + 0.141, z(d)], [148.74, 0.089, 0.836], 0x91aa43)
    }
    // 白杨的四排根脚各自压住一座窄埂，不能让树直接长在水田中心。
    for (const x of [234.2, 296.2, 348.2, 389.2]) {
      b.box([x, paddy - 0.22, z(31.23)], [2.94, 0.83, 41.81], 0x72583d)
      b.box([x, paddy + 0.189, z(31.23)], [2.966, 0.151, 41.91], 0x8c9c41)
    }
    for (const x of [239.71, 260.54, 288.16, 307.29, 337.23, 359.05, 384.86]) {
      b.box([x, paddy - 0.17, z(31.23)], [1.49, 0.78, 42.57], 0xa67835)
      b.box([x, paddy + 0.26, z(31.23)], [1.56, 0.126, 42.61], 0xc6aa5f)
      for (const d of [11.81, 30.73, 49.92]) {
        b.lathe(
          [x + 0.771, paddy, z(d)],
          [
            [0, 0.079],
            [1.12, 0.081],
          ],
          0x594734,
          5
        )
      }
    }
    for (const x of [260.54, 307.29, 337.23]) {
      for (let j = -1; j <= 1; j++) {
        b.box([x + j * 0.48, paddy + 0.49, z(8.47)], [0.474, 0.121, 3.44], b.pick([0x98603f, 0x976f43, 0xb18458]))
      }
      for (const q of [-1, 1]) {
        b.box([x + 0.754 * q, paddy + 0.63, z(7.07)], [0.129, 1.63, 0.19], wood)
        b.box([x + 0.754 * q, paddy + 0.63, z(9.87)], [0.129, 1.63, 0.19], wood)
        b.box([x + 0.754 * q, paddy + 1.36, z(8.47)], [0.178, 0.133, 3.22], rail)
      }
    }
    for (const [x, d] of [
      [251.46, 41.08],
      [287.52, 57.44],
      [332.59, 39.27],
      [373.14, 53.42],
    ]) {
      const zz = z(d)
      b.box([x, paddy - 0.354, zz], [12.03, 1.91, 10.43], 0x867355)
      b.box([x, paddy + 0.624, zz], [12.15, 0.11, 10.57], 0x9f9e4e)
      house(b, {
        x,
        y: paddy + 0.71,
        z: zz,
        yaw: s === 1 ? -0.22 : Math.PI + 0.24,
        w: 8.06,
        d: 6.11,
        floors: x < 300 ? 1 : 2,
        near: true,
        low: w.low,
      })
    }
  }
  w.batch(b, 235, 389, 257, true)
}

function fence(w: RideWorld) {
  const b = new Workshop('斜阳 · 田边木栅', 7823)
  for (const [x0, x1, d, s] of [
    [32, 61, 6.33, 1],
    [81, 121, 7.6, 1],
    [157, 178, 6.53, 1],
    [31, 103, 7.4, -1],
    [202, 267, 5.81, -1],
    [363, 404, 6.78, 1],
    [959, 1013, 5.7, -1],
  ]) {
    const z = trackZ + s * d
    let last: Point = [x0, land(x0, z), z]
    for (let x = x0; x <= x1; x += 2.67) {
      const y = land(x, z)
      b.box([x, y + 0.551, z], [0.149, 1.29, 0.152], b.pick([0x815439, 0x855228, 0x946041]))
      if (x > x0)
        for (const v of [0.43, 0.971])
          b.beam([last[0], last[1] + v, z - 0.08], [x, y + v, z - 0.08], 0.146, 0.092, rail)
      last = [x, y, z]
    }
  }
  for (const x of [64.39, 68.41, 86.77, 154.84, 167.88, 191.14, 194.01]) {
    const z = b.rand(18.47, 27.23),
      y = land(x, z)
    b.at(
      [x, y + 0.93, z],
      b.rand(-0.47, 0.47),
      () => {
        b.lathe(
          [0, 0, 0],
          [
            [-0.96, 0.94],
            [-0.89, 1.13],
            [0.89, 1.13],
            [0.96, 1.04],
          ],
          0xc38d3c,
          12
        )
        for (const i of [-1, 1])
          b.lathe(
            [0, 0.631 * i, 0],
            [
              [-0.03, 1.161],
              [0.049, 1.161],
            ],
            0xb0732d,
            12
          )
      },
      Math.PI * 0.5
    )
  }
  w.batch(b, 22, 1016, 200, true)
}

export function buildVillage(w: RideWorld) {
  paddies(w)
  fence(w)
  mill(w, 128.62, 39.46, 0.913)
  mill(w, 321.3, 69.11, 0.81)
  mill(w, 182.6, -53.4, 0.78)
  const b = new Workshop('轻烟村 · 远处的瓦房', 7612)
  for (const [x, z, count] of [
    [68, 54, 4],
    [101, 73, 3],
    [162, 58, 4],
    [202, 37, 3],
    [256, 63, 4],
    [310, 62, 2],
    [357, 73, 4],
    [392, 41, 3],
    [-24, 69, 4],
    [87, -52, 3],
    [176, -49, 3],
    [291, -65, 8],
  ]) {
    for (let j = 0; j < count; j++) {
      const u = x + (j - count * 0.5) * 9.21,
        v = z + b.rand(-5.4, 5.4)
      w.soil.shade(u, v, 7.17, 0.73)
      house(b, {
        x: u,
        z: v,
        y: w.soil.at(u, v),
        yaw: (z < 0 ? Math.PI : 0) + b.rand(-0.27, 0.27),
        w: b.rand(6.39, 9.12),
        d: b.rand(4.62, 7.43),
        floors: b.random() < 0.54 ? 1 : 2,
        near: false,
        low: w.low,
      })
    }
  }
  w.batch(b, -77, 436, 288)
}
