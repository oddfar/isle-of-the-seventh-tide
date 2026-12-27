import type { Anchor } from '../engine/player'
import type { Below } from './layout'

export type Drum = [number, number, number]
export type Undercroft = { anchor: Anchor; drum: Drum }
export const rings = ['潮', '月', '铃', '星', '帆', '贝'] as const
export const startDrums = (): Drum => [1, 3, 1]
export const dialGoal: Drum = [5, 0, 2]
export function turn(drums: Drum, i: number) {
  drums[i] = (drums[i] + 1) % 6
  if (i < 2) drums[i + 1] = (drums[i + 1] + 5) % 6
}
export const connected = (d: Drum) => d.every((k, i) => k === dialGoal[i])
export const toPower = (d: Drum, i: number) => (dialGoal[i] + 6 - d[i]) % 6
export const envelopes = ['rib', 'hold', 'cascade'] as const
export const boxes = ['before', 'now', 'after'] as const
export type Envelope = (typeof envelopes)[number]
export type Box = (typeof boxes)[number]
export const letters = {
  rib: {
    name: '沾着鲸油的信',
    box: 'now',
    to: '给此刻值夜的阿沅',
    lines: ['换班的人到了，今晚别再替我守着。', '门口有一碗没凉的面。把公章往边上挪挪，它占的是你的座。'],
    reply: '柜台后传出筷子碰碗的轻响。阿沅有点不好意思地擦了擦嘴。',
  },
  hold: {
    name: '红线缝过的信',
    box: 'after',
    to: '给往后花白了头发的许汐',
    lines: ['等到我们七十九岁，你要是还记得今天，答应我一件事。', '下回有人说想回家，先把筷子搁下，听听她怎么说。'],
    reply: '信筒里有人低低地应了一声。你闻到了木屋里煎药的苦味。',
  },
  cascade: {
    name: '夹着干花的信',
    box: 'before',
    to: '给昨天还没有上船的小满',
    lines: ['娘没不要你。她把金鱼分了两半，等你把它们合上。', '明早到了码头，要牵住她那只没提行李的手。'],
    reply: '信口掉出一朵小黄花，还是湿的。有人用铅笔在花背面写了个「好」。',
  },
} as const
export const boxLabel = { before: '潮前', now: '今夕', after: '潮后' } as const
export const isBox = (id: string): id is Box => (boxes as readonly string[]).includes(id)
export const isLetter = (id: string): id is Envelope => (envelopes as readonly string[]).includes(id)
export const collected = (id: Envelope) => 'mail-read-' + id
export const sent = (id: Envelope) => 'mail-sent-' + id
export const generator = 'mail-power'
export const metPost = 'mail-hello'
export const receipt = 'mail-receipt'
export function filled(once: string[], box: Box) {
  return envelopes.some((id) => once.includes(sent(id)) && letters[id].box === box)
}
export const readCount = (once: string[]) => envelopes.filter((id) => once.includes(collected(id))).length
export const sentCount = (once: string[]) => envelopes.filter((id) => once.includes(sent(id))).length
export const holding = (once: string[]) =>
  envelopes.filter((id) => once.includes(collected(id)) && !once.includes(sent(id)))
const actionLabels = {
  up: '返回地面',
  mailwoman: '和阿沅说话',
  dynamo: '查看转轮',
  hold: '检查沉船',
  rib: '查看鲸骨下的信',
  cascade: '捡起干花信',
} as const

/** 离开洞穴或回到前一次抉择后，手里还有的信才能重读。 */
export function postAction(id: Below, once: string[]) {
  if (isBox(id)) {
    const canPost = !filled(once, id) && envelopes.some((k) => once.includes(collected(k)) && !once.includes(sent(k)))
    return (canPost ? '投进' : '查看') + '「' + boxLabel[id] + '」'
  }
  if (isLetter(id)) {
    if (once.includes(sent(id))) return '查看信留下的凹痕'
    if (once.includes(collected(id))) return '重读旧信'
  }
  return actionLabels[id]
}

export function remaining(once: string[]): Below[] {
  if (!once.includes(generator)) return ['dynamo']
  const lost = envelopes.filter((id) => !once.includes(collected(id)))
  if (lost.length) return lost
  if (sentCount(once) < 3) return boxes.filter((id) => !filled(once, id))
  if (once.includes(receipt)) return ['up']
  return ['mailwoman']
}
