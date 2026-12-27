import * as T from 'three'
import { Sculpt, tau, type XYZ } from '../shape'
import { alloy as c, board, button, gleam, ring, scaleTicks, stud, turn } from './workshop'

/** 固定木节位置。纹理只调制木材顶点底色，橙皮漆和铜包角不共用这张图。 */
function walnutGrain() {
  const w = 384,
    h = 192,
    data = new Uint8Array(w * h * 4)
  let seed = 1807
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const a = (tau * x) / w,
        b = (tau * y) / h
      const grain =
        b +
        0.117 * Math.cos(2 * a + 0.73 * Math.sin(3 * b)) +
        0.033 * Math.sin(a + 7 * b) +
        0.01 * Math.cos(5 * a + 2 * b)
      const pore = Math.sin(grain * 27 + Math.sin(3 * a + grain * 6) * 0.53)
      const v =
        0.812 +
        0.1 * Math.cos(grain * 6 + a) +
        0.051 * pore -
        0.15 * Math.abs(pore) ** 14 +
        0.058 * Math.sin(grain * 47 + 3 * a) +
        (seed / 4294967296 - 0.5) * 0.084
      const i = 4 * (y * w + x)
      data[i] = Math.min(255, 255 * v)
      data[i + 1] = Math.min(255, 237 * v)
      data[i + 2] = Math.min(255, 221 * v)
      data[i + 3] = 255
    }
  const map = new T.DataTexture(data, w, h)
  map.name = '胡桃木弦切纹'
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function wooden(parent: T.Group) {
  const b = new Sculpt()
  const slabs: [number, number, number, number, number, number, number][] = [
    [c.deepWood, 4.48, 80.14, 1.48, 58.8, 4.21, 0.49],
    [0x964f2e, 5.83, 82.8, 1.45, 60.9, 4.92, 0.48],
    [c.walnut, 7.63, 79.18, 1.98, 57.22, 4.23, 0.56],
    [0x8c4a31, 14.01, 76.8, 12.41, 55.6, 3, 0.43],
    [0x6a3324, 20.68, 79.35, 1.54, 57.48, 4.13, 0.53],
    [0xaa603f, 22.72, 83.2, 2.25, 61, 4.73, 0.63],
    [0x673123, 24.26, 80.74, 1.12, 59.51, 4, 0.34],
  ]
  for (const [color, y, w, h, d, r, e] of slabs) board(b, color, [0, y, 0], w, h, d, r, e)
  board(b, 0x9e5430, [0, 14.2, 27.8], 65.9, 0.45, 10.05, 1.65, 0.14, 'z')
  for (const x of [-38.4, 38.4]) board(b, 0x985032, [x, 14.1, 0], 11.13, 0.41, 45.46, 1.74, 0.19, 'x')
  const mat = new T.MeshPhongMaterial({ map: walnutGrain(), vertexColors: true, specular: 0x49301c, shininess: 24 })
  const mesh = b.finish(parent, '胡桃木拼接机匣', mat)
  const coords = []
  for (let i = 0; i < b.xyz.length; i += 3) {
    const [x, y, z] = b.xyz.slice(i, i + 3)
    coords.push((x + z * 0.91) / 52 + y * 0.013, y / 16 + z / 29)
  }
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
}

