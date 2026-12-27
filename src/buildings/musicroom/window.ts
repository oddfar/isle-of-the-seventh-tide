import * as T from 'three'
import { Workshop, type Point, add, pi, tau } from '../workshop'
import { lampShells, lantern, shell } from '../fittings'

const deck = 0x875332,
  warm = 0xd6a356,
  navy = 0x173b40,
  brown = 0x633f2c
const cream = 0xffe6bd,
  brass = 0xb98645
const boards = [0x275958, 0x245150, 0x285652, 0x1f4d4a, 0x2a5a55]

/** 开窗净宽五米七，底沿比桌面高十二厘米。窗外由另一层独立造景。 */
export function cabin(b: Workshop) {
  for (const s of [-1, 1]) {
    const x = s * 3.642
    // 墙面只看得到内侧。暗色衬板封住远处的细缝，板材只保留临空面。
    b.box([x, 1.525, 1.36], [0.064, 4.77, 4.978], navy)
    for (let i = 0; i < 27; i++) {
      const z = -0.978 + i * 0.181
      const u = x - 0.048 * s
      const a = z - 0.089 * s,
        d = z + 0.089 * s
      b.quad(
        [u, -0.86, a],
        [u, -0.86, d],
        [u, 3.91, d],
        [u, 3.91, a],
        boards[(3 * i + (s < 0 ? 1 : 0)) % boards.length],
        0.89,
        1
      )
      if (i % 3 === 0) b.box([x - 0.119 * s, 0.29, z], [0.003, 0.009, 0.009], brass)
    }
    for (const y of [-0.365, 0.29, 2.07, 3.721]) b.box([x - s * 0.077, y, 1.35], [0.081, 0.065, 4.854], deck, 0.008)
    for (const z of [-1.05, 0.094, 1.56, 3.705]) {
      b.box([x - s * 0.047, 1.525, z], [0.142, 4.761, 0.143], brown, 0.008)
      b.box([x - s * 0.122, 1.53, z], [0.009, 4.642, 0.078], deck)
    }
    const p: Point = [x - s * 0.406, 1.351, 0.377]
    b.rod([p[0], p[1] + 0.246, p[2]], [p[0], 2.103, p[2]], 0.006, brass, 5)
    b.beam([p[0], 2.097, p[2]], [x, 2.097, p[2]], 0.053, 0.066, deck, 0.004)
    lantern(b, p, 0.731)
    lampShells(b, p, 0.731)
  }
  // 最远拉开时相机可升到三米一五。四面收口到房梁后方，移动端的上下边缘也不露出室外底色。
  for (let i = 0; i < 27; i++) {
    const z = -0.967 + i * 0.185
    b.quad(
      [-3.661, -0.818, z + 0.091],
      [3.661, -0.818, z + 0.091],
      [3.661, -0.818, z - 0.091],
      [-3.661, -0.818, z - 0.091],
      [0x704128, 0x845234, 0x6a4830, 0x744934, 0x825131][i % 5]
    )
  }
  b.box([0, -0.927, 1.36], [7.39, 0.071, 4.956], brown)
  b.box([0, 3.872, 1.36], [7.33, 0.102, 4.971], navy)
  b.box([0, 1.51, 3.73], [7.322, 4.735, 0.118], navy)
  for (const z of [-0.95, 0.528, 1.961, 3.418]) b.box([0, 3.747, z], [7.291, 0.149, 0.158], brown, 0.008)
  b.box([0, -0.385, -1.092], [7.322, 0.916, 0.113], navy)
  b.box([0, 3.111, -1.092], [7.322, 1.522, 0.113], navy)
  b.box([-3.475, 1.21, -1.092], [0.346, 2.45, 0.113], navy)
  b.box([3.107, 1.21, -1.092], [0.986, 2.45, 0.113], navy)
  const jambs = [-3.501, -3.351, 2.671, 2.857, 3.043, 3.229, 3.415, 3.601]
  for (const [i, x] of jambs.entries())
    b.box([x, 1.526, -1.024], [i < 2 ? 0.148 : 0.184, 4.69, 0.048], boards[i % 5], 0.002)
  for (let i = 0; i < 33; i++) {
    const x = -3.17 + i * 0.177
    b.quad(
      [x - 0.087, 2.431, -0.985],
      [x + 0.087, 2.431, -0.985],
      [x + 0.087, 3.843, -0.985],
      [x - 0.087, 3.843, -0.985],
      boards[i % 5],
      0.95,
      0.72
    )
  }
  b.box([0, 2.561, -0.961], [7.176, 0.063, 0.034], brown, 0.004)
  b.box([0, 3.426, -0.954], [7.173, 0.132, 0.064], deck, 0.005)
  for (let i = 0; i < 33; i++) {
    const x = -3.17 + i * 0.177
    b.quad(
      [x - 0.087, -0.819, -0.964],
      [x + 0.087, -0.819, -0.964],
      [x + 0.087, 0.034, -0.964],
      [x - 0.087, 0.034, -0.964],
      b.pick(boards),
      0.83,
      0.97
    )
  }
  b.box([-0.35, 0.018, -1.033], [5.878, 0.116, 0.176], brown, 0.012)
  b.box([-0.35, 0.081, -1.021], [5.907, 0.078, 0.316], deck, 0.009)
  b.box([-0.35, 0.103, -0.862], [5.81, 0.008, 0.003], warm)
  b.box([-0.35, 0.066, -0.862], [5.81, 0.019, 0.005], navy)
  b.box([-0.35, 2.407, -1.026], [5.875, 0.114, 0.18], deck, 0.008)
  b.box([-0.35, 2.398, -0.93], [5.868, 0.023, 0.02], warm, 0.001)
  for (const x of [-3.264, -2.846, 1.651, 2.564]) {
    const w = x === -3.264 || x === 2.564 ? 0.128 : 0.071
    b.box([x, 1.234, -1.075], [w, 2.232, 0.119], deck, 0.006)
    b.box([x, 1.234, -1.01], [w * 0.73, 2.2, 0.018], navy, 0.002)
    b.box([x - 0.168 * w, 1.234, -0.999], [w * 0.098, 2.2, 0.005], warm)
    for (const y of [0.137, 2.336]) {
      b.box([x, y, -1.064], [w + 0.036, 0.032, 0.149], brass, 0.003)
      b.box([x, y, -0.985], [w * 0.54, 0.006, 0.009], warm)
    }
  }
  // 旧黄铜窗扣、轨道和有晒痕的内沿。
  for (const z of [-1.104, -1.017]) b.box([-0.35, 0.124, z], [5.696, 0.008, 0.012], brass, 0.002)
  for (let i = 0; i < 61; i++) {
    const x = b.rand(-3.13, 2.42)
    b.tri(
      [x, 0.1207, -0.93],
      [x + b.rand(0.025, 0.146), 0.1207, -0.928],
      [x, 0.1207, -0.926],
      b.pick([0xa26b3a, 0x694229]),
      0.64,
      1,
      0.75
    )
  }
  for (const x of [-2.711, -0.943, 0.407, 1.502]) {
    b.box([x, 0.126, -0.95], [0.158, 0.012, 0.054], brass, 0.002)
    b.box([x, 0.143, -0.957], [0.034, 0.028, 0.03], warm, 0.002)
    b.rod([x, 0.158, -0.957], [x + 0.059, 0.169, -0.938], 0.008, brass, 6)
    b.rod([x + 0.043, 0.166, -0.947], [x + 0.071, 0.171, -0.934], 0.011, warm, 6)
    for (const s of [-1, 1]) b.rod([x + s * 0.055, 0.129, -0.949], [x + s * 0.055, 0.135, -0.949], 0.005, brown, 6)
  }
  b.rod([-3.211, 2.392, -0.796], [2.52, 2.392, -0.796], 0.019, brass, 10)
  for (const x of [-3.205, 2.505]) {
    b.rod([x, 2.392, -1.017], [x, 2.392, -0.795], 0.021, brass)
    b.rod([x, 2.392, -0.825], [x, 2.392, -0.771], 0.037, warm, 8)
  }
}

