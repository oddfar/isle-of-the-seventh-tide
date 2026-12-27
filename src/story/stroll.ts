import type { Anchor } from '../engine/player'
import { endings } from './endings'
import { chapters, copyRun, freshRun, give, knows, type Climate, type Save } from './model'

export const moments = [
  { name: '晴昼', hour: 12 },
  { name: '薄暮', hour: 18 },
  { name: '子夜', hour: 0 },
  { name: '拂晓', hour: 7 },
] as const
export const skies: Record<Climate, string> = { clear: '晴空', rain: '阵雨', mist: '海雾' }
const spot = (name: string, x: number, z: number, heading: number, pitch = 0.136, range = 4.29) => ({
  name,
  anchor: { x, z, facing: heading, heading, pitch, range } satisfies Anchor,
})
export const vistas = [
  spot('风铃坡', 0, 0, -0.007, 0.109),
  spot('归鸟岬', 12.44, -37, 0.504, -0.352, 5.23),
  spot('停针湖', 24.27, -16.39, 1.43, 0.144),
  spot('粉贝林', 12.15, 17.78, 1.91),
  spot('折桅湾', 24.3, 30, 2.52, 0.181, 5.23),
  spot('风车垭', 71.7, -23.1, -2.17, -0.408, 5.23),
  spot('旧鱼市', 71.05, 9.12, 0.93),
  spot('潮神社', 48.42, 8.71, 0.78, -0.108),
]

export function enterStroll(s: Save) {
  if (s.stroll || !s.result || endings[s.result].type === 'death' || s.run.stage === 'roam') return false
  delete s.rail
  s.stroll = { origin: copyRun(s.run), ending: s.result, time: 12, flow: false, climate: 'clear' }
  const run = freshRun()
  run.stage = 'roam'
  for (const item of ['berries', 'lens', 'charm', 'letter'] as const) if (s.run.bag.includes(item)) run.bag.push(item)
  s.run = run
  if (knows(s, 'wind')) give(s, 'chime')
  s.result = null
  return true
}
export function leaveStroll(s: Save) {
  if (!s.stroll) return false
  s.run = copyRun(s.stroll.origin)
  s.result = s.stroll.ending
  delete s.stroll
  return true
}
/** 散步模式下 6 分钟一昼夜。日照参数连续变化，剧情模式仍按原来的叙事时点。 */
export function lightAt(s: Save) {
  if (!s.stroll) return chapters[s.run.stage][2]
  return 0.5 + 0.5 * Math.cos((Math.PI * s.stroll.time) / 12)
}
export function flowTime(s: Save, dt: number) {
  if (!s.stroll?.flow || s.result || s.run.below) return
  s.stroll.time = (s.stroll.time + dt / 15) % 24
}
export function hourText(hour: number) {
  const m = Math.floor(hour * 60) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + '∶' + String(m % 60).padStart(2, '0')
}
