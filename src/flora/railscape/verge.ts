import { Workshop, type Point } from '../../buildings/workshop'
import { gauge, railTop, trackZ } from '../../buildings/rail/shared'
import { rng, smooth, TAU } from '../../engine/math'
import { outcrop } from './banks'
import { tree } from './canopy'
import { land, sea } from './terrain'
import type { RideWorld } from './world'

const granite = [0x675d5a, 0x806859, 0x534743, 0x9c8171, 0x594d4b, 0x705855]
const rock = [0x6a6365, 0x776b62, 0x84756a, 0x6e6465, 0x8c7c75]
const ochre = 0xc59561,
  steel = 0x323d42,
  light = 0xffc258

function gravel(w: RideWorld) {
  const n = w.low ? 1 : 3
  const rand = rng(58437)
  for (let k = 0; k < n; k++) {
    const geo = w.model('道碴', (b) => {
      const dice = rng(7718 + k)
      for (let j = 0; j < (w.low ? 56 : 116); j++) {
        const side = j % 2 ? 1 : -1
        const x = dice() * 6.17,
          z = dice() * 1.97 * side
        if (Math.abs(Math.abs(z) - gauge * 0.5) < 0.097) continue
        const y = railTop - 0.237 - 0.34 * Math.max(0, Math.abs(z) - 1.81)
        const r = 0.043 + 0.129 * dice()
        const h = 0.55 * r
        const top: Point = [x + 0.14 * r, y + h, z - 0.12 * r]
        const color = granite[Math.floor(dice() * granite.length)]
        b.tri([x - r, y, z], [x, y, z + r], top, color, 0.65, 0.82, 1.14)
        b.tri([x, y, z + r], [x + r, y, z], top, color, 0.83, 0.95, 1.18)
        b.tri([x + r, y, z], [x, y, z - r], top, color, 0.77, 0.94, 1)
        b.tri([x, y, z - r], [x - r, y, z], top, color, 0.59, 0.65, 1.09)
      }
    })
    const lay = w.copies('铁路 · 砾石道床', geo, w.low ? 71 : 124, 52)
    for (let i = -21 + k; i < 209; i += n) {
      const x = 6.17 * i
      if (Math.abs(x) < 53) continue
      const flip = rand() > 0.5
      lay(x + (flip ? 6.17 : 0), 0, trackZ, flip ? Math.PI : 0, 1, 1, 1, 0.91 + 0.19 * rand())
    }
  }
}

function signals(w: RideWorld) {
  const b = new Workshop('铁路 · 臂木信号机', 14739)
  for (const [x, s] of [
    [48, -1],
    [177, 1],
    [224, -1],
    [401, 1],
    [416, -1],
    [938, 1],
    [968, -1],
    [1054, -1],
    [1148, 1],
  ]) {
    const z = trackZ + s * 4.11,
      y = Math.max(-2.01, land(x, z))
    const h = 4.89
    b.at([x, y, z], s < 0 ? Math.PI : 0, () => {
      b.box([0, -0.27, 0], [0.781, 1.78, 0.74], 0x937861)
      b.lathe(
        [0, 0, 0],
        [
          [0.4, 0.187],
          [0.83, 0.158],
          [1.97, 0.153],
          [2.46, 0.136],
          [h, 0.114],
        ],
        [steel, 0xecc480, 0x902d2e, 0xdcc89a],
        8
      )
      for (let j = 1; j <= 9; j++) b.box([-0.29, 0.38 * j + 0.31, 0], [0.13, 0.061, 0.46], steel)
      for (const q of [-1, 1]) b.box([-0.29, 2.38, 0.21 * q], [0.06, 3.8, 0.061], steel)
      b.box([0, h - 0.628, 0], [0.58, 1.31, 0.815], steel, 0.092)
      b.box([0, h + 0.062, 0], [0.89, 0.12, 1.014], 0x22343a)
      for (const q of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const a = h - 0.883 + 0.56 * i
          b.rod([0.21 * q, a, 0], [0.492 * q, a, 0], 0.223, 0x344043, 8)
          const draw = () => b.rod([0.49 * q, a, 0], [0.521 * q, a, 0], 0.177, q > 0 ? 0xc92821 : 0x42d792, 10)
          if ((i === 0) === q < 0) b.lit(draw)
          else b.rod([0.49 * q, a, 0], [0.52 * q, a, 0], 0.17, 0x202c32, 10)
        }
      }
      b.at(
        [0, h - 0.36, 0.36],
        0,
        () => {
          b.box([0, 0, 0.68], [0.083, 0.36, 1.47], 0xcc4130)
          b.box([0, 0, 1.08], [0.096, 0.366, 0.296], 0xffe6aa)
        },
        -0.42
      )
    })
  }
  w.batch(b, 38, 1168, 218, true)
}

