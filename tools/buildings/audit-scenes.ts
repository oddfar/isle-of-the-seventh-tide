import type { Group } from 'three'
import { createBuilding, type BuildingKind } from '../../src/buildings'
import { createAerie } from '../../src/buildings/aerie'
import { createAfterStation } from '../../src/buildings/afterstation'
import { createAnglingSpots } from '../../src/buildings/angling'
import { createCutter } from '../../src/buildings/cutter'
import { createLocker, createPost } from '../../src/buildings/post'
import { createTerminus } from '../../src/buildings/terminus'

declare const process: { argv: string[] }

/** 两种几何检查共用同一批模型。逐项构建，防止一次创建两座完整车站。 */
export function auditScenes() {
  const catalog: Record<string, () => { root: Group }> = {}
  for (const kind of [
    'cottage',
    'pier',
    'boat',
    'lighthouse',
    'shrine',
    'wreck',
    'stall',
    'windmill',
    'shed',
  ] as BuildingKind[])
    catalog[kind] = () => createBuilding(kind)
  Object.assign(catalog, {
    aerie: createAerie,
    post: createPost,
    locker: createLocker,
    cutter: createCutter,
    terminus: createTerminus,
    station: () => createAfterStation(false),
    lightStation: () => createAfterStation(true),
    angling: () => createAnglingSpots(false),
    lightAngling: () => createAnglingSpots(true),
  })
  const chosen = process.argv.slice(2)
  for (const name of chosen) if (!Object.hasOwn(catalog, name)) throw new Error('未知场景名称 ' + name)
  return Object.entries(catalog).filter(([id]) => !chosen.length || chosen.includes(id))
}
