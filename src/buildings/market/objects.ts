import * as T from 'three'
import { Workshop, type Point, add, ring, mix, pi, tau, gold, brass, iron, cord, drift } from '../workshop'
import { fish, shell } from '../fittings'
import { height } from '../../world/terrain'
import { locations } from '../../world/atlas'
import { toWorld } from '../../engine/math'
import type { PrintAtlas } from '../printing'
import type { Lamp } from '../lamplight'
import { priceCard } from './print'

export const blue = 0x1c5466
export const green = 0x297979
export const warm = 0xffe6b7
export const brick = 0xc64934
export const wood = 0x77412e
export const ochre = 0xc08345
export const tar = 0x523429

export type Market = { b: Workshop; cloth: PrintAtlas; lamps: Lamp[] }
const base = height(...locations.stall)
export const floor = (x: number, z: number) => height(...toWorld(x, z, ...locations.stall, 0.15)) - base

/** 木架支腿直接落在坡面上。碰撞盒仍然以摊位的统一基面为原点。 */
export function leg(b: Workshop, x: number, z: number, top: number, r = 0.073) {
  const y = floor(x, z)
  b.lathe(
    [x, 0, z],
    [
      [y - 0.19, r * 1.14],
      [top, r * 0.977],
    ],
    b.pick(drift),
    7
  )
  b.detail(() => {
    b.lathe(
      [x, y, z],
      [
        [0.069, r * 1.132],
        [0.092, r * 1.197],
        [0.182, r * 1.183],
        [0.198, r * 1.139],
      ],
      [wood, iron, ochre],
      7,
      0,
      false
    )
    b.lathe(
      [x, top, z],
      [
        [-0.156, r * 1.023],
        [-0.14, r * 1.144],
        [-0.116, r * 1.19],
        [-0.091, r * 1.102],
        [-0.067, r * 1.184],
        [-0.045, r * 1.131],
        [-0.037, r * 0.977],
      ],
      [wood, cord, ochre, cord, ochre, cord],
      7,
      0,
      false
    )
    b.rod([x, y + 0.131, z], [x, y + 0.131, z + r * 1.23], 0.024, brass, 5)
  })
}

/** 空心竹筐，外层把斜编的米黄篾条压在横纬上，里层留炭色筐影。 */
export function creel(
  b: Workshop,
  at: Point,
  size: number,
  full: '鱼' | '贝' | '空' | '海带' | '杨梅' = '空',
  yaw = 0
) {
  b.at(
    at,
    yaw,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.211],
          [0.021, 0.239],
          [0.269, 0.354],
          [0.316, 0.362],
          [0.346, 0.352],
          [0.344, 0.319],
          [0.286, 0.321],
          [0.067, 0.226],
        ],
        [0x93633a, 0xb5793e, 0x966037, 0xf1ba6d, 0xc3894e, 0x9a622b, 0x784327],
        12
      )
      for (const y of [0.071, 0.176, 0.261]) {
        const r = 0.238 + 0.47 * (y - 0.016)
        b.lathe(
          [0, y, 0],
          [
            [0, r],
            [0.019, r + 0.008],
          ],
          0xd49d54,
          12,
          0,
          false
        )
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        const p = (j: number, t: number) => ring(a + t * 0.483 + j, 0.026 + t * 0.241, 0.243 + 0.113 * t)
        for (let j = 0; j < 3; j++) {
          const s = j / 3,
            t = (j + 1) / 3
          b.quad(p(-0.062, s), p(0.062, s), p(0.062, t), p(-0.062, t), j % 2 ? 0xd69654 : 0xe6b463)
        }
      }
      for (const sign of [-1, 1]) {
        const x = sign * 0.324
        b.rope(
          [
            [x, 0.267, -0.089],
            [x * 1.098, 0.394, -0.064],
            [x * 1.131, 0.409, 0.05],
            [x, 0.271, 0.101],
          ],
          0.019,
          cord,
          4
        )
      }
      if (full === '空') return
      b.lathe(
        [0, 0, 0],
        [
          [0.268, 0.294],
          [0.313, 0.321],
        ],
        full === '杨梅' ? 0x7d2633 : 0x735337,
        9
      )
      if (full === '鱼') {
        for (let i = 0; i < 3; i++)
          fish(b, [0, 0.36 + 0.026 * (i % 2), (i - 1) * 0.142], i % 2 === 0 ? 0.016 : pi - 0.061, 0.909, false, 1.36)
      } else if (full === '贝') {
        for (let i = 0; i < 11; i++) {
          const p = ring(i * 2.39, 0.36 + 0.108 * (1 - i / 11), Math.sqrt(i / 11) * 0.266)
          b.at(
            p,
            i * 0.877,
            () => shell(b, [0, 0, 0], 0.162, [0xf4a168, 0xe77858, 0xffdb9f, 0xeac09c][i % 4]),
            -0.744 + 0.467 * Math.cos(i)
          )
        }
      } else if (full === '海带') {
        for (let i = 0; i < 18; i++) {
          const a = i * 2.398
          let p = ring(a, 0.289, 0.076 + 0.14 * Math.sin(i + 0.4))
          for (let j = 0; j < 5; j++) {
            const u = j / 4
            const next = ring(
              a + 0.317 * Math.cos(4 * j + i),
              0.324 + 0.266 * Math.sin(0.873 * pi * u),
              u * (0.29 + 0.158 * Math.cos(i))
            )
            const d = ring(a + pi / 2, -0.017, 0.041)
            b.quad(p, add(p, d), add(next, d), next, [0x485d3d, 0x566e3d, 0x708849, 0x91a236][i % 4], 0.75, 1.05)
            p = next
          }
        }
      } else {
        for (let i = 0; i < 23; i++) {
          const p = ring(i * 2.391, 0.385 - (0.053 * i) / 23, 0.289 * Math.sqrt(i / 23))
          const col = [0xbc3244, 0x8e2141, 0xc94639, 0x91253b][i % 4]
          b.lathe(
            p,
            [
              [-0.024, 0.049],
              [0.017, 0.06],
              [0.055, 0.024],
            ],
            col,
            5
          )
          if (i % 4 === 0)
            b.tri(add(p, [0, 0.054, 0]), add(p, [0.049, 0.056, 0.044]), add(p, [0.09, 0.075, 0]), 0x63833c)
        }
      }
    },
    0,
    0,
    size
  )
}