function corners(b: Sculpt) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const u = 34.55 * x,
        v = 23.79 * z,
        p: XYZ = [u, 0, v]
      button(b, c.ebony, p, 3.98, 0.86)
      turn(b, c.gold, p, [
        [0.68, 3.53],
        [1.16, 4.3],
        [1.74, 4.3],
        [2.46, 3.39],
        [2.72, 3.32],
        [3.79, 4.69],
        [4.15, 4.67],
      ])
      ring(b, c.bronze, [u, 1.48, v], 4.24, 0.15)
      const post: XYZ = [x * 35.68, 7.41, z * 25.03]
      turn(b, c.gold, post, [
        [0, 4.44],
        [1.2, 4.55],
        [2.28, 3.82],
        [2.78, 3.74],
        [10.78, 3.74],
        [11.68, 4.27],
        [12.25, 4.27],
        [13, 4.02],
      ])
      turn(b, c.dark, post, [
        [2.31, 3.86],
        [2.79, 3.89],
        [10.7, 3.89],
        [11.15, 4],
      ])
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI * 0.7 - 0.29
        const x0 = post[0] + x * Math.sin(a) * 3.865,
          z0 = post[2] + z * Math.cos(a) * 3.865
        b.line(
          c.gold,
          0.188,
          [
            [x0, 9.98, z0],
            [x0, 18.19, z0],
          ],
          6
        )
      }
      for (const dy of [1.32, 2.4, 11.02, 12.35])
        ring(b, c.pale, [post[0], post[1] + dy, post[2]], dy > 2 && dy < 12 ? 4 : 4.41, 0.138, 'y', 18)
      // 沿木缘拐弯的独立压铜片，上下各留一排小钉。
      for (const y of [5.93, 22.73]) {
        const points: XYZ[] = [
          [27 * x, y, 30.54 * z],
          [37.18 * x, y, 30.54 * z],
        ]
        for (let j = 1; j <= 7; j++) {
          const a = (Math.PI * 0.5 * j) / 7
          points.push([x * (37.18 + 4.43 * Math.sin(a)), y, z * (26.11 + 4.43 * Math.cos(a))])
        }
        points.push([41.61 * x, y, 16.75 * z])
        b.stroke(
          c.gold,
          points.map((p) => [...p, y > 10 ? 0.71 : 0.48, 0.08]),
          [0, 1, 0],
          6,
          1
        )
        if (z > 0) for (const d of [29, 36]) stud(b, [x * d, y, 30.58], 'z', 0.39)
        if (x > 0) for (const d of [18.7, 25.9]) stud(b, [41.64, y, z * d], 'x', 0.39)
      }
    }
}

function shell(b: Sculpt) {
  // 机匣中央的扇贝和许汐披肩上的金线采用同样的九条扇肋。
  const x = 0,
    y = 14.14
  button(b, c.umber, [x, y, 28.36], 6.93, 0.44, 'z', 36)
  button(b, c.gold, [x, y, 28.78], 6.65, 0.47, 'z', 36)
  button(b, c.dark, [x, y, 29.24], 6.04, 0.21, 'z', 36)
  ring(b, c.pale, [x, y, 29.47], 5.67, 0.092, 'z', 40)
  const span = 1.135
  for (let i = 0; i < 9; i++) {
    b.grid(
      4,
      4,
      (a, t) => {
        const theta = (((i + a) / 9) * 2 - 1) * span
        const ridge = Math.sin(a * Math.PI)
        const l = 0.82 + t * (6.33 + 0.36 * ridge)
        b.v(
          l * Math.sin(theta),
          y - 3.13 + l * Math.cos(theta),
          29.49 + 0.54 * ridge * t + 0.11 * (1 - t),
          a < 0.2 ? c.copper : c.pale,
          0.68 + 0.31 * t + 0.115 * ridge
        )
      },
      false,
      true
    )
  }
  b.line(
    c.gold,
    0.21,
    [
      [-2.15, 10.85, 29.68],
      [0, 11.26, 29.71],
      [2.15, 10.85, 29.68],
    ],
    7,
    3
  )
  b.oval(c.gold, 0, 10.81, 29.72, 0.88, 0.62, 0.44)
}

