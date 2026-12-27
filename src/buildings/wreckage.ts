import { type Workshop, type Point, add, mix, iron, brass, gold, pi, tau, ring, cord } from './workshop'
import { shell } from './fittings'
import { oar } from './marine'
import { PrintAtlas, type Ink, paint, script } from './printing'

const oak = 0x5d392f
const umber = 0x744332
const oldGold = 0xb8844d
const oldIron = 0x424443
const faded = 0x436669

/** 船尾原有交叉桨徽被中间的艉柱挡住。改钉在右侧的补板上，两桨前后错开。 */
export function crossedPaddles(b: Workshop) {
  b.at(
    [0.494, 1.548, 5.113],
    0,
    () => {
      b.box([0, 0, -0.074], [0.413, 0.31, 0.11], oak)
      b.box([0, 0, -0.024], [0.554, 0.627, 0.067], umber, 0.014)
      b.box([0, 0, 0.011], [0.514, 0.582, 0.023], 0x294953)
      for (const s of [-1, 1]) {
        const z = s > 0 ? 0.033 : 0.046
        const root: Point = [s * 0.194, -0.204, z]
        const end: Point = [-s * 0.146, 0.159, z]
        b.beam(root, end, 0.025, 0.02, oldGold)
        b.beam(mix(root, end, 0.743), add(end, [-s * 0.043, 0.048, 0]), 0.071, 0.019, 0xc59452, 0.005)
        for (const d of [-1, 1]) {
          const v: Point = [s * 0.231, 0.258 * d, 0.019]
          b.rod(v, add(v, [0, 0, 0.015]), 0.012, oldGold, 5)
        }
      }
      b.rod([0, 0, 0.052], [0, 0, 0.061], 0.107, oldIron, 9)
      b.rod([0, 0, 0.057], [0, 0, 0.064], 0.089, faded, 9)
      shell(b, [0, -0.017, 0.067], 0.125, 0xd4a15f)
      b.tri([-0.147, -0.29, 0.025], [-0.088, -0.221, 0.024], [-0.125, -0.29, 0.025], 0x6a483d)
    },
    0,
    -0.054
  )
}

/** 桨柄由横梁上的两道旧索夹住。桨叶最下缘压住船底破口的沙面。 */
export function stowedOar(b: Workshop) {
  const high: Point = [-0.99, 1.851, -2.889],
    low: Point = [-1.183, 0.054, -0.402]
  oar(b, high, low, 1.331)
  const contact = (z: number) => mix(high, low, (z - high[2]) / (low[2] - high[2]))
  for (const s of [-1, 1]) {
    const x = contact(-2.135)[0] + s * 0.021
    b.rope(
      [
        [x, 1.029, -2.034],
        [x, 1.154, -2.022],
        [x, 1.263, -2.017],
        [x, 1.37, -2.158],
        [x, 1.41, -2.229],
        [x, 1.352, -2.256],
        [x, 1.188, -2.267],
        [x, 1.029, -2.267],
      ],
      0.01,
      s > 0 ? cord : 0xc79559,
      5,
      true
    )
    const p: Point = [x + s * 0.067, 1.134, -2.042]
    b.rod(p, add(p, [0, 0, 0.018]), 0.019, oldIron, 6, 0.013)
  }
  b.rod([-1.104, 1.158, -2.03], [-1.016, 1.156, -2.023], 0.016, 0x885739, 5)
  b.rope(
    [
      [-1.081, 1.151, -2.023],
      [-1.102, 1.024, -1.978],
      [-1.094, 0.894, -1.957],
    ],
    0.009,
    cord,
    4
  )
}

