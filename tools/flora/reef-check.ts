import * as T from 'three'
import { createReefFish, type ReefKind } from '../../src/flora/reefFish'
import { forms } from '../../src/flora/reef/forms'
import { Anatomy } from '../../src/flora/reef/anatomy'
import { smooth, TAU } from '../../src/engine/math'

declare const process: { env: Record<string, string | undefined> }

const env = process.env
const duration = Number(env.DURATION || 12)
const low = Boolean(env.LOW)
const rates = (env.HZ || '15,30,60,120').split(',').map(Number)
const kinds = (env.KIND?.split(',') ?? Object.keys(forms)) as ReefKind[]
const rows: Record<string, number | string>[] = []
const t0 = performance.now()
let frames = 0,
  nodes = 0,
  problems = 0,
  budget = 0,
  maxLinkGap = 0,
  vertices = 0
const check = (value: boolean, issue: string) => {
  if (value) return
  if (problems++ < 18) console.error(issue)
}
const p = new T.Vector3(),
  v = new T.Vector3(),
  w = new T.Vector3()
const a = new T.Vector3(),
  c = new T.Vector3(),
  last = new T.Vector3(),
  tip = new T.Vector3()
const inv = new T.Matrix4(),
  point = new T.Vector3()
const round = (x: number) => +x.toFixed(5)

