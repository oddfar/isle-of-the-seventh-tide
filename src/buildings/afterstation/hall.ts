import { Workshop, type Point, add, pi } from '../workshop'
import { PrintAtlas, paint, script, tide } from '../printing'
import { brass, gold, deep, teal, dark, red, cream } from '../rail/shared'
import { type Lamp } from '../lamplight'
import { type Fixture, assemble, maple, walnut, luggage, postFinial } from './shared'
import { depot, postbox } from './depot'
import { orangery } from './orangery'
import { flowerPot, crate, lantern } from '../fittings'

function courtyard(b: Workshop, atlas: PrintAtlas, lights: Lamp[], low: boolean) {
  // 双面路牌设在南北两屋之间，行走线仍从中间直通麦田和车门。
  const x = 2.519,
    z = 11.823
  postFinial(b, x, z, 2.868)
  b.block(x, z, 0.179, 0.182, -0.034, 2.887)
  const signs = [
    ['归乡月台', '#1d4d4a'],
    ['花房茶铺', '#80472e'],
    ['售票候车', '#1d4d4a'],
    ['麦田小径', '#86522e'],
  ]
  for (const [i, [msg, color]] of signs.entries()) {
    const yaw = [pi * 0.071, -pi * 0.664, pi, pi * 0.967][i]
    const y = 2.367 - i * 0.204
    const s = i === 2 ? 1 : -1
    const d = 0.511 * s
    const at: Point = [x + d * Math.cos(yaw), y, z - d * Math.sin(yaw)]
    b.at(at, yaw, () => {
      b.box([0, 0, 0], [0.961, 0.183, 0.09], maple)
      b.box([0, 0, 0], [0.936, 0.169, 0.104], i % 2 ? walnut : teal)
      for (const f of [-1, 1])
        b.tri([s * 0.457, 0.096, f * 0.034], [s * 0.457, -0.102, f * 0.034], [s * 0.655, -0.002, f * 0.034], brass)
      b.rod([-0.416 * s, 0.012, -0.066], [-0.416 * s, 0.012, 0.066], 0.024, gold, 5)
    })
    const stamp = atlas.stamp(262, 57, (c, w, h) => {
      paint(c, w, h, color)
      c.fillStyle = '#ffebb3'
      c.font = 'bold 43px ' + script
      c.fillText(msg, w * 0.5, h * 0.546)
    })
    for (const f of [-1, 1])
      atlas.front(
        stamp,
        add(at, [0.057 * f * Math.sin(yaw), 0, 0.057 * f * Math.cos(yaw)]),
        0.838,
        0.143,
        yaw + (f > 0 ? 0 : pi)
      )
  }
  b.block(x - 0.176, z, 0.98, 0.528, 1.643, 2.584)
  lantern(b, [x, 3.012, z], 0.809)
  lights.push([x, 2.824, z, 3.572, 1.125])
  const p = (u: number): Point => [
    -4.039 + 7.976 * u,
    3.835 - 0.713 * Math.sin(pi * u),
    8.712 + 0.016 * Math.sin(pi * 3 * u),
  ]
  b.rope(
    Array.from({ length: 25 }, (_, j) => p(j / 24)),
    0.018,
    dark,
    5
  )
  for (let i = 0; i < 15; i++) {
    const q = p((i + 0.5) / 15)
    b.rod(q, add(q, [0, -0.076, 0]), 0.023, brass, 5)
    b.lit(() =>
      b.lathe(
        q,
        [
          [-0.186, 0.027],
          [-0.147, 0.062],
          [-0.089, 0.053],
          [-0.064, 0.024],
        ],
        i % 2 ? 0xffd66c : 0xffe6a3,
        6
      )
    )
    if (i % 3 === 1) b.glow(add(q, [0, -0.127, 0]), 0xffa634, 1.498, 1.074)
  }
  b.block(0, 8.703, 7.982, 0.117, 2.916, 3.981)
  const colors = [teal, cream, red, 0x446268, 0xd99047]
  if (!low)
    b.moving(
      '候车庭·手缝小旗',
      () => {
        for (let i = 1; i < 15; i++) {
          const u = i / 15,
            c = colors[i % 5]
          const a = p(u - 0.021),
            d = p(u + 0.021),
            v = add(p(u), [-0.026, -0.283, 0.072])
          b.tri(a, v, d, c, 1.158, 0.694, 0.958)
          b.tri(a, add(v, [0, 0.027, -0.004]), add(a, [0.024, 0, -0.004]), cream)
        }
      },
      (time, rest, out) => {
        for (let i = 0; i < rest.length; i += 3) {
          const h = Math.max(0, rest[i + 2] - 8.734)
          const u = 3.127 * time + 2.106 * rest[i]
          out[i] = rest[i] + h * 0.757 * Math.sin(u)
          out[i + 1] = rest[i + 1] + h * (0.557 + 0.214 * Math.cos(u * 1.29))
          out[i + 2] = rest[i + 2] + h * 1.446 * Math.cos(u)
        }
      }
    )
}

