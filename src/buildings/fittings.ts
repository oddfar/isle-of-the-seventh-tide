import {
  Workshop,
  type Point,
  add,
  sub,
  mul,
  mix,
  cross,
  norm,
  ring,
  pi,
  tau,
  gold,
  brass,
  iron,
  rim,
  cord,
  dark,
  timber,
  drift,
} from './workshop'

/** 随处可见的线索。贝壳有七片，摆件、挂帘和神龛都采用这一纹样。 */
export function shell(b: Workshop, at: Point, size: number, color = gold) {
  b.at(
    at,
    0,
    () => {
      for (let i = -3; i <= 3; i++) {
        const t = i * 0.305
        const l = 0.87 - 0.017 * i * i
        const p = (a: number, r: number, z: number): Point => [Math.sin(a) * r, Math.cos(a) * r - 0.32, z]
        const a = p(t, 0.04, 0.045)
        const lft = p(t - 0.15, l, 0.01)
        const apex = p(t, l + 0.06, 0.09)
        const rgt = p(t + 0.15, l, 0.01)
        b.tri(a, lft, apex, color, 0.55, 0.86, 1)
        b.tri(a, apex, rgt, color, 0.55, 0.95, 0.68)
      }
      b.tri([-0.21, -0.38, 0], [0, -0.17, 0.1], [0.21, -0.38, 0], color, 0.73, 1, 0.73)
    },
    0,
    0,
    size
  )
}

export function lantern(b: Workshop, at: Point, scale = 1, tint = 0xffdf8d) {
  b.at(
    at,
    0,
    () => {
      const zero: Point = [0, 0, 0]
      b.lit(() =>
        b.lathe(
          zero,
          [
            [-0.155, 0.113],
            [0.13, 0.171],
          ],
          tint,
          6,
          pi / 6
        )
      )
      b.lathe(
        zero,
        [
          [-0.265, 0.026],
          [-0.223, 0.047],
          [-0.181, 0.134],
          [-0.146, 0.134],
        ],
        [brass, iron, rim],
        6,
        pi / 6
      )
      b.lathe(
        zero,
        [
          [0.109, 0.2],
          [0.145, 0.2],
          [0.253, 0.053],
          [0.289, 0.046],
        ],
        [brass, iron, gold],
        6,
        pi / 6
      )
      for (let i = 0; i < 6; i++) {
        const a = pi / 6 + (i * tau) / 6
        b.rod(ring(a, -0.15, 0.118), ring(a, 0.13, 0.174), 0.014, iron, 4, 0.017, false)
      }
      b.at([0, 0.326, 0], 0, () => b.loop(zero, 0.046, 0.012, brass, 8, 4), pi / 2)
      b.glow(zero, 0xff9d42, 2.45, 1.24)
    },
    0,
    0,
    scale
  )
}

/** 六棱提灯各玻璃面的贝壳窗贴。灯罩斜率和内切面距离按灯座的实物尺寸计算。 */
export function lampShells(b: Workshop, at: Point, scale: number) {
  b.at(
    at,
    0,
    () => {
      for (let i = 0; i < 6; i++)
        b.at([0, 0, 0], (i * pi) / 3 + pi / 6, () => {
          b.at([0, -0.0178, 0.126], 0, () => shell(b, [0, 0, 0], 0.0814, 0x91512e), 0.1745)
        })
    },
    0,
    0,
    scale
  )
}