function tag(c: Ink, w: number, h: number) {
  paint(c, w, h, '#bd9863')
  for (let i = 0; i < 42; i++) {
    c.strokeStyle = ['#a474442b', '#a46c4128', '#fae2ad36'][i % 3]
    c.lineWidth = 1 + (i % 3)
    c.beginPath()
    const y = 5 + i * 4.29
    c.moveTo(-2, y)
    c.bezierCurveTo(126, y + 7, 205, y - 4, w + 2, y + (i % 7))
    c.stroke()
  }
  c.save()
  c.translate(5, 2)
  c.strokeStyle = '#65402c'
  c.fillStyle = '#553424'
  c.lineWidth = 3
  c.strokeRect(17, 14, w - 45, h - 31)
  c.strokeRect(25, 21, w - 61, h - 45)
  c.font = 'bold 54px ' + script
  c.fillText('行李一件', 153, 70)
  c.font = 'bold 36px ' + script
  c.fillText('六月七日', 155, 128)
  c.strokeStyle = '#914734'
  c.fillStyle = '#853c29'
  c.lineWidth = 4
  c.beginPath()
  c.arc(342, 90, 54, 0, tau)
  c.stroke()
  c.lineWidth = 1.6
  c.strokeRect(31, 99, 235, 1)
  c.font = 'bold 30px ' + script
  c.fillText('编号', 342, 61)
  c.lineWidth = 5
  c.beginPath()
  c.ellipse(342, 104, 17, 20, 0.13, 0, tau)
  c.stroke()
  c.restore()
  // 海水从箱角浸过来，右边留下半枚颜色更深的蹄印。
  const stain = c.createRadialGradient(381, 162, 28, 381, 162, 109)
  stain.addColorStop(0, '#5d35294f')
  stain.addColorStop(0.79, '#6a402b17')
  stain.addColorStop(0.89, '#6b422d37')
  stain.addColorStop(1, '#6b422d00')
  c.fillStyle = stain
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(418, 143)
  c.rotate(-0.388)
  for (const sign of [-1, 1]) {
    c.fillStyle = '#573222a8'
    c.beginPath()
    c.moveTo(sign * 5, -27)
    c.quadraticCurveTo(sign * 6, 7, sign * 2, 16)
    c.bezierCurveTo(sign * 17, 29, sign * 25, -2, sign * 5, -27)
    c.fill()
  }
  c.restore()
  for (let i = 0; i < 37; i++) {
    c.fillStyle = i % 3 ? '#d9b68573' : '#71513d63'
    c.fillRect(218 + 194 * Math.sin(i * 2.519), 91 + 85 * Math.cos(i * 3.745), 7 + i * 0.604, 1.87)
  }
}

/** 风车垭的旧票上有一件编号为零的行李，箱体上的褪色戳记保留这条线索。 */
export function baggage(b: Workshop) {
  const atlas = new PrintAtlas('沉船·行李编号', 464, 208)
  const print = atlas.stamp(448, 188, tag)
  b.at([0.477, 0.368, 0], pi / 2, () => {
    for (const s of [-1, 1]) {
      const y = s * 0.217
      b.box([0, y, 0.003], [0.636, 0.048, 0.009], oak)
      b.box([s * 0.292, 0, 0.007], [0.041, 0.549, 0.015], oldIron, 0.002)
      for (const d of [-1, 1]) {
        const x = d * 0.289
        b.rod([x, y, 0.009], [x, y, 0.025], 0.013, oldGold, 6)
      }
      b.tri([s * 0.164, y + 0.021, 0.009], [s * 0.243, y + 0.011, 0.008], [s * 0.157, y - 0.024, 0.009], 0xc28b60)
    }
    b.at(
      [0.004, -0.055, 0.019],
      0,
      () => {
        b.box([0, 0, 0], [0.485, 0.223, 0.037], 0x72472e, 0.007)
        atlas.front(print, [0, 0, 0.021], 0.466, 0.196)
        atlas.mount(b)
      },
      0,
      -0.04
    )
    b.box([0, 0.239, 0.01], [0.142, 0.177, 0.024], 0x453636, 0.007)
    b.box([0, 0.224, 0.029], [0.092, 0.131, 0.028], brass, 0.009)
    b.rod([0, 0.217, 0.024], [0, 0.217, 0.048], 0.018, iron, 7)
    b.tri([0, 0.219, 0.049], [-0.014, 0.18, 0.049], [0.014, 0.18, 0.049], 0x36212c)
  })
}

