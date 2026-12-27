import { type Workshop, type Point, add, pi } from '../workshop'
import { shell, flowerPot, ivy, plankScars } from '../fittings'
import { PrintAtlas, paint, script, tide } from '../printing'
import { type Lamp } from '../lamplight'
import { brass, gold, dark, deep, teal, cream, parchment, timber, red } from '../rail/shared'
import { walnut, maple, leatherBook, pendant, luggage, bouquet, teacup } from './shared'

const cx = -7.6
const front = 8.619
const back = 13.036
const roof = [0xac4025, 0xc0502a, 0xc55330, 0xc45c37, 0xa54a2b, 0xcd643b]
const panel = [0x28726d, 0x296f6a, 0x236963, 0x266156]

/** 门楣在两栋屋檐下使用同一种黄铜包角和套色搪瓷工艺。 */
export function fascia(
  b: Workshop,
  atlas: PrintAtlas,
  label: string,
  center: Point,
  width: number,
  height: number,
  tone: string,
  reverse = false
) {
  const yaw = reverse ? 0 : pi
  b.at(center, yaw, () => {
    b.box([0, 0, 0], [width + 0.17, height + 0.14, 0.134], walnut, 0.036)
    b.box([0, 0, 0.053], [width + 0.111, height + 0.084, 0.052], brass, 0.019)
    b.box([0, 0, 0.081], [width + 0.045, height + 0.038, 0.041], deep)
    for (const s of [-1, 1]) {
      b.rod(
        [s * (width * 0.5 - 0.146), height * 0.491, 0],
        [s * (width * 0.5 - 0.146), height * 0.5 + 0.296, 0],
        0.021,
        brass,
        6
      )
      b.box([s * 0.499 * width, 0, 0.106], [0.036, height, 0.023], gold)
    }
  })
  const stamp = atlas.stamp(548, 138, (c, w, h) => {
    paint(c, w, h, tone)
    c.strokeStyle = '#e2b464'
    c.lineWidth = 3
    c.strokeRect(5, 5, w - 10, h - 10)
    c.font = 'bold 83px ' + script
    c.fillStyle = '#ffeaae'
    for (let i = 0; i < label.length; i++)
      c.fillText(label[i], w * 0.17 + (i + 0.5) * ((w * 0.66) / label.length), h * 0.533)
    c.fillStyle = '#e7ae54'
    for (const u of [0.097, 0.903]) {
      const x = u * w,
        y = h * 0.5
      c.beginPath()
      c.moveTo(x - 17, y)
      c.lineTo(x, y - 14)
      c.lineTo(x + 17, y)
      c.lineTo(x, y + 14)
      c.fill()
    }
  })
  atlas.front(stamp, add(center, [0, 0, reverse ? 0.108 : -0.108]), width - 0.011, height - 0.014, yaw)
  b.block(
    center[0],
    center[2],
    width + 0.165,
    0.235,
    center[1] - height * 0.5 - 0.073,
    center[1] + height * 0.5 + 0.256
  )
}

function deck(b: Workshop) {
  b.box([cx, -0.066, 10.504], [7.473, 0.115, 5.284], 0x513129)
  for (let i = 0; i < 27; i++) {
    const x = cx + (i - 13) * 0.276
    b.box([x, -0.021, 10.455], [0.27, 0.063, 5.259], b.pick(timber))
  }
  b.box([cx, 0.003, 7.818], [7.48, 0.052, 0.109], brass)
  b.box([cx, 0.016, 9.273], [2.46, 0.013, 1.128], 0x933f2d)
  for (const s of [-1, 1]) {
    b.box([cx, 0.024, 9.273 + s * 0.431], [2.311, 0.005, 0.033], gold)
    b.box([cx + 1.123 * s, 0.025, 9.273], [0.037, 0.005, 0.897], gold)
  }
  for (let i = 0; i < 17; i++) {
    const x = cx + (i - 8) * 0.127
    b.quad([x - 0.037, 0.028, 8.925], [x, 0.028, 8.973], [x + 0.037, 0.028, 8.925], [x, 0.028, 8.885], parchment)
  }
}

