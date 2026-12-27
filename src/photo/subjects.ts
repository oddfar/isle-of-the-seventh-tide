import * as T from 'three'
import { clamp, gap } from '../engine/math'
import type { Collision } from '../engine/collision'
import type { Island } from '../world/island'
import type { UnderWalk } from '../cavern/underwalk'
import type { Sailing } from '../marine/sailing'
import { gate } from '../marine/chart'
import { district, locations as L } from '../world/atlas'
import { place } from '../cavern/layout'
import type { Save } from '../story/model'
import type { Caption } from './store'

export const specimens = {
  bronze: ['两股海风', '风铃坡古树下，抬高镜头对准那枚小铜铃。'],
  dinghy: ['独木成舟', '站在西边的旧码头，拍下海面上摇晃的小船。'],
  tower: ['归鸟岬', '岛北红白相间的灯塔。退后一些，看向塔顶。'],
  cat: ['鱼市的七两', '到旧鱼市附近的草丛里找一只爱跟人的猫。'],
  wing: ['指尖之春', '白天慢慢走近花丛，镜头对准停在花上的蝴蝶。'],
  hart: ['蹄印像月牙', '从风铃坡往东，找一对会在月下发光的鹿角。'],
  mill: ['借一架风', '从垭口望向风车，把四扇风帆的轴心收入画面。'],
  glider: ['我也有翅膀', '乘纸鸢滑翔，切到同行镜头，让双翼一起入镜。'],
  afterglow: ['日光将尽', '黄昏向西或西北眺望，把落日留在照片里。'],
  liner: ['月下归鸟轮', '子夜在旧栈桥附近摇一次铃。把镜头朝西，看看雾里有没有船。'],
  swimmer: ['越过水线', '游进湖心或近海，在同行镜头中留下自己游泳的样子。'],
  ghost: ['你身后有人', '月亮升起来后，在夜路上走一会儿，然后停下。'],
  gateway: ['穿过天门', '从西岸眺望海蚀崖，或驾船开近拱洞。'],
  dolphin: ['与浪同行', '离开东岸后留意船边跃起的海豚。'],
  whale: ['呼吸的海', '在北灯附近放慢船速，望向外海。'],
  whaleBones: ['海的肋骨', '沿着听潮窟的西路寻找一副很大的白骨。'],
  falls: ['水落成星', '听潮窟东路深处的荧光瀑布。'],
  clerk: ['来信请签收', '走进候潮邮局，给柜台后的姑娘拍张照。'],
} as const
export type Subject = keyof typeof specimens
export const subjectIds = Object.keys(specimens) as Subject[]
export const isSubject = (v: string): v is Subject => Object.hasOwn(specimens, v)
export const stamp = (id: Subject) => 'photo-' + id
export const credited = (s: Save) => subjectIds.filter((id) => s.memory.once.includes(stamp(id)))
export type Viewport = { w: Island; sea: Sailing; cave?: UnderWalk; flight?: Save['run']['flight'] }
export type Framed = { id: Subject; pixel: T.Vector3; ratio: number }
export function cameraOf(v: Viewport) {
  return v.cave?.active ? v.cave.camera : v.w.camera
}
export function currentPlace(v: Viewport) {
  const { w, cave, sea } = v
  if (cave?.active) return place([cave.player.pos.x, cave.player.pos.z])
  const p = w.player.pos
  if (v.flight) return v.flight.deck ? '归鸟观测台' : district(p.x, p.z) + '上空'
  if (sea.active) return gap([p.x, p.z], gate) < 29 ? '天门崖' : '天门近海'
  return district(p.x, p.z)
}
export function photoCaption(v: Viewport, s: Save, found: Framed[]): Caption {
  return {
    place: currentPlace(v),
    tide: s.memory.tides,
    time: v.cave?.active ? '洞中' : v.w.night > 0.58 ? '子夜' : v.w.phase > 0.32 ? '黄昏' : '午后',
    subjects: found.map((k) => k.id),
  }
}

