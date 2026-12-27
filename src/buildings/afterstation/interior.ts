import { type Workshop, type Point, add, pi, brass, gold } from '../workshop'
import { floorY, deep, teal, cream, dark, timber, red, stripe } from '../rail/shared'
import { paneCenters, left, right } from '../rail/coach'
import { shell, bottle } from '../fittings'
import { type Lamp } from '../lamplight'
import { PrintAtlas, script, paint, tide } from '../printing'
import { luggage, leatherBook, pendant, teacup, bouquet, walnut, alabaster, pad, covers } from './shared'
import { strawHat, supper } from './sundries'
import { prints } from './prints'

/** 旅客坐姿以这张窗边座垫为准。外壳的七号窗仍与原结局对齐。 */
export const reserved: Point = [2.295, 0.5, 0.892]
export const latch: Point = [2.554, 1.103, 1.242]

function seat(b: Workshop, x: number, z: number, forward: number, tone: number, low: boolean, special = false) {
  b.at([x, 0, z], forward > 0 ? 0 : pi, () => {
    b.box([0, 0.233, 0], [0.514, 0.347, 0.711], walnut, low ? 0 : 0.026)
    b.box([0, 0.398, 0], [0.589, 0.046, 0.781], 0x773421)
    b.box([0, 0.456, 0], [0.586, 0.088, 0.786], tone, 0.032)
    const back = special ? -0.32 : -0.271
    b.at(
      [back, 0.842, 0],
      0,
      () => {
        b.box([0, 0, 0], [0.128, 0.858, 0.784], tone, 0.044)
        b.box([0, 0.292, 0], [0.141, 0.212, 0.537], 0xf1d3a0, low ? 0 : 0.023)
        b.box([0, -0.214, 0], [0.135, 0.011, 0.763], 0xcf8353)
        b.box([0.073, 0.237, 0], [0.006, 0.016, 0.529], 0xa8895d)
        for (const s of [-1, 1]) {
          b.box([0.036, 0, s * 0.377], [0.052, 0.762, 0.043], 0xcb7851, low ? 0 : 0.012)
          if (!low || special) b.rod([0.054, 0.143, 0.212 * s], [0.074, 0.146, 0.212 * s], 0.014, brass, 5)
        }
      },
      0,
      0.062
    )
    for (const s of [-1, 1]) {
      b.box([0.048, 0.422, s * 0.385], [0.42, 0.022, 0.023], 0xe8a369)
      if (special) continue
      b.box([0.018, 0.623, 0.395 * s], [0.471, 0.047, 0.049], woodDark, low ? 0 : 0.012)
      b.rod([0.211, 0.244, 0.391 * s], [0.211, 0.605, 0.395 * s], 0.013, brass, 5)
      b.rod([-0.184, 0.385, 0.391 * s], [-0.184, 0.605, 0.395 * s], 0.013, brass, 5)
    }
    b.box([0.259, 0.293, 0], [0.022, 0.032, 0.679], brass)
  })
}

const woodDark = 0x5b382e

function seatingBay(b: Workshop, x: number, s: number, dining: boolean, low: boolean, index: number) {
  const z = s * 0.905
  const tone = dining ? 0x296b6b : pad[index % 4]
  if (dining) {
    const place: Point = [x, 0.773, z]
    b.rod([x, 0.061, z], [x, 0.771, z], 0.05, brass, 7)
    b.box(place, [0.47, 0.062, 0.76], walnut, 0.013)
    b.box(add(place, [0, 0.034, 0]), [0.453, 0.017, 0.737], alabaster)
    b.box(add(place, [0, 0.046, 0]), [0.159, 0.006, 0.757], 0xa2492e)
    b.rod([x, 0.038, z], [x, 0.092, z], 0.127, dark, 8)
    if (!low || index % 2 === 0) {
      teacup(b, [x - 0.113, 0.824, z - 0.124 * s], 0.78)
      teacup(b, [x + 0.114, 0.824, z - 0.124 * s], 0.78)
      bouquet(b, [x, 0.824, z + 0.214 * s], 0.76)
    }
    for (const t of [-1, 1]) seat(b, x + t * 0.493, z, -t, tone, low)
  } else {
    for (const t of [-1, 1]) seat(b, x + t * 0.465, z, -t, tone, low)
  }
  b.block(x, z, 1.646, 0.858, -0.07, 1.302)
  b.contact([x, 0.047, z], 0.891, 0.513, 0.433, 9)
}

function fabric(b: Workshop, x: number, side: number, special: boolean, diner: boolean) {
  const tone = diner ? 0x468d84 : 0xb55835
  for (const sign of [-1, 1]) {
    const p = (u: number, v: number): Point => [
      x + sign * (0.616 - u * (special ? 0.083 : 0.129 + Math.abs(v - 0.471) * 0.282)),
      1.019 + 1.052 * v + 0.025 * Math.cos(17.24 * u),
      side * (1.297 - 0.044 * Math.sin(u * 19.01) - 0.032 * Math.abs(v - 0.382)),
    ]
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        const a = i / 6,
          c = (i + 1) / 6,
          u = j * 0.5,
          v = (j + 1) * 0.5
        b.quad(p(a, u), p(c, u), p(c, v), p(a, v), i % 2 ? tone : diner ? 0x4e9388 : 0xd77942, 0.739, 1.108)
      }
    b.box([x + sign * 0.533, 1.502, side * 1.253], [0.154, 0.039, 0.096], brass, 0.009)
    b.rod([x + sign * 0.469, 1.517, side * 1.189], [x + sign * 0.469, 1.479, side * 1.194], 0.022, gold, 6)
  }
}