function walls(b: Workshop) {
  b.box([cx, 1.721, back], [7.429, 3.456, 0.172], 0xe8c693)
  b.box([cx, 0.516, back], [7.427, 1.031, 0.207], deep)
  for (let i = 0; i < 33; i++) {
    b.box([cx + (i - 16) * 0.224, 0.541, back], [0.211, 0.838, 0.227], b.pick(panel))
  }
  for (const y of [0.137, 1.017, 2.973, 3.412]) b.box([cx, y, back], [7.475, 0.119, 0.253], deep)
  b.block(cx, back, 7.483, 0.267, -0.077, 3.503)
  for (const s of [-1, 1]) {
    const x = cx + 3.606 * s
    const z = (front + back) * 0.5
    b.box([x, 0.487, z], [0.147, 0.97, back - front], deep)
    b.box([x, 3.075, z], [0.147, 0.706, back - front], 0xe6c79c)
    for (let i = 0; i < 20; i++) b.box([x, 0.558, front + 0.129 + i * 0.216], [0.17, 0.791, 0.207], b.pick(panel))
    for (const y of [0.194, 1.014, 2.72, 3.379]) b.box([x, y, z], [0.223, 0.116, back - front], deep)
    b.box([x, 0.979, z], [0.224, 0.029, back - front], brass)
    // 侧窗分成三联木框，玻璃中的横纹留出视线通道。
    for (let i = 0; i < 3; i++) {
      const v = front + 0.731 + i * 1.467
      for (const u of [-0.69, 0, 0.69]) b.box([x, 1.879, v + u], [0.063, 1.631, 0.058], walnut)
      for (const y of [1.894, 2.36]) b.box([x, y, v], [0.074, 0.042, 1.388], walnut)
      b.lit(() => b.box([x, 2.542, v], [0.032, 0.287, 1.359], i % 2 ? 0xffc270 : 0xffdd97))
    }
    b.block(x, z, 0.228, back - front, -0.102, 3.487)
    for (let i = 0; i < 4; i++) {
      const v = front + (i * (back - front)) / 3
      b.box([x, 1.718, v], [0.204, 3.472, 0.181], teal)
      for (const y of [0.214, 2.722, 3.17]) b.box([x, y, v], [0.237, 0.093, 0.239], brass)
    }
    b.box([x, 3.393, z - 0.623], [0.218, 0.23, 5.933], deep)
    b.beam([x, 2.667, front], [x, 3.361, front - 0.944], 0.118, 0.133, walnut)
    b.beam([x - s * 0.882, 3.341, front], [x, 2.457, front], 0.147, 0.118, deep)
    b.beam([x - s * 0.832, 3.351, back], [x, 2.63, back], 0.16, 0.119, deep)
    b.box([x, 0.129, front], [0.397, 0.253, 0.367], 0x986552)
    b.block(x, front, 0.346, 0.346, -0.096, 3.466)
  }
  for (const z of [front, back]) {
    b.box([cx, 3.408, z], [7.446, 0.229, 0.264], deep)
    b.box([cx, 3.317, z], [7.47, 0.051, 0.286], brass)
  }
}

