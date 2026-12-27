import type { Below } from '../cavern/layout'
import type { Box, Envelope } from '../cavern/letters'
import type { Site } from '../world/atlas'
import type { Ending } from './endings'
import type { Clue, Stage } from './model'

export type Action =
  | { kind: 'idle' }
  | { kind: 'collect'; id: Envelope }
  | { kind: 'post'; id: Envelope; box: Box }
  | { kind: 'lantern'; id: string }
  | { kind: 'act'; id: Operation }
  | { kind: 'discover'; clue: Clue }
  | { kind: 'end'; id: Ending }
  | { kind: 'stage'; stage: Stage }
  | { kind: 'scene'; id: SceneID }

export type Operation =
  | 'drink'
  | 'fish'
  | 'caught'
  | 'cook'
  | 'wake'
  | 'meet'
  | 'sanctuary'
  | 'prepare'
  | 'light'
  | 'float'
  | 'readNote'
  | 'timber'
  | 'plank'
  | 'boardWreck'
  | 'borrowBell'
  | 'findLens'
  | 'fixLamp'
  | 'fisher'
  | 'girl'
  | 'findCharm'
  | 'reunite'
  | 'untieHart'
  | 'hearHart'
  | 'showHart'
  | 'freeHart'
  | 'loft'
  | 'downTower'
  | 'backTower'
  | 'descend'
  | 'ascend'
  | 'startWheel'
  | 'power'
  | 'postGreeting'
  | 'acknowledge'
  | 'sailing'
  | 'disembark'
  | 'letGo'
  | 'pair'
  | 'ringCode'
  | 'truth'
  | 'trade'
  | 'seventh'
  | 'vow'
export type SceneID =
  | Site
  | 'passage'
  | 'answerShip'
  | 'hideHand'
  | 'exitTower'
  | Below
  | 'wetNote'
  | 'receipt'
  | 'mailBack'
  | 'postWin'
  | 'mailNow'
  | 'stampError'
  | 'stampBefore'
  | 'stampAfter'
  | 'stampNow'
  | 'seaEast'
  | 'seaWest'
  | 'seaNorth'
  | 'seaSouth'
  | 'seaGate'
  | 'seaPort'
  | 'intro'
  | 'wake'
  | 'meetPair'
  | 'backpack'
  | 'catch'
  | 'haunt'
  | 'scorched'
  | 'float'
  | 'truth'
  | 'explain'
  | 'dawn'
  | 'mother'
  | 'key'
  | 'refusal'
  | 'seventh'
  | 'codeWin'
  | 'return'
  | 'graveEcho'
  | 'boatPatch'
  | 'diaryPages'
export type Person =
  | '检票员'
  | '阿沅'
  | '邮筒'
  | '退信'
  | '潮汐钟'
  | '许汐'
  | '婆婆'
  | '女人'
  | '老周'
  | '小满'
  | '潮声'
  | '字条'
  | '药方'
  | '航海日记'
  | '墓碑'
  | '旧信'
  | '潮祠'
  | '倒影'
  | '罗盘'
  | '背包'
  | '半张车票'
  | '海风'
  | '引航灯'
  | '寻灯号'
  | '航海簿'
export type Line = { who: Person; text: string; pose?: string; cue?: string }
export type Choice = { title: string; action: Action }
export type Scene = { lines: Line[]; options: Choice[]; next: Action; lock?: boolean }
export const idle: Action = { kind: 'idle' }
export const act = (id: Operation): Action => ({ kind: 'act', id })
export const look = (clue: Clue): Action => ({ kind: 'discover', clue })
export const end = (id: Ending): Action => ({ kind: 'end', id })
export const stage = (stage: Stage): Action => ({ kind: 'stage', stage })
export const show = (id: SceneID): Action => ({ kind: 'scene', id })
export const say = (who: Person, text: string, pose?: string, cue?: string): Line => ({ who, text, pose, cue })
export const me = (text: string, pose?: string, cue?: string) => say('许汐', text, pose, cue)
export const wind = (text: string, cue?: string) => say('海风', text, undefined, cue)
export const granny = (text: string, pose?: string) => say('婆婆', text, pose)
export const choice = (title: string, action: Action): Choice => ({ title, action })
export const back = (label = '再想一想') => choice(label, idle)
export const lines = (lines: Line[], next: Action = idle): Scene => ({ lines, next, options: [] })
export const ask = (lines: Line[], ...options: Choice[]): Scene => ({ lines, options, next: idle })
