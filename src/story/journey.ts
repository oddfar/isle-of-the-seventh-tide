import { hartScene, hartStep } from './hart'
import { readyToLaunch } from '../skyway/gliding'
import { firstStep } from '../cavern/layout'
import {
  collected,
  connected,
  filled,
  generator,
  holding,
  letters,
  metPost,
  receipt,
  sent,
  sentCount,
  startDrums,
} from '../cavern/letters'
import { lostMail } from './lostMail'
import { allLights, launch, seaToken } from '../marine/chart'
import { locations, type Site } from '../world/atlas'
import { end, idle, show, type Action, type Scene, type SceneID } from './dialogue'
import { mainScene } from './mainPlot'
import { sideScene } from './sidePlot'
import {
  addOnce,
  boards,
  check,
  finish,
  flag,
  freedomReady,
  give,
  has,
  knows,
  mark,
  remember,
  take,
  type Save,
  type Stage,
} from './model'

export interface Reaction {
  scene?: SceneID
  transition?:
    | 'wake'
    | 'hearth'
    | 'return'
    | 'ash'
    | 'menace'
    | 'shelter'
    | 'tomorrow'
    | 'down'
    | 'up'
    | 'climb'
    | 'descendTower'
  challenge?: 'fishing' | 'bells' | 'dials'
  face?: Site
  sound?: string
  caption?: string
  pose?: string
}
export const dialogueFor = (id: SceneID, s: Save): Scene =>
  hartScene(id, s) ?? lostMail(id, s) ?? mainScene(id, s) ?? sideScene(id, s)

export function reach(s: Save, site: Site): Action {
  if (s.run.stage === 'rush' && site === 'meet') return show('meetPair')
  if (s.run.stage === 'fork') {
    if (site === 'left') return freedomReady(s) ? show('dawn') : end('12211221')
    if (site === 'right') return end('12211222')
  }
  return show(site)
}

function enter(s: Save, stage: Stage): Reaction {
  s.run.stage = stage
  switch (stage) {
    case 'gift':
      return { face: 'granny', caption: '小径上有人在等你' }
    case 'fish':
      return { face: 'fish' }
    case 'cook':
      return { face: 'fire' }
    case 'camp':
      return { transition: 'hearth', face: 'shore' }
    case 'rush':
      return { transition: 'wake', face: 'meet', sound: 'howl' }
    case 'trust':
      return { face: 'trust' }
    case 'home':
      return { transition: 'shelter', face: 'door' }
    case 'decide':
      return { scene: 'indoor' }
    case 'wood':
      return { transition: 'tomorrow', face: 'door' }
    case 'hunted':
      check(s)
      return { transition: 'menace', caption: '按 F 打开背包' }
    case 'sail':
      return { transition: 'ash', face: 'jetty', sound: 'flare' }
    case 'note': {
      // 阶段和东岸落点一并提交。哪怕遮罩刚出现时刷新，也不会把东岸目标写到西岸存档。
      const [x, z] = locations.ashore
      const heading = Math.atan2(locations.note[0] - x, z - locations.note[1])
      s.run.anchor = { ...s.run.anchor, x, z, heading, pitch: 0.126, facing: -1 }
      return { transition: 'return', face: 'note', scene: 'return', sound: 'waveHit' }
    }
    case 'fork':
      Object.assign(s.run.anchor, { heading: 0, facing: 0, pitch: 0.15 })
      check(s)
      return { caption: '沿树后的路标，走到你选择的那一边' }
    default:
      return {}
  }
}

