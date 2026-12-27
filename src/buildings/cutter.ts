import * as T from 'three'
import {
  Workshop,
  type Point,
  add,
  sub,
  mul,
  mix,
  norm,
  ring,
  pi,
  tau,
  gold,
  brass,
  iron,
  cord,
  dark,
} from './workshop'
import { type Station, interpolate } from './marine'
import { shell, plankScars, lantern } from './fittings'
import { mountSail } from './canvasSail'

const mastwood = 0x905637
const bone = 0xffe6ab
const vermilion = 0xbc4133
const marine = 0x174960
const deep = 0x193544
const glaze = 0x26787c
const honey = 0xe9a35f
const oak = [0x9c5e40, 0x8c4f34, 0x995137, 0xaf6941, 0x965132]
const planks = [0xc18753, 0xad724a, 0xc98a59, 0xd89562, 0xb7784d, 0xc8905b, 0xb37e49]
const floor = 0.312
const seatHeight = floor + 0.235
const benchZ = 1.221
const pivot: Point = [-0.38, 0.71, 2.41]

/** 纵剖站依次为前后坐标、半宽、舷高、龙骨深度。船底与甲板共用折线。 */
const frames: Station[] = [
  [-2.496, 0.053, 0.873, -0.071],
  [-2.314, 0.215, 0.81, -0.243],
  [-2.027, 0.454, 0.749, -0.344],
  [-1.691, 0.662, 0.696, -0.422],
  [-1.173, 0.842, 0.631, -0.478],
  [-0.727, 0.946, 0.576, -0.507],
  [-0.234, 0.989, 0.543, -0.519],
  [0.244, 0.991, 0.538, -0.517],
  [0.736, 0.953, 0.568, -0.484],
  [1.223, 0.889, 0.615, -0.438],
  [1.693, 0.781, 0.668, -0.371],
  [2.068, 0.683, 0.724, -0.294],
  [2.364, 0.521, 0.762, -0.183],
]

function hullAt([z, w, top, base]: Station, side: number, y: number, offset = 0): Point {
  const shape = 0.091 + 0.909 * Math.sqrt(Math.max(0, (y - base) / (top - base)))
  return [side * (w * shape + offset), y, z]
}

function layer(s: Station, i: number) {
  const top = s[2],
    base = s[3]
  return [base, base * 0.628, base * 0.129, 0.058, 0.086, 0.356 * top, 0.588 * top, 0.776 * top, 0.912 * top, top][i]
}

function plating(b: Workshop) {
  const bow = frames[0],
    stern = frames[frames.length - 1]
  const colors = [0x2d252e, 0x583228, vermilion, 0xe5a34d, 0x153646, marine, 0x9d5430, 0xbb7845, glaze]
  for (const sign of [-1, 1]) {
    for (let j = 0; j + 1 < frames.length; j++) {
      const a = frames[j],
        c = frames[j + 1]
      const p = (s: Station, level: number, thickness: number) => hullAt(s, sign, layer(s, level), thickness)
      for (let k = 0; k < colors.length; k++) {
        const col = colors[k]
        const shade = b.rand(0.777, 0.91)
        b.quad(p(a, k, 0.009), p(c, k, 0.009), p(c, k + 1, 0.001), p(a, k + 1, 0.001), col, shade, shade + 0.217)
        if (k >= 4) {
          b.quad(
            p(a, k, -0.034),
            p(c, k, -0.034),
            p(c, k + 1, -0.034),
            p(a, k + 1, -0.034),
            b.pick(oak),
            0.606,
            0.904
          )
        }
        b.quad(p(a, k, -0.034), p(c, k, -0.034), p(c, k, 0.009), p(a, k, 0.009), dark)
      }
      const u = p(a, 9, -0.01),
        v = p(c, 9, -0.01)
      const dir = mul(norm(sub(v, u)), 0.012)
      b.beam(sub(u, dir), add(v, dir), 0.067, 0.116, honey)
      b.beam(p(a, 6, 0.012), p(c, 6, 0.012), 0.017, 0.027, gold)
      b.beam(p(a, 8, 0.01), p(c, 8, 0.01), 0.026, 0.028, bone)
      const m = p(c, 7, 0.021)
      const n = p(c, 7, 0.045)
      b.rod(m, n, 0.019, brass, 5)
      if (j > 0 && j < frames.length - 2) {
        const r = p(a, 9, -0.031)
        b.rod(add(r, [0, 0.031, 0]), add(r, [0, 0.039, 0]), 0.019, iron, 5)
        const lower = hullAt(a, sign, floor - 0.017, -0.062)
        const upper = hullAt(a, sign, a[2] - 0.017, -0.058)
        b.beam(lower, upper, 0.064, 0.066, b.pick(oak))
        for (let k = 0; k < 2; k++) {
          const left = b.rand(0.039, 0.52),
            right = b.rand(left + 0.183, 0.969)
          const line = k ? 6 : 7
          const at = (u: number, v: number) =>
            mix(mix(p(a, line, 0.014), p(a, line + 1, 0.014), v), mix(p(c, line, 0.014), p(c, line + 1, 0.014), v), u)
          b.tri(at(left, 0.774), at(right, 0.423), at(left, 0.617), k ? 0x874329 : 0xe49959)
        }
      }
    }
  }
  for (const end of [bow, stern]) {
    const p = (side: number, i: number) => hullAt(end, side, layer(end, i))
    for (let i = 0; i < colors.length; i++) b.quad(p(-1, i), p(1, i), p(1, i + 1), p(-1, i + 1), colors[i])
    b.box([0, end[2], end[0]], [2 * end[1] + 0.072, 0.062, 0.098], honey)
  }
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      c = frames[i]
    b.quad(hullAt(a, -1, a[3]), hullAt(a, 1, a[3]), hullAt(c, 1, c[3]), hullAt(c, -1, c[3]), 0x483035)
    b.beam([0, a[3], a[0]], [0, c[3], c[0]], 0.143, 0.101, dark)
  }
}

