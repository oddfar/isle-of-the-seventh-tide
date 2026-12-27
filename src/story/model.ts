import type { RailState } from '../rail/trip'
import type { Flight } from '../skyway/gliding'
import type { Undercroft } from '../cavern/letters'
import type { SailingData } from '../marine/chart'
import type { Anchor } from '../engine/player'
import type { Site } from '../world/atlas'
import { endings, fateIds, type Ending } from './endings'

export const chapters = {
  roam: ['潮后散步', '调一调潮汐钟，选个时辰出发', 0],
  beach: ['初醒的沙滩', '敲开脚边的椰子', 0],
  gift: ['香气的来处', '沿海边小径去见婆婆', 0],
  fish: ['自己动手', '去白沙湾的浅滩摸鱼', 0],
  cook: ['一点火星', '在沙滩营地烤鱼', 0.26],
  camp: ['天黑以前', '选个过夜的地方', 0.5],
  rush: ['身后有脚步', '跑回风铃坡，甩掉身后的影子', 1],
  trust: ['两双手', '靠近你愿意相信的人', 1],
  home: ['门缝里的光', '进红瓦木屋，听婆婆解释', 0.95],
  decide: ['留在这里吗', '和婆婆谈一谈去留', 0.86],
  wood: ['归心', '在岛上收集两块旧木板', 0.43],
  hunted: ['不肯散的雾', '打开背包，想办法赶走孤魂', 1],
  sail: ['潮水正好', '走上栈桥，选一样东西出海', 0.07],
  note: ['又见孤魂岛', '找东岸枯树上的字条', 0.32],
  fork: ['最后的路标', '亲自走进一条岔路', 0.55],
} as const
export type Stage = keyof typeof chapters
export const chapterIds = Object.keys(chapters) as Stage[]