function faceplate(b: Sculpt) {
  board(b, c.bronze, [0, 14.1, 28.13], 64.46, 0.32, 9.74, 1.56, 0.14, 'z')
  board(b, c.dark, [0, 14.1, 28.47], 63.64, 0.32, 9.1, 1.38, 0.14, 'z')
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = sign * (8.44 + i * 1.94)
      const height = 3.63 + Math.sin(i * 0.604) * 1.06 + (1 - i / 9) * 1.7
      board(b, c.bronze, [x, 14.17, 28.7], 1.29, 0.19, height, 0.5, 0.071, 'z')
      board(b, c.black, [x, 14.17, 28.83], 0.88, 0.18, height - 0.44, 0.38, 0.07, 'z')
    }
    // 跨过音孔的潮线在铜包角之前卷成一小朵浪花。
    for (let j = 0; j < 2; j++) {
      const a = 13.05 + j * 1.68
      b.line(
        j ? c.gold : c.copper,
        j ? 0.142 : 0.11,
        Array.from({ length: 27 }, (_, i) => [
          sign * (6.5 + i * 0.78),
          a + 0.73 * Math.cos(0.54 * i + j * 0.93),
          29.09,
        ]),
        5
      )
    }
    gleam(b, c.pale, [sign * 27.93, 14.03, 28.79], 3.05)
    for (const y of [11.01, 17.22]) stud(b, [sign * 30.08, y, 28.87], 'z', 0.42)
  }
  shell(b)
  // 侧面排风栅与黄铜拨片。
  board(b, c.gold, [38.56, 14.12, -10.07], 8.96, 0.68, 21.6, 1.6, 0.24, 'x')
  board(b, c.ink, [39.22, 14.12, -10.07], 8.01, 0.22, 20.6, 1.41, 0.09, 'x')
  for (let k = 0; k < 8; k++)
    board(b, c.copper, [39.46, 14.05, -17.83 + k * 2.15], 6.64, 0.26, 0.56, 0.26, 0.095, 'x')
  for (const z of [-19.54, -0.74]) for (const y of [11.45, 16.63]) stud(b, [39.45, y, z], 'x', 0.41)
}

export function cabinet(parent: T.Group, b: Sculpt) {
  wooden(parent)
  corners(b)
  for (const [y, w, d] of [
    [6.92, 81.97, 59.9],
    [8.65, 79.36, 57.56],
    [19.78, 79.51, 57.49],
    [21.5, 82.53, 60.33],
    [24.08, 81.85, 60.2],
  ]) {
    board(b, y === 19.78 ? c.bronze : c.gold, [0, y, 0], w, 0.42, d, 4.38, 0.14)
  }
  faceplate(b)
  board(b, c.bronze, [0, 24.93, 0], 78.79, 0.38, 57.85, 3.8, 0.14)
  board(b, c.pale, [0, 25.1, 0], 78.13, 0.3, 57.33, 3.57, 0.14)
  board(b, c.blue, [0, 25.28, 0], 77.29, 0.45, 56.59, 3.27, 0.14)
  board(b, c.teal, [0, 25.48, 0], 74.07, 0.15, 53.35, 2.44, 0.05)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      stud(b, [35.94 * x, 25.61, 25.69 * z], 'y', 0.65)
    }
  // 航向星与七颗潮珠，正好占据手轮和转盘留出的三角空地。
  const sx = -31.08,
    sz = 18.41
  button(b, c.bronze, [sx, 25.53, sz], 4.24, 0.24, 'y', 26)
  button(b, c.blue, [sx, 25.76, sz], 3.98, 0.17, 'y', 26)
  ring(b, c.pale, [sx, 25.94, sz], 3.78, 0.082, 'y', 26)
  gleam(b, c.gold, [sx, 25.97, sz], 3.06, 'y')
  stud(b, [sx, 26.24, sz], 'y', 0.57)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.214 - 0.77
    const px = sx + 5.25 * Math.sin(a),
      pz = sz + 5.25 * Math.cos(a)
    if (i === 3) gleam(b, c.pale, [px, 25.6, pz], 0.73, 'y')
    else b.oval(c.gold, px, 25.62, pz, 0.19, 0.09, 0.19, 7, 3)
  }
  // 右前方的小游标由播放进度带动。
  const dial: XYZ = [29.4, 25.61, 21.17]
  button(b, c.bronze, dial, 4.88, 0.69)
  button(b, c.gold, [29.4, 26.26, 21.17], 4.65, 0.41)
  button(b, c.ink, [29.4, 26.67, 21.17], 4.23, 0.19)
  scaleTicks(b, c.pale, [29.4, 26.9, 21.17], 3.86, 21, 'y', tau * 0.145, tau * 0.71)
}
