import { Workshop, type Point, add, pi, tau, ring } from '../workshop'
import { grain } from '../rail/meadow'
import { floorY, smooth, brass, deep, timber, teal, red, cream } from '../rail/shared'
import { type Fixture, assemble, maple, walnut } from './shared'
import { crop, ears } from './crops'
import type { Lamp } from '../lamplight'

const grass = [0x9a963b, 0x939840, 0x848536, 0x9f9e48, 0xb79137]
const ochre = [0xc68a35, 0xd19340, 0xcd8d35, 0xd0953b, 0xd19636]
const sand = [0xc7a374, 0xd1a878, 0xcba470, 0xdab481]
const paving = [0xdfc79c, 0xdbc398, 0xdec295, 0xd3b28a, 0xdabe98, 0xcfa777]
const leafColors = [0x658842, 0x668039, 0x7d9137, 0xa99d38, 0x8c9539]
const autumn = [0xdb8b35, 0xc76228, 0xeeac39, 0xc57523, 0xcb8d2b]

/** 轨顶与邻接长卷对齐。场景四周降至同一高度，前院和屋内铺装保持在零面。 */
export function earth(x: number, z: number) {
  const u = Math.abs(x)
  const margin = (1 - smooth(18.41, 31, u)) * smooth(-25, -20, z) * (1 - smooth(23.222, 28, z))
  const flat = smooth(-0.41, 4.846, z)
  const grassland = 0.819 + 0.463 * Math.sin(x * 0.272 + z * 0.49) + 0.215 * Math.cos(z * 0.848 - x * 0.438)
  if (z < -3) return -1.672 + margin * grassland * smooth(5.483, 13.778, -z)
  const high = 1.672 * flat + 0.551 * grassland * smooth(17.773, 22.633, u) * flat
  if (u < 17.78 && z < 5.584) return Math.min(-0.077, -1.672 + high)
  if (u < 2.277 && z <= 7.486) return -0.026
  return -1.672 + margin * high
}

export function ground(x: number, z: number) {
  if (x >= -25.981 && x <= 3.894 && z >= -4.522 && z < -1.206) return floorY
  if (Math.abs(x) <= 17.745 && z >= -1.304 && z <= 5.684) return 0
  if (Math.abs(x) <= 14.1 && z >= 5.446 && z <= 23.094) return 0
  return earth(x, z)
}

const center = (z: number) => 0.6 + 1.106 * Math.sin((z - 17.42) * 0.529) + 0.483 * Math.sin((z - 17.42) * 0.859)
const edge = (z: number) => 1.096 + 0.271 * Math.sin(z * 0.551)
const trail = (x: number, z: number) => Math.abs(x - center(z)) - edge(z)
const meadow = (x: number, z: number) =>
  (z > 13.45 && trail(x, z) > 0.142) ||
  z < -5.69 ||
  (Math.abs(x) > 14.258 && z > 5.821) ||
  (Math.abs(x) > 17.943 && z > -0.417)