function gable(b: Workshop, low: boolean) {
  const high = 5.571,
    ridge = 10.286,
    eave = 3.51,
    reach = 3.265
  const incline = Math.atan((high - eave) / reach)
  const half = Math.hypot(high - eave, reach)
  b.block(cx, ridge, 8.354, 6.58, 3.271, 5.686)
  for (const s of [-1, 1]) {
    b.at(
      [cx, (high + eave) * 0.5, ridge + s * reach * 0.5],
      0,
      () => {
        b.box([0, 0, 0], [8.143, 0.161, half], walnut)
        for (let j = 0; j < 11; j++) {
          const d = ((j - 5) * half) / 11
          b.at(
            [0, 0.086, d],
            0,
            () => {
              b.box([0, 0, 0], [8.297, 0.071, 0.383], b.pick(roof))
              b.box([0, -0.021, s * 0.168], [8.317, 0.086, 0.057], b.pick(roof))
            },
            -s * 0.108
          )
        }
        for (let j = 0; j <= (low ? 21 : 34); j++) {
          const x = (j / (low ? 21 : 34) - 0.5) * 8.244
          b.rod([x, 0.123, -half * 0.501], [x, 0.123, half * 0.501], 0.051, b.pick(roof), 5)
        }
        b.box([0, -0.033, half * s * 0.497], [8.416, 0.231, 0.123], teal)
        b.box([0, -0.067, half * s * 0.515], [8.431, 0.044, 0.036], brass)
        for (const u of [-1, 1]) {
          b.box([4.137 * u, 0.027, 0], [0.111, 0.217, half + 0.126], deep)
          b.box([4.18 * u, 0.066, 0], [0.051, 0.039, half + 0.107], brass)
        }
      },
      s * incline
    )
    const x = cx + s * 3.609
    const peak: Point = [x, high - 0.156, ridge]
    const foot: Point = [x, 3.433, ridge]
    for (const t of [-1, 1]) {
      const corner: Point = [x, 3.467, ridge + t * 3.071]
      b.tri(peak, foot, corner, 0xe9c392)
      b.beam(peak, corner, 0.133, 0.16, deep)
      b.beam([x, 3.45, ridge + t * 1.971], [x, 4.421, ridge], 0.118, 0.13, teal)
    }
    b.beam(peak, foot, 0.183, 0.193, teal)
    b.rod([x - 0.11, 4.314, ridge], [x + 0.11, 4.314, ridge], 0.513, brass, 14)
    b.rod([x - 0.124, 4.314, ridge], [x + 0.124, 4.314, ridge], 0.45, deep, 14)
    b.at([x + s * 0.131, 4.267, ridge], s * pi * 0.5, () => shell(b, [0, 0, 0], 0.533, gold))
  }
  b.rod([cx - 4.278, 5.692, ridge], [cx + 4.278, 5.692, ridge], 0.159, 0x963c25, 8)
  for (let i = 0; i < 11; i++) {
    const x = cx + (i - 5) * 0.81
    b.box([x, 3.445, ridge], [0.132, 0.163, 6.271], deep)
    b.rod([x - 0.042, 5.69, ridge], [x + 0.036, 5.69, ridge], 0.173, 0xb74929, 8)
  }
  b.box([cx, 3.393, 7.177], [8.204, 0.228, 0.161], walnut)
  b.box([cx, 3.275, 7.16], [8.247, 0.047, 0.177], brass)
  b.box([cx, 3.387, 10.576], [7.32, 0.151, 0.152], deep)
  // 旧烟道上残留一圈铁箍，两侧用砖缝做出年代感。
  const x = cx - 2.7,
    z = 11.591
  b.box([x, 5.334, z], [0.697, 1.831, 0.639], 0x9b472e)
  for (let i = 0; i < 7; i++) {
    const y = 4.859 + 0.206 * i
    b.box([x, y, z], [0.713, 0.024, 0.663], 0xc69569)
    b.box([x + (i % 2 ? 0.165 : -0.174), y + 0.113, z], [0.023, 0.211, 0.654], 0xb5805b)
  }
  b.box([x, 6.149, z], [0.743, 0.087, 0.703], deep)
  b.box([x, 6.242, z], [0.888, 0.147, 0.862], 0xb95837)
  b.box([x, 6.33, z], [0.611, 0.062, 0.589], dark)
}

