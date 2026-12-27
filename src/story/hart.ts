import type { Site } from '../world/atlas'
import { act, ask, back, choice, lines, me, say, wind, type Operation, type Scene, type SceneID } from './dialogue'
import { has, knows, remember, type Save } from './model'

export const stations = ['deerGrove', 'deerPost', 'deerWind', 'deerLake'] as const
export type Station = (typeof stations)[number]
export const isStation = (id: Site | SceneID | undefined): id is Station => !!id && stations.some((v) => v === id)
export const currentStation = (s: Save) => stations[s.memory.hart?.leg ?? 0]
export const actions = ['untieHart', 'hearHart', 'showHart', 'freeHart'] as const
export const taskNames = ['看一看白角鹿', '听铜牌里的动静', '捡起落在草丛里的票', '听一段旧船上的故事']
export const hints = [
  '沿风铃坡东边的小径，找一头角上系着青绳的鹿。',
  '跟上拾月，它停在青萝径的岔路上。',
  '循着蹄印往东，前面的小坡上有什么在发光。',
  '它转向了北边，去停针湖东岸看看。',
]
export function hartStep(s: Save, op: Operation) {
  const n = actions.findIndex((v) => v === op)
  if (n < 0) return
  const p = s.memory.hart
  if (knows(s, 'antler') || n !== (p?.leg ?? 0) || (p && p.progress < 1)) return {}
  if (n < 3) {
    s.memory.hart = { leg: n + 1, progress: 0, follow: false }
    return { sound: 'bell', caption: hints[n + 1] }
  }
  remember(s, 'antler')
  if (p) p.follow = true
  return { sound: 'seven', caption: '拾月愿意与你同行。打开背包，可让它回湖边休息。' }
}

export function hartScene(id: SceneID, s: Save): Scene | undefined {
  switch (id) {
    case 'deerGrove':
      return ask(
        [
          wind('一头鹿低头啃你的鞋带。角上缠着青绳，一头挂了块锈迹斑斑的铜牌。', 'rustle'),
          me('慢着，你啃的是我最后一双鞋。'),
          wind('它松了口，把角轻轻碰到你手心。铜牌上刻着「拾月」。'),
        ],
        choice('帮它解开打结的青绳', act('untieHart')),
        back('站远一点看看')
      )
    case 'deerPost':
      return ask(
        [
          wind('鹿角碰到路旁的树枝。你听见铜牌里传出老周的声音。', 'bell'),
          say('老周', '小满，船上不许养鹿。被发现了就说是条狗。'),
          me('老周对狗的个头是不是有什么误会？'),
        ],
        choice(has(s, 'chime') ? '摇一下铜铃，回应它' : '点点头，跟它走', act('hearHart')),
        back('先记下这条小路')
      )
    case 'deerWind':
      return ask(
        [
          wind('前蹄刨开泥土，一张潮湿的硬纸票翘起一角。', 'page'),
          wind('航海簿上那一行字忽然有了着落。旅客三十七人，行李一件，编号〇。'),
          me('两斤半？你以前只有这么点大？'),
          wind('拾月朝停针湖望去。风里有个女孩的声音。'),
        ],
        choice('把票收好，陪它去湖边', act('showHart')),
        back('让它歇一歇')
      )
    case 'deerLake':
      return lines(
        [
          say('小满', '拾月！你这只坏狗，又把票弄湿了！'),
          wind('它把头低下来。小满用两手抱住那对已经很长的角。'),
          say('小满', '那天我把它从船舷推下去，叫它自己游。它却游回来，一次、两次，来回找我们。'),
          say('小满', '后来我怕它累坏了，就跟它约好。谁先上岸，谁每天来这里等。'),
          me('现在算谁赢了？'),
          say('小满', '它。它把你也带回来了。', 'smile', 'bell'),
        ],
        act('freeHart')
      )
  }
}
