import * as T from 'three'
import { Carving, color, type P3 } from './shapes'
import { mix, smooth, TAU } from '../engine/math'

const teal = 0x236071,
  navy = 0x18394a,
  pine = 0x29414a,
  white = 0xe5e2c6,
  iron = 0x426279
const brass = 0xeeb26c,
  wood = 0x98633e,
  umber = 0x603e31,
  red = 0xc05445
const warm = 0xffd18e,
  pale = 0xaffff1,
  iced = 0x41bdbd

/** 归鸟轮的水线从尖艏向圆艉逐站放宽。上甲板保持水平，下甲板向两端翘起。 */
function width(z: number) {
  const edge = smooth(-12.64, -5.7, z)
  return 3.04 * (0.056 + 0.944 * edge ** 0.62) * Math.sqrt(1 - 0.99 * smooth(8.42, 11.02, z) ** 1.64)
}
function deck(z: number) {
  return 1.55 + 0.51 * smooth(-6, -12.68, z) + 0.14 * smooth(7, 11, z)
}
function thick(b: Carving, p: P3, q: P3, r: number, col: number, d = r) {
  b.rod(p, q, r, d, col, 7)
}
function hoops(b: Carving, p: P3, r: number, side: number, k = 16) {
  const pt = (a: number): P3 => [p[0], p[1] + Math.sin(a) * r, p[2] + Math.cos(a) * r]
  for (let i = 0; i < k; i++) thick(b, pt((i / k) * TAU), pt(((i + 1) / k) * TAU), r * 0.21, i % 4 < 2 ? red : white)
  b.rope([p[0] - side * 0.15, p[1] + r * 1.72, p[2] - 0.18], [p[0], p[1] + r * 0.69, p[2]], 0.035, 0.021, wood)
}
function hull(main: Carving, glass: Carving) {
  const n = 48
  const lines = [
    [-2, 0.45, navy],
    [-1.21, 0.77, red],
    [-0.26, 0.93, red],
    [0.13, 0.955, navy],
    [0.28, 0.97, iced],
    [0.39, 0.975, teal],
    [0.65, 0.99, navy],
    [0.72, 1, teal],
    [0.93, 1.005, navy],
    [0.987, 1.017, brass],
    [1, 1, wood],
  ]
  function p(z: number, v: number, scale: number, side: number): P3 {
    return [side * width(z) * scale, v < 0 ? v : v * deck(z), z - Math.max(0, 1 - scale) * 0.88 * Math.sign(z)]
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const a = mix(-12.62, 11, i / n),
        b = mix(-12.62, 11, (i + 1) / n)
      for (let j = 0; j < lines.length - 1; j++) {
        const [h, r, c] = lines[j],
          [k, q] = lines[j + 1]
        const shade = color(c, 1 - 0.054 * (i % 3))
        main.quad(p(a, h, r, s), p(b, h, r, s), p(b, k, q, s), p(a, k, q, s), shade)
      }
      main.quad(p(a, 1, 1, s), p(b, 1, 1, s), [0, deck(b), b], [0, deck(a), a], color(wood, 0.77 + (i % 2) * 0.08))
      for (const h of [0.46, 0.915]) {
        const v = (z: number): P3 => [s * width(z), deck(z) + h, z]
        thick(main, v(a), v(b), h > 0.8 ? 0.041 : 0.019, h > 0.8 ? brass : iron)
      }
      if (i % 2 === 0) thick(main, p(a, 1, 1, s), [s * width(a), deck(a) + 0.933, a], 0.031, white)
    }
    for (let j = 0; j < 15; j++) {
      const z = -8.05 + j * 1.13
      const x = width(z),
        b = deck(z) * 0.546
      const delta = (width(z + 0.1) - width(z - 0.1)) / 0.2
      const as = (t: number): P3 => [s * (x + t), b, z - t * delta]
      thick(main, as(-0.18), as(0.029), 0.181, navy)
      thick(main, as(0.03), as(0.069), 0.144, brass)
      thick(glass, as(0.068), as(0.076), 0.119, j % 4 === 0 ? pale : warm)
    }
    for (const z of [-8.65, -4.42, 0.3, 4.87, 8.48]) {
      const x = width(z),
        h = deck(z)
      main.rope([s * (x - 0.04), h + 0.85, z], [s * (x + 0.164), h - 0.29, z], 0.085, 0.034, umber, 7)
      thick(main, [s * (x + 0.159), h - 0.88, z], [s * (x + 0.16), h - 0.15, z], 0.149, pine, 0.166)
      for (const y of [-0.74, -0.35])
        thick(main, [s * (x + 0.155), h + y, z], [s * (x + 0.155), h + y + 0.061, z], 0.168, iron)
    }
  }
  thick(main, [0, -0.84, -12.17], [0, 2.31, -12.67], 0.128, brass, 0.077)
  main.block([0, 0.4, 10.98], [0.68, 2.47, 0.12], navy)
}