function landscape(b: Workshop, low: boolean) {
  const n = low ? 48 : 72,
    m = low ? 36 : 52
  const xs: number[] = [-17.763, 17.763, -2.262, 2.262, -2.301, 2.301]
  const zs: number[] = [-5.464, -1.23, 1.05, 5.536, 5.623, 7.44, 7.534, 13.331, 23.01]
  for (let i = 0; i <= n; i++) xs.push((62 * i) / n - 31)
  for (let i = 0; i <= m; i++) zs.push((53 * i) / m - 25)
  xs.sort((a, c) => a - c)
  zs.sort((a, c) => a - c)
  const at = (x: number, z: number): Point => [x, earth(x, z), z]
  for (let j = 0; j < zs.length - 1; j++) {
    const z = zs[j],
      z1 = zs[j + 1]
    for (let i = 0; i < xs.length - 1; i++) {
      const x = xs[i],
        x1 = xs[i + 1]
      const u = (x + x1) * 0.5,
        v = (z + z1) * 0.5
      const tint = Math.sin(0.671 * u + 0.491 * v) + 0.434 * Math.cos(0.294 * u - 0.776 * v)
      const planted = meadow(u, v)
      const color = planted ? b.pick(tint < -0.597 ? grass : ochre) : v < -0.053 ? 0x9e7b5c : b.pick(sand)
      const k = planted ? 0.956 + 0.119 * tint : 0.969 + b.rand(-0.041, 0.042)
      const a = at(x, z),
        c = at(x, z1),
        d = at(x1, z1),
        e = at(x1, z)
      b.tri(a, c, d, color, k, k + 0.076, k + 0.021)
      b.tri(d, e, a, color, k + 0.009, k - 0.032, k - 0.018)
    }
  }
  // 站房之间的旧石板路及两条斜向的车辙。
  for (let j = 0; j < 9; j++) {
    const z = 5.986 + j * 0.793
    for (let i = -15; i <= 15; i++) {
      const x = i * 0.917 + (j % 2 ? 0.458 : 0)
      if (Math.abs(x) < 2.689 && j < 2) continue
      if (Math.abs(x) > 2.472 && j > 3) continue
      if (j > 6 && b.random() < 0.329) continue
      b.box([x, -0.026, z], [0.904, 0.065, 0.779], b.pick(paving))
      if (!low && b.random() < 0.357) {
        const p: Point = [x + b.rand(-0.158, 0.156), 0.008, z + b.rand(-0.126, 0.165)]
        b.tri(add(p, [-0.162, 0, 0.026]), add(p, [0.117, 0, 0.082]), add(p, [0.192, 0, -0.068]), 0xc3a17b)
      }
    }
  }
  for (const s of [-1, 1]) {
    b.box([s * 3.114, -0.047, 6.459], [1.687, 0.112, 1.782], 0xceaa7e)
    for (let i = 0; i < 5; i++) b.box([s * (2.452 + i * 0.327), 0.008, 6.465], [0.309, 0.011, 1.773], b.pick(paving))
  }
  for (let j = 0; j < 35; j++) {
    const z = 12.934 + j * 0.291
    const path = (v: number, side: number, s = 0.872): Point => [
      center(v) + side * edge(v) * s,
      0.014 + (1 - s) * 0.01,
      v,
    ]
    b.quad(path(z, -1), path(z + 0.291, -1), path(z + 0.291, 1), path(z, 1), 0xe2bb80)
    for (const s of [-1, 1]) {
      b.quad(path(z, s, 0.361), path(z + 0.291, s, 0.361), path(z + 0.291, s, 0.568), path(z, s, 0.568), 0xd3a361)
      if (!low)
        for (let k = 0; k < 3; k++) {
          const d = z + b.rand(-0.174, 0.158),
            x = center(d) + s * edge(d) * b.rand(0.614, 1.148)
          const r = b.rand(0.021, 0.119)
          b.tri([x - r, 0.022, d], [x, 0.028, d + r * 0.723], [x + r, 0.023, d], b.pick(paving))
        }
    }
  }
  for (let j = 0; j < 23; j++) {
    const z = 12.792 + j * 0.459
    const x = center(z) + b.rand(-0.169, 0.184)
    if (j > 4 && j % 3 === 0) continue
    b.at([x, 0.018, z], b.rand(-0.292, 0.181), () =>
      b.box([0, 0, 0], [b.rand(0.432, 0.681), 0.023, b.rand(0.203, 0.338)], b.pick(paving), 0.008)
    )
  }
}