/** 用实际起伏的褶皱和缝边代替整块透明贴图。上端套环处的位移恒为零。 */
function curtain(b: Workshop, side: number) {
  const origin = side < 0 ? -3.187 : 2.487
  const sideName = side < 0 ? '西窗薄纱' : '东窗薄纱'
  const bottom = side < 0 ? 0.138 : 0.152
  const start = 2.348
  const at = (u: number, v: number): Point => {
    const f = 1 - v
    const width = 0.724 - 0.207 * Math.sin(f * pi) + 0.122 * f * f
    const a = 4.5 * tau * u + 0.344 * f
    const x = origin - side * (u * width + 0.075 * Math.sin(f * pi * 0.714) + 0.016 * f)
    const y = bottom + (start - bottom) * v + 0.032 * f * (0.6 * Math.cos(1.7 * pi * u) + 0.4 * Math.cos(a))
    const z = -0.796 + 0.059 * Math.cos(a) + 0.045 * f + 0.094 * f * f
    return [x, y, z]
  }
  for (let i = 0; i <= 9; i++) {
    const a = at(i / 9, 1)
    b.at([a[0], 2.376, -0.796], pi / 2, () => b.loop([0, 0, 0], 0.041, 0.0047, brass, 9, 4), pi / 2)
  }
  b.moving(
    sideName,
    () => {
      const ys = [
        0, 0.011, 0.021, 0.027, 0.059, 0.068, 0.071, 0.11, 0.21, 0.317, 0.432, 0.565, 0.671, 0.772, 0.855, 0.94,
        0.974, 0.987, 1,
      ]
      for (let i = 0; i < ys.length - 1; i++) {
        for (let j = 0; j < 28; j++) {
          const a = j / 28,
            d = (j + 1) / 28
          const base = ys[i],
            top = ys[i + 1]
          const color = [2, 5, 16].includes(i)
            ? 0x9c6632
            : [0, 1, 3, 4, 17].includes(i)
              ? 0x488882
              : j === 27
                ? 0xeac88d
                : cream
          const gain = 0.817 + 0.22 * Math.cos(a * 4.5 * tau + 0.3)
          b.quad(at(a, base), at(d, base), at(d, top), at(a, top), color, gain, gain + 0.038)
        }
      }
    },
    (t, rest, out) => {
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          f = Math.min(1, Math.max(0, (start - rest[i + 1]) / (start - bottom)))
        const w = f * f
        const lift = 0.48 + 0.31 * Math.sin(t * 0.92 + side) + 0.17 * Math.sin(t * 1.721 + side + f)
        const wave = Math.sin(x * 11 + t * 1.02 + f * 2.7)
        out[i] = x + side * w * (0.024 * wave - 0.042 * lift)
        out[i + 1] = rest[i + 1] + (0.009 * wave + 0.046 * lift) * w
        out[i + 2] = rest[i + 2] + (0.034 * wave + 0.118 * lift) * w
      }
    }
  )
  const cloth = b.root.getObjectByName(sideName) as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>
  cloth.castShadow = false
  cloth.material.transparent = true
  cloth.material.opacity = 0.754
  cloth.material.depthWrite = false
  cloth.material.forceSinglePass = true
}