/** 弧形桶腹由独立木箍板围合，留深凹槽，顶盖的纹理与桶身不同方向。 */
export function barrel(b: Workshop, at: Point, scale = 1, closed = true) {
  b.at(
    at,
    b.rand(0, pi),
    () => {
      const n = 12
      const base: Point = [0, 0, 0]
      const profile: [number, number][] = [
        [0, 0.348],
        [0.21, 0.384],
        [0.48, 0.404],
        [0.75, 0.384],
        [0.96, 0.344],
      ]
      b.lathe(
        base,
        [
          [0, 0.332],
          [0.48, 0.396],
          [0.903, 0.338],
        ],
        dark,
        n
      )
      for (let i = 0; i < n; i++) {
        const color = b.pick(drift)
        const point = (k: number, a: number) => ring((tau * (i + a)) / n, profile[k][0], profile[k][1])
        for (let k = 1; k < profile.length; k++) {
          b.quad(
            point(k - 1, 0.98),
            point(k - 1, 0.02),
            point(k, 0.02),
            point(k, 0.98),
            color,
            0.69 + k * 0.06,
            0.85 + k * 0.05
          )
        }
        b.quad(
          point(4, 0.98),
          point(4, 0.02),
          ring((tau * i) / n, 0.956, 0.31),
          ring((tau * (i + 1)) / n, 0.956, 0.31),
          color,
          1.25
        )
      }
      for (const [y, r] of [
        [0.12, 0.386],
        [0.482, 0.418],
        [0.835, 0.384],
      ]) {
        b.lathe(
          base,
          [
            [y - 0.043, r],
            [y + 0.029, r],
            [y + 0.04, r - 0.021],
          ],
          [iron, rim],
          n,
          0,
          false
        )
      }
      if (closed) {
        for (let i = -2; i <= 2; i++) {
          const a = Math.max(-0.318, i * 0.13 - 0.063),
            c = Math.min(0.318, i * 0.13 + 0.063)
          const sa = Math.sqrt(0.32 ** 2 - a * a),
            sc = Math.sqrt(0.32 ** 2 - c * c)
          b.quad([a, 0.91, -sa], [a, 0.91, sa], [c, 0.91, sc], [c, 0.91, -sc], b.pick(drift), 0.76, 0.92)
        }
        b.lathe(
          [0.17, 0.906, 0.1],
          [
            [0, 0.045],
            [0.03, 0.04],
          ],
          0x68423a,
          7
        )
      }
    },
    0,
    0,
    scale
  )
}

export function crate(b: Workshop, at: Point, yaw = 0, scale = 1) {
  b.at(
    at,
    yaw,
    () => {
      b.box([0, 0.32, 0], [0.84, 0.59, 0.64], 0x583a34)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          b.box([0, 0.117 + i * 0.196, 0.329 * side], [0.83, 0.18, 0.052], b.pick(drift))
        }
        b.beam([-0.36, 0.084, 0.379 * side], [0.36, 0.517, 0.379 * side], 0.097, 0.04, 0xc28b60)
        for (const end of [-1, 1]) {
          b.box([0.378 * end, 0.328, 0.356 * side], [0.087, 0.644, 0.09], 0xb08561)
        }
        b.box([0, 0.326 + 0.286 * side, 0], [0.86, 0.072, 0.735], 0xb18054)
        b.box([0.414 * side, 0.33, 0], [0.039, 0.542, 0.612], 0x915e45)
      }
      for (let i = -1; i <= 1; i++) b.box([0.266 * i, 0.65, 0], [0.25, 0.022, 0.696], b.pick(timber))
    },
    0,
    0,
    scale
  )
}

/** 枝叶折出中脊，两面亮度不同。每个叶尖按位置向外、向阳。 */
export function leaf(b: Workshop, start: Point, end: Point, width: number, side: Point, color: number) {
  const d = sub(end, start)
  const q = mul(norm(cross(d, side)), width)
  const h = add(mix(start, end, 0.38), mul(side, width * 0.5))
  const a = add(mix(start, end, 0.31), q)
  const c = sub(mix(start, end, 0.31), q)
  b.tri(start, a, h, color, 0.63, 0.87, 0.97)
  b.tri(start, h, c, color, 0.63, 0.98, 1.12)
  b.tri(a, end, h, color, 0.88, 1.24, 1)
  b.tri(h, end, c, color, 1, 1.25, 1.1)
}

export function ivy(b: Workshop, at: Point, length: number, spread: number, yaw = 0, tilt = 0) {
  const greens = [0x659730, 0x94bb37, 0xc1cf46, 0x73a326, 0x5c8929, 0xa2c72e]
  b.at(
    at,
    yaw,
    () => {
      for (let j = -1; j <= 1; j++) {
        const n = Math.round(length * b.rand(5, 7.3) * (j ? 0.65 : 1))
        const trail: Point[] = []
        for (let i = 0; i <= n; i++) {
          const u = i / n
          const base: Point = [
            j * (1 - 0.55 * u) * spread * 0.66 + Math.sin(2.4 * j + i * 0.84) * 0.096,
            -i * 0.164,
            Math.cos(0.92 * i + j * 2.5) * 0.067 + 0.064,
          ]
          trail.push(base)
          const k = (1 - 0.49 * u) * b.rand(0.87, 1.37)
          for (const sign of [-1, 1]) {
            const end = add(base, mul([sign * b.rand(0.13, 0.28), b.rand(-0.34, -0.09), b.rand(0.02, 0.21)], k))
            leaf(b, base, end, b.rand(0.095, 0.155) * k, [0.12, 0.37, 1], b.pick(greens))
          }
        }
        b.rope(trail, 0.017, 0x64842c, 3)
      }
    },
    tilt
  )
}