function hullCrest(b: Workshop) {
  const center = -0.279
  for (const sign of [-1, 1]) {
    const station = interpolate(frames, center)
    const p = hullAt(station, sign, 0.243, 0.022)
    b.at(
      p,
      (sign * pi) / 2,
      () => {
        b.rod([0, 0, -0.034], [0, 0, 0.006], 0.123, brass, 12)
        b.rod([0, 0, 0.004], [0, 0, 0.014], 0.107, deep, 12)
        shell(b, [0, -0.013, 0.016], 0.133)
      },
      0.422
    )
    for (const dir of [-1, 1]) {
      const bands = (i: number, row: number, edge: number) => {
        const t = i / 8
        const s = interpolate(frames, center + dir * (0.117 + t * (row === 0 ? 1.094 : 0.641)))
        const wave = 0.006 + 0.042 * Math.sin(pi * t) + 0.082 * t
        const y = s[2] * (0.395 - 0.076 * row + wave) + (1 - 0.87 * t) * 0.016 * edge
        return hullAt(s, sign, y, 0.017)
      }
      for (let i = 1; i <= 8; i++) {
        for (const row of [0, 1]) {
          b.quad(bands(i - 1, row, 0), bands(i, row, 0), bands(i, row, 1), bands(i - 1, row, 1), row ? glaze : gold)
        }
      }
    }
  }
}