function windbell(b: Workshop) {
  const p: Point = [-2.084, 0.915, -0.82]
  b.rod([p[0], 2.394, p[2]], [p[0], p[1], p[2]], 0.0033, 0x9b4835, 4)
  b.at(p, 0, () => {
    const z: Point = [0, 0, 0]
    b.lathe(
      z,
      [
        [-0.128, 0.074],
        [-0.117, 0.076],
        [-0.104, 0.059],
        [-0.041, 0.049],
        [-0.023, 0.024],
        [-0.019, 0.011],
        [0, 0.008],
      ],
      [warm, brass, 0x225d5b, 0x307872, brass, 0x8c5729],
      12,
      0,
      false
    )
    b.loop([0, -0.099, 0], 0.059, 0.003, brass, 12)
    b.moving(
      '悬铃的绛色短笺',
      () => {
        b.rod([0, -0.061, 0], [0, -0.192, 0], 0.0023, 0xb35a34, 4)
        b.lathe(
          [0, -0.138, 0],
          [
            [-0.013, 0.005],
            [0, 0.02],
            [0.016, 0.005],
          ],
          warm,
          9
        )
        b.box([0, -0.252, 0], [0.055, 0.128, 0.002], 0xbc4933)
        b.box([0, -0.306, 0.0012], [0.055, 0.007, 0.0011], warm)
        shell(b, [0, -0.251, 0.002], 0.027, 0xffcf78)
      },
      (t, rest, data) => {
        const turn = 0.24 * Math.sin(t * 1.688) + 0.065 * Math.cos(t * 2.733)
        const tilt = 0.093 * Math.sin(t * 1.09 + 0.911)
        for (let i = 0; i < rest.length; i += 3) {
          const y = rest[i + 1] + 0.062
          data[i] = rest[i] - Math.sin(turn) * y
          data[i + 1] = -0.062 + Math.cos(turn) * Math.cos(tilt) * y
          data[i + 2] = rest[i + 2] + Math.sin(tilt) * y
        }
      }
    )
  })
}