function ticketWall(b: Workshop, atlas: PrintAtlas) {
  const z = 12.799
  for (const side of [-1, 1]) {
    const x = cx + side * 2.507
    b.box([x, 1.553, z], [1.813, 2.519, 0.461], walnut)
    b.box([x, 1.618, z - 0.231], [1.612, 2.046, 0.026], dark)
    for (let i = 0; i < 5; i++) {
      b.box([x + (i - 2) * 0.404, 1.651, z - 0.241], [0.049, 2.071, 0.124], maple)
    }
    for (let j = 0; j < 6; j++) {
      const y = 0.635 + j * 0.405
      b.box([x, y, z - 0.24], [1.691, 0.058, 0.143], maple)
      if (j === 5) continue
      for (let i = 0; i < 4; i++) {
        const u = x + (i - 1.5) * 0.409
        const hue = b.pick([0x8e5131, 0x266963, 0x965039, 0x5c655c, 0xa06339])
        if (b.rand(0, 1) < 0.27) {
          for (let k = 0; k < 4; k++) {
            const h = b.rand(0.163, 0.308)
            b.box(
              [u + (k - 1.5) * 0.077, y + h / 2 + 0.033, z - 0.263],
              [0.051, h, 0.083],
              b.pick([teal, cream, red, parchment])
            )
          }
        } else {
          b.box([u, y + 0.203, z - 0.267], [0.357, 0.334, 0.067], hue)
          b.box([u, y + 0.223, z - 0.315], [0.166, 0.081, 0.017], brass)
          b.box([u, y + 0.226, z - 0.332], [0.128, 0.054, 0.021], parchment)
          b.rod([u, y + 0.113, z - 0.301], [u, y + 0.112, z - 0.376], 0.029, brass, 6)
        }
      }
    }
    b.box([x, 2.716, z], [1.881, 0.122, 0.609], teal)
    b.box([x, 2.663, z], [1.897, 0.043, 0.643], brass)
    b.box([x, 0.513, z], [1.853, 0.152, 0.59], deep)
  }
  // 透亮的拱形玻璃以贝壳为中心。对侧麦径也能看到同一扇窗。
  for (const s of [-1, 1]) {
    b.at([cx, 1.518, back + s * 0.126], s === 1 ? 0 : pi, () => {
      const frame = deep
      b.box([0, 0.391, 0], [2.817, 1.79, 0.139], frame)
      b.box([0, 0.374, 0.07], [2.674, 1.612, 0.083], brass)
      b.lit(() => b.box([0, 0.381, 0.112], [2.583, 1.539, 0.019], 0xfed39a))
      for (const x of [-0.946, -0.441, 0, 0.441, 0.946]) b.box([x, 0.381, 0.126], [0.047, 1.577, 0.074], teal)
      for (const y of [0.052, 0.766]) b.box([0, y, 0.128], [2.612, 0.042, 0.076], teal)
      b.box([0, -0.494, 0], [2.912, 0.134, 0.39], walnut)
      b.rod([0, 0.838, 0.149], [0, 0.838, 0.189], 0.404, deep, 17)
      b.rod([0, 0.838, 0.194], [0, 0.838, 0.219], 0.358, brass, 17)
      b.rod([0, 0.838, 0.223], [0, 0.838, 0.248], 0.327, teal, 17)
      shell(b, [0, 0.793, 0.252], 0.451, gold)
    })
  }
  const time = atlas.stamp(377, 388, (c, w, h) => {
    paint(c, w, h, '#174247')
    c.strokeStyle = '#e7b875'
    c.lineWidth = 4
    c.strokeRect(9, 8, w - 18, h - 16)
    c.font = 'bold 50px ' + script
    c.fillStyle = '#fce7bc'
    c.fillText('归乡时刻', w * 0.5, 58)
    c.font = 'bold 31px ' + script
    c.fillStyle = '#ffd776'
    c.fillText('开 往           发 车', w * 0.5, 123)
    c.font = 'bold 34px ' + script
    c.fillStyle = '#f1d0a6'
    for (const [i, t] of ['春  岬      06:20', '潮  港      13:15', '归  乡      19:00'].entries())
      c.fillText(t, w * 0.5, 177 + 54 * i)
    tide(c, w, h, 34, h - 5, '#184749', '#a98563')
  })
  const tx = cx + 2.446,
    tz = 10.151
  for (const s of [-1, 1]) b.box([tx + 0.656 * s, 1.271, tz], [0.101, 2.443, 0.132], deep)
  b.box([tx, 1.551, tz], [1.462, 1.506, 0.143], walnut)
  b.box([tx, 1.551, tz - 0.071], [1.377, 1.412, 0.041], brass)
  atlas.front(time, [tx, 1.55, tz - 0.099], 1.317, 1.351, pi)
  b.box([tx, 2.346, tz], [1.609, 0.132, 0.264], deep)
  b.block(tx, tz, 1.502, 0.232, -0.114, 2.45)
}