/** 候车室外停着一辆刚卸下两只旧箱子的行李手推车。 */
function porter(b: Workshop, low: boolean) {
  const x = -12.796,
    z = 8.338,
    yaw = 0.236
  b.block(x, z, 0.893, 2.061, -0.156, 1.323, yaw)
  b.at([x, 0.008, z], yaw, () => {
    b.box([0, 0.297, 0], [0.741, 0.117, 1.53], deep)
    for (let j = 0; j < 6; j++) b.box([0, 0.36, (j - 2.5) * 0.251], [0.769, 0.059, 0.239], maple)
    for (const s of [-1, 1]) {
      const u = 0.351 * s
      b.rope(
        [
          [u, 0.391, 0.656],
          [u, 0.854, 0.73],
          [u, 1.038, 1.036],
        ],
        0.035,
        deep,
        6
      )
      b.rod([u, 0.952, 0.961], [u, 1.096, 1.124], 0.046, walnut, 6)
      for (const d of [-1, 1]) {
        const v = d * 0.543
        b.rod([u - 0.083, 0.186, v], [u + 0.084, 0.186, v], 0.169, dark, 10)
        b.rod([u, 0.186, v], [u + s * 0.093, 0.186, v], 0.112, brass, 8)
      }
    }
    b.rod([-0.372, 0.836, 0.719], [0.371, 0.836, 0.719], 0.032, brass, 6)
    luggage(b, [0, 0.389, -0.448], pi + 0.029, 0.998, 0x8c4a31)
    luggage(b, [0.036, 0.881, -0.409], pi - 0.064, 0.631, teal)
    crate(b, [0, 0.388, 0.253], 0.048, 0.73)
    if (!low) flowerPot(b, [0.097, 0.872, 0.246], 0.609)
    b.contact([0, 0.014, 0], 0.917, 1.106, 0.544)
  })
}

export function hall(low: boolean): Fixture {
  const b = new Workshop('归乡站·售票房与玻璃花房', 338434)
  const ink = new PrintAtlas('站牌、茶牌与票根', 1536, 1024)
  const lights: Lamp[] = []
  depot(b, ink, lights, low)
  orangery(b, ink, lights, low)
  postbox(b, ink, lights)
  courtyard(b, ink, lights, low)
  porter(b, low)
  const road = ink.stamp(238, 49, (c, w, h) => {
    paint(c, w, h, '#fae2ad')
    c.fillStyle = '#2e5243'
    c.font = 'bold 37px ' + script
    c.fillText('归乡站', w * 0.524, h * 0.547)
    tide(c, w, h, 7, h * 1.12, '#f1d8a6', '#9a7a4c')
  })
  ink.front(road, [2.555, 1.465, 17.777], 0.861, 0.174, -0.318)
  ink.mount(b)
  return assemble(b, lights, low ? 33 : 51, 0.334)
}