function decks(b: Workshop) {
  const spans = 9
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      c = frames[i]
    const elevated = i <= 3 || i > 10
    const h = (s: Station) => (elevated ? s[2] - 0.069 : floor)
    const p = (s: Station, u: number, dy = 0) => {
      const y = h(s)
      return add(hullAt(s, u, y, -0.008), [0, dy, 0])
    }
    b.quad(p(a, -1, -0.009), p(a, 1, -0.009), p(c, 1, -0.009), p(c, -1, -0.009), 0x55382b)
    for (let j = 0; j < spans; j++) {
      const left = (2 * j + 0.041) / spans - 1,
        right = (2 * j + 1.959) / spans - 1
      b.quad(p(a, left), p(a, right), p(c, right), p(c, left), planks[(j + (elevated ? 1 : 0)) % planks.length])
      if (b.random() > 0.514) {
        const n = mix(p(a, left, 0.002), p(a, right, 0.002), b.rand(0.11, 0.795))
        const m = mix(p(c, left, 0.002), p(c, right, 0.002), b.rand(0.124, 0.76))
        b.tri(n, add(n, [0.024, 0, 0.044]), mix(n, m, 0.614), 0x955734)
      }
    }
    if (!elevated) continue
    const high = i === 3 ? c : i === 11 ? a : null
    if (!high) continue
    const dir = i === 3 ? 1 : -1
    const w = high[1] * 1.85
    const z = high[0] + dir * 0.012
    b.quad(hullAt(high, -1, floor), hullAt(high, 1, floor), p(high, 1), p(high, -1), 0x6a3d2e)
    b.box([0, h(high), z], [w, 0.053, 0.054], 0xe0a065)
    b.box([0, h(high) - 0.066, z], [w * 0.957, 0.079, 0.027], marine)
    for (const sign of [-1, 1])
      b.box([sign * 0.321, floor + 0.142, z], [0.067, h(high) - floor + 0.009, 0.053], mastwood)
  }
  // 旧船座板到足底的实测高度为 23.5 厘米，保留相同的坐姿与布料余量。
  const benchW = 1.508
  b.box([0, seatHeight - 0.033, benchZ], [benchW, 0.066, 0.233], 0xd49b67, 0.011)
  b.at([0, seatHeight + 0.001, benchZ], 0, () => plankScars(b, [0, 0, 0], benchW - 0.037, 0.21, 7), -pi / 2)
  for (const sign of [-1, 1]) {
    const x = sign * 0.645
    b.box([x, floor + 0.093, benchZ], [0.082, 0.214, 0.211], mastwood)
    b.box([x, seatHeight - 0.084, benchZ], [0.145, 0.071, 0.222], marine)
    b.rod([x, seatHeight - 0.014, benchZ], [x, seatHeight + 0.011, benchZ], 0.019, brass, 6)
    b.contact([x, floor + 0.004, benchZ], 0.247, 0.286, 0.546)
  }
  b.contact([0, floor + 0.004, benchZ], 0.752, 0.271, 0.352)
  b.box([0, floor + 0.016, 0.429], [0.998, 0.043, 0.081], 0x814531, 0.011)
}

function stern(b: Workshop) {
  b.box([0.088, 0.518, 2.384], [0.728, 0.277, 0.06], brass, 0.017)
  b.box([0.088, 0.518, 2.419], [0.685, 0.239, 0.024], deep, 0.009)
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 156
    const c = canvas.getContext('2d')
    if (c) {
      c.fillStyle = '#163d4b'
      c.fillRect(0, 0, 512, 156)
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = 'bold 125px "Songti SC", "STSong", "SimSun", serif'
      c.fillStyle = c.strokeStyle = '#ffda89'
      c.lineWidth = 2.5
      c.fillText('寻灯号', 256, 84)
      c.strokeText('寻灯号', 256, 84)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const tag = new T.Mesh(new T.PlaneGeometry(0.653, 0.214), new T.MeshLambertMaterial({ map }))
      tag.name = '寻灯号·船铭'
      tag.position.set(0.088, 0.518, 2.435)
      tag.receiveShadow = true
      b.root.add(tag)
    }
  }
  const [x, , z] = pivot
  b.rod([x, -0.288, z], [x, 0.88, z], 0.042, mastwood, 7, 0.051)
  for (const y of [0.077, 0.323, 0.688, 0.847]) {
    b.box([x, y, z - 0.022], [0.139, 0.053, 0.111], brass, 0.008)
    b.rod([x, y - 0.037, z], [x, y + 0.037, z], 0.068, iron, 7)
  }
  // 舵柄和角色掌舵动作共用铰点与转角。把心相对人物根为 (-.396,.374,-.075)。
  const joint: Point = [-0.391, 0.864, 1.872]
  b.rod([x, 0.833, z], joint, 0.046, mastwood, 7, 0.038)
  b.lathe(
    joint,
    [
      [-0.218, 0.041],
      [-0.072, 0.046],
      [-0.049, 0.057],
      [0.063, 0.052],
      [0.082, 0.022],
    ],
    [mastwood, brass, iron, gold],
    7
  )
  const arm = new Workshop('寻灯号·舵柄', 258)
  const at = (u: number): Point => [-0.036 + 0.03 * u, -0.178 + 0.018 * u, -0.715 + 0.28 * u]
  arm.rod([0, 0, 0], at(0.5), 0.035, mastwood, 7, 0.026)
  arm.rod(at(0.5), at(-0.5), 0.023, marine, 8)
  for (let i = -4; i <= 4; i++) {
    arm.rod(at(i * 0.108 - 0.049), at(i * 0.108 + 0.049), 0.027, i % 2 ? cord : honey, 7)
  }
  const tiller = arm.finish().root
  tiller.position.set(...joint)
  b.root.add(tiller)
  const blade = new Workshop('寻灯号·舵叶', 138)
  blade.box([0, -0.128, 0.094], [0.076, 0.716, 0.223], marine, 0.018)
  blade.box([0, 0.213, 0.092], [0.092, 0.056, 0.238], brass)
  blade.box([0, -0.087, 0.092], [0.091, 0.068, 0.242], vermilion)
  blade.beam([0, -0.427, 0.174], [0, -0.253, 0.257], 0.085, 0.062, marine)
  const rudder = blade.finish().root
  rudder.position.set(x, 0, z)
  b.root.add(rudder)
  return { rudder, tiller }
}