function planting(b: Workshop, low: boolean, clock: { value: number }, warmth: { value: number }) {
  const close: Point[] = [],
    remote: Point[] = [],
    bank: Point[] = [],
    flowers: Point[][] = [[], [], []]
  const sample = (n: number, w: number, z0: number, z1: number, size: number, result: Point[]) => {
    for (let i = 0; i < n; i++) {
      const x = b.rand(-w, w),
        z = b.rand(z0, z1)
      if (!meadow(x, z)) continue
      result.push([x, z, size * b.rand(0.708, 1.213)])
    }
  }
  sample(low ? 1171 : 2376, 14.424, 13.407, 23.678, 0.987, close)
  sample(low ? 219 : 381, 19.71, -9.71, -5.743, 0.947, close)
  sample(low ? 555 : 882, 19.441, 5.623, 15.845, 1.028, close)
  sample(low ? 3908 : 7231, 30.117, -24.347, 27.467, 1.021, remote)
  sample(low ? 288 : 733, 18.073, -8.712, -5.576, 1.008, bank)
  sample(low ? 556 : 951, 17.962, 13.022, 23.268, 0.963, bank)
  for (const side of [-1, 1]) {
    for (let i = 0; i < (low ? 126 : 268); i++) {
      const z = b.rand(13.461, 23.304),
        x = center(z) + side * (edge(z) + b.rand(-0.341, 0.494))
      bank.push([x, z, b.rand(0.627, 0.985)])
      if (b.random() < 0.427) flowers[i % 3].push([x, z, b.rand(0.79, 1.161)])
    }
    for (let i = 0; i < (low ? 37 : 92); i++) {
      const z = b.rand(6.018, 22.815),
        x = side * b.rand(13.016, 14.524)
      flowers[i % 3].push([x, z, b.rand(0.712, 1.27)])
      bank.push([x, z, b.rand(0.72, 1.143)])
    }
  }
  for (let i = 0; i < (low ? 53 : 118); i++) {
    const x = b.rand(-16.55, 16.599),
      z = b.random() < 0.489 ? b.rand(-8.14, -6.018) : b.rand(13.651, 22.636)
    if (!meadow(x, z)) continue
    for (let k = 0; k < 4; k++) {
      const v = z + b.rand(-0.252, 0.189),
        u = x + b.rand(-0.335, 0.377)
      if (meadow(u, v)) flowers[i % 3].push([u, v, b.rand(0.787, 1.526)])
    }
  }
  const ripe: Point[] = []
  const seeds = new Workshop('麦径·熟穗位置', 8034)
  for (const s of [-1, 1]) {
    for (let i = 0; i < (low ? 47 : 88); i++) {
      const z = seeds.rand(13.487, 22.871)
      ripe.push([center(z) + s * (edge(z) + seeds.rand(0.221, 0.857)), z, seeds.rand(0.884, 1.093)])
    }
    for (let i = 0; i < 19; i++)
      ripe.push([-2.993 + s * seeds.rand(0.162, 1.417), seeds.rand(22.498, 23.393), seeds.rand(0.867, 1.114)])
  }
  for (let i = 0; i < 16; i++) {
    const x = -3.791 + i * 0.102,
      z = 22.826 + 0.087 * Math.sin(2.168 * i)
    remote.push([x, z, 0.896 + 0.073 * Math.cos(i * 1.881)])
  }
  // 近摄的鸟在土路上，两步之间不能有新长出的草。抬头的鹿前方只保留一层麦穗，
  // 即使风向改变，靠近镜头的叶片也不会盖住整个画面。
  for (const plots of [close, remote, bank, ...flowers, ripe])
    for (const entry of plots) {
      const [x, z] = entry
      if (x > -4.367 && x < -1.571 && z > 19.873 && z < 22.79) {
        entry[2] = Math.min(entry[2], 0.641 + 0.21 * smooth(21.853, 22.787, z))
      }
      if (z > 17.711 && z < 19.97) {
        const mid = 1.753 + (z - 18.112) * 0.067
        const side = x > mid ? 1 : -1
        const radius = 0.544 + 0.376 * smooth(18.001, 19.522, z) + (side > 0 ? 0.208 : 0.018)
        if (Math.abs(x - mid) < radius) entry[0] = mid + side * (radius + seeds.rand(0.054, 0.272))
      }
    }
  const tall = { value: 1 },
    short = { value: 1 }
  const place = (name: Parameters<typeof crop>[0], seed: number, data: Point[], height: { value: number }) =>
    grain(b, name, seed, data, clock, earth, warmth, crop(name, seed, low), height)
  const near = [place('near', 3714, close, short), place('grass', 54655, bank, short)]
  const far = place('far', 4165, remote, tall)
  for (let i = 0; i < 3; i++) near.push(place('flower', [6851, 1913, 7394][i], flowers[i], short))
  const stalks = grain(seeds, 'near', 121, ripe, clock, earth, warmth, ears(low), short)
  b.root.add(stalks)
  near.push(stalks)
  return (distance: number) => {
    short.value = 1 - smooth(low ? 41 : 64, low ? 78 : 112, distance)
    tall.value = 1 - smooth(low ? 94 : 149, low ? 144 : 216, distance)
    for (const mesh of near) mesh.visible = short.value > 0.008
    far.visible = tall.value > 0.008
  }
}

