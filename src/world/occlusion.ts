import * as T from 'three'
import { TAU, clamp } from '../engine/math'
import { surface } from './terrain'

/** 随地面起伏的接触暗部。沿半径渐隐，避免坡上出现漂浮的黑色圆片。 */
export class ContactShadows {
  constructor(private floor = surface) {}
  private positions: number[] = []
  private opacity: number[] = []
  private indices: number[] = []
  add(x: number, z: number, rx: number, rz: number, dark = 0.37, steps = 10) {
    const start = this.opacity.length,
      center = this.floor(x, z)
    if (center < -0.06) return
    this.positions.push(x, center + 0.024, z)
    this.opacity.push(dark)
    let prev = 0
    for (const scale of [0.36, 0.68, 1]) {
      const row = this.opacity.length
      for (let j = 0; j < steps; j++) {
        const a = (TAU * j) / steps,
          u = x + Math.sin(a) * rx * scale,
          v = z + Math.cos(a) * rz * scale
        const y = this.floor(u, v)
        this.positions.push(u, y + 0.02, v)
        this.opacity.push(dark * (1 - scale) ** 1.43 * clamp(1.48 - Math.abs(center - y) * 1.23))
        const next = (j + 1) % steps
        if (!prev) this.indices.push(start, row + j, row + next)
        else this.indices.push(prev + j, row + j, row + next, prev + j, row + next, prev + next)
      }
      prev = row
    }
  }
  finish() {
    const geo = new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('weight', new T.Float32BufferAttribute(this.opacity, 1))
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `attribute float weight;varying float v;void main(){v=weight;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float v;void main(){gl_FragColor=vec4(.051,.086,.16,v);}`,
    })
    material.forceSinglePass = true
    const mesh = new T.Mesh(geo, material)
    mesh.renderOrder = 1
    return mesh
  }
}

export function footShadow(floor = surface) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1, 6, 6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { faint: { value: 0.41 } },
      vertexShader: `varying vec2 coord;void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord;uniform float faint;void main(){float g=dot(coord,coord);gl_FragColor=vec4(.042,.065,.114,(1.-smoothstep(.015,.96,g))*faint);}`,
    })
  )
  mesh.geometry.rotateX(-Math.PI / 2)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const p = mesh.geometry.getAttribute('position')
  function update(pos: T.Vector3) {
    const y = floor(pos.x, pos.z)
    const gap = Math.max(0, pos.y - y)
    mesh.material.uniforms.faint.value = 0.43 / (1 + gap * 2.7)
    const r = 1 + gap * 0.21
    for (let i = 0; i < 49; ++i) {
      const x = pos.x + ((i % 7) - 3) * r * 0.159,
        z = pos.z + (Math.floor(i / 7) - 3) * r * 0.126
      p.setXYZ(i, x, floor(x, z) + 0.033, z)
    }
    p.needsUpdate = true
  }
  return { mesh, update }
}
