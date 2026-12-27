import * as T from 'three'
import { Workshop, type Point, add, pi, tau } from '../workshop'
import { bounce, halos } from './lighting'

export const aqua = 0x368680
export const blue = 0x145568
export const deep = 0x133944
export const ink = 0x262b38
export const pine = [0x36726e, 0x42807b, 0x5c9990, 0x438781, 0x3f8581, 0x438b85]
export const cypress = [0x6e4530, 0x865135, 0x865338, 0x9d6943, 0x8e573d]
export const cedar = 0x935732
export const brown = 0x603825
export const coffee = 0x4c2b21
export const aged = 0x6a483d
export const copper = 0xc36a3d
export const bronze = 0x884735
export const red = 0xb83f2f
export const gold = 0xffc971
export const brass = 0xc98944
export const paper = 0xffdfa1
export const wax = 0xa22724
export const glow = 0xffce73
export const lampTone = 0xffebaa
export const tea = 0x92c9a7
export const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
export const clamp = (x: number) => Math.min(1, Math.max(0, x))

type Face = '牌匾' | '铜框' | '木牌' | '纸签' | '红签' | '深蓝'
const sheets: Record<Face, [string, string, string]> = {
  牌匾: ['#103b44', '#ffe8a6', '#dba060'],
  铜框: ['#ffda8f', '#3b211c', '#9c4c31'],
  木牌: ['#694131', '#ffecb3', '#d8a56a'],
  纸签: ['#efd39c', '#493225', '#94623e'],
  红签: ['#842e29', '#ffdd94', '#efbe69'],
  深蓝: ['#153547', '#ffd989', '#eca359'],
}

/** 牌匾、值班牌和投信口合用一张字图，手机上也只提交一个网格。 */
export class Signs {
  private canvas?: HTMLCanvasElement
  private pen?: CanvasRenderingContext2D
  private cursor = 4
  private row = 4
  private height = 0
  private positions: number[] = []
  private uv: number[] = []
  constructor(
    private width = 2048,
    private atlasHeight = 1024
  ) {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = atlasHeight
    this.canvas = canvas
    this.pen = canvas.getContext('2d') ?? undefined
  }

  surface(
    center: Point,
    w: number,
    h: number,
    yaw: number,
    height: number,
    draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
    pitch = 0
  ) {
    const c = this.pen
    if (!c) return
    const width = Math.min(this.width - 8, Math.round((height * w) / h))
    if (this.cursor + width > this.width - 4) {
      this.row += this.height + 8
      this.cursor = 4
      this.height = 0
    }
    const l = this.cursor,
      t = this.row
    this.cursor += width + 8
    this.height = Math.max(this.height, height)
    if (this.row + height > this.atlasHeight - 4) throw new Error('候潮邮局字牌图集已满')
    c.save()
    c.translate(l, t)
    c.beginPath()
    c.rect(-3, -3, width + 6, height + 6)
    c.clip()
    draw(c, width, height)
    c.restore()
    const emit = (u: number, v: number) => {
      const x = (u - 0.5) * w,
        y = (v - 0.5) * h
      this.positions.push(
        center[0] + x * Math.cos(yaw) + y * Math.sin(pitch) * Math.sin(yaw),
        center[1] + y * Math.cos(pitch),
        center[2] - x * Math.sin(yaw) + y * Math.sin(pitch) * Math.cos(yaw)
      )
      this.uv.push((l + width * u) / this.width, 1 - (t + height * (1 - v)) / this.atlasHeight)
    }
    emit(0, 0)
    emit(1, 0)
    emit(1, 1)
    emit(1, 1)
    emit(0, 1)
    emit(0, 0)
  }

  inscribe(center: Point, w: number, h: number, text: string, style: Face, yaw = 0) {
    this.surface(center, w, h, yaw, style === '牌匾' ? 294 : 124, (c, width, height) => {
      const [bg, color, trim] = sheets[style]
      c.fillStyle = bg
      c.fillRect(-3, -3, width + 6, height + 6)
      const shade = c.createLinearGradient(0, 0, 0, height)
      shade.addColorStop(0, '#51272038')
      shade.addColorStop(0.42, '#fff0bd12')
      shade.addColorStop(1, '#41292045')
      c.fillStyle = shade
      c.fillRect(0, 0, width, height)
      c.strokeStyle = trim
      c.lineWidth = height * 0.021
      const k = height * 0.042
      c.strokeRect(k, k, width - k * 2, height - k * 2)
      if (style === '牌匾') {
        c.lineWidth = height * 0.008
        c.strokeRect(k * 1.73, k * 1.73, width - k * 3.46, height - k * 3.46)
        for (const x of [width * 0.084, width * 0.916]) {
          c.fillStyle = color
          c.beginPath()
          c.moveTo(x, height * 0.37)
          c.lineTo(x + height * 0.088, height * 0.5)
          c.lineTo(x, height * 0.63)
          c.lineTo(x - height * 0.088, height * 0.5)
          c.fill()
        }
      }
      const margin = style === '牌匾' ? 0.136 : 0.078
      const len = (width * (1 - 2 * margin)) / text.length
      const size = Math.floor(Math.min(height * 0.739, len * 0.946))
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold ' + size + 'px "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif'
      c.fillStyle = c.strokeStyle = color
      c.lineWidth = size * 0.024
      for (let i = 0; i < text.length; i++) {
        const x = width * margin + (i + 0.5) * len
        c.strokeText(text[i], x, height * 0.546)
        c.fillText(text[i], x, height * 0.546)
      }
    })
  }