export function flowerPot(b: Workshop, at: Point, scale = 1, flowers = true) {
  b.at(
    at,
    b.rand(0, pi),
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.191],
          [0.337, 0.28],
          [0.355, 0.315],
          [0.408, 0.311],
          [0.413, 0.26],
        ],
        [0x9b4831, 0x904635, 0xd86942, 0xffbc75],
        9,
        0,
        false
      )
      b.lathe(
        [0, 0, 0],
        [
          [0.366, 0.27],
          [0.4, 0.272],
        ],
        0x59362e,
        9
      )
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4
        const p = ring(a, 0.39, b.rand(0.04, 0.155))
        const q = ring(a, b.rand(0.465, 0.93), b.rand(0.201, 0.51))
        const center = add(mix(p, q, 0.4), [0, 0.082, 0])
        leaf(b, p, q, b.rand(0.044, 0.119), [0, 1, 0], b.pick([0x4e9734, 0x93bd38, 0x6da534, 0x4b8c2f]))
        if (flowers && i % 2 === 0) {
          const top = add(mix(p, q, 0.98), [0, 0.175, 0])
          b.rod(center, top, 0.009, 0x619c36, 3, 0.006, false)
          const color = b.pick([0xfffaf0, 0xfff9ed, 0xffe6d9, 0xff9634])
          b.at(
            top,
            a,
            () => {
              for (let j = 0; j < 5; j++) {
                const t = (j * tau) / 5
                b.quad(
                  [0, 0.002, 0],
                  ring(t - 0.49, 0.027, 0.084),
                  ring(t, 0.041, 0.109),
                  ring(t + 0.49, 0.027, 0.084),
                  color,
                  0.9,
                  1.18
                )
              }
              b.rod([0, 0.003, 0], [0, 0.029, 0], 0.035, 0xffb129, 5, 0.024)
            },
            b.rand(-0.32, 0.74)
          )
        }
      }
    },
    0,
    0,
    scale
  )
}

/** 四角各系住一根绳，网眼跟随绳的张力，边缘缀有软木浮球。 */
export function net(b: Workshop, at: Point, width: number, height: number, yaw: number, sag = 0.39) {
  b.at(at, yaw, () => {
    const point = (u: number, v: number): Point => [
      (u - 0.5) * width * (1 - 0.17 * v),
      -height * v - 4 * u * (1 - u) * (sag + v * 0.14),
      0.017 + Math.sin(u * pi) * 0.19 + v * 0.042,
    ]
    const n = Math.max(5, Math.round(width * 5.2))
    const m = Math.max(4, Math.round(height * 4.6))
    for (let i = 0; i <= m; i++) {
      const edge = i === 0 || i === m
      const pts = Array.from({ length: n + 1 }, (_, j) => point(j / n, i / m))
      b.rope(pts, edge ? 0.023 : 0.01, edge ? cord : 0xe9d2ac, edge ? 5 : 3)
    }
    for (let i = 0; i <= n; i++) {
      const edge = i === 0 || i === n
      const pts = Array.from({ length: m + 1 }, (_, j) => point(i / n, j / m))
      b.rope(pts, edge ? 0.026 : 0.01, edge ? cord : 0xefd5ad, edge ? 5 : 3)
      if (i % 2 === 0 && !edge) {
        const p = point(i / n, 0)
        b.lathe(
          p,
          [
            [-0.067, 0.048],
            [-0.044, 0.063],
            [0.04, 0.063],
            [0.062, 0.04],
          ],
          [0xbe5c39, 0xffefc6, 0xb65b39],
          6
        )
      }
    }
    for (let i = 0; i < 2; i++) {
      const [x] = point(i, 0)
      b.rod([x, 0, -0.09], [x, 0.03, 0.11], 0.036, iron)
      b.rope(
        [
          [x, 0.026, 0.081],
          [x + 0.057, -0.093, 0.085],
          [x + 0.052, -0.27, 0.064],
        ],
        0.018,
        cord,
        4
      )
    }
  })
}