/** 以本帧相机的投影、物件视角大小与地形遮挡决定入镜。远处大景物只检查到表面。 */
export function measure(v: Viewport) {
  const { w, cave, sea } = v,
    cam = cameraOf(v),
    eye = cam.position
  const framed: Framed[] = []
  const tmp = new T.Vector3(),
    clip = new T.Vector3(),
    front = new T.Vector3()
  const check = (id: Subject, point: T.Vector3, r: number, solids?: Collision, min = 0.033) => {
    if (framed.some((f) => f.id === id)) return
    clip.copy(point).project(cam)
    if (clip.z > 1 || clip.z < 0 || Math.abs(clip.x) > 0.86 || Math.abs(clip.y) > 0.778) return
    const d = point.distanceTo(eye)
    if (d < r * 0.26) return
    const ratio = (r * cam.projectionMatrix.elements[5]) / d
    if (ratio < min || ratio > 3.32) return
    front.lerpVectors(point, eye, clamp(r / d, 0.0, 0.82))
    if (solids && !solids.visible(eye, front)) return
    if (!sea.active && !cave?.active && w.hero.root.visible && d > eye.distanceTo(w.player.pos)) {
      const torso = w.player.pos.clone()
      torso.y += 1.17
      const range = eye.distanceTo(torso)
      torso.project(cam)
      if (
        Math.abs(clip.x - torso.x) < (cam.projectionMatrix.elements[0] * 0.245) / range &&
        Math.abs(clip.y - torso.y) < (cam.projectionMatrix.elements[5] * 0.58) / range
      )
        return
    }
    framed.push({ id, pixel: clip.clone(), ratio })
  }
  if (cave?.active) {
    check('clerk', tmp.set(32, 3.8, -25.62), 0.56, cave.solids, 0.046)
    check('falls', tmp.set(53.78, 7.53, -20.71), 3.29, cave.solids, 0.063)
    check('whaleBones', tmp.set(9.85, 4.76, -8.3), 2.02, cave.solids, 0.094)
  } else {
    if (sea.active) {
      for (const sight of sea.creatures.landmark()) check(sight.id, sight.at, sight.radius, undefined, 0.016)
    } else {
      const bell = w.flora.root.getObjectByName('风铃 · 贝纹')
      if (bell) check('bronze', bell.getWorldPosition(tmp), 0.227, w.collision, 0.053)
      if (w.ferry.landmark)
        check('liner', tmp.copy(w.ferry.landmark).add(new T.Vector3(0, 3.8, 0)), 5.8, w.collision, 0.085)
      if (w.player.swimming && w.hero.root.visible)
        check('swimmer', tmp.copy(w.hero.root.position).add(new T.Vector3(0, 1.26, 0)), 0.34, w.collision, 0.047)
      if (w.hart.root.visible) {
        const deer = w.hart.root
        check('hart', tmp.set(0, 1.08, -0.32).applyMatrix4(deer.matrixWorld), 0.89, w.collision, 0.067)
      }
      if (v.flight && !v.flight.deck && v.flight.open > 0.74 && w.hero.root.visible) {
        check('glider', tmp.copy(w.hero.root.position).add(new T.Vector3(0, 1.87, 0)), 1.28, undefined, 0.127)
      }
      const cat = w.wildlife.catPosition
      if (cat.distanceToSquared(eye) < 100)
        check('cat', tmp.copy(cat).add(new T.Vector3(0, 0.224, 0)), 0.38, w.collision, 0.051)
      const wings = w.wildlife.root.getObjectByName('蝴蝶 · 触角') as T.InstancedMesh | undefined
      if (wings?.visible) {
        const matrix = new T.Matrix4()
        for (let i = 0; i < wings.count; i++) {
          wings.getMatrixAt(i, matrix)
          tmp.setFromMatrixPosition(matrix).applyMatrix4(wings.matrixWorld)
          if (tmp.distanceToSquared(eye) < 81) check('wing', tmp, 0.083, w.collision, 0.022)
        }
      }
      for (const actor of w.pursuit.spirits) {
        if (w.pursuit.active && actor.root.visible)
          check('ghost', tmp.copy(actor.root.position).setY(actor.root.position.y + 1.23), 0.74, w.collision)
      }
      const visitor = w.visitor.point
      if (visitor) check('ghost', tmp.copy(visitor).setY(visitor.y + 1.27), 0.67, w.collision)
    }
    check('dinghy', tmp.set(L.boat[0], 0.34, L.boat[1]), 1.79, w.collision, 0.068)
    const mill = w.built.get('windmill')?.root.getObjectByName('风车帆架')
    if (mill) check('mill', mill.getWorldPosition(tmp), 2.71, w.collision, 0.092)
    const sun = w.sky.water.uniforms
    if (sun.sunset.value > 0.78 && w.night < 0.27 && w.climate === 'clear') {
      tmp.copy(eye).addScaledVector(sun.shine.value, 120)
      check('afterglow', tmp, 4.2, w.collision, 0.027)
    }
    check('tower', tmp.set(L.lighthouse[0], 23.62, L.lighthouse[1]), 3.2, w.collision, 0.07)
    check('gateway', tmp.set(gate[0], 8.3, gate[1]), 8.57, w.collision, 0.075)
  }
  const score = (item: Framed) => Math.hypot(item.pixel.x, item.pixel.y) - Math.min(item.ratio, 0.27) * 0.62
  return framed.sort((a, b) => score(a) - score(b)).slice(0, 1)
}