  attach(b: Workshop) {
    if (!this.canvas || !this.positions.length) return () => {}
    const map = new T.CanvasTexture(this.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    const material = new T.MeshBasicMaterial({ map })
    const mesh = new T.Mesh(g, material)
    mesh.name = b.root.name + '·搪瓷字牌'
    b.root.add(mesh)
    return (power: number) =>
      material.color.setRGB(0.563 + 0.458 * power, 0.498 + 0.487 * power, 0.459 + 0.471 * power)
  }
}

/** 独立于场景的显色。停电时保留灯芯余温，接通发电机后暖光增加。 */
export function finishPost(b: Workshop, signs: Signs) {
  const labels = signs.attach(b)
  const model = b.finish(31)
  const warm = bounce(b.root),
    halo = halos(b.root)
  const filament = b.root.getObjectByName(b.root.name + '·灯芯') as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  return {
    root: b.root,
    blocks: b.blocks,
    light(time: number, power: number, surge = 0) {
      const p = clamp(power)
      model.update?.(time, 0.073 + 0.927 * p)
      const glow = 0.949 + 0.023 * Math.sin(time * 4.1) + 0.017 * Math.cos(7.7 * time) + surge
      if (filament)
        filament.material.color.setRGB(
          (0.318 + 0.812 * p) * glow,
          (0.214 + 0.857 * p) * glow,
          (0.179 + 0.891 * p) * glow
        )
      labels(p)
      warm(p)
      halo()
    },
  }
}

export function envelope(b: Workshop, p: Point, width: number, color = paper, sealed = true) {
  const [x, y, z] = p
  const w = width * 0.5,
    h = width * 0.317
  const q = (u: number, v: number, dz: number): Point => [x + w * u, y + h * v, z + dz * width]
  b.box(p, [width, h * 2, width * 0.046], color)
  b.tri(q(-1, 0.991, 0.027), q(1, 0.991, 0.027), q(0, -0.346, 0.027), 0x987653)
  b.tri(q(-0.984, 1, 0.03), q(0.984, 1, 0.03), q(0, -0.263, 0.03), color, 1.118, 0.891, 1.052)
  if (sealed) {
    b.rod(q(0, -0.17, 0.031), q(0, -0.17, 0.056), width * 0.091, wax, 8)
    b.rod(q(0, -0.17, 0.055), q(0, -0.17, 0.059), width * 0.06, red, 7)
  }
}

/** 弧形铜罩像一尾鱼，尾鳍向上搭在吊链下方。 */
export function medusa(b: Workshop, at: Point, size = 1, halo = true) {
  b.at(
    at,
    0,
    () => {
      const zero: Point = [0, 0, 0]
      b.lathe(
        zero,
        [
          [0.16, 0.286],
          [0.204, 0.29],
          [0.293, 0.121],
          [0.34, 0.056],
          [0.427, 0.04],
        ],
        [brass, blue, brass, bronze],
        10
      )
      b.lit(() =>
        b.lathe(
          zero,
          [
            [-0.243, 0.055],
            [-0.182, 0.135],
            [-0.039, 0.212],
            [0.164, 0.191],
            [0.179, 0.191],
          ],
          [0xf08b36, glow, lampTone, paper],
          10
        )
      )
      b.lathe(
        zero,
        [
          [-0.389, 0.017],
          [-0.343, 0.062],
          [-0.281, 0.049],
          [-0.245, 0.108],
          [-0.193, 0.114],
        ],
        [gold, brass, blue, brass],
        8
      )
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5 + pi / 5
        const p = (r: number, h: number): Point => [r * Math.sin(a), h, r * Math.cos(a)]
        b.rope([p(0.099, -0.221), p(0.223, -0.045), p(0.194, 0.157)], 0.013, bronze, 4)
        b.tri(p(0.16, 0.256), p(0.261, 0.215), p(0.311, 0.323), j % 2 ? aqua : blue)
      }
      b.loop(add(zero, [0, -0.216, 0]), 0.116, 0.012, gold, 8, 4)
      if (halo) b.glow(zero, 0xff932d, 3.121, 1.484)
    },
    0,
    0,
    size
  )
}