function leafMass(b: Workshop, p: Point, r: number, h: number, greens: number[]) {
  const n = 7
  const crown: Point[] = [],
    girdle: Point[] = []
  const head = add(p, [b.rand(-0.19, 0.138) * r, h, b.rand(-0.173, 0.213) * r])
  const foot = add(p, [0.07 * r, -h * 0.691, 0.042 * r])
  for (let i = 0; i < n; i++) {
    const phi = ((i + 0.382) * tau) / n
    girdle.push(add(p, ring(phi, h * b.rand(-0.183, 0.167), r * b.rand(0.839, 1.119))))
    crown.push(add(p, ring(phi + 0.389, h * b.rand(0.379, 0.723), r * b.rand(0.471, 0.797))))
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      c = b.pick(greens)
    b.tri(foot, girdle[j], girdle[i], c, 0.486, 0.771, 0.78)
    b.tri(girdle[i], girdle[j], crown[i], c, 0.767, 0.93, 1.136)
    b.tri(crown[i], girdle[j], crown[j], b.pick(greens), 1.136, 0.889, 1.062)
    b.tri(head, crown[i], crown[j], c, 1.275, 1.169, 1.068)
  }
}

function tree(b: Workshop, x: number, z: number, size: number, fall: boolean, low: boolean) {
  b.at(
    [x, earth(x, z), z],
    b.rand(0, tau),
    () => {
      const fork: Point = [0.098, 1.933, 0.216]
      b.rod([0, -0.312, 0], fork, 0.276, walnut, 8, 0.183)
      b.rod(fork, [0.298, 3.951, 0.152], 0.184, walnut, 6, 0.086)
      const leaves = fall ? autumn : leafColors
      for (let i = 0; i < 7; i++) {
        const a = i * 2.445
        const root = add(fork, [0, 0.184 * i, 0])
        const end = add(root, ring(a, b.rand(0.913, 1.589), b.rand(0.968, 1.732)))
        const bend = add(root, ring(a + 0.148, 0.432, 1.093))
        b.rod(root, bend, 0.098, walnut, 5, 0.075)
        b.rod(bend, end, 0.076, maple, 5, 0.036)
        leafMass(b, end, b.rand(0.844, 1.461), b.rand(0.817, 1.44), leaves)
        if (!low)
          for (let j = 0; j < 3; j++) {
            const d = add(end, ring(a + (0.26 + j) * 2.02, b.rand(-0.684, 0.366), 1.026))
            leafMass(b, d, b.rand(0.376, 0.881), b.rand(0.291, 0.706), leaves)
          }
      }
      leafMass(b, [0.096, 4.488, 0.187], 1.874, 1.726, leaves)
    },
    0,
    0,
    size
  )
}

