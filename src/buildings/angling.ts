import * as T from 'three'
import { buildStand } from './angeom/frame'
import { stands, type AnglingPlace } from './angeom/layout'
export { anglingSites } from './anglingSites'
export { anglingBlocks } from './angeom/layout'

/** 潮水边的小架是固定设施，物理盒由世界初始化时读取，模型可以稍后载入。 */
export function createAnglingSpots(low = false) {
  const root = new T.Group()
  root.name = '逐浪垂钓·三处钓场'
  const pieces = (Object.keys(stands) as AnglingPlace[]).map((id) => {
    const stand = buildStand(id, low)
    const p = stands[id]
    const layers = new T.LOD()
    layers.name = stand.root.name + '·岸线'
    layers.position.set(p.x, p.y, p.z)
    layers.rotation.y = p.yaw
    layers.addLevel(stand.root, 0)
    layers.addLevel(new T.Group(), low ? 55 : 76, 0.072)
    root.add(layers)
    return stand
  })
  return {
    root,
    update(time: number, night: number) {
      for (const stand of pieces) if (stand.root.visible) stand.update?.(time, night)
    },
  }
}