function prow(b: Workshop) {
  b.beam([0, -0.144, -2.453], [0, 1.017, -2.617], 0.123, 0.122, 0x77412c)
  b.rod([0, 0.944, -2.602], [0, 1.061, -2.619], 0.093, brass, 8, 0.073)
  b.rod([0, 1.057, -2.617], [0, 1.119, -2.628], 0.071, marine, 8, 0.039)
  for (const sign of [-1, 1]) {
    b.rope(
      [
        [sign * 0.041, 0.842, -2.574],
        [sign * 0.232, 0.788, -2.303],
        [sign * 0.479, 0.68, -1.994],
        [sign * 0.698, 0.595, -1.642],
        [sign * 0.759, 0.573, -1.557],
      ],
      0.036,
      marine,
      5
    )
    b.rod([sign * 0.709, 0.612, -1.62], [sign * 0.769, 0.607, -1.653], 0.079, brass, 7, 0.012)
  }
  b.box([0, 0.798, -2.619], [0.241, 0.282, 0.054], brass, 0.02)
  b.box([0, 0.799, -2.656], [0.21, 0.254, 0.027], marine, 0.01)
  b.at([0, 0.79, -2.673], pi, () => shell(b, [0, 0, 0], 0.134))
  b.box([0, 0.748, -1.99], [0.531, 0.093, 0.381], 0x85482a, 0.022)
  b.box([0, 0.799, -1.99], [0.564, 0.036, 0.398], honey, 0.013)
  for (const side of [-1, 1]) {
    b.box([side * 0.183, 0.824, -1.99], [0.052, 0.023, 0.396], deep)
    b.rod([side * 0.183, 0.821, -1.845], [side * 0.183, 0.841, -1.845], 0.018, brass)
  }
  b.rope(
    [
      [0.004, 0.779, -1.779],
      [0.004, 0.712, -1.665],
      [-0.181, 0.681, -1.483],
      [-0.274, 0.344, -1.276],
      [-0.136, floor + 0.021, -1.192],
    ],
    0.018,
    cord
  )
}

