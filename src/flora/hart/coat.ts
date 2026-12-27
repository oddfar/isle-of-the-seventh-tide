import * as T from 'three'
import { mix, TAU } from '../../engine/math'
import { type HartSkin } from './skin'

type Edge = { id: number; angle: number }
type Opening = { start: number; end: number; from: number; to: number; rim: Edge[] }

/** 每条腿各留一个圆角开口。用同一组顶点缝肩、臀和四肢，转身时不会浮出关节球。 */
export function barrel(skin: HartSkin, paint: (u: number, t: number) => void) {
  const b = skin.shape
  const w = skin.low ? 32 : 48,
    h = skin.low ? 34 : 68
  const holes: Opening[] = []
  for (const rear of [false, true])
    for (const side of [-1, 1]) {
      const a = skin.low ? 7 : 10,
        d = skin.low ? 13 : 20
      const start = side === 1 ? a : w - d,
        end = side === 1 ? d : w - a
      const from = (rear ? 10.5 : 2) * (h / 17),
        to = (rear ? 14.5 : 6) * (h / 17)
      const rim: Edge[] = []
      holes.push({ start, end, from, to, rim })
      skin.rims.set((rear ? '后' : '前') + side, rim)
    }
  const collar: Edge[] = []
  const arc = skin.low ? 5 : 8
  const neck = { start: -arc, end: arc, from: h / 17, to: (6 * h) / 17, rim: collar }
  holes.push(neck)
  skin.rims.set('颈', collar)
  const ids: number[] = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i < w; i++) {
      const k = i >= w - arc ? i - w : i
      const hole = holes.find((o) => k >= o.start && k <= o.end && j >= o.from && j <= o.to)
      if (hole && k > hole.start && k < hole.end && j > hole.from && j < hole.to) continue
      ids[j * w + i] = b.count
      if (hole) {
        const { start, end, from, to, rim } = hole
        const u = (2 * k - start - end) / (end - start),
          v = (2 * j - from - to) / (to - from)
        const x = u * Math.sqrt(1 - 0.39 * v * v),
          z = v * Math.sqrt(1 - 0.39 * u * u)
        const phi = Math.atan2(hole === neck ? x : -x, z)
        rim.push({ id: b.count, angle: phi < 0 ? phi + TAU : phi })
        paint(((start + end + (end - start) * x) * 0.5) / w, ((from + to + (to - from) * z) * 0.5) / h)
      } else paint(i / w, j / h)
    }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = i >= w - arc ? i - w : i
      if (holes.some((o) => k >= o.start && k < o.end && j >= o.from && j < o.to)) continue
      const a = j * w + i,
        q = j * w + ((i + 1) % w)
      b.face(ids[a], ids[q], ids[a + w], true)
      b.face(ids[q], ids[q + w], ids[a + w], true)
    }
  for (const hole of holes) hole.rim.sort((a, b) => a.angle - b.angle)
}

function knit(skin: HartSkin, a: Edge[], b: Edge[]) {
  // 两圈顶点数可以不同。根据两侧下一段的极角决定朝哪个方向分三角。
  let i = 0,
    j = 0
  while (i < a.length || j < b.length) {
    const next = i >= a.length ? Infinity : i + 1 < a.length ? a[i + 1].angle : a[0].angle + TAU
    const other = j >= b.length ? Infinity : j + 1 < b.length ? b[j + 1].angle : b[0].angle + TAU
    const p = a[i % a.length].id,
      q = b[j % b.length].id
    if (next < other) skin.shape.face(p, a[++i % a.length].id, q)
    else skin.shape.face(p, b[++j % b.length].id, q)
  }
}

/** 腿顶向髋或肩胛铺开，内侧留出胸腔和下腹的弧度。 */
export function shoulder(
  skin: HartSkin,
  base: T.Bone,
  body: T.Bone,
  top: T.Bone,
  rear: boolean,
  side: number,
  start: number,
  count: number
) {
  const hole = skin.rims.get((rear ? '后' : '前') + side)!
  const shape = skin.shape
  let prev: Edge[] = Array.from({ length: count }, (_, i) => ({ id: start + i, angle: (i / count) * TAU }))
  const lower = prev
  const p = new T.Vector3(),
    q = new T.Vector3(),
    v = new T.Vector3(),
    tint = new T.Color(),
    light = new T.Color()
  const rings = skin.low ? 2 : 4
  for (let j = 1; j <= rings; j++) {
    const t = j / (rings + 1)
    const curve = Math.sin(Math.PI * t)
    const first = shape.count
    const next: Edge[] = []
    let ix = 0
    skin.part(base, (b) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU
        while (ix + 1 < hole.length && hole[ix + 1].angle < a) ix++
        const left = hole[ix],
          right = hole[(ix + 1) % hole.length]
        const f = (a - left.angle) / (right.angle + (ix === hole.length - 1 ? TAU : 0) - left.angle)
        const u = Math.sin(a) * side,
          h = Math.cos(a)
        q.fromArray(shape.xyz, left.id * 3).lerp(v.fromArray(shape.xyz, right.id * 3), f)
        p.fromArray(shape.xyz, lower[i].id * 3).lerp(q, t)
        p.x += side * curve * (0.43 + u * (rear ? 1.26 : 1.04))
        p.y -= curve * (1.72 - 0.93 * u)
        p.z += curve * (h * (rear ? 0.94 : 0.87) - (rear ? 0.14 : 0.24))
        light.fromArray(shape.rgb, left.id * 3).lerp(tint.fromArray(shape.rgb, right.id * 3), f)
        tint.fromArray(shape.rgb, lower[i].id * 3).lerp(light, t)
        next.push({ id: b.v(p.x, p.y, p.z, tint), angle: a })
      }
    })
    skin.seam(first, () => [top, body, 0.11 + 0.89 * t * (1.15 - 0.15 * t)])
    knit(skin, prev, next)
    prev = next
  }
  knit(skin, prev, hole)
}