export const clues = {
  wind: ['两股海风', '发带向西，风铃下的红布偏偏向东。铃舌上刻着一个很小的「汐」字。'],
  bitter: ['药铺的账', '账上有两行字。「苦眠草，鱼腹用，每条三钱。」下面另起一行，「今日又洒错了。」'],
  coat: ['旧斗篷', '床上的旧斗篷，金贝壳左下角少缝了一针。那是我第一次学针线时犯的错。'],
  glass: ['湖里的脸', '湖里的人比我老了六十岁。右眼下的斜疤却和我一模一样。'],
  bottle: ['漂流信', '「许汐，别再坐船。去折桅湾，进船舱看最后一页。」落款也是许汐。'],
  diary: ['失踪者日记', '六十年前的船难记录。她眼看整船人在崖外消失，此后一直想把登岛那天留住。'],
  name: ['写着我的碑', '无姓冢最靠南的碑洗去浮土后，露出了我的名字。生卒只差一个下午。'],
  scar: ['纱巾下面', '她摘下了纱巾。她是六十年后的我。她信不过大海，只好一次又一次把我留下。'],
  lamp: ['灯塔的光', '修好的透镜有两道焦点。灯光能让相隔很远的两个人，同时在海上看见对方。'],
  fishCharm: ['半条铜鱼', '小满的铜鱼缺了一半。断口像一弯小小的月亮。'],
  reunion: ['相认', '女人认出了女儿的鱼。她说饿了这么久，原来还有人在等她回去。'],
  pair: ['首尾相衔', '小满把拼好的黄铜鱼还给了我。海与湖各映出一轮月亮。'],
  patch: ['钉子朝里', '老周说木船补丁从外面钉上。有人想从底下把它一片片拆掉。'],
  scarf: ['红带上的结', '这是我惯用的反手结。布里包了半行字，「七声之后，往有血迹的地方走。」'],
  shells: ['七枚贝壳', '石阵的贝壳依次指着潮神社。铭文说，「浪来三，浪退二，归船再二。」'],
  seven: ['第七声', '海上的灯，湖里的月，两条首尾相接的鱼。七声里，我听见两个人在叫我的名字。'],
  oath: ['海岬上的约定', '两行字隔着六十年。「我一定带你回去。」另一行很轻，「别把我一个人丢在昨天。」'],
  sailors: ['第三十七盏灯', '四盏引航灯记着一船人的名字。他们在天门崖下，等着最后一张船票。'],
  ticketHome: ['海风也有一张票', '列车到站时，手里的票根缺了一个小小的月牙。原来回家这两个字，也可以慢慢念完。'],
  passage: [
    '夜里的末班船',
    '归鸟轮上三十七个人，没有一个朝我挥手。他们举着票，等岸上的人先把手放下来。我的那张没有印日期，只写着「在你愿意的时候」。',
  ],
  homeward: ['灯火入海', '那些看起来想把人拖下水的手，等的原来是一艘肯靠岸的船。'],
  antler: [
    '第零位乘客',
    '方小满小时候在船上养过一只小鹿。出事那天，它循着她的铃声游回来，又一次次往海里去。铜牌背面，有一道像月牙的蹄印。',
  ],
  wing: [
    '七纸归风',
    '七只纸燕拼起一页薄薄的风图。我试着照着图上的姿势抬起手，风托住了我。在空旷处跳起后再按一次空格就能展翼。',
  ],
  power: ['候潮邮局', '听潮窟的水下埋着一艘沉没的邮船。拨动转轮，六十年前的退潮钟又敲了一次。'],
  messages: ['三枚邮戳', '潮前、今夕、潮后。三封退信都有了去处。留在台面上等人来取的那封，收件人叫许汐。'],
  received: ['亲手签收', '寄信人许汐，收件人许汐。信纸背面有两个人按下的指印，纹路分毫不差。'],
  memorial: ['未寄出的票', '票背写着「要是又见到那个年轻的我，这次，先问问她愿不愿意。」'],
} as const
export type Clue = keyof typeof clues
export const clueIds = Object.keys(clues) as Clue[]
export const equipment = {
  coconut: ['青椰', '空壳里还剩一点甜水。'],
  fish: ['银鳞鱼', '自己捉的，至少知道它在水里的时候还活着。'],
  chime: ['铜铃', '按 Q 摇响，短暂逼退孤魂，也能唤醒旧日的回声。'],
  meal: ['鱼骨', '吃饱后留下的一根刺。'],
  compass: ['罗盘', '指向北。偏偏这一次我想往南走。'],
  match: ['打火机', '有油，有火石。比钻木快。'],
  knife: ['小刀', '削木头很顺手。'],
  candle: ['蜡烛', '一截干燥的白蜡。'],
  gun: ['旧手枪', '有一颗子弹。打在雾里会落到谁家？'],
  timber: ['短木板', '从岸边拾起的旧船板。'],
  plank: ['杉木板', '木棚后还没劈开的木料。'],
  boardWreck: ['龙骨碎片', '沉船上唯一一块能用的木片。'],
  lens: ['灯塔透镜', '在星砂礁拾到的一块弧面玻璃。'],
  charm: ['黄铜小鱼', '海水洗亮的半枚鱼坠。'],
  berries: ['糖渍杨梅', '渔摊上仅剩的一罐甜食。'],
  letter: ['回程车票', '一张过了六十年仍能用的车票。'],
} as const
export type Item = keyof typeof equipment
export const items = Object.keys(equipment) as Item[]
export const flags = [
  'net',
  'usedWreck',
  'usedPlank',
  'usedTimber',
  'metFisher',
  'metGirl',
  'heardSteps',
  'metHunger',
  'boatWarning',
  'promise',
  'ghostPhoto',
  'caughtFish',
  'returnToLamp',
  'nightLake',
] as const
export type Flag = (typeof flags)[number]
export const initialAnchor = (): Anchor => ({ x: 0, z: 0, facing: 0.24, heading: -0.007, pitch: 0.109, range: 4.29 })