function deckHouse(b: Carving, glass: Carving, y: number, wide: number, front: number, rear: number, n: number) {
  const d = rear - front,
    z = (front + rear) / 2
  const height = 2.14
  b.block([0, y + 0.031, z], [wide + 0.91, 0.17, d + 1.04], wood)
  b.block([0, y + 1.07, z], [wide, height, d], white)
  for (const v of [0.13, 0.21, 0.76, 1.65, 1.76, 2.08])
    b.block([0, y + v, z], [wide + 0.056, 0.065, d + 0.043], v === 0.76 ? teal : v < 0.4 ? navy : wood)
  b.block([0, y + height + 0.042, z], [wide + 0.84, 0.191, d + 0.88], navy)
  b.block([0, y + height + 0.087, z], [wide + 0.86, 0.052, d + 0.9], brass)
  b.block([0, y + height + 0.172, z], [wide + 0.71, 0.085, d + 0.77], iron)
  for (const s of [-1, 1]) {
    for (let j = 0; j < n; j++) {
      const pos = front + ((j + 0.5) * d) / n,
        w = (d / n) * 0.78
      const x = (s * wide) / 2
      b.block([x, y + 1.24, pos], [0.111, 0.878, w + 0.088], umber)
      glass.block(
        [x + s * 0.067, y + 1.24, pos],
        [0.039, 0.739, w - 0.043],
        j % 4 === 2 ? iced : j % 3 === 0 ? 0xf9ac64 : warm
      )
      for (const dh of [-0.3, 0.01]) {
        b.block([x + s * 0.094, y + 1.253 + dh, pos], [0.035, 0.028, w], umber)
      }
      b.block([x + s * 0.094, y + 1.25, pos], [0.036, 0.735, 0.045], umber)
      thick(b, [x + s * 0.38, y + 0.005, pos], [x + s * 0.38, y + height, pos], 0.039, white)
    }
    for (const v of [0.44, 0.89]) {
      thick(
        b,
        [s * (wide * 0.5 + 0.39), y + v, front - 0.32],
        [s * (wide * 0.5 + 0.39), y + v, rear + 0.32],
        0.028,
        v > 0.8 ? brass : white
      )
    }
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * wide * 0.238
      const end = s === 1 ? rear : front
      b.block([x, y + 1.23, end], [wide * 0.216, 0.855, 0.093], wood)
      glass.block([x, y + 1.23, end + s * 0.07], [wide * 0.19, 0.727, 0.052], j % 2 ? warm : pale)
      b.block([x, y + 1.28, end + s * 0.119], [wide * 0.214, 0.03, 0.044], navy)
    }
    b.block([s * (wide * 0.5 - 0.124), y + height + 0.3, z], [0.09, 0.24, d + 0.54], pine)
  }
}