/** 连接肩胛与颈部的后缘、喉线各走一条曲线。按二者弦的中点、长度和切角驱动中间骨骼。 */
export function nape(
  skin: HartSkin,
  chest: T.Bone,
  lower: T.Bone,
  start: number,
  count: number,
  reach: number,
  radius: number
) {
  const rim = skin.rims.get('颈')!
  const upper: Edge[] = Array.from({ length: count }, (_, i) => ({ id: start + i, angle: (i / count) * TAU }))
  const rings = skin.low ? 3 : 6
  const sections: T.Bone[] = []
  const color = new T.Color(),
    light = new T.Color(),
    tint = new T.Color()
  let prev = rim
  for (let j = 1; j <= rings; j++) {
    const t = j / (rings + 1)
    const bone = skin.bone(chest, '拾月 · 鬐甲 ' + j, 0, 10.6 + (reach - 2.6) * t, -2.5)
    sections.push(bone)
    const next: Edge[] = []
    let ix = 0
    skin.part(bone, (b) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU
        while (ix + 1 < rim.length && rim[ix + 1].angle < a) ix++
        const left = rim[ix],
          right = rim[(ix + 1) % rim.length]
        const f = (a - left.angle) / (right.angle + (ix === rim.length - 1 ? TAU : 0) - left.angle)
        color.fromArray(b.rgb, left.id * 3).lerp(light.fromArray(b.rgb, right.id * 3), f)
        tint.fromArray(b.rgb, upper[i].id * 3)
        color.lerp(tint, t)
        const x = Math.sin(a) * mix(13.71, 11.46, t)
        next.push({ id: b.v(x, 0, Math.cos(a) * mix(16.48, radius, t), color), angle: a })
      }
    })
    knit(skin, prev, next)
    prev = next
  }
  knit(skin, prev, upper)
  const crest = new T.Vector3(),
    bib = new T.Vector3(),
    d = new T.Vector3()
  const back = new T.Vector3(),
    front = new T.Vector3()
  const a = new T.Vector3().fromArray(skin.shape.xyz, rim[0].id * 3).sub(chest.position)
  const b = new T.Vector3().fromArray(skin.shape.xyz, rim[rim.length / 2].id * 3).sub(chest.position)
  // 末端按颈椎的切线延展，前侧按伏身幅度贴近胸口。
  function section(bone: T.Bone, t: number, drink: number) {
    const s = 1 - t,
      k = 3 * t * s,
      p = 3 * t * t - 2 * t * t * t
    const cap = a.distanceTo(crest) * k * 0.39,
      lip = b.distanceTo(bib) * k * 0.32
    back
      .copy(a)
      .lerp(crest, p)
      .addScaledVector(d, -cap * t)
    back.y += 0.057 * cap * s
    back.z -= cap * s
    front
      .copy(b)
      .lerp(bib, p)
      .addScaledVector(d, -lip * t)
    front.y += (0.914 - 1.771 * drink) * lip * s
    front.z -= (0.32 + 0.94 * drink) * lip * s
    const y = back.y - front.y,
      z = back.z - front.z
    bone.position.copy(back).lerp(front, 0.5)
    bone.rotation.x = Math.atan2(-y, z)
    bone.scale.z = (Math.hypot(y, z) * 0.5) / mix(16.48, radius, t)
  }
  return (drink: number) => {
    d.set(0, 1, 0).applyQuaternion(lower.quaternion)
    crest.set(0, reach, radius).applyQuaternion(lower.quaternion).add(lower.position)
    bib.set(0, reach, -radius).applyQuaternion(lower.quaternion).add(lower.position)
    for (let i = 0; i < sections.length; i++) section(sections[i], (i + 1) / (rings + 1), drink)
  }
}

/** 绑定时颈椎竖直。用自然站姿重新计算肩部法线，再送回各骨骼的绑定空间，消除鬐甲亮缝。 */
export function softenNeck(mesh: T.SkinnedMesh, first: number, end: number) {
  mesh.updateMatrixWorld(true)
  const { geometry: g, skeleton: s } = mesh
  const p = g.attributes.position
  const n = g.attributes.normal
  const index = g.attributes.skinIndex
  const saved = new Float32Array(p.array.buffer.slice(first * 12, end * 12))
  const v = new T.Vector3()
  for (let i = first; i < end; i++) {
    mesh.getVertexPosition(i, v)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const undo = s.bones.map((b, i) =>
    new T.Matrix4().multiplyMatrices(mesh.bindMatrixInverse, b.matrixWorld).multiply(s.boneInverses[i]).invert()
  )
  for (let i = first; i < end; i++) {
    v.fromBufferAttribute(n, i).transformDirection(undo[index.getX(i)])
    n.setXYZ(i, v.x, v.y, v.z)
  }
  p.array.set(saved, first * 3)
}