export function curtains(b: Workshop) {
  curtain(b, -1)
  curtain(b, 1)
  windbell(b)
}

/** 杯口水汽用带渐隐边缘的薄带。海风只改变末端，根部留在杯中。 */
export function air(b: Workshop, cup: Point, drive: { amount: number }) {
  const name = '白瓷杯·茶烟'
  b.at(add(cup, [0, 0.069, 0]), 0, () =>
    b.moving(
      name,
      () => {
        for (const x of [-0.013, 0.009]) {
          const p = (u: number, s: number): Point => [x + s * (0.006 + 0.011 * u), 0.147 * u, x * 0.39]
          for (let j = 0; j < 14; j++)
            for (let s = -1; s < 1; s++) {
              const u = j / 14,
                v = (j + 1) / 14
              b.quad(p(u, s), p(u, s + 1), p(v, s + 1), p(v, s), cream)
            }
        }
      },
      (t, raw, out) => {
        for (let i = 0; i < raw.length; i += 3) {
          const u = raw[i + 1] / 0.147,
            f = raw[i + 2] * 284
          const x = raw[i] - 0.013 * u + 0.011 * Math.sin(t * 1.61 + u * 5.7 + f) * u
          const center = raw[i + 2] / 0.39
          out[i] = center + (x - center) * (1 - u * u * 0.52) - 0.013 * u
          out[i + 1] = raw[i + 1] * (0.916 + 0.091 * Math.sin(t * 1.77 + f + u))
          out[i + 2] = raw[i + 2] + u * 0.009 * Math.cos(t * 1.183 + f + u * 3.1)
        }
      },
      true
    )
  )
  const steam = b.root.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  const position = steam.geometry.getAttribute('position')
  const rgba: number[] = []
  for (let i = 0; i < position.count; i++) {
    const u = position.getY(i) / 0.147
    const alpha =
      Math.abs(position.getX(i) - position.getZ(i) / 0.39) < 0.001 ? Math.sin(u * pi) * (0.947 - 0.41 * u) : 0
    rgba.push(1, 0.93, 0.834, alpha)
  }
  steam.geometry.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  steam.material.transparent = true
  steam.material.opacity = 0.211
  steam.material.depthWrite = false
  steam.material.forceSinglePass = true
  b.animate((t, night) => {
    steam.material.opacity = 0.178 + 0.046 * night + 0.022 * Math.sin(t * 1.11) + 0.02 * drive.amount
  })
}