function equipment(b: Workshop) {
  // 右艉常明小灯，左舷的抛缆留在脚前侧，操舵时不扫过人物。
  b.at([0.512, 0.706, 2.094], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.05, 0.104],
        [0.09, 0.107],
        [0.113, 0.079],
        [0.208, 0.076],
        [0.224, 0.096],
        [0.259, 0.084],
      ],
      [mastwood, brass, marine, brass, deep],
      8
    )
    lantern(b, [0, 0.421, 0], 0.687, 0xffcd6c)
  })
  b.at([-0.294, floor + 0.023, -1.061], 0.363, () => {
    const points = Array.from({ length: 42 }, (_, i) =>
      ring((tau * i) / 11, Math.cos(i * 1.104) * 0.004, 0.048 + i * 0.0046, 0.056 + i * 0.0058)
    )
    b.rope(points, 0.024, cord, 5)
    b.contact([0, -0.02, 0], 0.31, 0.373, 0.574)
  })
  b.box([0.904, 0.528, 0.288], [0.137, 0.093, 0.197], 0x7d4631)
  b.box([0, 0.479, -1.447], [1.029, 0.263, 0.346], 0x794730, 0.028)
  b.box([0, 0.601, -1.447], [1.095, 0.067, 0.38], marine, 0.017)
  for (const sign of [-1, 1]) {
    const x = 0.341 * sign
    // 护箍盖过木箱上沿，铜条比漆面高四毫米。
    b.box([x, 0.487, -1.447], [0.052, 0.303, 0.389], brass)
    b.box([x, 0.499, -1.249], [0.078, 0.106, 0.027], iron)
    b.rod([x, 0.497, -1.238], [x, 0.497, -1.221], 0.023, brass)
  }
  b.at([0, 0.638, -1.447], 0, () => shell(b, [0, 0, 0], 0.268), -pi / 2)
  b.contact([0, floor + 0.003, -1.411], 0.771, 0.33, 0.594)
  b.contact([0.309, floor + 0.003, -0.736], 0.464, 0.429, 0.596)
  // 艉座另一端的小罗盘。铜罩压在木盒边缘。
  b.at([0.521, seatHeight, benchZ], -0.272, () => {
    b.box([0, 0.037, 0], [0.221, 0.078, 0.206], 0x78472f, 0.027)
    b.lathe(
      [0, 0.074, 0],
      [
        [0, 0.104],
        [0.027, 0.097],
        [0.037, 0.094],
        [0.038, 0.081],
      ],
      [brass, gold, deep],
      12
    )
    b.lathe(
      [0, 0.108, 0],
      [
        [0, 0.078],
        [0.007, 0.078],
      ],
      bone,
      12
    )
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      b.tri(ring(a - 0.061, 0.116, 0.077), ring(a + 0.061, 0.116, 0.077), ring(a, 0.116, 0.058), dark)
    }
  })
  for (const sign of [-1, 1]) {
    const tie: Point[] = []
    for (const z of [-1.188, 0.746, 1.719]) {
      const station = interpolate(frames, z)
      const foot: Point = [sign * (station[1] - 0.036), station[2] + 0.026, z]
      const head = add(foot, [0, 0.122, 0])
      b.rod(foot, head, 0.037, mastwood, 7)
      b.rod(add(head, [0, -0.016, 0]), add(head, [0, 0.019, 0]), 0.052, brass, 7)
      tie.push(head)
    }
    const a = interpolate(frames, -0.234)
    const p: Point = [sign * (a[1] - 0.007), a[2] + 0.054, a[0]]
    b.arc(tie[0], p, 0.06, 0.015, cord, 6, 4)
    b.arc(p, tie[1], 0.059, 0.015, cord, 6, 4)
    b.arc(tie[1], tie[2], 0.081, 0.015, cord, 7, 4)
    b.rod(add(p, [0, -0.036, 0]), add(p, [0, 0.031, 0]), 0.037, brass, 6)
    // 朱红浮标在舷边形成远景也能辨认的色点。
    const q: Point = [sign * 0.978, 0.402, 0.738]
    b.rope([tie[1], add(tie[1], [sign * 0.073, 0.008, 0]), add(q, [0, 0.167, 0])], 0.016, cord, 4)
    b.lathe(
      q,
      [
        [-0.171, 0.034],
        [-0.114, 0.079],
        [-0.033, 0.092],
        [0.044, 0.092],
        [0.112, 0.079],
        [0.176, 0.037],
      ],
      [marine, vermilion, bone, vermilion, marine],
      8
    )
  }
  const pointer = new Workshop('寻灯号·罗盘指针', 147)
  pointer.tri([-0.017, 0, 0], [0, 0, -0.071], [0.017, 0, 0], vermilion)
  pointer.tri([-0.017, 0, 0], [0, 0, 0.068], [0.017, 0, 0], marine)
  pointer.rod([0, -0.003, 0], [0, 0.004, 0], 0.009, brass, 6)
  const needle = pointer.finish().root
  needle.position.set(0.521, seatHeight + 0.119, benchZ)
  b.root.add(needle)
  return needle
}

export interface Cutter {
  root: T.Group
  /** 相对船体的角色根节点。角色在骑乘与掌舵动作下共用同一位置。 */
  seat: T.Vector3
  update(time: number, night: number, speed: number, turn: number): void
}

/** 寻灯号朝 -Z，水面为 y=0。航向、船体起伏和船尾水花由航行逻辑处理。 */
export function createCutter(): Cutter {
  const b = new Workshop('寻灯号', 67970)
  plating(b)
  hullCrest(b)
  decks(b)
  prow(b)
  const { rudder, tiller } = stern(b)
  const compass = equipment(b)
  const rig = mountSail(b)
  const model = b.finish()
  const seat = new T.Vector3(-0.031, floor, benchZ + 0.011)
  function update(time: number, night: number, speed: number, turn: number) {
    const speedRatio = Math.max(0, Math.min(1, speed / 11))
    const turnRatio = Math.max(-1, Math.min(1, turn / 1.35))
    rudder.rotation.y = 0.431 * turnRatio
    tiller.rotation.y = 0.145 * turnRatio
    // 抵消船艏偏航，朱红针尖朝北。
    compass.rotation.y = -model.root.rotation.y
    rig(time, night, speedRatio, turnRatio)
    model.update?.(time, night)
  }
  update(0, 0, 0, 0)
  return { root: model.root, seat, update }
}