function ceiling(b: Workshop, lights: Lamp[], primary: boolean) {
  b.box([-3.39, 2.411, 0], [14.557, 0.111, 2.833], 0xc99566)
  b.block(-3.39, 0, 14.57, 3.126, 2.315, 3.089)
  for (const s of [-1, 1]) {
    stripe(b, left + 0.081, right - 0.082, 2.295, s * 0.972, 0.116, 0.706, walnut)
    stripe(b, left + 0.091, right - 0.072, 2.249, s * 0.613, 0.067, 0.042, gold)
    stripe(b, left + 0.091, right - 0.072, 2.24, s * 0.674, 0.098, 0.058, deep)
    stripe(b, left + 0.164, right - 0.127, 2.087, s * 1.089, 0.061, 0.464, 0x743c26)
    stripe(b, left + 0.164, right - 0.127, 2.156, s * 0.852, 0.037, 0.039, brass)
    b.block(-3.392, 1.149 * s, 14.517, 0.554, 2.019, 2.411)
  }
  for (const [i, x] of paneCenters.entries()) {
    if (!primary && i === 5) continue
    for (const s of [-1, 1]) {
      b.rod([x, 2.086, s * 0.873], [x, 2.271, s * 0.873], 0.019, brass, 5)
      b.beam([x, 2.213, s * 0.654], [x, 2.104, s * 1.146], 0.026, 0.028, dark)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = -9.531 + i * 3.018
    b.box([x, 2.317, 0], [0.132, 0.074, 1.267], woodDark)
    pendant(b, [x, 2.317, 0], 0.066, 0.79)
    lights.push([x, 1.931, 0, 2.986, 1.44])
    if (i === 1 || i === 4) b.glow([x, 2.075, 0], 0xffb555, 1.679, 0.692)
  }
  lights.push([0, 1.951, 0, 2.369, 1.367])
}

function parquet(b: Workshop, primary: boolean) {
  const pitch = (right - left) / 47
  for (let i = 0; i < 47; i++) {
    const x = left + (i + 0.5) * pitch
    b.box([x, floorY - 0.021, 0], [pitch - 0.004, 0.042, 2.686], b.pick(timber))
  }
  b.box([-3.386, 0.04, 0], [14.436, 0.008, 0.981], primary ? 0x8c3426 : 0x225d5e)
  for (const s of [-1, 1]) {
    stripe(b, left + 0.107, right - 0.112, 0.044, 0.417 * s, 0.004, 0.019, 0xe8ac5a)
    stripe(b, left + 0.107, right - 0.112, 0.044, 0.378 * s, 0.004, 0.008, 0xeccb88)
    stripe(b, left + 0.107, right - 0.112, 0.044, 0.455 * s, 0.004, 0.017, 0x513638)
    for (let i = 0; i < 28; i++) {
      const x = -10.371 + i * 0.508
      const p: Point = [x, 0.047, 0.316 * s]
      b.quad(add(p, [-0.052, 0, 0]), add(p, [0, 0, 0.026]), add(p, [0.052, 0, 0]), add(p, [0, 0, -0.026]), 0xde9959)
    }
  }
  b.box([0, 0.044, 0.863], [1.458, 0.012, 0.846], 0x9a442c)
  for (const s of [-1, 1]) b.box([s * 0.668, 0.052, 0.864], [0.028, 0.009, 0.809], gold)
}

function galleryCases(b: Workshop, low: boolean, primary: boolean) {
  const shelf = 2.122
  for (let j = 0; j < 5; j++) {
    const x = paneCenters[j] + 0.239
    const z = (j % 2 === 0 ? -1 : 1) * 1.092
    b.box([x, shelf + 0.066, z], [0.652, 0.131, 0.314], covers[(j + (primary ? 1 : 3)) % 5], 0.024)
    for (const i of [-1, 1]) b.box([x + 0.224 * i, shelf + 0.066, z], [0.035, 0.133, 0.326], brass)
    if (!low && j !== 2) {
      b.rod([x - 0.57, shelf + 0.059, z], [x - 0.38, shelf + 0.059, z], 0.067, cream, 7)
    }
  }
  if (primary) {
    luggage(b, [-5.913, 0.047, -0.908], 0.043, 1.203, 0x79502c)
    luggage(b, [-6.005, 0.628, -0.907], -0.028, 0.741, 0x376f72)
    b.box([-5.912, 0.387, -1.207], [1.102, 0.743, 0.161], 0x704132)
    strawHat(b, low)
    b.block(-5.996, -0.924, 1.49, 0.834, 0.03, 1.873)
    b.contact([-5.933, 0.046, -0.899], 0.681, 0.457, 0.456)
  }
}

function service(b: Workshop, ink: PrintAtlas, low: boolean) {
  b.box([0, 0.527, -0.983], [2.943, 0.966, 0.643], deep)
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * 0.191
    b.box([x, 0.533, -0.656], [0.184, 0.883, 0.041], j % 2 ? 0x346766 : 0x2d5952)
  }
  b.box([0, 0.966, -0.976], [3.024, 0.071, 0.73], walnut, 0.014)
  b.box([0, 1.003, -0.657], [3.012, 0.013, 0.036], gold)
  b.box([0, 0.17, -0.637], [2.984, 0.061, 0.061], brass)
  for (const x of [-1.304, -0.671, 0, 0.671, 1.304]) b.box([x, 0.521, -0.634], [0.024, 0.741, 0.021], brass)
  b.at([0, 0.555, -0.617], 0, () => shell(b, [0, 0, 0], 0.318, gold))
  b.box([0, 1.598, -1.228], [1.636, 0.664, 0.09], walnut)
  b.box([0, 1.604, -1.174], [1.524, 0.563, 0.034], teal)
  const menu = ink.stamp(732, 260, (c, w, h) => {
    paint(c, w, h, '#134047')
    c.fillStyle = '#ffdc96'
    c.font = 'bold 64px ' + script
    c.fillText('归乡号  ·  夜餐', w * 0.5, h * 0.248)
    c.font = 'bold 47px ' + script
    c.fillStyle = '#f9edca'
    c.fillText('椰汁　杨梅　香煎海鱼', w * 0.5, h * 0.529)
    c.font = 'bold 24px ' + script
    c.fillStyle = '#ffcb92'
    c.fillText('本车的鱼先由厨师尝过，厨师目前健在。', w * 0.5, h * 0.744)
    tide(c, w, h, 37, h * 1.036, '#194e55', '#c69864')
  })
  ink.front(menu, [0, 1.604, -1.152], 1.479, 0.527)
  b.block(0, -0.941, 3.081, 0.731, -0.012, 1.21)
  b.block(0, -1.221, 1.741, 0.231, 1.186, 2.023)
  bouquet(b, [1.209, 1.003, -0.948], 0.937)
  for (let i = 0; i < 2; i++) teacup(b, [-1.028 + i * 0.227, 1.007, -0.836], 0.911, i % 2 ? deep : red)
  supper(b)
  if (!low) {
    for (let i = 0; i < 3; i++) bottle(b, [0.514 + 0.176 * i, 1.008, -1.107], 0.631 + i * 0.055, covers[i], true)
    leatherBook(b, [0.493, 1.007, -0.789], 0.074, 0x913429, 0.98)
  }
}