/** 所有永久变更只在动作确认后执行。场景没有提交时可以安全地退出阅读或刷新。 */
export function apply(s: Save, action: Action): Reaction {
  if (s.result) return {}
  if (action.kind === 'idle') return {}
  if (action.kind === 'collect') {
    if (!s.run.below || (action.id === 'hold' && !s.memory.once.includes(generator))) return {}
    addOnce(s.memory.once, collected(action.id))
    return { sound: 'page', caption: '收好「' + letters[action.id].name + '」　·　按 M 查看投递图' }
  }
  if (action.kind === 'post') {
    const { id, box } = action
    if (!s.run.below || !holding(s.memory.once).includes(id) || filled(s.memory.once, box)) return {}
    if (letters[id].box !== box) return { scene: 'stampError' }
    addOnce(s.memory.once, sent(id))
    if (sentCount(s.memory.once) === 3) remember(s, 'messages')
    return { sound: 'gear', scene: box === 'now' ? 'stampNow' : box === 'before' ? 'stampBefore' : 'stampAfter' }
  }
  if (action.kind === 'lantern') {
    if (!s.run.sailing) return {}
    addOnce(s.memory.once, seaToken(action.id))
    if (allLights(s.memory.once)) {
      remember(s, 'sailors')
      return { sound: 'seven', caption: '四灯齐明　·　穿过西北方的天门崖' }
    }
    return { sound: 'bell', caption: '一盏引航灯亮了起来' }
  }
  if (action.kind === 'scene') return { scene: action.id }
  if (action.kind === 'discover') {
    remember(s, action.clue)
    return { sound: 'page' }
  }
  if (action.kind === 'end') {
    if (action.id === 'letter' && (!s.run.below || !s.memory.once.includes(receipt))) return {}
    if (
      action.id === 'letter' ||
      action.id === 'ferryman' ||
      (action.id !== 'tide' && !['fork', 'hunted'].includes(s.run.stage))
    )
      check(s)
    finish(s, action.id)
    return {}
  }
  if (action.kind === 'stage') {
    if (['gift', 'camp', 'trust', 'decide', 'sail'].includes(s.run.stage)) check(s)
    return enter(s, action.stage)
  }
  switch (action.id) {
    case 'untieHart':
    case 'hearHart':
    case 'showHart':
    case 'freeHart':
      return hartStep(s, action.id) ?? {}
    case 'loft':
    case 'backTower':
      if (!knows(s, 'lamp') || s.run.sailing || s.run.below || ['rush', 'hunted'].includes(s.run.stage)) return {}
      s.run.flight = readyToLaunch()
      addOnce(s.memory.visits, '归鸟观测台')
      return { sound: 'gear', transition: 'climb', caption: '面对跳板，右边是望远镜，正前方可以乘风起飞。' }
    case 'downTower':
      delete s.run.flight
      return { sound: 'wood', transition: 'descendTower' }
    case 'descend':
      if (s.run.sailing || s.run.flight || s.run.below || ['rush', 'hunted'].includes(s.run.stage)) return {}
      s.run.below = { anchor: firstStep(), drum: startDrums() }
      addOnce(s.memory.visits, '听潮窟')
      return { sound: 'wood', transition: 'down', caption: '沿环湖栈道探索　·　按 R 随时返回地面' }
    case 'ascend':
      if (!s.run.below) return {}
      delete s.run.below
      return { sound: 'wood', transition: 'up', caption: '你又听见了林间的风。' }
    case 'startWheel':
      if (!s.run.below || s.memory.once.includes(generator)) return {}
      return { challenge: 'dials' }
    case 'power':
      if (!s.run.below || !connected(s.run.below.drum)) return {}
      addOnce(s.memory.once, generator)
      remember(s, 'power')
      return { scene: 'wetNote', sound: 'gear' }
    case 'postGreeting':
      addOnce(s.memory.once, metPost)
      return { caption: '按 M 查看洞中的位置和未投递的信' }
    case 'acknowledge':
      if (sentCount(s.memory.once) !== 3) return {}
      addOnce(s.memory.once, receipt)
      remember(s, 'received')
      return { scene: 'receipt' }
    case 'sailing':
      if (s.run.flight || s.run.below || s.run.sailing || !knows(s, 'lamp', 'patch')) return {}
      s.run.sailing = launch()
      return { sound: 'surf', caption: '已登上寻灯号。随时可以按 R 返航。' }
    case 'letGo':
      if (!s.run.sailing || !allLights(s.memory.once)) return {}
      remember(s, 'homeward')
      return { sound: 'seven', caption: '船灯照亮了回去的航道。按 R 返航。' }
    case 'disembark':
      delete s.run.sailing
      return { sound: 'surf', caption: '寻灯号又靠上了东岸。' }
    case 'drink':
      give(s, 'coconut')
      return enter(s, 'gift')
    case 'fish':
      return { challenge: 'fishing' }
    case 'caught':
      give(s, 'fish')
      mark(s, 'caughtFish')
      return enter(s, 'cook')
    case 'cook':
      take(s, 'fish')
      give(s, 'meal')
      return enter(s, 'camp')
    case 'wake':
      check(s)
      give(s, 'chime')
      addOnce(s.memory.once, 'night-walk')
      return enter(s, 'rush')
    case 'meet':
      return enter(s, 'trust')
    case 'sanctuary':
      check(s)
      return enter(s, 'home')
    case 'prepare':
      for (const item of ['compass', 'match', 'knife', 'candle', 'gun'] as const) give(s, item)
      return enter(s, 'decide')
    case 'timber':
    case 'plank':
    case 'boardWreck':
      give(s, action.id)
      return boards(s) >= 2 ? { scene: 'haunt' } : { sound: 'wood', caption: '找到了第一块木板' }
    case 'light':
      if (has(s, 'boardWreck')) mark(s, 'usedWreck')
      if (has(s, 'plank')) mark(s, 'usedPlank')
      if (has(s, 'timber')) mark(s, 'usedTimber')
      take(s, 'plank')
      take(s, 'boardWreck')
      take(s, 'timber')
      return enter(s, 'sail')
    case 'float':
      check(s)
      return enter(s, 'note')
    case 'readNote':
      return enter(s, 'fork')
    case 'borrowBell':
      give(s, 'chime')
      remember(s, 'wind')
      return { sound: 'bell', pose: 'bell', caption: '获得铜铃　按 Q 摇响' }
    case 'findLens':
      give(s, 'lens')
      return { sound: 'glass', caption: '收好透镜，带去归鸟岬' }
    case 'fixLamp':
      take(s, 'lens')
      remember(s, 'lamp')
      return { sound: 'gear', caption: '灯塔亮了。再敲响塔门，可以登上观测台。' }
    case 'fisher':
      if (!flag(s, 'metFisher')) give(s, 'berries')
      mark(s, 'metFisher')
      return { caption: '沿鱼市向北，到星砂礁找透镜' }
    case 'girl':
      mark(s, 'metGirl')
      if (has(s, 'berries')) take(s, 'berries')
      if (has(s, 'charm') || knows(s, 'fishCharm')) {
        remember(s, 'fishCharm')
        return {
          caption: s.stroll
            ? '带着铜鱼去风铃坡找方佩云'
            : ['home', 'decide', 'wood', 'hunted', 'sail', 'note', 'fork'].includes(s.run.stage)
              ? '回溯到「两双手」，带着铜鱼去风铃坡'
              : '夜里，带着铜鱼去见风铃坡的女人',
        }
      }
      return { caption: '去月螺汀找小满的铜鱼' }
    case 'findCharm':
      give(s, 'charm')
      return { sound: 'drop', caption: '带去停针湖，给小满看看' }
    case 'reunite':
      remember(s, 'reunion')
      take(s, 'charm')
      return { sound: 'bell', caption: '把她的口信带给小满' }
    case 'pair':
      remember(s, 'pair')
      return { sound: 'bell', caption: '两枚铜鱼合为一个圆环' }
    case 'ringCode':
      return { challenge: 'bells' }
    case 'truth':
      remember(s, 'scar')
      return { scene: 'key' }
    case 'seventh':
      addOnce(s.memory.once, 'seventh')
      return { sound: 'seven' }
    case 'vow':
      give(s, 'letter')
      remember(s, 'memorial')
      return { sound: 'page', caption: '收起一张没有过期的车票' }
    case 'trade':
      return {}
  }
}

/** 读档时恢复悬而未决的追逐，防止第二块木板与演出之间刷新导致无目标。 */
export function resumeAction(s: Save): Action {
  if (s.result || s.stroll || s.run.below || s.run.sailing || s.run.flight) return idle
  if (s.run.stage === 'wood' && boards(s) >= 2) return show('haunt')
  if (s.memory.tides >= 7 && !s.memory.once.includes('seventh') && !['hunted', 'rush'].includes(s.run.stage))
    return show('seventh')
  return idle
}