export function marker({ b, cloth }: Market, x: number, y: number, z: number, title: string, tag: string, yaw = 0) {
  const at: Point = [x, y, z]
  const pitch = -0.243
  const w = 0.305,
    h = 0.18
  b.at(
    at,
    yaw,
    () => {
      b.box([0, 0, 0], [w + 0.025, h + 0.024, 0.022], wood, 0.006)
      b.box([0, -0.078, -0.033], [0.37, 0.031, 0.083], ochre)
      for (const s of [-1, 1]) b.rod([s * 0.143, 0.081, 0.013], [s * 0.143, 0.081, 0.019], 0.01, brass, 5)
    },
    pitch
  )
  const d = 0.014
  const p: Point = [
    x + d * Math.sin(yaw) * Math.cos(pitch),
    y - d * Math.sin(pitch),
    z + d * Math.cos(yaw) * Math.cos(pitch),
  ]
  const stamp = cloth.stamp(156, 92, (c, w, h) => priceCard(c, w, h, title, tag))
  cloth.front(stamp, p, w, h, yaw, pitch)
}

export function lantern({ b, lamps }: Market, top: Point, scale = 1, red = false, thread = 0.18) {
  const at = add(top, [0, -thread - 0.221 * scale, 0])
  b.rod(top, add(top, [0, -thread - 0.033 * scale, 0]), 0.011, cord, 4)
  lamps.push([...at, scale * 1.86, red ? 0.916 : 1.079])
  b.at(
    at,
    0,
    () => {
      const p: Point = [0, 0, 0]
      b.lit(() =>
        b.lathe(
          p,
          [
            [-0.176, 0.076],
            [-0.103, 0.137],
            [0, 0.148],
            [0.106, 0.136],
            [0.172, 0.081],
          ],
          red ? [0xcc472c, 0xfe8152, 0xff9752, 0xe1562d] : [0xe68338, 0xffc767, 0xffdc89, 0xf59042],
          9
        )
      )
      b.lathe(
        p,
        [
          [-0.211, 0.064],
          [-0.197, 0.095],
          [-0.163, 0.095],
        ],
        [blue, brass],
        9
      )
      b.lathe(
        p,
        [
          [0.15, 0.095],
          [0.187, 0.096],
          [0.209, 0.067],
          [0.228, 0.037],
        ],
        [wood, brass, iron],
        9
      )
      b.rod([0, -0.184, 0], [0, -0.269, 0], 0.013, cord, 5)
      b.lathe(
        p,
        [
          [-0.344, 0.034],
          [-0.251, 0.015],
          [-0.24, 0.028],
          [-0.221, 0.015],
        ],
        [brick, brass, gold],
        6
      )
      b.detail(() => {
        for (const y of [-0.103, -0.057, 0, 0.057, 0.103]) {
          const r = 0.151 - 0.12 * Math.abs(y)
          b.lathe(
            [0, y, 0],
            [
              [0, r],
              [0.009, r],
            ],
            y === 0 ? (red ? brick : ochre) : 0xd36836,
            9,
            0,
            false
          )
        }
        for (let i = 0; i < 9; i += 3) {
          const a = (tau * i) / 9
          b.rope(
            [
              ring(a, -0.172, 0.084),
              ring(a, -0.102, 0.14),
              ring(a, 0, 0.151),
              ring(a, 0.109, 0.137),
              ring(a, 0.172, 0.081),
            ],
            0.005,
            wood,
            3
          )
        }
      })
      b.glow(p, red ? 0xff7538 : 0xffaa4b, 1.969, red ? 0.933 : 1.181)
    },
    0,
    0,
    scale
  )
}