function counter(b: Workshop, atlas: PrintAtlas, low: boolean) {
  const z = 10.14
  b.box([cx, 0.457, z], [3.075, 0.874, 0.623], deep)
  b.box([cx, 0.843, z], [3.134, 0.124, 0.665], brass)
  // 台面 y=.940。正中留空八十厘米，让手里的票顺着台面递进来。
  b.box([cx, 0.899, z], [3.2, 0.082, 0.72], 0x865032, 0.015)
  for (const s of [-1, 1]) {
    b.box([cx, 0.912, z + 0.358 * s], [3.117, 0.009, 0.012], brass)
    b.box([cx + 0.978 * s, 0.941, z - 0.293], [1.113, 0.002, 0.006], gold)
    b.box([cx + 1.529 * s, 0.941, z], [0.009, 0.002, 0.596], gold)
    for (let i = 0; i < 32; i++) {
      const gap = b.rand(0.461, 1.278),
        r = b.rand(0.053, 0.253)
      // 顺着一条条不同的木纤维落笔，避免两道深浅不同的刻痕重合。
      const v = z - 0.308 + i * 0.019 + b.rand(-0.002, 0.002)
      b.tri(
        [cx + gap * s, 0.941, v],
        [cx + (gap + r) * s, 0.941, v + 0.008],
        [cx + (gap + r * 0.907) * s, 0.941, v - 0.004],
        i % 2 ? 0x9b6239 : 0x764631
      )
    }
  }
  for (let i = 0; i < 18; i++) b.box([cx + (i - 8.5) * 0.168, 0.462, z], [0.16, 0.721, 0.641], b.pick(panel))
  for (const u of [-1.501, -0.531, 0.531, 1.501]) b.box([cx + u, 0.467, z - 0.333], [0.069, 0.713, 0.046], maple)
  for (const y of [0.136, 0.172, 0.801]) b.box([cx, y, z - 0.337], [3.107, 0.023, 0.047], brass)
  b.at([cx, 0.449, z - 0.348], pi, () => shell(b, [0, 0, 0], 0.437, gold))
  b.contact([cx, 0.017, z], 2.171, 0.724, 0.511)
  b.block(cx, z, 3.2, 0.72, -0.068, 0.94)
  for (const s of [-1, 1]) {
    const x = cx + s * 2.606
    b.box([x, 0.46, z], [2.047, 0.894, 0.447], teal)
    b.box([x, 0.935, z], [2.064, 0.082, 0.498], walnut, 0.013)
    b.box([x, 0.869, z], [2.025, 0.036, 0.486], gold)
    b.block(x, z, 2.031, 0.489, -0.02, 0.985)
  }
  b.block(cx, 11.712, 7.142, 2.543, -0.064, 2.96)
  const press: Point = [cx - 1.173, 0.94, z + 0.021]
  b.at(press, pi, () => {
    b.box([0, 0.052, 0], [0.439, 0.104, 0.351], deep, 0.021)
    b.box([0, 0.136, -0.092], [0.398, 0.198, 0.132], teal, 0.027)
    b.box([0, 0.216, -0.131], [0.417, 0.109, 0.106], brass)
    b.box([0, 0.214, -0.068], [0.35, 0.072, 0.036], dark)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.069
      b.box([x, 0.214, -0.043], [0.045, 0.049, 0.016], cream)
      for (const v of [0.043, 0.116]) b.rod([x, 0.087, v], [x, 0.141, v], 0.019, brass, 6)
    }
    b.rod([0.199, 0.116, -0.081], [0.279, 0.116, -0.081], 0.031, brass, 7)
    b.rod([0.279, 0.118, -0.081], [0.279, 0.269, 0.053], 0.019, dark, 6)
    b.rod([0.273, 0.269, 0.053], [0.373, 0.269, 0.053], 0.026, walnut, 6)
  })
  teacup(b, [cx - 1.407, 0.941, z - 0.202], 0.959, deep)
  leatherBook(b, [cx + 0.924, 0.942, z + 0.087], 0.173, 0x90392b, 1.246)
  bouquet(b, [cx + 1.31, 0.943, z + 0.184], 1.201)
  b.lathe(
    [cx + 0.581, 0.942, z - 0.119],
    [
      [0, 0.087],
      [0.022, 0.088],
      [0.028, 0.051],
      [0.061, 0.049],
      [0.096, 0.027],
      [0.115, 0.019],
    ],
    [deep, gold, brass, gold, brass],
    9
  )
  b.rod([cx + 0.581, 1.056, z - 0.119], [cx + 0.581, 1.09, z - 0.119], 0.017, brass, 6)
  const slip = atlas.stamp(282, 129, (c, w, h) => {
    paint(c, w, h, '#fce4b5')
    c.strokeStyle = '#985137'
    c.lineWidth = 3
    c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = '#603621'
    c.font = 'bold 38px ' + script
    c.fillText('归乡号', w * 0.5, h * 0.302)
    c.fillStyle = '#1b554e'
    c.font = 'bold 25px ' + script
    c.fillText('七号车厢  •  靠窗', w * 0.5, h * 0.709)
  })
  for (let i = 0; i < 4; i++) {
    const p: Point = [cx - 0.629 + i * 0.011, 0.943 + i * 0.009, z - 0.075 + i * 0.018]
    b.box(p, [0.253, 0.009, 0.121], i % 2 ? cream : parchment)
    if (i === 3) atlas.front(slip, add(p, [0, 0.006, 0]), 0.252, 0.119, pi, -pi * 0.5)
  }
  b.detail(() => {
    if (!low) for (const d of [-1.097, 1.043]) plankScars(b, [cx + d, 0.903, z - 0.364], 0.731, 0.046, 4)
  })
  luggage(b, [cx - 2.564, 0.982, z], pi + 0.07, 0.957, 0x79402c)
  luggage(b, [cx - 2.67, 1.447, z], pi - 0.064, 0.713, deep)
  luggage(b, [cx - 3.134, 0.981, z - 0.02], pi + 0.171, 0.554, 0x923e29)
}

