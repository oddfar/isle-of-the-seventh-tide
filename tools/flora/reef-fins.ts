import * as T from 'three'
import { createReefFish, type ReefKind } from '../../src/flora/reefFish'
import { forms } from '../../src/flora/reef/forms'
import { Anatomy } from '../../src/flora/reef/anatomy'
import { clamp } from '../../src/engine/math'

declare const process: { env: Record<string, string | undefined> }

const env = process.env
const kinds = (env.KIND?.split(',') ?? Object.keys(forms)) as ReefKind[]
const low = Boolean(env.LOW)
const hz = Number(env.HZ || 30),
  duration = Number(env.DURATION || 6)
const v = new T.Vector3(),
  p = new T.Vector3(),
  q = new T.Vector3(),
  a = new T.Vector3()
const results: {
  鱼种: string
  鳍根厘米: number
  胸鳍厘米: number
  腹鳍厘米: number
  最深时刻: number
  记录: string
}[] = []
let probes = 0,
  problems = 0
for (const kind of kinds) {
  const model = createReefFish(kind, low),
    body = new Anatomy(forms[kind])
  model.root.rotation.x = Number(env.PITCH || 0)
  const active = model.root.getObjectByName(forms[kind].name + ' · 鳍膜') as T.SkinnedMesh
  const g = active.geometry
  const bind = active.skeleton
  const trunks = bind.bones.filter((node, i) => i === 0 || node.name.includes('脊椎'))
  model.root.updateMatrixWorld(true)
  const sections = trunks.length - 1,
    origin = trunks[0].position.z
  const step = (48.76 - origin) / sections
  const inv = trunks.map(() => new T.Matrix4())
  const choices: number[] = []
  for (let i = 0; i < g.attributes.position.count; i++) {
    const style = g.attributes.coatMark.getX(i)
    if (style !== 7 && style !== 8) continue
    const t = g.attributes.coatMark.getZ(i)
    if (t < 0.19 && t > 0.001) continue
    if (!env.FULL && i % 3 !== 0) continue
    choices.push(i)
  }
  let worst = 99,
    rootGap = -99,
    location = '',
    when = 0,
    arm = 99,
    leg = 99
  for (let frame = 0; frame <= hz * duration; frame++) {
    const t = frame / hz
    model.update(1 / hz, t, Number(env.POWER ?? 1), 0.31)
    model.root.updateMatrixWorld(true)
    for (let i = 0; i < trunks.length; i++)
      inv[i].multiplyMatrices(trunks[i].matrixWorld, bind.boneInverses[i]).invert()
    for (const i of choices) {
      probes++
      v.fromBufferAttribute(g.attributes.position, i)
      let z = v.z
      active.applyBoneTransform(i, v).applyMatrix4(active.matrixWorld)
      for (let j = 0; j < 4; j++) {
        const along = clamp((z - origin) / step, 0, sections)
        const k = Math.min(sections - 1, Math.floor(along))
        q.copy(v).applyMatrix4(inv[k + 1])
        p.copy(v)
          .applyMatrix4(inv[k])
          .lerp(q, along - k)
        z = p.z
      }
      if (z > body.end || z < body.start) continue
      const rx = body.at(z, 2),
        ry = body.at(z, 3),
        y = body.at(z, 1)
      const gap = (Math.hypot(p.x / rx, (p.y - y) / ry) - 1) * Math.min(rx, ry)
      const fraction = g.attributes.coatMark.getZ(i)
      if (fraction < 0.001) {
        rootGap = Math.max(rootGap, gap)
        continue
      }
      const style = g.attributes.coatMark.getX(i)
      if (style === 7) arm = Math.min(arm, gap)
      else leg = Math.min(leg, gap)
      if (gap < worst) {
        worst = gap
        a.fromBufferAttribute(g.attributes.position, i)
        location = [style, i, +fraction.toFixed(2), ...a.toArray().map((x) => +x.toFixed(2))].join(' / ')
        when = t
      }
    }
  }
  if (worst < -0.62 || rootGap > 0.21) problems++
  results.push({
    鱼种: kind,
    鳍根厘米: +rootGap.toFixed(3),
    胸鳍厘米: +arm.toFixed(3),
    腹鳍厘米: +leg.toFixed(3),
    最深时刻: +when.toFixed(3),
    记录: location,
  })
}
console.table(results)
console.log({ low, hz, duration, probes, problems })
if (problems) throw Error('鳍根可能脱离或鳍膜过深穿入腹腔')