/** 灯下几小片颜色随地形铺展，用一次绘制补足夜间土路反光。 */
export function groundLight(b: Workshop, patches: [number, number, number, number][]) {
  const p: number[] = [],
    c: number[] = [],
    triangles: number[] = []
  const n = 16
  for (const [x, z, r, strength] of patches) {
    const center = p.length / 3
    p.push(x, floor(x, z) + 0.023, z)
    c.push(1, 0.39, 0.102, strength)
    for (let row = 0; row < 4; row++) {
      const start = p.length / 3
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          t = (row + 1) / 4
        const u = x + r * t * Math.cos(a),
          v = z + r * t * Math.sin(a) * 0.876
        p.push(u, floor(u, v) + 0.023, v)
        c.push(1, 0.391, 0.12, strength * (1 - t * t) ** 3)
        const j = (i + 1) % n
        if (!row) triangles.push(center, start + j, start + i)
        else triangles.push(start - n + i, start + j, start + i, start - n + i, start - n + j, start + j)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 4))
  geo.setIndex(triangles)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    vertexColors: true,
    depthWrite: false,
    toneMapped: false,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = '旧鱼市·灯下小路'
  b.mount(mesh)
  b.animate((t, night) => {
    mesh.visible = night > 0.012
    mat.opacity = night * (0.317 + 0.0074 * Math.sin(5.3 * t))
  })
}

/** 两只梭子蟹平放在冰屑上，蟹钳和步足刻意错开。 */
export function crab(b: Workshop, at: Point, yaw: number, scale: number) {
  b.at(
    at,
    yaw,
    () => {
      const p: Point = [0, 0, 0]
      b.lathe(
        p,
        [
          [-0.014, 0.147],
          [0.011, 0.2],
          [0.061, 0.132],
          [0.076, 0.071],
        ],
        [0xac5631, 0xcd5634, 0xf28547],
        8,
        0,
        true,
        0.673
      )
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const a: Point = [s * 0.137, 0.013, 0.047 - i * 0.059]
          const u: Point = [s * (0.22 + 0.013 * i), 0.034, 0.036 - i * 0.074]
          const e: Point = [s * 0.261, 0.012, -0.067 - i * 0.065]
          b.rod(a, u, 0.014, 0xbe4f31, 4, 0.013, false)
          b.rod(u, e, 0.013, 0xea8046, 4, 0.004, false)
        }
        b.rod([s * 0.157, 0, 0.032], [s * 0.233, 0.032, 0.141], 0.021, brick, 5, 0.029)
        b.rod([s * 0.231, 0.035, 0.137], [s * 0.149, 0.037, 0.196], 0.046, 0xe96342, 6, 0.034)
        b.rod([s * 0.152, 0.035, 0.193], [s * 0.073, 0.041, 0.201], 0.021, warm, 5, 0.005)
        b.rod([s * 0.154, 0.033, 0.179], [s * 0.091, 0.036, 0.159], 0.023, 0xfc9756, 5, 0.006)
        b.rod([s * 0.071, 0.011, 0.096], [s * 0.071, 0.041, 0.137], 0.014, iron, 5)
        b.tri([s * 0.079, 0.073, 0], [s * 0.146, 0.053, 0.027], [s * 0.12, 0.065, -0.028], warm)
      }
    },
    0,
    0,
    scale
  )
}

export function signalBuoy(b: Workshop, top: Point, scale: number, j: number) {
  const e = add(top, [0.014 * Math.cos(j), -0.177 * scale, 0.006])
  b.rod(top, e, 0.011, cord, 4)
  const color = [brick, blue, green, 0xe7a349][j % 4]
  b.at(
    e,
    0,
    () => {
      const points = [
        [-0.169, 0.036],
        [-0.121, 0.096],
        [-0.057, 0.122],
        [0.051, 0.12],
        [0.116, 0.091],
        [0.153, 0.047],
        [0.178, 0.033],
      ]
      b.lathe([0, 0, 0], points as [number, number][], [color, color, warm, color, brass, blue], 7)
      b.tri([-0.063, 0.091, 0.077], [-0.011, 0.114, 0.091], [-0.023, 0.037, 0.124], warm)
    },
    0,
    0,
    scale
  )
}

export function cable(b: Workshop, p: Point, q: Point, sag: number, r = 0.018) {
  b.arc(p, q, sag, r, cord, 12, 5)
  return (u: number) => add(mix(p, q, u), [0, -4 * sag * u * (1 - u), 0])
}
