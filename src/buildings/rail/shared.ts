import * as T from 'three'
import { Workshop, type Point } from '../workshop'

export const trackZ = -3
export const railTop = -1.173
export const gauge = 1.435
export const sideZ = 1.468
export const floorY = 0.036
export const rim = 0x33515c
export const dark = 0x24343f
export const graphite = 0x1d282e
export const teal = 0x11615f
export const enamel = 0x176f70
export const turquoise = 0x328c86
export const deep = 0x15464c
export const gold = 0xf6c566
export const brass = 0xbd833e
export const cream = 0xffe6ad
export const parchment = 0xedce96
export const red = 0xbe4331
export const rust = 0x8e472d
export const timber = [0x815439, 0x974f2e, 0x985938, 0x9d6943, 0x884331]

export type RailClock = (elapsed: number, time: number) => void
export interface SetPiece {
  root: T.Group
  update: RailClock
}

export function smooth(start: number, end: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

/** 过场可以任意跳转。位置由绝对秒数决定，进站前匀速，之后匀减速到站。 */
export function trainOffset(t: number) {
  const span = 6.3,
    distance = 34.68
  const remaining = Math.max(0, 8.3 - t)
  if (remaining > span) return -distance - ((remaining - span) * 2 * distance) / span
  return -distance * (remaining / span) ** 2
}

export function openSlidingDoor(t: number) {
  return 0.041 * smooth(9, 9.18, t) + 0.959 * smooth(9.24, 10.55, t)
}

/** 车站与车身上的搪瓷字牌。绘制都发生在创建场景时。 */
export function label(
  b: Workshop,
  at: Point,
  yaw: number,
  w: number,
  h: number,
  name: string,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  glowing = false,
  thickness = 0
) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = w >= 1.3 ? 1024 : 512
  canvas.height = Math.max(92, Math.ceil((canvas.width * h) / w))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  draw(ctx, canvas.width, canvas.height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = glowing
    ? new T.MeshBasicMaterial({ map, alphaTest: 0.48 })
    : new T.MeshLambertMaterial({ map, alphaTest: 0.48 })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  mesh.name = name
  mesh.receiveShadow = !glowing
  b.at(at, yaw, () => {
    b.mount(mesh)
    if (thickness > 0) {
      const reverse = new T.Mesh(mesh.geometry, mat)
      reverse.name = name + '·背面'
      reverse.receiveShadow = !glowing
      b.at([0, 0, -thickness], Math.PI, () => b.mount(reverse))
    }
  })
}

export const printFont = '"Songti SC", "STSong", "SimSun", serif'

export function stripe(
  b: Workshop,
  x1: number,
  x2: number,
  y: number,
  z: number,
  h: number,
  d: number,
  color: number
) {
  b.box([(x1 + x2) / 2, y, z], [x2 - x1, h, d], color)
}

/** 车顶沿车厢长边铺陈连续弧线，并在每道接缝加装压条。 */
export function archedRoof(
  b: Workshop,
  x1: number,
  x2: number,
  eave: number,
  rise: number,
  half: number,
  color: number,
  interior: number
) {
  const n = 12
  const at = (x: number, i: number, dy: number): Point => {
    const t = ((i / n) * 2 - 1) * 1.114
    return [
      x,
      eave + (rise * (Math.cos(t) - Math.cos(1.114))) / (1 - Math.cos(1.114)) + dy,
      (half * Math.sin(t)) / Math.sin(1.114),
    ]
  }
  for (let i = 0; i < n; i++) {
    b.quad(at(x1, i, 0), at(x1, i + 1, 0), at(x2, i + 1, 0), at(x2, i, 0), color)
    b.quad(at(x1, i, -0.126), at(x2, i, -0.126), at(x2, i + 1, -0.126), at(x1, i + 1, -0.126), interior)
    for (const x of [x1, x2]) {
      b.quad(at(x, i, 0), at(x, i, -0.126), at(x, i + 1, -0.126), at(x, i + 1, 0), dark)
      b.tri(at(x, i, -0.126), [x, eave - 0.136, 0], at(x, i + 1, -0.126), deep)
    }
  }
  const spans = Math.ceil((x2 - x1) / 1.624)
  for (let i = 0; i <= spans; i++) {
    const x = x1 + ((x2 - x1) * i) / spans
    b.rope(
      Array.from({ length: n + 1 }, (_, j) => at(x, j, 0.003)),
      0.021,
      rim,
      5
    )
    if (i !== 0 && i < spans) {
      b.box([x, eave + rise + 0.064, 0], [0.424, 0.118, 0.556], dark, 0.034)
      b.box([x, eave + rise + 0.143, 0], [0.501, 0.048, 0.608], color, 0.024)
    }
  }
  for (const side of [-1, 1]) {
    stripe(b, x1 + 0.005, x2 - 0.005, eave - 0.063, side * half, 0.134, 0.073, dark)
    stripe(b, x1 + 0.012, x2 - 0.012, eave - 0.017, side * half, 0.031, 0.085, brass)
  }
}