/** 鱼头朝局部 +X，脊背朝 +Y。 */
export function fish(b: Workshop, at: Point, yaw: number, scale = 1, dried = false, pitch = 0, roll = 0) {
  const back = dried ? 0xa56844 : 0x487891
  const side = dried ? 0xd69160 : 0x83aebc
  const belly = dried ? 0xf3ce8e : 0xd2ddda
  const fin = dried ? 0x943d2e : 0xe3754d
  b.at(
    at,
    yaw,
    () => {
      const body = [
        [-0.235, 0.016],
        [-0.146, 0.065],
        [0.04, 0.093],
        [0.154, 0.069],
        [0.22, 0.011],
      ]
      let last: Point[] = []
      for (const [x, r] of body) {
        const pts: Point[] = [
          [x, r, 0],
          [x, r * 0.4, r * 0.5],
          [x, -r * 0.45, r * 0.5],
          [x, -r, 0],
          [x, -r * 0.45, -r * 0.5],
          [x, r * 0.4, -r * 0.5],
        ]
        if (last.length) {
          for (let i = 0; i < 6; i++) {
            const j = (i + 1) % 6
            b.quad(last[i], pts[i], pts[j], last[j], [back, side, belly, belly, side, back][i])
          }
        }
        last = pts
      }
      b.quad([-0.211, 0, 0], [-0.32, 0.083, -0.014], [-0.299, 0, 0], [-0.32, -0.085, 0.016], fin)
      b.tri([-0.09, 0.065, 0], [-0.067, 0.134, 0], [0.029, 0.077, 0], fin)
      b.rod([0.142, 0.02, -0.041], [0.142, 0.02, 0.041], 0.015, 0x252031, 6)
    },
    pitch,
    roll,
    scale
  )
}

/** 瓶口和瓶肩留小高光，不使用需要排序的透明玻璃。 */
export function bottle(b: Workshop, at: Point, scale: number, color: number, label = false) {
  b.at(
    at,
    b.rand(-0.43, 0.43),
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.065],
          [0.017, 0.078],
          [0.17, 0.078],
          [0.212, 0.037],
          [0.263, 0.035],
          [0.27, 0.046],
          [0.292, 0.046],
          [0.298, 0.033],
          [0.319, 0.034],
        ],
        [color, color, color, color, color, color, color, 0xbd8050],
        7
      )
      if (label) {
        b.lathe(
          [0, 0, 0],
          [
            [0.056, 0.081],
            [0.141, 0.081],
          ],
          0xf5db9d,
          7,
          0,
          false
        )
        b.box([0, 0.101, 0.079], [0.032, 0.042, 0.004], 0xaa4936)
      }
    },
    0,
    0,
    scale
  )
}

export function plankScars(b: Workshop, at: Point, w: number, h: number, count: number, rotate = false) {
  b.at(
    at,
    0,
    () => {
      const cuts: [number, number, number, number][] = []
      for (let i = 0; i < count; i++) {
        const cx = b.rand(-0.33, 0.33) * w
        const cy = b.rand(-0.38, 0.38) * h
        const s = b.rand(0.025, 0.13) * w
        const t = Math.min(b.rand(0.007, 0.015), 0.06 * h)
        const k = b.rand(-0.01, 0.01)
        const tone = b.pick([0x75452f, 0x684235, 0xcf9662, 0xca9266])
        // 错开前后两道刨痕，避免同一深度的异色木纹相互盖住。保留后续随机种子的顺序。
        const half = Math.max(Math.abs(k), t)
        if (cuts.some(([x, y, a, d]) => Math.abs(cx - x) < s + a && Math.abs(cy - y) < half + d)) continue
        cuts.push([cx, cy, s, half])
        b.tri([cx - s, cy + k, 0], [cx + s, cy - k, 0], [cx + s * 0.24, cy + t, 0], tone)
      }
    },
    0,
    rotate ? pi / 2 : 0
  )
}