export function depot(b: Workshop, ink: PrintAtlas, lights: Lamp[], low: boolean) {
  deck(b)
  walls(b)
  gable(b, low)
  ticketWall(b, ink)
  counter(b, ink, low)
  fascia(b, ink, '售票候车', [cx, 2.939, 7.167], 2.372, 0.594, '#19474a')
  fascia(b, ink, '归乡站', [cx, 2.894, 13.245], 2.092, 0.519, '#753522', true)
  for (const s of [-1, 1]) {
    const x = cx + 2.047 * s
    pendant(b, [x, 3.34, 8.641], 0.617, 1.159)
    b.glow([x, 2.558, 8.641], 0xffb259, 2.6, 0.956)
    lights.push([x, 2.548, 8.641, 3.487, 1.524])
    b.block(x, 8.641, 0.533, 0.533, 2.397, 3.47)
    b.rod([x, 2.533, 7.087], [x, 3.471, 7.087], 0.021, brass, 5)
    b.lathe(
      [x, 2.682, 7.087],
      [
        [-0.177, 0.124],
        [-0.094, 0.186],
        [0.142, 0.177],
        [0.211, 0.082],
      ],
      [brass, 0xa84532, deep],
      9
    )
    b.lit(() => b.rod([x, 2.591, 7.087], [x, 2.784, 7.087], 0.191, 0xffd48d, 9, 0.188))
    b.glow([x, 2.68, 6.958], 0xff943f, 2.518, 0.93)
    const u = cx + 3.169 * s
    flowerPot(b, [u, 0.013, 8.869], 1.041)
    b.block(u, 8.869, 0.552, 0.552, -0.084, 1.063)
    if (!low) b.detail(() => ivy(b, [cx + 3.84 * s, 3.531, 7.025], 1.12, 0.366, pi))
  }
  pendant(b, [cx, 3.297, 10.576], 0.514, 1.183)
  b.glow([cx, 2.597, 10.579], 0xffb954, 2.031, 1.077)
  b.block(cx, 10.576, 0.596, 0.596, 2.448, 3.409)
  lights.push([cx, 2.34, 10.165, 4.532, 1.835], [cx, 1.964, 12.328, 2.854, 1.12])
}