function fence(b: Workshop) {
  const edge = (x: number, z: number, length: number, yaw: number, n: number) => {
    b.at([x, 0, z], yaw, () => {
      const dx = length / n
      for (let i = 0; i <= n; i++) {
        const u = (i - n * 0.5) * dx
        const h = b.rand(0.851, 1.051)
        const wood = b.pick(timber)
        // 两翼的横木搭上后面的角柱，拐角只保留一根竖柱。
        if (yaw === 0 || Math.abs(z - u * Math.sin(yaw) - 23.05) > 0.1) {
          b.box([u, h * 0.5 - 0.031, 0], [0.124, h + 0.121, 0.127], wood)
          b.box([u, h - 0.029, 0], [0.138, 0.082, 0.141], deep)
          b.box([u, h + 0.022, 0], [0.147, 0.026, 0.153], brass)
        }
        if (i === n) continue
        for (const y of [0.253, 0.709]) {
          b.box([u + dx * 0.5, y, -0.087], [dx - 0.004, yaw === 0 ? 0.103 : 0.095, 0.071], b.pick(timber))
          b.rod([u, y, -0.136], [u, y, -0.109], 0.023, brass, 5)
        }
        if (i % 3 === 1) b.beam([u, 0.256, 0.051], [u + dx, 0.701, 0.051], 0.066, 0.038, walnut)
      }
    })
  }
  edge(0, 23.05, 28, 0, 14)
  for (const s of [-1, 1]) edge(s * 14.011, 14.282, 17.523, s * pi * 0.5, 9)
}

function milepost(b: Workshop, lights: Lamp[]) {
  const x = 2.443,
    z = 17.642
  b.block(x, z, 0.173, 0.181, -0.034, 2.852)
  b.at([x, 0, z], -0.318, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.13, 0.124],
        [0.176, 0.119],
        [0.26, 0.084],
        [2.554, 0.057],
        [2.646, 0.091],
        [2.717, 0.049],
      ],
      [deep, brass, teal, brass, deep],
      8
    )
    b.rod([0, 2.691, 0], [0, 2.964, 0], 0.024, brass, 7)
    b.rod([-0.468, 2.899, 0], [0.538, 2.899, 0], 0.017, brass, 5)
    b.tri([0.433, 3.002, 0], [0.648, 2.902, 0], [0.42, 2.764, 0], red)
    b.quad([-0.534, 2.782, 0], [-0.313, 2.844, 0], [-0.324, 2.996, 0], [-0.583, 3.017, 0], red)
    b.box([0, 2.214, 0], [0.247, 0.31, 0.25], deep)
    b.lit(() => b.box([0, 2.196, 0], [0.253, 0.213, 0.255], 0xfed48b))
    for (const s of [-1, 1]) b.box([0.075 * s, 2.159, 0], [0.019, 0.289, 0.264], brass)
    b.rod([0, 2.37, 0], [0, 2.486, 0], 0.227, teal, 8, 0.061)
    b.glow([0, 2.228, 0], 0xfbaa43, 2.87, 1.246)
    b.box([0.145, 1.465, 0], [0.994, 0.239, 0.158], deep)
    b.box([0.141, 1.466, 0.082], [0.949, 0.199, 0.018], cream)
    b.tri([-0.415, 1.468, 0.012], [-0.342, 1.597, 0.011], [-0.334, 1.344, 0.011], brass)
  })
  lights.push([x, 2.137, z, 3.733, 1.303])
}

export function field(low: boolean): Fixture {
  const b = new Workshop('归乡站·麦浪小径', 42868)
  const clock = { value: 0 },
    warmth = { value: 1 }
  const lights: Lamp[] = []
  landscape(b, low)
  const travel = planting(b, low, clock, warmth)
  fence(b)
  for (const [x, z, r, fall] of [
    [-16.87, 8.96, 0.97, 1],
    [-16.183, 17.437, 1.34, 0],
    [16.031, 13.234, 1.087, 1],
    [18.532, 20.671, 0.819, 0],
    [5.381, 25.015, 1.241, 1],
    [7.954, 25.378, 0.867, 0],
    [-10.414, 24.343, 1.173, 1],
    [-19.77, -17.671, 0.789, 0],
    [15.979, -15.916, 0.831, 1],
  ]) {
    tree(b, x, z, r, !!fall, low)
  }
  milepost(b, lights)
  const fixture = assemble(b, lights, 51, 0.132)
  return {
    ...fixture,
    update(time, night, distance = 0) {
      travel(distance)
      clock.value = time
      warmth.value = 0.924 - 0.871 * night
      fixture.update(time, night)
    },
  }
}
