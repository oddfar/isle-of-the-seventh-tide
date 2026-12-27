import { Group, Vector3 } from 'three'
import { Sculpt, cloth, clothBuffer, fabricNormals, tau } from '../shape'

export const dye = {
  cane: 0xc98640,
  bark: 0x8b4826,
  ring: 0xe8a543,
  sun: 0xffdd85,
  wood: 0x653422,
  pitch: 0x382735,
  jade: 0x338887,
  pale: 0xe9d296,
  silk: 0xfaebc7,
  navy: 0x163145,
  peacock: 0x20556b,
  cord: 0x562b23,
  red: 0x9e252c,
  bright: 0xd43a30,
}
export const along = new Vector3(0, 0, 1)
export const across = new Vector3(1, 0, 0)
export const up = new Vector3(0, 1, 0)
export type Section = [比例: number, 半宽: number, 颜色: number, 半厚?: number]

/** 连杆、系带与绳扣共享网格。保留对关节坐标的引用，只在移动后重算截面。 */
export class Framework {
  private mesh = new Sculpt()
  private jobs: {
    start: number
    centers: Vector3[]
    reference: Vector3
    n: number
    spans?: Section[]
  }[] = []
  private width: number[] = []
  private depth: number[] = []
  private offsets(n: number) {
    const w: number[] = [],
      d: number[] = []
    for (let i = 0; i < n; ++i) {
      w.push(Math.cos((tau * i) / n))
      d.push(Math.sin((tau * i) / n))
    }
    return { w, d }
  }
  /** 以折线为轴心的竹筋、拉索和扁形绳带。 */
  curve(
    centers: Vector3[],
    radius: number,
    color: number,
    reference = across,
    n = 5,
    thickness = radius,
    trim?: number
  ) {
    const start = this.mesh.count
    const { w, d } = this.offsets(n)
    this.mesh.grid(n, centers.length - 1, (_u, _v, i) => {
      this.mesh.v(0, 0, 0, trim !== undefined && Math.abs(d[i]) > 0.74 ? trim : color, 1 + 0.11 * w[i] - 0.07 * d[i])
      this.width.push(w[i] * radius)
      this.depth.push(d[i] * thickness)
    })
    this.jobs.push({ start, centers, reference, n })
  }
  /** 一根直杆的竹节、铜箍和绳缠跟随两端伸缩，截面半径保持不变。 */
  stem(a: Vector3, b: Vector3, spans: Section[], reference = across, n = 8) {
    const start = this.mesh.count
    const { w, d } = this.offsets(n)
    this.mesh.grid(n, spans.length - 1, (_u, _v, i, j) => {
      const [, r, col, depth = r] = spans[j]
      this.mesh.v(0, 0, 0, col, 1 + 0.12 * w[i] - 0.09 * d[i])
      this.width.push(w[i] * r)
      this.depth.push(d[i] * depth)
    })
    this.jobs.push({ start, centers: [a, b], reference, n, spans })
  }
  build(parent: Group, name: string) {
    const mesh = this.mesh.finish(parent, name, cloth)
    const { positions, live } = clothBuffer(mesh, 355)
    const rebuild = fabricNormals(mesh)
    const tangent = new Vector3(),
      wide = new Vector3(),
      thin = new Vector3(),
      point = new Vector3()
    const jobs = this.jobs
    const width = new Float32Array(this.width),
      depth = new Float32Array(this.depth)
    return () => {
      for (const { start, centers, reference, n, spans } of jobs) {
        const last = centers.length - 1,
          count = spans ? spans.length : centers.length
        let k = start
        for (let i = 0; i < count; ++i) {
          if (!spans || !i) {
            tangent.subVectors(centers[Math.min(last, i + 1)], centers[Math.max(0, i - 1)]).normalize()
            thin.crossVectors(tangent, reference).normalize()
            wide.crossVectors(thin, tangent)
          }
          if (spans) point.lerpVectors(centers[0], centers[1], spans[i][0])
          else point.copy(centers[i])
          for (let j = 0; j < n; ++j, ++k) {
            const r = width[k],
              d = depth[k],
              idx = k * 3
            live[idx] = point.x + r * wide.x + d * thin.x
            live[idx + 1] = point.y + r * wide.y + d * thin.y
            live[idx + 2] = point.z + r * wide.z + d * thin.z
          }
        }
      }
      positions.needsUpdate = true
      rebuild()
    }
  }
}
