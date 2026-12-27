import type { Save } from '../story/model'
import { anglingSites } from '../buildings/anglingSites'

export type Water = keyof typeof anglingSites
export const species = ['silver', 'coral', 'chime', 'veil', 'mist', 'moon'] as const
export type Kind = (typeof species)[number]
export const waterFor = { angleBay: 'bay', angleLake: 'lake', angleEast: 'east' } as const
export type FishingPlace = keyof typeof waterFor
export const canAngle = (id: string): id is FishingPlace => Object.hasOwn(waterFor, id)
export const fishingPlaces = Object.keys(waterFor) as FishingPlace[]
export const rivers: Record<Water, { name: string; pair: [Kind, Kind]; hello: string }> = {
  bay: { name: '白沙湾', pair: ['silver', 'coral'], hello: '一根旧竹竿。旁边的牌子写着「鱼可以借，记得还」。' },
  lake: { name: '停针湖', pair: ['chime', 'veil'], hello: '湖底的钟停了，鱼儿倒是很守时。' },
  east: { name: '星砂礁', pair: ['mist', 'moon'], hello: '老周在这里等过一班船，等到钓竿都长出了叶子。' },
}
export const kinds: Record<
  Kind,
  { name: string; size: [number, number]; water: Water; far: boolean; ink: string; words: string; note: string }
> = {
  silver: {
    name: '银鳞月尾鱼',
    size: [23, 37],
    water: 'bay',
    far: false,
    ink: '#a7dbdf',
    words: '别紧张，今天我带饭了。',
    note: '尾鳍缺了一弯月亮。退潮时，它把浅滩当镜子照。',
  },
  coral: {
    name: '珊瑚鲷',
    size: [34, 54],
    water: 'bay',
    far: true,
    ink: '#e79172',
    words: '刚捞上来就冲我翻白眼。好，很新鲜。',
    note: '红白相间的鳞纹在水里像一段绸带。特别会拆解死结。',
  },
  chime: {
    name: '铃鳍鲤',
    size: [28, 48],
    water: 'lake',
    far: false,
    ink: '#70b8b2',
    words: '它一摆尾，岸上的铃就响了。',
    note: '七枚细小的金斑沿侧线排列。小满管它叫水里的北斗。',
  },
  veil: {
    name: '白纱锦鲤',
    size: [45, 68],
    water: 'lake',
    far: true,
    ink: '#f3dfaf',
    words: '我一松手，它的尾巴还在依依不舍。好吧，挂扣子上了。',
    note: '湖里每到六月就多出一片白纱。有人说，那是它换下来的夏装。',
  },
  mist: {
    name: '蓝雾飞鱼',
    size: [32, 52],
    water: 'east',
    far: false,
    ink: '#80baeb',
    words: '你会飞，怎么还要我送你回家？',
    note: '展开胸鳍，能从一片浪尖滑到另一片。小心它飞进船舱。',
  },
  moon: {
    name: '望月鱼',
    size: [55, 81],
    water: 'east',
    far: true,
    ink: '#e3c18f',
    words: '它身上的斑点一闪一闪。是刚才那艘船的灯吗？',
    note: '白天收拢光斑，入夜后在鱼群前面领路。渔夫不会把它带上岸。',
  },
}
export interface CatchMark {
  count: number
  longest: number
  first: number
  night: boolean
}
export type CatchBook = Partial<Record<Kind, CatchMark>>
export function validBook(book: CatchBook) {
  if (!book || typeof book !== 'object' || Array.isArray(book)) return false
  return Object.entries(book).every(([k, r]) => {
    if (!Object.hasOwn(kinds, k) || !r || typeof r !== 'object' || Array.isArray(r)) return false
    const [min, max] = kinds[k as Kind].size
    return (
      Number.isSafeInteger(r.count) &&
      r.count > 0 &&
      r.count <= 1000000 &&
      Number.isFinite(r.longest) &&
      r.longest >= min &&
      r.longest <= max &&
      Number.isSafeInteger(r.first) &&
      r.first > 0 &&
      typeof r.night === 'boolean'
    )
  })
}
export const lengthText = (n: number) => n.toFixed(1) + ' 厘米'
export const collectedFish = (book?: CatchBook) => species.filter((id) => book?.[id])
export const castLimit = 0.55
export const fishAt = (site: Water, charge: number) => rivers[site].pair[charge >= castLimit ? 1 : 0]
export function markFish(s: Save, kind: Kind, length: number, night: boolean) {
  const book = (s.memory.angling ??= {})
  const old = book[kind]
  const [min, max] = kinds[kind].size
  if (!Number.isFinite(length) || length < min || length > max) throw new RangeError('鱼的长度不在该种的范围内')
  const best = !old || length > old.longest
  book[kind] = {
    count: Math.min(1000000, (old?.count || 0) + 1),
    longest: Math.max(length, old?.longest || 0),
    first: old?.first ?? s.memory.tides,
    night: night || !!old?.night,
  }
  return { fresh: !old, best, complete: !old && collectedFish(book).length === species.length }
}
export const postcard = '鱼谱的封底慢慢浮出一行字。「第七条呢？」水面映出你举着竹竿的样子。哦，原来还有一条漏网之鱼。'