function fittings(b: Carving, glass: Carving) {
  // 前舵楼和后机舱间留出能看见雾的缝隙。
  deckHouse(b, glass, 1.56, 3.54, -6.79, 7.44, 12)
  deckHouse(b, glass, 3.91, 2.94, -5.7, -1.15, 5)
  b.block([0, 5.92, -3.45], [3.77, 0.102, 5.62], white)
  for (const s of [-1, 1]) {
    for (const z of [-5.59, 2.5, 6.4]) hoops(b, [s * 2.992, 2.22, z], 0.342, s)
    for (const z of [-4.26, 4.87]) hoops(b, [s * 2.222, 4.46, z], 0.303, s)
    for (const z of [1.32, 6.97]) {
      const x = s * 2.04
      thick(b, [x, 3.92, z], [x, 5.11, z], 0.058, white)
      thick(b, [x, 5.11, z], [s * 2.9, 5.41, z], 0.053, white)
      thick(b, [s * 2.9, 5.41, z], [s * 2.9, 4.28, z], 0.022, brass)
      thick(b, [s * 2.9, 4.28, z], [s * 2.65, 4.28, z + (z < 2 ? 0.53 : -0.53)], 0.022, brass)
    }
    const boat: P3[] = []
    for (let i = 0; i < 17; i++) {
      const a = (TAU * i) / 16
      boat.push([s * (2.63 + 0.529 * Math.cos(a)), 4.27 + 0.11 * Math.sin(a) ** 4, 4.16 + 2.49 * Math.sin(a)])
      if (i === 0) continue
      const p = boat[i - 1],
        q = boat[i]
      b.quad(
        p,
        q,
        [s * 2.63, 3.78, 4.16 + (q[2] - 4.16) * 0.79],
        [s * 2.63, 3.78, 4.16 + (p[2] - 4.16) * 0.79],
        white
      )
      b.tri(p, q, [s * 2.63, 4.27, 4.16], teal)
      thick(b, p, q, 0.041, red)
    }
    for (const z of [-1.34, 0.04, 1.13]) {
      thick(b, [s * 1.63, 3.97, z], [s * 1.63, 4.86, z], 0.171, white)
      b.gem([s * 1.63, 4.97, z], [0.21, 0.23, 0.26], white, 5, 0.02)
      thick(b, [s * 1.63, 4.96, z - 0.07], [s * 1.63, 4.96, z - 0.29], 0.176, red, 0.235)
      thick(b, [s * 1.63, 4.96, z - 0.297], [s * 1.63, 4.96, z - 0.308], 0.184, pine)
    }
    thick(b, [s * 1.41, 6.22, -5.68], [s * 1.41, 6.64, -5.68], 0.066, brass)
    glass.gem([s * 1.41, 6.68, -5.68], [0.153, 0.203, 0.146], s < 0 ? 0xff653e : 0x5eff9f, 8, 0.014)
    for (const z of [-7.81, -7.11, 7.89, 8.35]) {
      thick(b, [s * 1.14, 1.57, z], [s * 1.14, 2.08, z], 0.113, pine)
      thick(b, [s * 1.14, 2.08, z], [s * 1.14, 2.12, z], 0.17, brass)
    }
  }
  // 两道红漆箍、横梯和带铜沿的汽笛。
  const stack = (h: number): P3 => [0, h, 1.28 + 0.122 * (h - 4)]
  const levels = [3.78, 4.33, 4.44, 6.14, 6.42, 6.86, 7.15, 7.56, 7.75, 7.86]
  const colors = [navy, brass, red, navy, white, navy, red, pine, iron]
  for (let i = 1; i < levels.length; i++) {
    const r = i === 1 ? 0.96 : i >= 8 ? 0.933 : 0.83
    b.rod(stack(levels[i - 1]), stack(levels[i]), r, r, colors[i - 1], 16)
  }
  b.rod(stack(7.86), stack(7.88), 0.815, 0.815, 0x0d1520, 16)
  for (const s of [-1, 1]) {
    const x = s * 0.19
    thick(b, [x, 3.9, 2.17], [x, 7.86, 2.64], 0.025, brass)
    for (let j = 0; j < 14; j++) {
      const y = 4.08 + j * 0.272,
        z = 2.17 + 0.12 * (y - 3.9)
      if (s > 0) thick(b, [-0.19, y, z], [0.19, y, z], 0.021, iron)
    }
    b.rope([0, 7.43, 1.7], [s * 1.36, 3.93, 6], 0.11, 0.021, iron)
  }
  thick(b, [0, 6.17, -2.16], [0, 6.97, -2.16], 0.105, brass)
  thick(b, [0, 6.79, -2.19], [0, 6.88, -3.13], 0.083, brass, 0.341)
  thick(b, [0, 6.88, -3.13], [0, 6.88, -3.16], 0.273, umber)
  for (const z of [-8.35, 8.48]) {
    const h = z < 0 ? 10.51 : 8.19
    thick(b, [0, 1.66, z], [0, h, z + 0.39], 0.121, wood, 0.052)
    thick(b, [-1.88, h - 1.71, z + 0.3], [1.88, h - 1.71, z + 0.3], 0.043, brass)
    for (const s of [-1, 1]) {
      b.rope([0, h, z + 0.39], [s * 1.92, h - 1.71, z + 0.3], 0.04, 0.018, brass)
      for (const delta of [-1, 1])
        b.rope([0, h - 0.84, z + 0.32], [s * 2.23, 1.61, z + delta * 1.55], 0.18, 0.022, pine)
      thick(b, [0, h - 2.37, z + 0.3], [s * 1.81, h - 1.71, z + 0.3], 0.024, iron)
      glass.gem([s * 1.84, h - 1.74, z + 0.3], [0.112, 0.181, 0.113], warm, 24, 0.02)
    }
    glass.gem([0, h + 0.08, z + 0.39], [0.141, 0.249, 0.139], pale, 5, 0.01)
    b.rope([0, h - 0.27, z + 0.3], [0, 1.99, z < 0 ? -12.5 : 10.91], 0.24, 0.023, wood)
  }
  b.rope([0, 10.36, -7.98], [0, 8.13, 8.88], 0.86, 0.02, pine, 24)
  for (let i = 0; i < 21; i++) {
    const u = (i + 1) / 22,
      z = mix(-7.98, 8.88, u),
      y = mix(10.36, 8.13, u) - 0.86 * 4 * u * (1 - u)
    b.tri([0, y, z - 0.18], [0, y, z + 0.18], [0.15, y - 0.56, z + 0.22], [red, white, brass, teal][i % 4])
  }
}

