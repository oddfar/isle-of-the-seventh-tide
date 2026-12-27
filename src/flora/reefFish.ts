import { forms, type ReefKind } from './reef/forms'
import { ReefRig } from './reef/skin'
import { buildBody } from './reef/head'
import { buildFins } from './reef/fins'

export type { ReefKind }

/** 静态全长一米，鱼头朝局部 -Z。场景负责根节点的缩放和位姿，鱼线挂到上唇尖。 */
export function createReefFish(kind: ReefKind, low = false) {
  const rig = new ReefRig(forms[kind], low)
  buildBody(rig)
  buildFins(rig)
  rig.finish()
  return { root: rig.root, mouth: rig.mouth, update: rig.update }
}