export type Run = {
  stage: Stage
  bag: Item[]
  flags: Flag[]
  anchor: Anchor
  sailing?: SailingData
  below?: Undercroft
  flight?: Flight
  seconds: number
}
export type Memories = {
  angling?: import('../angling/book').CatchBook
  reels?: import('./replay').Recordings
  hart?: { leg: number; progress: number; follow: boolean }
  tides: number
  seconds: number
  deaths: Partial<Record<Ending, number>>
  clues: Clue[]
  visits: string[]
  inspected: Site[]
  once: string[]
}
export const climates = ['clear', 'rain', 'mist'] as const
export type Climate = (typeof climates)[number]
/** 散步单独保留原结局落点。沿途发现仍归同一本手记，散步不挤掉原来的抉择。 */
export type Stroll = { origin: Run; ending: Ending; time: number; flow: boolean; climate: Climate }
export type Save = {
  rail?: RailState
  stroll?: Stroll
  version: 1
  run: Run
  history: Run[]
  memory: Memories
  result: Ending | null
  savedAt: number
}
export function freshRun(): Run {
  return { stage: 'beach', bag: [], flags: [], anchor: initialAnchor(), seconds: 0 }
}
export function fresh(): Save {
  return {
    version: 1,
    run: freshRun(),
    history: [],
    memory: { tides: 1, seconds: 0, deaths: {}, clues: [], visits: [], inspected: [], once: [] },
    result: null,
    savedAt: 0,
  }
}
export const copyRun = (run: Run): Run => ({
  ...run,
  bag: [...run.bag],
  flags: [...run.flags],
  anchor: { ...run.anchor },
  sailing: run.sailing ? { ...run.sailing } : undefined,
  flight: run.flight ? { ...run.flight } : undefined,
  below: run.below ? { anchor: { ...run.below.anchor }, drum: [...run.below.drum] } : undefined,
})
export function addOnce<T>(list: T[], id: T) {
  if (!list.includes(id)) list.push(id)
}
export const boards = (s: Save) =>
  s.run.bag.filter((item) => item === 'plank' || item === 'timber' || item === 'boardWreck').length
export const deadCount = (m: Memories) =>
  fateIds.reduce((count, id) => count + (endings[id].type === 'death' ? m.deaths[id] || 0 : 0), 0)
export const knows = (s: Save, ...ids: Clue[]) => ids.every((id) => s.memory.clues.includes(id))
export const truthReady = (s: Save) =>
  knows(s, 'scar') || (knows(s, 'coat', 'glass') && (knows(s, 'diary') || knows(s, 'name') || knows(s, 'bitter')))
export const freedomReady = (s: Save) => knows(s, 'scar', 'lamp', 'pair', 'seven')
export const has = (s: Save, id: Item) => s.run.bag.includes(id)
export function remember(s: Save, id: Clue) {
  addOnce(s.memory.clues, id)
}
export function give(s: Save, id: Item) {
  addOnce(s.run.bag, id)
}
export function take(s: Save, id: Item) {
  s.run.bag = s.run.bag.filter((x) => x !== id)
}
export const mark = (s: Save, id: Flag) => addOnce(s.run.flags, id)
export const flag = (s: Save, id: Flag) => s.run.flags.includes(id)
export function check(s: Save) {
  if (s.stroll) return
  const snapshot = copyRun(s.run)
  const prev = s.history.at(-1)
  if (
    prev?.stage === s.run.stage &&
    !!prev.sailing === !!s.run.sailing &&
    !!prev.below === !!s.run.below &&
    !!prev.flight === !!s.run.flight
  )
    s.history.pop()
  s.history.push(snapshot)
  if (s.history.length > 36) s.history.shift()
}
export function rewind(s: Save, index = s.history.length - 1) {
  delete s.rail
  if (index < 0 || index >= s.history.length) return restart(s)
  delete s.stroll
  s.run = copyRun(s.history[index])
  s.history = s.history.slice(0, index + 1)
  // 旧存档的岔路回溯点可能保存了读字条时的偏角。普通续玩仍使用上次的自由视角。
  if (s.run.stage === 'fork' && !s.run.below && !s.run.sailing && !s.run.flight)
    Object.assign(s.run.anchor, { heading: 0, facing: 0, pitch: 0.15 })
  s.result = null
  s.memory.tides++
}
export function restart(s: Save) {
  delete s.rail
  delete s.stroll
  s.history = []
  s.run = freshRun()
  s.result = null
  s.memory.tides++
}
export function finish(s: Save, id: Ending) {
  if (s.result) return
  s.result = id
  s.memory.deaths[id] = (s.memory.deaths[id] || 0) + 1
}