function seatTag(b: Workshop, ink: PrintAtlas) {
  const stamp = ink.stamp(214, 81, (c, w, h) => {
    paint(c, w, h, '#f2cd88')
    c.strokeStyle = '#724631'
    c.lineWidth = 4
    c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = '#3a3023'
    c.font = 'bold 53px ' + script
    c.fillText('许 汐', w * 0.5, h * 0.519)
  })
  b.box([2.037, 0.782, 0.478], [0.263, 0.113, 0.029], dark, 0.007)
  ink.front(stamp, [2.029, 0.782, 0.461], 0.249, 0.097, pi)
}

/** 车厢内以正中为通道，两头保留一节空玄关。主角专座不装扶手和对座。 */
export function interior(b: Workshop, lights: Lamp[], primary: boolean, low: boolean) {
  const ink = new PrintAtlas(primary ? '车窗座·名牌与窗间画' : '六号车·夜餐牌与窗间画', 1024, 640)
  parquet(b, primary)
  ceiling(b, lights, primary)
  galleryCases(b, low, primary)
  for (const [i, x] of paneCenters.entries()) {
    for (const s of [-1, 1]) {
      const special = primary && s === 1 && i === 5
      fabric(b, x, s, special, !primary)
      if (primary && s === -1 && i === 2) continue
      if (special) {
        seat(b, reserved[0], reserved[2], 1, pad[0], low, true)
        b.block(2.293, 0.913, 0.687, 0.849, 0.035, 1.329)
        seatTag(b, ink)
        continue
      }
      if (primary && s === -1 && i === 5) {
        b.box([2.873, 0.204, -1.163], [1.25, 0.331, 0.172], walnut)
        b.block(2.873, -1.163, 1.28, 0.219, -0.049, 0.47)
        continue
      }
      if (!primary && i === 4 && s === -1) {
        luggage(b, [x, 0.047, -0.899], 0.039, 1.082, covers[1])
        b.block(x, -0.927, 1.23, 0.816, 0.01, 0.776)
        continue
      }
      seatingBay(b, x, s, !primary, low, i)
    }
  }
  if (!primary) service(b, ink, low)
  // 同一画布还容纳窗间版画，避免为每一道木框额外提交材质。
  prints(b, ink, primary)
  ink.mount(b)
}
