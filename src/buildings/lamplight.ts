import * as T from 'three'
import type { Building } from './workshop'

export type Lamp = readonly [x: number, y: number, z: number, radius: number, gain: number]

/** 为近景、远景共用的静态网格供光，不给场景追加逐像素光源。 */
export function fixedLamps(root: T.Group, sources: readonly Lamp[]) {
  const mesh = root.getObjectByName(root.name + '·构件') as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>
  const g = mesh.geometry
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal')
  const glow = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    let sum = 0
    for (let j = 0; j < sources.length; j++) {
      const l = sources[j]
      const dx = l[0] - x,
        dy = l[1] - y,
        dz = l[2] - z,
        r = l[3]
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 >= r * r) continue
      const fade = 1 - d2 / (r * r)
      const facing = Math.abs(n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / Math.max(0.124, Math.sqrt(d2))
      sum += fade * fade * (0.446 + 0.554 * facing) * l[4]
    }
    glow[i] = Math.min(1.15, sum)
  }
  const warm = new T.BufferAttribute(glow, 1)
  g.setAttribute('wallWarm', warm)
  const far = root.getObjectByName(root.name + '·远景') as T.Mesh | undefined
  far?.geometry.setAttribute('wallWarm', warm)
  const value = { value: 0 }
  mesh.material.customProgramCacheKey = () => 'haichao-warm-wall-v1'
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.wallPower = value
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float wallWarm;\nvarying float vWarm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWarm = wallWarm;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float wallPower;\nvarying float vWarm;')
      .replace(
        '#include <opaque_fragment>',
        `
        outgoingLight += diffuseColor.rgb * vec3(1.,.51,.207) * vWarm * wallPower;
        #include <opaque_fragment>
      `
      )
  }
  return (power: number) => {
    value.value = 0.127 + 0.873 * power
  }
}

/** 柜台、窗户和吊灯的光晕使用同一次绘制。不改变原灯罩的几何和动画。 */
export function joinHalos(root: T.Group, name = root.name + '·微光', detail?: T.Group) {
  const sprites = root.children.filter((o): o is T.Sprite => o instanceof T.Sprite)
  const permanent = sprites.length
  if (detail) sprites.push(...detail.children.filter((o): o is T.Sprite => o instanceof T.Sprite))
  if (sprites.length < 2) return () => {}
  for (const light of sprites) light.removeFromParent()
  const g = new T.InstancedBufferGeometry()
  const n = sprites.length
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)
  )
  const center = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  const tint = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < n; i++) {
    const light = sprites[i]
    const { x, y, z } = light.position
    const color = light.material.color
    center.setXYZW(i, x, y, z, light.scale.x)
    tint.setXYZW(i, color.r, color.g, color.b, light.material.opacity)
  }
  g.setAttribute('centerSize', center)
  g.setAttribute('shade', tint)
  g.instanceCount = n
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      attribute vec4 centerSize;
      attribute vec4 shade;
      varying vec4 vTint;
      varying vec2 vPoint;
      void main() {
        vec4 eye=modelViewMatrix*vec4(centerSize.xyz,1.);
        eye.xy+=position.xy*centerSize.w*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*eye;
        vTint=shade;
        vPoint=2.*position.xy;
      }
    `,
    fragmentShader: `
      varying vec4 vTint;
      varying vec2 vPoint;
      void main() {
        float v=max(0.,1.-length(vPoint));
        float a=v*v*(.32+.68*v*v*v*v*v);
        gl_FragColor=vec4(vTint.rgb,vTint.a*a);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.name = name
  const bounds = new T.Box3()
  for (const light of sprites) {
    const radius = light.scale.x * 0.731
    bounds.union(new T.Box3().setFromCenterAndSize(light.position, new T.Vector3(2 * radius, 2 * radius, 2 * radius)))
  }
  g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  root.add(mesh)
  return () => {
    for (let i = 0; i < n; i++) tint.setW(i, i < permanent || detail?.visible ? sprites[i].material.opacity : 0)
    tint.needsUpdate = true
  }
}

/** 日落后让灯下的木板、布边和铜件一起变暖。光斑按灯芯的节奏轻微变化。 */
export function nightLights(model: Building, sources: readonly Lamp[]) {
  const warmth = fixedLamps(model.root, sources)
  const detail = model.root.getObjectByName(model.root.name + '·构件')?.parent
  const local = detail instanceof T.Group && detail !== model.root ? detail : undefined
  const shimmer = joinHalos(model.root, model.root.name + '·微光', local)
  const original = model.update
  model.update = (time, night) => {
    original?.(time, night)
    const phase = 0.966 + 0.022 * Math.sin(5.1 * time) + 0.012 * Math.sin(7.84 * time + 0.365)
    warmth(night * phase)
    shimmer()
  }
  model.update(0, 0)
  return model
}
