import type { Anchor } from '../engine/player'
import { copyRun, type Climate, type Run, type Save } from './model'
import type { Ending } from './endings'
import { lightAt } from './stroll'

export type Recorded = { run: Run; phase: number; climate: Climate; tide: number }
export type Recordings = Partial<Record<Ending, Recorded>>

/** 只保留每个结局最近一次落幕时的位置和天气。不会复制整个选择历史。 */
export function captureEnd(s: Save, anchor: Anchor, phase: number, climate: Climate) {
  const id = s.result
  if (!id || !s.memory.deaths[id]) return
  const run = copyRun(s.run)
  if (!run.below && !run.sailing && !run.flight) run.anchor = { ...anchor }
  const reels = (s.memory.reels ??= {})
  reels[id] = { run, phase, climate, tide: s.memory.tides }
}
export function lookupEnd(s: Save, id: Ending): Recorded | undefined {
  if (!s.memory.deaths[id]) return
  if (s.memory.reels?.[id]) return s.memory.reels[id]
  // 旧存档的当前结局仍有现场，可直接重看，不为未记下的其它结局虚构落点。
  if (s.result === id)
    return { run: s.run, phase: lightAt(s), climate: s.stroll?.climate ?? 'clear', tide: s.memory.tides }
  if (s.stroll?.ending === id)
    return {
      run: s.stroll.origin,
      phase: lightAt({ ...s, run: s.stroll.origin, stroll: undefined }),
      climate: 'clear',
      tide: s.memory.tides,
    }
}
/** 放映只用临时副本。包括船舵、洞内位置与天气在内，任何镜头修改都不会回到玩家档案。 */
export function projection(s: Save, id: Ending) {
  const reel = lookupEnd(s, id)
  if (!reel) return
  const data = structuredClone(s)
  data.run = copyRun(reel.run)
  data.result = id
  data.memory.tides = reel.tide
  delete data.rail
  delete data.stroll
  return { data, phase: reel.phase, climate: reel.climate }
}