function dike(w: RideWorld) {
  const land = w.soil.at
  const b = new Workshop('铁路 · 临海矮堤', 61074)
  const low = trackZ + 3.46
  for (let j = 0; j < 90; j++) {
    const x = 930 + 3.44 * j
    b.box([x, -2.16, low], [3.449, 1.16, 0.71], b.pick(rock))
    b.box([x, -1.544, low], [3.451, 0.17, 0.771], 0xc19d78)
    const offset = -1.72 + x
    b.box([offset, -1.01, low], [0.154, 1.026, 0.156], steel)
    b.box([offset, -0.523, low], [0.23, 0.181, 0.227], ochre)
    if (j % 8 === 0) {
      b.box([offset, -0.279, low], [0.299, 0.32, 0.294], steel)
      b.lit(() => b.box([offset, 0.023, low], [0.261, 0.324, 0.256], light))
      b.box([offset, 0.243, low], [0.362, 0.115, 0.366], steel)
    }
    b.box([x, -0.584, low], [3.448, 0.071, 0.084], steel)
    b.box([x, -0.978, low], [3.452, 0.046, 0.069], steel)
  }
  // 上部挡墙跟随路堤，坡脚按块石分段伸向海面，避免一堵等高的长墙。
  for (let j = 0; j < 78; j++) {
    const x = 947 + j * 3.54
    const z = trackZ + 5.49 + 0.32 * Math.sin(x * 0.29)
    const y = land(x, z)
    const toe = Math.max(sea - 0.45, y - b.rand(4.41, 7.36))
    const wall = b.pick(rock)
    b.quad([x, toe, z + 2.31], [x + 3.61, toe, z + 2.31], [x + 3.61, y + 0.34, z], [x, y + 0.34, z], wall, 0.38, 1)
    b.box([x + 1.79, y + 0.37, z], [3.74, 0.34, 0.52], 0x9c8b7e)
    for (let i = 0; i < 3; i++) {
      const v = z + 0.53 + i * 0.578
      b.box([x + 1.79, y - 0.711 - (y - toe) * (0.22 * i), v], [3.72, 0.108, 0.41], 0x716763)
    }
  }
  // 岩台的深度由法向坡度决定，让块石同时贴进松土和护坡，海堤下缘不过于齐整。
  const armour = w.copies('海堤 · 护岸块石', outcrop(w, false), 217, 78)
  const hedge = w.copies('海堤 · 盐肤木', tree('bush', true), 181, 74)
  const stone = rng(61853)
  for (let i = 0; i < (w.low ? 413 : 873); i++) {
    const x = 942 + 286 * stone(),
      z = 2.33 + 11.41 * stone()
    const y = land(x, z)
    if (y < sea - 0.91) continue
    const steep = Math.min(3.21, Math.abs(land(x, z + 0.81) - land(x, z - 0.81)) * 0.617)
    const s = (0.79 + stone() * 1.14) * smooth(1.37, 5.48, z)
    if (i % 4 === 0 && y > sea + 2.81) {
      hedge(x, y - 0.37 * s, z, TAU * stone(), s * 1.21, s, s, 0.69 + 0.38 * stone())
    } else {
      armour(
        x,
        y - 0.41 * s,
        z,
        TAU * stone(),
        s * (1.16 + stone() * 0.43),
        s * (0.87 + 0.34 * steep),
        s,
        0.79 + 0.23 * stone()
      )
    }
    w.soil.shade(x, z, 2.1 * s, 0.76)
  }
  // 近岸的野花随坡面错开，在月光里只保留轮廓。
  const geo = w.model('海菊', (b) => {
    const col = [0x66af72, 0x709448, 0x929939]
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU
      const u = Math.sin(a),
        v = Math.cos(a),
        r = b.rand(0.26, 0.65)
      const high: Point = [u * r, b.rand(0.29, 0.83), v * r]
      b.tri([-0.073 * v, -0.316, 0.11 * u], [0.073 * v, -0.316, -0.11 * u], high, b.pick(col), 0.41, 0.7, 1.18)
      if (i % 5 === 0)
        for (let k = 0; k < 6; k++) {
          const edge = (q: number): Point => [
            high[0] + 0.112 * Math.sin(q),
            high[1] + 0.049,
            high[2] + 0.11 * Math.cos(q),
          ]
          b.tri(high, edge((k * TAU) / 6), edge(((k + 0.67) * TAU) / 6), 0xffedc4, 0.81, 1.15, 1.08)
        }
    }
  })
  const place = w.copies('海堤 · 菊花', geo, 117, 43)
  const rand = rng(27361)
  for (let i = 0; i < (w.low ? 532 : 1152); i++) {
    const s = i % 2 === 0 ? 1 : -1
    const x = 924 + 282 * rand(),
      d = s > 0 ? 3.72 + 1.54 * rand() : 3.51 + 6.46 * rand()
    const z = trackZ + s * d
    const h = (0.61 + 0.84 * rand()) * smooth(923, 937, x)
    if (h > 0.11) place(x, land(x, z), z, rand() * TAU, h, h, h, 0.81 + 0.32 * rand())
  }
  w.batch(b, 924, 1241, 313)
}

export function buildVerge(w: RideWorld) {
  gravel(w)
  signals(w)
  dike(w)
}
