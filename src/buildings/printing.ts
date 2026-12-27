import * as T from 'three'
import { type Workshop, type Point, add, pi, tau } from './workshop'

export type Ink = CanvasRenderingContext2D
type Draw = (ctx: Ink, w: number, h: number) => void
type Surface = (u: number, v: number) => Point
type Patch = { x: number; y: number; w: number; h: number }
export const script = '"Kaiti SC","STKaiti","楷体","Songti SC","SimSun",serif'

/** 价签、旧木招牌和随风摆的蓝染绢布共用画布与一张网格，按实际物件位置排布。 */
export class PrintAtlas {
  private ink?: Ink
  private peaks: Uint16Array
  private p: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private moving: number[] = []
  private momentum: number[] = []

  constructor(
    private name: string,
    private width = 1536,
    private height = 1024
  ) {
    this.peaks = new Uint16Array(Math.floor(width / 8))
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    this.ink = canvas.getContext('2d') ?? undefined
  }
  stamp(w: number, h: number, draw: Draw): Patch {
    // 每八像素记录一列余量，让狭长的布幡和横木牌互相填补空白。
    const cells = Math.ceil((w + 9) / 8)
    let best = 0,
      base = this.height
    for (let i = 0; i <= this.peaks.length - cells; i++) {
      let highest = 0
      for (let j = 0; j < cells; j++) highest = Math.max(highest, this.peaks[i + j])
      if (highest < base) {
        best = i
        base = highest
      }
    }
    const x = 5 + best * 8,
      y = 5 + base
    if (y + h > this.height - 4) throw new Error(this.name + ' 超出画布')
    this.peaks.fill(y + h + 4, best, best + cells)
    const c = this.ink
    if (c) {
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(-3, -3, w + 6, h + 6)
      c.clip()
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      draw(c, w, h)
      c.restore()
    }
    return { x, y, w, h }
  }

  grid(area: Patch, across: number, along: number, point: Surface, drift?: (u: number, v: number) => number) {
    if (!this.ink) return
    for (let i = 0; i <= along; i++)
      for (let j = 0; j <= across; j++) {
        const u = j / across,
          v = i / along
        const k = this.p.length / 3
        this.p.push(...point(u, v))
        this.uv.push((area.x + u * area.w) / this.width, 1 - (area.y + (1 - v) * area.h) / this.height)
        const sway = drift?.(u, v) ?? 0
        if (sway) {
          this.moving.push(k * 3)
          this.momentum.push(sway)
        }
        if (i < along && j < across) this.indices.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1)
      }
  }

  front(area: Patch, at: Point, w: number, h: number, yaw = 0, pitch = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    this.grid(area, 1, 1, (u, v) => {
      const x = w * (u - 0.5),
        y = h * (v - 0.5)
      const z = y * Math.sin(pitch)
      return add(at, [x * c + z * s, y * Math.cos(pitch), -x * s + z * c])
    })
  }

  mount(b: Workshop) {
    if (!this.ink) return
    const map = new T.CanvasTexture(this.ink.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const geometry = new T.BufferGeometry()
    const pos = new T.Float32BufferAttribute(this.p, 3)
    if (this.moving.length) pos.setUsage(T.DynamicDrawUsage)
    const rest = this.moving.length ? pos.array.slice() : pos.array
    geometry.setAttribute('position', pos)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    geometry.boundingSphere!.radius += 0.25
    const material = new T.MeshLambertMaterial({
      map,
      emissiveMap: map,
      side: T.DoubleSide,
      alphaTest: 0.47,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = this.name
    mesh.castShadow = mesh.receiveShadow = true
    b.mount(mesh)
    const moving = this.moving,
      momentum = this.momentum
    let previous = -1
    b.animate((time, night) => {
      material.emissive.setRGB(0.035 + 0.422 * night, 0.026 + 0.219 * night, 0.011 + 0.081 * night)
      if (!moving.length || !mesh.parent?.visible || Math.abs(time - previous) < 1 / 36) return
      previous = time
      const gust = 1 + 0.22 * Math.sin(time * 0.85) + 0.161 * Math.cos(time * 1.92)
      for (let j = 0; j < moving.length; j++) {
        const i = moving[j],
          x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2]
        const d = momentum[j] * gust
        const a = 3.76 * time + x * 2.6 + z * 1.1 + y * 3
        const s = Math.sin(a)
        pos.array[i] = x + d * (0.327 * s + 0.163 * Math.cos(a * 1.23))
        pos.array[i + 1] = y + d * (0.17 + 0.234 * Math.cos(1.13 * a))
        pos.array[i + 2] = z + d * (0.413 + 0.517 * Math.sin(a + 0.472) + 0.192 * Math.cos(1.4 * a))
      }
      pos.needsUpdate = true
      geometry.computeVertexNormals()
    })
    this.ink = undefined
    this.p = []
    this.uv = []
    this.indices = []
  }
}

export function paint(c: Ink, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(-3, -3, w + 6, h + 6)
}
/** 同心弧交错的青海波纹，边布与遮棚上都保留套色的浅偏移。 */
export function tide(c: Ink, w: number, h: number, r: number, top: number, base: string, line: string) {
  for (let i = 0; top + i * r * 0.57 < h + r; i++) {
    for (let x = ((i % 2) - 1) * r; x < w + r + 3; x += 2 * r) {
      const y = top + i * r * 0.57
      c.fillStyle = base
      c.beginPath()
      c.arc(x, y, r, pi, tau)
      c.fill()
      c.strokeStyle = line
      c.lineWidth = r * 0.067
      for (const size of [0.18, 0.43, 0.69, 0.932]) {
        c.beginPath()
        c.arc(x, y, r * size, pi, tau)
        c.stroke()
      }
    }
  }
}
