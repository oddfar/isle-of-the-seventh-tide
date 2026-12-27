import * as T from 'three'
import { clamp, mix } from '../engine/math'
import type { Island } from '../world/island'

/** 蓝白相间的立漂。用铜环和朱红尖端区分水面朝上的那一段。 */
export function createBobber() {
  const root = new T.Group()
  root.name = '赤羽立漂'
  const part = (from: number, to: number, base: number, tip: number, hex: string, lit = false) => {
    const g = new T.CylinderGeometry(tip, base, to - from, 14)
    const m = lit ? new T.MeshBasicMaterial({ color: hex }) : new T.MeshLambertMaterial({ color: hex })
    const p = new T.Mesh(g, m)
    p.position.y = (from + to) / 2
    root.add(p)
  }
  part(-0.13, -0.057, 0.006, 0.014, '#152c44')
  part(-0.058, -0.014, 0.016, 0.034, '#153e56')
  part(-0.014, 0.038, 0.034, 0.031, '#f8eaca')
  part(0.038, 0.044, 0.032, 0.031, '#efc68b', true)
  part(0.044, 0.075, 0.031, 0.011, '#ce392d')
  part(0.075, 0.118, 0.008, 0.006, '#fff3ba', true)
  part(0.118, 0.17, 0.009, 0.006, '#ff553b', true)
  part(0.17, 0.18, 0.006, 0.002, '#fff1c8', true)
  return root
}
/** 让鱼线的宽度沿视距变化。端点绑定实际竿尖和浮漂，松线时中部自然下垂。 */
export class Thread {
  private readonly n = 28
  private readonly g = new T.BufferGeometry()
  private readonly positions = new T.BufferAttribute(new Float32Array((this.n + 1) * 6), 3).setUsage(
    T.DynamicDrawUsage
  )
  private readonly material = new T.MeshBasicMaterial({
    color: '#fff6d8',
    opacity: 0.83,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  readonly mesh = new T.Mesh(this.g, this.material)
  private here = new T.Vector3()
  private toEye = new T.Vector3()
  private lateral = new T.Vector3()
  private tangent = new T.Vector3()
  constructor() {
    const seq = []
    for (let i = 0; i < 2 * this.n; i += 2) seq.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    this.g.setAttribute('position', this.positions)
    this.g.setIndex(seq)
    this.mesh.name = '从竿尖垂下的线'
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
  }
  draw(a: T.Vector3, b: T.Vector3, cam: T.PerspectiveCamera, loose: number, pixels: number, wind: number) {
    const { n, here, toEye, lateral, tangent, positions } = this
    const width = (Math.tan((cam.fov * Math.PI) / 360) * 1.76) / Math.max(800, pixels)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        m = 4 * u * (1 - u)
      here.lerpVectors(a, b, u)
      here.y -= loose * m
      here.x += wind * m
      toEye.subVectors(cam.position, here)
      const r = clamp(width * toEye.length(), 0.0012, 0.008)
      tangent.subVectors(b, a)
      tangent.y -= loose * (4 - 8 * u)
      tangent.x += wind * (4 - 8 * u)
      lateral.crossVectors(tangent, toEye).normalize().multiplyScalar(r)
      positions.setXYZ(i * 2, here.x + lateral.x, here.y + lateral.y, here.z + lateral.z)
      positions.setXYZ(i * 2 + 1, here.x - lateral.x, here.y - lateral.y, here.z - lateral.z)
    }
    positions.needsUpdate = true
  }
}

/** 独立渲染另一层中的鱼，水面着色器依据波纹折射。正常游玩和非垂钓镜头没有这次绘制。 */
export class Underwater {
  private readonly target = new T.WebGLRenderTarget(384, 216)
  private readonly tint = new T.Color()
  private readonly eye = new T.PerspectiveCamera()
  private readonly layer = 5
  constructor(
    private w: Island,
    private low: boolean
  ) {
    this.target.texture.name = '浮漂下游动的鱼'
    this.eye.layers.set(this.layer)
    w.sky.ambient.layers.enable(this.layer)
    w.sky.sun.layers.enable(this.layer)
  }
  tag(fish: T.Group) {
    fish.traverse((piece) => piece.layers.enable(this.layer))
  }
  reset() {
    this.w.sky.water.uniforms.anglerWater.value.z = 0
  }
  paint(pos: T.Vector3, alpha: number, lake: boolean) {
    const { renderer, camera, scene, sky } = this.w
    const { eye, target } = this
    const { anglerWater, anglerFish, pixelSize } = sky.water.uniforms
    if (alpha <= 0.005) {
      this.reset()
      return
    }
    const width = renderer.domElement.width,
      height = renderer.domElement.height
    const resolution = Math.min(this.low ? 0.47 : 0.68, (this.low ? 672 : 1040) / Math.max(width, height))
    const x = Math.max(2, Math.round(width * resolution)),
      y = Math.max(2, Math.round(height * resolution))
    if (target.width !== x || target.height !== y) target.setSize(x, y)
    eye.copy(camera, false)
    eye.layers.set(this.layer)
    eye.updateMatrixWorld()
    const oldTarget = renderer.getRenderTarget(),
      oldAlpha = renderer.getClearAlpha(),
      oldShadows = renderer.shadowMap.enabled
    const bg = scene.background,
      oldColor = renderer.getClearColor(this.tint)
    try {
      scene.background = null
      renderer.shadowMap.enabled = false
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(target)
      renderer.render(scene, eye)
    } finally {
      renderer.setRenderTarget(oldTarget)
      renderer.setClearColor(oldColor, oldAlpha)
      scene.background = bg
      renderer.shadowMap.enabled = oldShadows
    }
    pixelSize.value.set(width, height)
    anglerWater.value.set(pos.x, pos.z, alpha, lake ? 1 : 0)
    anglerFish.value = target.texture
  }
}

export function fallingArc(out: T.Vector3, from: T.Vector3, to: T.Vector3, u: number, peak: number) {
  out.lerpVectors(from, to, clamp(u))
  out.y += peak * 4 * u * (1 - u)
  return out
}
export function lineSlack(distance: number, tension: number) {
  return Math.min(mix(0.196, 0.017, tension) * distance, 0.84)
}