function nameBoard(s: number) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 192
  const b = c.getContext('2d')!
  b.fillStyle = '#15394a'
  b.fillRect(0, 0, 768, 192)
  b.strokeStyle = '#c18849'
  b.lineWidth = 7
  b.strokeRect(4, 4, 760, 184)
  b.lineWidth = 2
  b.strokeRect(13, 13, 742, 166)
  b.font = '700 111px "Songti SC","STSong","Noto Serif SC",serif'
  b.fillStyle = '#ffda91'
  b.textAlign = 'center'
  b.textBaseline = 'middle'
  b.fillText('归　鸟　轮', 384, 99)
  for (const x of [49, 719]) {
    b.beginPath()
    b.arc(x, 96, 7, 0, TAU)
    b.fill()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(2.42, 0.605), new T.MeshBasicMaterial({ map }))
  sign.position.set(1.94 * s, 5.978, -3.454)
  sign.rotation.y = (Math.PI / 2) * s
  return sign
}

/** 两个实体批次分别承受月光和舷窗里的灯光，烟、光晕和乘客由航行场景单独调度。 */
export function passengerPacket() {
  const root = new T.Group()
  root.name = '归鸟轮'
  const main = new Carving(),
    glass = new Carving()
  hull(main, glass)
  fittings(main, glass)
  const sides = main.mesh(
    false,
    false,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x0b2132 })
  )
  const pane = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const lit = glass.mesh(false, false, pane)
  root.add(sides, lit, nameBoard(-1), nameBoard(1))
  return { root, pane }
}
