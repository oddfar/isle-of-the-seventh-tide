import type { Anchor } from '../engine/player'
import { clamp, smooth } from '../engine/math'
import { addOnce, remember, type Save } from '../story/model'
import type { Ending } from '../story/endings'

export const stops = {
  gate: '出站口',
  sign: '归乡站牌',
  clock: '慢一分的钟',
  bench: '木椅',
  case: '旧皮箱',
  ticket: '检票窗口',
  tea: '花房茶铺',
  mail: '红邮筒',
  wheat: '麦田小径',
  board: '七号车门',
  engine: '火车头',
  aisle: '七号车厢',
  seat: '靠窗的座位',
  bag: '七号行李架',
  diner: '六号餐车',
  tail: '最后一扇窗',
} as const
export type Stop = keyof typeof stops
export const stopKeys = Object.keys(stops) as Stop[]
export function isStop(key: unknown): key is Stop {
  return typeof key === 'string' && Object.hasOwn(stops, key)
}
export type Stage = 'walk' | 'seated' | 'travel' | 'arrival'
export const railViews = ['自动取景', '窗边', '侧颜', '窗外', '追车', '车尾'] as const
export const rideDuration = 64
export interface RailState {
  stage: Stage
  anchor: Anchor
  /** 记录从站前出发的前三米，避免从结局进站时误触回程出口。 */
  entranceWalk?: number
  destination?: Stop
  seconds: number
  view: number
  open: boolean
  checked: boolean
  seen: Stop[]
  reply: 0 | 1 | 2
}
const bounded = (n: number, a: number, b: number) => Number.isFinite(n) && n >= a && n <= b
export function validRail(r: RailState) {
  if (!r || !['walk', 'seated', 'travel', 'arrival'].includes(r.stage) || !r.anchor) return false
  if (r.entranceWalk !== undefined && !bounded(r.entranceWalk, 0, 3)) return false
  if (![0, 1, 2].includes(r.reply) || typeof r.open !== 'boolean' || typeof r.checked !== 'boolean') return false
  if (
    (r.destination !== undefined && !isStop(r.destination)) ||
    !Number.isInteger(r.view) ||
    !bounded(r.view, 0, railViews.length - 1)
  )
    return false
  if (
    !Array.isArray(r.seen) ||
    r.seen.length > stopKeys.length ||
    !r.seen.every(isStop) ||
    new Set(r.seen).size !== r.seen.length
  )
    return false
  if (
    !bounded(r.seconds, 0, rideDuration) ||
    (!r.checked && r.stage !== 'walk') ||
    (r.stage === 'arrival' && r.seconds !== rideDuration)
  )
    return false
  if ((r.stage === 'walk' || r.stage === 'seated') && r.seconds !== 0) return false
  if (r.stage === 'walk' && r.open) return false
  if (r.stage === 'travel' && r.seconds >= rideDuration) return false
  const p = r.anchor
  return (
    bounded(p.x, -29, 22) &&
    bounded(p.z, -6, 25) &&
    bounded(p.facing, -32, 32) &&
    bounded(p.heading, -32, 32) &&
    bounded(p.pitch, -0.8, 1.4) &&
    bounded(p.range, 1.4, 8.3)
  )
}
export const hasTrain = (id: Ending | null) => id === '12211221' || id === 'dawn'
export const initialStation = (): Anchor => ({
  x: 0,
  z: 5.86,
  heading: -0.13,
  facing: -0.13,
  pitch: 0.115,
  range: 4.29,
})
export function enterStation(s: Save) {
  if (!hasTrain(s.result) || s.stroll) return false
  if (!s.rail) {
    const checked = s.memory.once.includes('rail-ticket')
    const reply = s.memory.once.includes('rail-post-me') ? 1 : s.memory.once.includes('rail-post-man') ? 2 : 0
    s.rail = {
      stage: 'walk',
      anchor: initialStation(),
      checked,
      seen: stopKeys.filter((k) => s.memory.once.includes('rail-' + k)),
      destination: checked ? 'board' : 'ticket',
      seconds: 0,
      open: false,
      view: 0,
      reply,
    }
  }
  return true
}
export function visit(s: Save, id: Stop) {
  const r = s.rail
  if (!r || r.stage !== 'walk') return
  addOnce(s.memory.once, 'rail-' + id)
  if (id === 'mail' && r.reply) addOnce(s.memory.once, r.reply === 1 ? 'rail-post-me' : 'rail-post-man')
  addOnce(r.seen, id)
  if (id === 'ticket') {
    r.checked = true
    r.destination = 'board'
  } else if (id === 'board' || id === 'aisle') {
    r.destination = r.checked ? 'seat' : 'ticket'
  } else if (id === 'seat' && r.checked) {
    r.stage = 'seated'
    r.destination = undefined
  } else if (r.destination === id) r.destination = undefined
}
export const allVisited = (r: RailState) => r.seen.length === stopKeys.length
export function depart(s: Save) {
  const r = s.rail
  if (!r || r.stage !== 'seated' || !r.checked) return false
  r.stage = 'travel'
  r.seconds = 0
  return true
}
/** 前后各十秒按平滑曲线加减速，位置直接取速度的积分，不受帧率或中途读档影响。 */
export function kinematics(elapsed: number) {
  const t = clamp(elapsed, 0, rideDuration)
  const u = clamp(Math.min(t, rideDuration - t) / 10)
  const head = 200 * (u ** 3 - 0.5 * u ** 4)
  const distance = t < 10 ? head : t > 54 ? 1080 - head : 100 + 20 * (t - 10)
  const speed = 20 * smooth(0, 1, u)
  const phase = 0.398 + 0.14 * smooth(0, 20, t) + 0.418 * smooth(19, 58, t)
  return { distance, speed, phase }
}
export function tickRide(s: Save, dt: number) {
  const r = s.rail
  if (!r || r.stage !== 'travel' || !(dt > 0)) return false
  r.seconds = clamp(r.seconds + dt, 0, rideDuration)
  if (r.seconds < rideDuration) return false
  r.stage = 'arrival'
  remember(s, 'ticketHome')
  if (r.open) addOnce(s.memory.once, 'let-air-in')
  return true
}
export function resetRide(r: RailState) {
  r.stage = 'walk'
  r.seconds = 0
  r.open = false
  r.view = 0
  r.destination = r.checked ? 'board' : 'ticket'
  r.anchor = initialStation()
  r.entranceWalk = 0
}
export function railObjective(r: RailState) {
  if (r.destination) return stops[r.destination]
  if (!r.checked) return '找检票员剪票'
  if (r.stage === 'seated') return '窗外是回家的方向'
  if (r.stage === 'travel') return '列车正驶向故乡'
  return '去七号车厢的窗边'
}
export function rideCamera(r: RailState) {
  const t = r.seconds
  if (r.view !== 0) return r.view
  if (r.stage === 'seated') return 2
  if (r.stage === 'arrival') return 1
  if (t < 4.2) return 2
  if (t < 11.41) return 1
  if (t < 16.45) return 4
  if (t < 23.37) return 3
  if (t < 31.6) return 1
  if (t < 38.27) return 5
  if (t < 40.55) return 2
  if (t < 54.65) return 1
  if (t < 60.2) return 3
  return 1
}
