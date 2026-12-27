import * as T from 'three'
import { type Workshop } from '../workshop'

type Part = {
  root: T.Group
  previous: T.Matrix4
  surface: T.BufferGeometry
  offset: number
}

/** 邮筒翻板、指针、信件、印戳只做刚体移动。合并为一次绘制，未变化的零件跳过顶点更新。 */
export class Mechanism {
  private parts: Part[] = []
  private count = 0

  mount(b: Workshop) {
    const { root } = b.finish()
    const mesh = root.children[0] as T.Mesh
    const surface = mesh.geometry
    this.parts.push({ root, previous: new T.Matrix4().makeScale(0, 0, 0), surface, offset: -1 })
    this.count += surface.getAttribute('position').count
    return root
  }

  attach(parent: T.Group) {
    const g = new T.BufferGeometry()
    const positions = new T.BufferAttribute(new Float32Array(this.count * 3), 3).setUsage(T.DynamicDrawUsage)
    const normals = new T.BufferAttribute(new Float32Array(this.count * 3), 3).setUsage(T.DynamicDrawUsage)
    const colors = new T.BufferAttribute(new Float32Array(this.count * 3), 3).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position', positions)
    g.setAttribute('normal', normals)
    g.setAttribute('color', colors)
    const model = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    model.name = parent.name + '·机件'
    model.receiveShadow = model.castShadow = true
    parent.add(model)
    return () => {
      // 信件、花和面碗只在出现时占用绘制区。保持原来次序，收走时后续零件向前挪一次。
      let changed = false,
        recolor = false,
        used = 0
      for (const part of this.parts) {
        const { root, previous, surface } = part
        if (!root.visible) {
          part.offset = -1
          continue
        }
        const offset = used
        const src = surface.getAttribute('position')
        used += src.count
        root.updateMatrix()
        if (part.offset === offset && previous.equals(root.matrix)) continue
        if (part.offset !== offset) {
          part.offset = offset
          colors.array.set(surface.getAttribute('color').array, offset * 3)
          recolor = true
        }
        changed = true
        previous.copy(root.matrix)
        const e = root.matrix.elements
        const basis = surface.getAttribute('normal')
        for (let i = 0; i < src.count; i++) {
          const x = src.getX(i),
            y = src.getY(i),
            z = src.getZ(i)
          const u = basis.getX(i),
            v = basis.getY(i),
            w = basis.getZ(i)
          positions.setXYZ(
            i + offset,
            e[0] * x + e[4] * y + e[8] * z + e[12],
            e[1] * x + e[5] * y + e[9] * z + e[13],
            e[2] * x + e[6] * y + e[10] * z + e[14]
          )
          normals.setXYZ(
            i + offset,
            e[0] * u + e[4] * v + e[8] * w,
            e[1] * u + e[5] * v + e[9] * w,
            e[2] * u + e[6] * v + e[10] * w
          )
        }
      }
      g.setDrawRange(0, used)
      if (!changed || !used) return
      upload(positions, used)
      upload(normals, used)
      if (recolor) upload(colors, used)
      if (!g.boundingSphere) {
        g.computeBoundingSphere()
        g.boundingSphere!.radius += 1.046
      }
    }
  }
}

function upload(attr: T.BufferAttribute, used: number) {
  attr.clearUpdateRanges()
  attr.addUpdateRange(0, used * attr.itemSize)
  attr.needsUpdate = true
}
