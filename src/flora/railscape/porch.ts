import { Workshop } from '../../buildings/workshop'
import { rng } from '../../engine/math'

const wood = 0x613e30,
  frame = 0x855937,
  shade = 0x352e39
const awnings = [0xa7432f, 0x30706d, 0xc17a36, 0x425976, 0x744d4b]
const linen = [0xeeb667, 0xc75741, 0x95b5b4, 0xffedb2]

/** 沿街瓦房的门廊。摊棚、花箱和晒在楼上的衣物由门牌位置决定。 */
export function porch(
  b: Workshop,
  x: number,
  z: number,
  w: number,
  d: number,
  floors: number,
  near: boolean,
  low: boolean
) {
  const rand = rng(Math.round(x * 117.3 + z * 373.47))
  const side = w * 0.5,
    front = -d * 0.5,
    count = Math.max(2, Math.floor(w / 2.39))
  const door = (0.5 / count) * w - side,
    store = rand() < 0.42
  const color = awnings[Math.floor(rand() * awnings.length)]
  if (!near) {
    if (store) {
      b.quad(
        [-side, 2.77, front - 0.16],
        [side, 2.77, front - 0.16],
        [side, 2.11, front - 1.11],
        [-side, 2.11, front - 1.11],
        color,
        0.72,
        1.14
      )
      b.quad(
        [-side, 2.11, front - 1.11],
        [side, 2.11, front - 1.11],
        [side, 1.89, front - 1.11],
        [-side, 1.89, front - 1.11],
        color,
        0.85,
        0.67
      )
    }
    if (!low && floors > 1 && rand() > 0.47) {
      const y = 3.12 * (floors - 1) + 0.77
      b.box([0, y, front - 0.56], [w * 0.84, 0.221, 1.29], 0x72594e)
      b.box([0, y + 0.87, front - 1.17], [w * 0.84, 0.121, 0.11], shade)
      for (let j = 0; j <= 4; j++)
        b.box([(j * 0.25 - 0.5) * w * 0.816, y + 0.39, front - 1.14], [0.094, 0.95, 0.11], shade)
    }
    return
  }
  b.box([door, -1.621, front - 0.77], [2.28, 3.4, 1.684], 0x968171)
  b.box([door, -1.84, front - 1.37], [2.42, 3.31, 0.93], 0x765d53)
  b.box([door + 0.42, 1.16, front - 0.237], [0.13, 0.098, 0.124], 0xb58a5b)
  b.box([door, 1.84, front - 0.229], [0.93, 0.74, 0.048], shade)
  b.lit(() => b.box([door, 1.86, front - 0.251], [0.81, 0.61, 0.038], 0xffca79))
  b.box([door, 1.86, front - 0.279], [0.081, 0.68, 0.069], wood)
  b.box([door + 0.98, 2.16, front - 0.16], [0.27, 0.41, 0.19], shade)
  b.lit(() => b.box([door + 0.98, 2.16, front - 0.264], [0.213, 0.33, 0.23], 0xffb05c))
  b.box([door + 0.98, 2.414, front - 0.214], [0.379, 0.101, 0.39], frame)
  const outer = side - 0.391,
    inner = door + 1.16
  if (store) {
    for (let i = 0; i < 8; i++) {
      const left = inner + (i / 8) * (outer - inner),
        right = inner + ((i + 1) / 8) * (outer - inner)
      const tint = i % 2 ? 0xf9dbac : color
      b.quad(
        [left, 2.86, front - 0.147],
        [right, 2.86, front - 0.147],
        [right, 2.49, front - 1.18],
        [left, 2.49, front - 1.18],
        tint,
        0.82,
        1.14
      )
      b.quad(
        [left, 2.49, front - 1.18],
        [right, 2.49, front - 1.18],
        [right, 2.19, front - 1.18],
        [left, 2.19, front - 1.18],
        tint
      )
    }
    b.box([(outer + inner) * 0.5, 0.431, front - 0.61], [outer - inner, 0.91, 0.884], frame)
    b.box([(outer + inner) * 0.5, 0.947, front - 0.61], [outer - inner + 0.18, 0.121, 0.916], 0x97633e)
    for (const q of [outer, inner]) b.box([q, 1.32, front - 1.08], [0.096, 2.57, 0.097], wood)
  } else {
    for (let j = 1; j < count; j++) {
      const u = ((j + 0.5) / count) * w - side
      b.box([u, 0.791, front - 0.281], [1.68, 0.373, 0.42], color)
      for (let i = 0; i < 9; i++) {
        const a = u - 0.71 + 0.166 * i,
          h = 1.09 + 0.19 * rand()
        b.tri(
          [a - 0.17, 0.966, front - 0.27],
          [a + 0.09, 0.966, front - 0.27],
          [a + 0.13, h, front - 0.61],
          0x7d9a41,
          0.77,
          0.94,
          1.1
        )
        if (i % 3)
          b.tri(
            [a - 0.13, h - 0.08, front - 0.5],
            [a + 0.11, h + 0.14, front - 0.53],
            [a + 0.13, h - 0.04, front - 0.694],
            i % 2 ? 0xffaa44 : 0xe75e4c
          )
      }
    }
  }
  if (floors < 2 || low) return
  const top = 3.12 * (floors - 1) + 0.715
  b.box([0, top, front - 0.67], [w * 0.87, 0.211, 1.54], 0x785542)
  b.box([0, top + 0.956, front - 1.43], [w * 0.87, 0.134, 0.129], frame)
  for (let i = 0; i <= 8; i++) {
    const u = (i / 8 - 0.5) * w * 0.855
    b.box([u, top + 0.49, front - 1.41], [0.089, 0.978, 0.094], wood)
    if (i === 0 || i === 8)
      b.beam([u, top - 0.921, front - 0.071], [u, top - 0.169, front - 1.33], 0.128, 0.104, wood)
  }
  if (rand() < 0.42) {
    b.box([0, top + 1.91, front - 1.29], [w * 0.86, 0.067, 0.067], shade)
    for (const s of [-1, 1]) b.box([s * w * 0.422, top + 1.46, front - 1.29], [0.085, 0.94, 0.085], wood)
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.47) * 0.98,
        v = top + 0.96 + 0.37 * rand()
      const tint = linen[(i + count) % 4]
      b.quad(
        [u - 0.34, top + 1.91, front - 1.31],
        [u + 0.34, top + 1.91, front - 1.31],
        [u + 0.42, v, front - 1.5],
        [u - 0.294, v + 0.069, front - 1.52],
        tint,
        1.06,
        0.76
      )
    }
  }
}
