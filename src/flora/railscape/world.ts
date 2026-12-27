import * as T from 'three'
import { Workshop } from '../../buildings/workshop'
import { smooth } from '../../engine/math'
import { RideAir } from './air'
import { RideSoil } from './soil'
import { waterMirror } from './reflections'

export type RideInput = { time: number; dt: number; night: number; distance: number; speed: number }
export type RideUpdate = (frame: RideInput) => void
export type Fixture = (builder: Workshop) => void

type Cluster = { object: T.Object3D; min: number; max: number }
type Detail = {
  mesh: T.InstancedMesh
  center: number
  step: number
  cast: boolean
  near: T.BufferGeometry
  far?: T.BufferGeometry
}
type Samples = { matrices: number[]; colors: number[]; cell: number }
const transform = new T.Matrix4(),
  angles = new T.Euler(),
  size = new T.Vector3()

/** 静态物体按里程合批。车体不动，全部地面物件使用同一个以米为单位的反向位移。 */
export class RideWorld {
  readonly root = new T.Group()
  readonly air = new RideAir()
  readonly soil: RideSoil
  readonly route = new T.Group()
  readonly clock = { value: 0 }
  readonly night = { value: 0 }
  readonly distance = { value: 0 }
  readonly lit = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetUnits: -2,
    polygonOffsetFactor: -0.31,
  })
  readonly solid = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  readonly mirror = waterMirror(this)
  readonly animations: RideUpdate[] = []
  private readonly sectors: Cluster[] = []
  private readonly details: Detail[] = []
  private readonly flush: (() => void)[] = []
  private last = -9999
  constructor(readonly low: boolean) {
    this.root.name = '归途 · 车窗之外'
    this.route.name = '沿线实景'
    this.root.add(this.route)
    this.lit.name = '归途 · 家灯'
    this.solid.name = '归途 · 村落与山野'
    this.soil = new RideSoil(low)
    this.air.apply(this.soil.material)
    this.air.apply(this.solid)
    this.air.apply(this.lit)
  }

  place(object: T.Object3D, x0: number, x1: number, range: number) {
    this.route.add(object)
    this.sectors.push({ object, min: x0 - range, max: x1 + range })
  }

  /** 零件库输出的顶点色、尺寸与车站保持一致。静物和窗灯各一次绘制。 */
  batch(b: Workshop, x0: number, x1: number, range = 415, cast = false) {
    const node = b.finish().root
    for (const obj of node.children) {
      if (!(obj instanceof T.Mesh)) continue
      const light = obj.name.endsWith('·灯芯')
      obj.material.dispose()
      obj.material = light ? this.lit : this.solid
      obj.castShadow = !light && cast
      obj.receiveShadow = !light
    }
    this.place(node, x0, x1, range)
    return node
  }

  /** 同类花木、房屋和路灯只建模一次。按轨道方向和两侧分箱，背面的树不会挤占正窗的绘制。 */
  copies(
    name: string,
    geometry: T.BufferGeometry,
    range: number,
    step: number,
    material: T.Material = this.solid,
    cast = false,
    far?: T.BufferGeometry
  ) {
    const samples = new Map<number, Samples>()
    this.flush.push(() => {
      for (const row of samples.values()) {
        const n = row.colors.length / 3
        const batch = new T.InstancedMesh(geometry, material, n)
        batch.name = name
        batch.castShadow = cast
        batch.receiveShadow = true
        batch.instanceMatrix.array.set(row.matrices)
        batch.instanceColor = new T.InstancedBufferAttribute(new Float32Array(row.colors), 3)
        batch.computeBoundingSphere()
        if (batch.boundingSphere) batch.boundingSphere.radius += 1.15
        this.place(batch, row.cell * step, (row.cell + 1) * step, range)
        if (far || cast)
          this.details.push({ mesh: batch, center: (row.cell + 0.5) * step, step, cast, near: geometry, far })
      }
      samples.clear()
    })
    return (
      x: number,
      y: number,
      z: number,
      yaw: number,
      sx: number,
      sy = sx,
      sz = sx,
      brightness = 1,
      warm = 0,
      tilt = 0,
      roll = 0
    ) => {
      const cell = Math.floor(x / step)
      const key = 2 * cell + (z > -3 ? 1 : 0)
      let row = samples.get(key)
      if (!row) {
        row = { matrices: [], colors: [], cell }
        samples.set(key, row)
      }
      transform
        .makeRotationFromEuler(angles.set(tilt, yaw, roll, 'YXZ'))
        .scale(size.set(sx, sy, sz))
        .setPosition(x, y, z)
      for (const a of transform.elements) row.matrices.push(a)
      row.colors.push(brightness * (1 + warm), brightness, brightness * (1 - warm))
    }
  }

  model(name: string, paint: Fixture) {
    const b = new Workshop(name, 54126)
    paint(b)
    const source = b.finish().root.children[0] as T.Mesh<T.BufferGeometry, T.Material>
    source.material.dispose()
    return source.geometry
  }

  finish() {
    for (const emit of this.flush) emit()
    this.flush.length = 0
    this.soil.finish()
    this.update({ time: 0, dt: 0, night: 0, distance: 0, speed: 0 })
  }

  update(input: RideInput) {
    const { time, night, distance } = input
    this.clock.value = time
    this.distance.value = distance
    this.night.value = night
    this.air.update(night, distance)
    this.route.position.x = -distance
    this.lit.color.setScalar(0.29 + 1.06 * smooth(0.018, 0.83, night))
    if (Math.abs(distance - this.last) > 1.3) {
      for (const b of this.sectors) b.object.visible = b.min < distance && b.max > distance
      // 路旁的近花保留花心和花瓣折面。远端只替换几何，花株位置、风场和颜色完全不变。
      for (const row of this.details) {
        if (!row.mesh.visible) continue
        const reach = Math.abs(distance - row.center) - row.step * 0.5
        row.mesh.castShadow = row.cast && reach < 35
        row.mesh.geometry = row.far && reach > 42 ? row.far : row.near
      }
      this.last = distance
    }
    for (const update of this.animations) update(input)
  }
}
