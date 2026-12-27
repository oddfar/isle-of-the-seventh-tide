import type { Group } from 'three'

/** 甲板、转轴和图桌都以旧灯塔的底座为原点，正南沿局部 +Z。 */
export const deckY = 11.94
export const scopeX = -2.32,
  scopeZ = 5.56
export const chartX = 2.436,
  chartZ = 5.247
export const poleX = 2.958,
  poleZ = 3.176
export const ink = 0x203847
export const steel = 0x405669
export const aqua = 0x357879
export const jade = 0x175c68
export const chalk = 0xffe6b6
export const honey = 0xdc9e63
export const rose = 0xbb4531
export const brown = 0x724334
export const pitch = 0x492f2e
export const planks = [0xac714b, 0xc48858, 0xb97f53, 0xb27143, 0xc88f5c, 0xb57b56, 0xcc935f]
export const braces = [0x724635, 0x71412d, 0x865035, 0x6a3e30]

export interface Aerie {
  root: Group
  update(time: number, night: number): void
}