/** 日记上的铜扣拴在一根金线上。纽孔和缺掉的扇贝纹留在页边。 */
export function clasp(b: Workshop) {
  const p: Point = [-0.254, 0.066, 0.144]
  b.lathe(
    p,
    [
      [0, 0.039],
      [0.006, 0.036],
    ],
    0x88602d,
    9
  )
  b.at(add(p, [0, 0.007, 0]), -0.557, () => shell(b, [0, 0, 0], 0.047, gold), -pi / 2)
  for (const s of [-1, 1]) {
    const knot = add(p, ring((s * pi) / 2, 0.006, 0.02))
    b.rod(knot, add(knot, [0, 0.003, 0]), 0.005, 0x603322, 6)
  }
  b.rope([add(p, [0, 0.007, 0.02]), add(p, [0.006, 0.014, 0.003]), add(p, [0, 0.007, -0.02])], 0.0024, cord, 4)
}

/** 两处断木保留晒白的毛刺与锈蚀的钉眼，和缠红布的可用龙骨作区分。 */
export function crackedTimber(b: Workshop, w: number, h: number, l: number, base: number, nails: boolean) {
  b.box([0, 0, 0], [w, h, l], base, 0.006)
  b.detail(() => {
    const top = h * 0.5 + 0.002
    for (const s of [-1, 1]) {
      const z = s * (l * 0.5 - 0.011)
      b.tri([w * 0.16, top, z], [w * 0.32, top, z], [w * 0.24, top, z - 0.247 * s], 0x502e20)
      b.tri([-0.352 * w, top, z], [-0.278 * w, top, z], [-0.239 * w, top, z - 0.148 * s], 0xdfa068)
      b.tri(
        [-w * 0.5 - 0.001, -h * 0.32, z],
        [-w * 0.5 - 0.001, h * 0.21, z],
        [-w * 0.5 - 0.001, h * 0.18, z - 0.093 * s],
        0x5d321e
      )
      for (let i = 0; i < 2; i++) {
        const x = s * (i * 0.319 - 0.194) * w
        const reach = l * (0.27 + 0.11 * Math.cos(i * 1.873 + s))
        b.tri(
          [x, top, z - 0.192 * s],
          [x + w * 0.057, top, z - 0.217 * s],
          [x + 0.038 * w, top, s * reach],
          i === 0 ? 0x6a4230 : 0xc38d5e
        )
      }
      if (!nails) continue
      const x = -0.048 * s
      b.box([0, top - 0.001, z - 0.176 * s], [w * 0.96, 0.004, 0.064], faded)
      b.rod([x, top, z - 0.176 * s], [x + s * 0.011, top + 0.011, z - 0.19 * s], 0.015, 0x544235, 6)
      b.tri(
        [x - 0.018, top + 0.002, z - 0.152 * s],
        [x + 0.019, top + 0.002, z - 0.158 * s],
        [x + 0.029, top, z - 0.069 * s],
        0x8e482b
      )
    }
  })
}

/** 补帆线沿旧帆片的实际两片三角形插值，随布面起伏。两侧各留一点厚度。 */
export function crossStitches(b: Workshop, [a, c, d, e]: [Point, Point, Point, Point], left: boolean) {
  function point(u: number, v: number, side: number): Point {
    const p: Point = [0.007 * side, 0, 0]
    for (let i = 0; i < 3; i++)
      p[i] +=
        u + v <= 1 ? a[i] * (1 - u - v) + c[i] * u + e[i] * v : d[i] * (u + v - 1) + c[i] * (1 - v) + e[i] * (1 - u)
    return p
  }
  for (const s of [-1, 1]) {
    for (const y of [0.052, 0.942])
      for (let i = 0; i < 3; i++) {
        const u = 0.067 + i * 0.335
        b.quad(
          point(u, y, s),
          point(u + 0.19, y + 0.027, s),
          point(u + 0.19, y + 0.043, s),
          point(u, y + 0.018, s),
          0xeed398
        )
      }
    const x = left ? 0.049 : 0.917
    for (let i = 0; i < 4; i++) {
      const v = 0.12 + 0.202 * i
      b.quad(
        point(x, v, s),
        point(x + 0.034, v, s),
        point(x + 0.062, v + 0.102, s),
        point(x + 0.029, v + 0.102, s),
        0xffe9b6
      )
    }
    const u = left ? 0.388 : 0.603
    b.tri(point(u, 0.392, s), point(u - 0.113, 0.708, s), point(u + 0.147, 0.561, s), 0x93543d)
  }
}
