import type { anglingSites } from '../anglingSites'
import type { Block } from '../workshop'

export type AnglingPlace = keyof typeof anglingSites

/** 木牌与小架都在玩家左侧，钓鱼站位本身不设碰撞。白沙湾使用原来临水的苔石作为阶座。 */
export const stands = {
  bay: { x: -11.235, y: 0.526, z: 6.146, yaw: 1.934, width: 1.028, depth: 0.586, floor: 0.328, top: 1.913 },
  lake: { x: 42.079, y: 2.642, z: -22.844, yaw: -2.564, width: 0.956, depth: 0.601, floor: 2.369, top: 4.104 },
  east: { x: 83.645, y: 0.246, z: -4.313, yaw: -0.908, width: 0.914, depth: 0.512, floor: 0.084, top: 1.558 },
} as const

/** 已经是世界坐标，以每处一个包围盒约束伸出的木桩、钓具架与起跳后的落脚。 */
export const anglingBlocks: Block[] = Object.values(stands).map(({ x, z, yaw, width, depth, floor, top }) => ({
  x,
  z,
  yaw,
  w: width,
  d: depth,
  from: floor,
  to: top,
}))