export function postbox(b: Workshop, atlas: PrintAtlas, lights: Lamp[]) {
  const p: Point = [-3.448, 0, 9.428]
  b.at(p, pi, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.048, 0.271],
        [0.09, 0.324],
        [0.131, 0.282],
        [0.175, 0.248],
        [1.261, 0.237],
        [1.307, 0.329],
        [1.375, 0.304],
        [1.49, 0.136],
        [1.521, 0.063],
      ],
      [dark, deep, brass, 0xb5432d, brass, red, 0x973225, brass],
      12
    )
    b.box([0, 1.113, 0.216], [0.376, 0.138, 0.136], brass, 0.017)
    b.box([0, 1.113, 0.283], [0.323, 0.058, 0.022], dark, 0.007)
    b.box([0, 1.208, 0.241], [0.434, 0.048, 0.161], deep)
    b.box([0, 0.559, 0.183], [0.335, 0.54, 0.093], brass, 0.017)
    b.box([0, 0.559, 0.216], [0.301, 0.495, 0.067], 0x942f22, 0.015)
    b.box([0.102, 0.559, 0.262], [0.047, 0.092, 0.032], brass)
    b.contact([0, 0.014, 0], 0.533, 0.538, 0.508)
  })
  const mark = atlas.stamp(192, 96, (c, w, h) => {
    paint(c, w, h, '#f3d9a1')
    c.fillStyle = '#8c2c1e'
    c.font = 'bold 64px ' + script
    c.fillText('邮政', w / 2, h * 0.536)
  })
  b.box(add(p, [0, 0.904, -0.231]), [0.294, 0.158, 0.046], brass, 0.009)
  atlas.front(mark, add(p, [0, 0.904, -0.26]), 0.274, 0.137, pi)
  b.block(p[0], p[2], 0.557, 0.572, -0.111, 1.533)
  lights.push([-3.551, 1.872, 8.973, 2.171, 0.772])
  const base: Point = [-3.757, 2.341, 9.419]
  b.rod(base, add(base, [0.469, 0, 0]), 0.036, deep, 6)
  b.lathe(
    add(base, [0.413, -0.231, 0]),
    [
      [0.021, 0.113],
      [0.102, 0.171],
      [0.18, 0.047],
      [0.242, 0.039],
    ],
    [deep, brass, deep],
    7
  )
  b.lit(() => b.rod(add(base, [0.413, -0.358, 0]), add(base, [0.413, -0.193, 0]), 0.096, 0xffdb9c, 7, 0.116))
  b.glow(add(base, [0.413, -0.243, 0]), 0xffbd62, 1.859, 0.924)
}
