import * as T from 'three'
import { surface } from '../../world/terrain'
import type { Collision } from '../../engine/collision'

/** 岸边小动物与主角使用同一份地势和实物索引。碰撞索引仅用于避障，不阻挡玩家。 */
export class Habitat {
  private readonly clip = new T.Frustum()
  private readonly projection = new T.Matrix4()
  private readonly sphere = new T.Sphere()
  private readonly eye = new T.Vector3()
  readonly focus = new T.Vector3()
  readonly motion = new T.Vector3()
  readonly shadows: Specimens
  private hasFocus = false
  collision?: Collision
  speed = 0

  constructor(
    readonly root: T.Group,
    readonly low: boolean
  ) {
    const shade = new T.CircleGeometry(1, 16)
    shade.rotateX(-Math.PI / 2)
    const rgba = new Float32Array(shade.attributes.position.count * 4)
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 0.041
      rgba[i + 1] = 0.055
      rgba[i + 2] = 0.102
      rgba[i + 3] = i === 0 ? 0.48 : 0
    }
    shade.setAttribute('color', new T.BufferAttribute(rgba, 4))
    const material = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
    material.forceSinglePass = true
    this.shadows = new Specimens(this, '小兽 · 落地阴影', shade, 42, false, material)
    this.shadows.mesh.renderOrder = 3
  }

  begin(dt: number, focus: T.Vector3, camera: T.Camera) {
    camera.updateWorldMatrix(true, false)
    this.eye.setFromMatrixPosition(camera.matrixWorld)
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.clip.setFromProjectionMatrix(this.projection, camera.coordinateSystem)
    this.motion.subVectors(focus, this.focus).setY(0)
    const delta = this.motion.length()
    this.speed = !this.hasFocus || dt <= 0 || delta > 1.3 ? 0 : Math.min(11, delta / dt)
    this.motion.normalize()
    this.focus.copy(focus)
    this.hasFocus = true
  }

  visible(p: T.Vector3, range: number, r = 0.6) {
    if (p.distanceToSquared(this.focus) > range * range || p.distanceToSquared(this.eye) < 0.065) return false
    this.sphere.center.copy(p)
    this.sphere.radius = r
    return this.clip.intersectsSphere(this.sphere)
  }

  solid(x: number, z: number, r = 0.14, h = 0.14) {
    return this.collision?.inside(x, surface(x, z) + h, z, r) ?? false
  }

  shade(x: number, z: number, width: number, length: number, heading: number, lift = 0.006) {
    const c = Math.cos(heading),
      s = Math.sin(heading)
    const dx = c * width,
      dz = s * width,
      fx = -s * length,
      fz = c * length
    const a = surface(x + dx, z + dz),
      b = surface(x - dx, z - dz)
    const u = surface(x + fx, z + fz),
      w = surface(x - fx, z - fz)
    shadowMx.set(dx, 0, fx, x, (a - b) * 0.5, 1, (u - w) * 0.5, surface(x, z) + lift, dz, 0, fz, z, 0, 0, 0, 1)
    this.shadows.push(shadowMx)
  }
}

const shadowMx = new T.Matrix4()

/** 每类身体、翅膀或足共用一个实例批次，每帧只提交可见实例。 */
export class Specimens {
  readonly mesh: T.InstancedMesh
  constructor(
    env: Habitat,
    name: string,
    geometry: T.BufferGeometry,
    capacity: number,
    cast = false,
    material?: T.Material
  ) {
    const m = material ?? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    this.mesh = new T.InstancedMesh(geometry, m, capacity)
    this.mesh.name = name
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.castShadow = cast
    this.mesh.receiveShadow = !material?.transparent
    env.root.add(this.mesh)
  }
  clear() {
    this.mesh.count = 0
  }
  push(matrix: T.Matrix4) {
    const o = this.mesh
    if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, matrix)
  }
  submit() {
    const o = this.mesh
    o.visible = o.count > 0
    if (o.visible) {
      o.instanceMatrix.clearUpdateRanges()
      o.instanceMatrix.addUpdateRange(0, o.count * 16)
      o.instanceMatrix.needsUpdate = true
    }
  }
}

const orientation = new T.Euler()
const unitPatch = new T.Matrix4()

/** 身体朝局部 -Z。子网格使用厘米，放到世界时再转成米。 */
export function pose(out: T.Matrix4, at: T.Vector3, heading: number, pitch = 0, roll = 0, size = 1) {
  out.makeRotationFromEuler(orientation.set(pitch, -heading, roll, 'YXZ'))
  const s = size * 0.01
  for (let i = 0; i <= 10; i++) if (i % 4 !== 3) out.elements[i] *= s
  return out.setPosition(at)
}

export function part(parent: T.Matrix4, x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0) {
  unitPatch.makeRotationFromEuler(orientation.set(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z)
  return unitPatch.premultiply(parent)
}