for (const kind of kinds) {
  const start = performance.now()
  const model = createReefFish(kind, low)
  const init = performance.now() - start
  const mesh: T.SkinnedMesh[] = []
  model.root.traverse((o) => {
    if (o instanceof T.SkinnedMesh) mesh.push(o)
  })
  check(mesh.length === 2, kind + ' 的身体或鳍膜缺失')
  const [body, fins] = mesh
  const form = forms[kind]
  const anatomy = new Anatomy(form)
  const skeleton = body.skeleton
  const n = skeleton.bones.length
  check(skeleton === fins.skeleton, kind + ' 的鳍膜没有共享骨骼')
  model.root.updateMatrixWorld(true)
  model.mouth.getWorldPosition(tip)
  check(Math.abs(tip.z + 0.5) < 0.00001 && Math.abs(tip.x) < 0.00001, kind + ' 的鱼线挂点不在上唇')
  const box = new T.Box3().setFromObject(model.root, true)
  const len = box.max.z - box.min.z
  check(Math.abs(len - 1) < 0.0005, kind + ' 的静止长度异常 ' + len)
  let count = 0,
    bytes = 0,
    lips = -1,
    tail = -1,
    tailZ = -1
  const scan: number[][] = [[], []]
  const bases: number[] = []
  for (let j = 0; j < mesh.length; j++) {
    const g = mesh[j].geometry
    const { position, skinWeight, skinIndex, coatMark } = g.attributes
    for (const att of Object.values(g.attributes)) {
      bytes += att.array.byteLength
      check(att.array.every(Number.isFinite), kind + ' 非有限顶点值')
      check(att.count === position.count, kind + ' 属性顶点数不一致')
    }
    const idx = g.index!
    bytes += idx.array.byteLength
    count += idx.count / 3
    for (let i = 0; i < position.count; i++) {
      const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
      check(Math.abs(sum - 1) < 1e-5, kind + ' 权重和异常')
      check(
        skinIndex.getX(i) >= 0 && skinIndex.getX(i) < n && skinIndex.getY(i) >= 0 && skinIndex.getY(i) < n,
        kind + ' 骨骼编号异常'
      )
      p.fromBufferAttribute(position, i)
      if (!j && p.clone().multiplyScalar(0.01).distanceTo(tip) < 0.000005) lips = i
      if (j && p.z > tailZ) {
        tail = i
        tailZ = p.z
      }
      if (j && Math.abs(coatMark.getZ(i)) < 0.00001) bases.push(i)
      if (i % 53 === 0 || env.FULL) scan[j].push(i)
    }
    for (const i of idx.array) check(i >= 0 && i < position.count, kind + ' 参考未知顶点')
  }
  check(lips >= 0 && tail >= 0, kind + ' 上唇或尾鳍顶点查找失败')
  const links = skeleton.bones.filter((o) => o.name.includes('脊椎'))
  let anchorError = 0,
    maxSpeed = 0,
    maxTip = 0,
    maxYaw = 0,
    rootGap = -100,
    eye = 0
  let timing = 0
  for (const hz of rates) {
    const len = Math.round(duration * hz)
    for (let i = 0; i <= len; i++) {
      const t = i / hz
      const power = smooth(0.6, 2.4, t) * smooth(duration - 0.13, duration - 2.41, t)
      const value = power * (0.81 + 0.19 * Math.cos(t * 2.7))
      const q = 0.257 + 0.362 * (0.5 + 0.5 * Math.sin(0.53 * t))
      model.root.scale.setScalar(q)
      model.root.position.set(-11 + 2.6 * Math.sin(0.56 * t), 1.49 + 0.43 * Math.cos(0.82 * t), 31 + 0.32 * t)
      model.root.rotation.set(0.43 + 0.83 * Math.sin(0.69 * t), 0.26 - 0.94 * t, 0.41 * Math.cos(0.64 * t), 'YXZ')
      const before = performance.now()
      model.update(1 / hz, t, value, 0.5 + 0.5 * Math.cos(t * TAU * 0.28))
      timing += performance.now() - before
      model.root.updateMatrixWorld(true)
      frames++
      const scale = q * 0.01
      for (const bone of links) {
        const d = bone.getWorldPosition(p).distanceTo(bone.parent!.getWorldPosition(v))
        maxLinkGap = Math.max(maxLinkGap, Math.abs(d - scale * bone.position.length()))
        maxYaw = Math.max(maxYaw, Math.abs(bone.rotation.y))
      }
      for (const bone of skeleton.bones)
        check(bone.matrixWorld.elements.every(Number.isFinite), kind + ' 非有限骨骼矩阵')
      nodes += n
      const actual = body
        .applyBoneTransform(lips, p.fromBufferAttribute(body.geometry.attributes.position, lips))
        .applyMatrix4(body.matrixWorld)
      const err = actual.distanceTo(model.mouth.getWorldPosition(v))
      anchorError = Math.max(anchorError, err)
      fins.applyBoneTransform(tail, p.fromBufferAttribute(fins.geometry.attributes.position, tail))
      if (i > 0) maxSpeed = Math.max(maxSpeed, p.distanceTo(last) * hz * 0.01)
      last.copy(p)
      maxTip = Math.max(maxTip, Math.abs(p.x) * 0.01)
      if (i % Math.max(1, Math.floor(hz / 6)) !== 0) continue
      for (let j = 0; j < mesh.length; j++) {
        const m = mesh[j],
          g = m.geometry
        for (const k of scan[j]) {
          m.applyBoneTransform(k, point.fromBufferAttribute(g.attributes.position, k))
          check(point.length() < 83, kind + ' 顶点离开局部包围球')
          vertices++
        }
      }
      for (const k of bases) {
        const g = fins.geometry
        const base = g.attributes.skinIndex.getX(k)
        if (base >= links.length + 1) continue
        inv.multiplyMatrices(skeleton.bones[base].matrixWorld, skeleton.boneInverses[base]).invert()
        v.fromBufferAttribute(g.attributes.position, k)
        w.copy(v)
        fins.applyBoneTransform(k, w).applyMatrix4(fins.matrixWorld).applyMatrix4(inv)
        if (w.z > anatomy.end || w.z < anatomy.start) continue
        const rx = anatomy.at(w.z, 2),
          ry = anatomy.at(w.z, 3),
          y = anatomy.at(w.z, 1)
        const gap = (Math.hypot(w.x / rx, (w.y - y) / ry) - 1) * Math.min(rx, ry)
        if (gap > rootGap) {
          rootGap = gap
          if (gap > 0.14 && env.TRACE) console.log(kind, '鳍根间距', round(gap), k, t, v.toArray(), w.toArray())
        }
      }
      const gill = skeleton.bones.find((o) => o.name.includes('右鳃盖'))!
      const joint = skeleton.bones.find((o) => o.name.includes('下颌'))!
      a.setFromMatrixPosition(gill.matrixWorld)
      c.setFromMatrixPosition(joint.matrixWorld)
      check(a.distanceTo(c) < 0.38 * q, kind + ' 颌骨离开头部')
      eye = Math.max(eye, gill.rotation.y)
    }
  }
  check(maxLinkGap < 1e-6, '脊椎段伸长')
  check(maxYaw < 0.87, kind + ' 单节扭转过大')
  check(maxTip > 0.049, kind + ' 尾摆幅度不足')
  check(anchorError < 0.00001, kind + ' 鱼线挂点脱离上唇')
  check(eye > 0.061, kind + ' 鳃盖没有张开')
  check(rootGap < 0.34, kind + ' 鳍根可能出体 ' + rootGap)
  budget += bytes
  rows.push({
    鱼种: kind,
    三角面: count,
    骨骼: n,
    缓冲兆字节: round(bytes / 1e6),
    生成毫秒: round(init),
    静长: round(len),
    尾摆米: round(maxTip),
    挂点误差: round(anchorError),
    峰值尾速: round(maxSpeed),
    鳍根余量厘米: round(rootGap),
    单节转角: round(maxYaw),
    更新微秒: round((timing * 1000) / (duration * rates.reduce((a, b) => a + b, 0))),
  })
}
console.table(rows)
console.log({
  low,
  rates,
  duration,
  frames,
  nodes,
  vertices,
  bufferMB: round(budget / 1e6),
  maxLinkGap,
  problems,
  ms: round(performance.now() - t0),
})
if (problems) throw Error('六鱼模型复核失败')
