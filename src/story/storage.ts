import { validBook } from '../angling/book'
import { validRail, hasTrain } from '../rail/trip'
import { locations } from '../world/atlas'
import { climates, chapterIds, clueIds, flags, items, type Run, type Save } from './model'
import { endings, isFate } from './endings'

export const SAVE_KEY = 'seventh-tide.v1'
export const FALLBACK_KEY = SAVE_KEY + '.last'
export const SWITCH_KEY = SAVE_KEY + '.swap'
export const PREFS_KEY = 'seventh-tide.prefs'
export type Options = {
  master: number
  music: number
  fx: number
  muted: boolean
  sensitivity: number
  inverted: boolean
  reduce: boolean
  scare: boolean
  guide: boolean
  captions: boolean
  quality: 'auto' | 'high' | 'low'
}
export const defaults = (): Options => ({
  master: 0.7,
  music: 0.57,
  fx: 0.8,
  muted: false,
  sensitivity: 1,
  inverted: false,
  reduce: false,
  scare: true,
  guide: true,
  captions: true,
  quality: 'auto',
})

const finite = (n: unknown, a = 0, b = 1e10): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b
const textArray = (a: unknown, keys?: readonly string[]) =>
  Array.isArray(a) &&
  a.length <= 256 &&
  a.every((k) => typeof k === 'string' && k.length < 90 && (!keys || keys.includes(k)))
function validRun(r: Run) {
  if (
    !r ||
    typeof r !== 'object' ||
    Array.isArray(r) ||
    !chapterIds.includes(r.stage) ||
    !finite(r.seconds) ||
    !textArray(r.flags, flags) ||
    !textArray(r.bag, items)
  )
    return false
  if (r.flight) {
    const a = r.flight
    if (
      r.sailing ||
      r.below ||
      typeof a.deck !== 'boolean' ||
      typeof a.fold !== 'boolean' ||
      typeof a.fromLand !== 'boolean'
    )
      return false
    if (a.gate !== undefined && (!Number.isInteger(a.gate) || !finite(a.gate, -1, 6))) return false
    if (a.guide !== undefined && typeof a.guide !== 'boolean') return false
    if (a.deck && a.fromLand) return false
    if (
      !finite(a.x, -25, 107) ||
      !finite(a.z, -80, 60) ||
      !finite(a.y, -1.1, 36) ||
      !finite(a.yaw, -10, 10) ||
      !finite(a.speed, 0, 20) ||
      !finite(a.vertical, -20, 16) ||
      !finite(a.open, 0, 1) ||
      !finite(a.bank, -1.01, 1.01) ||
      !finite(a.seconds) ||
      !finite(a.charge, 0, 15)
    )
      return false
  }
  if (r.below) {
    const c = r.below.anchor
    if (
      r.sailing ||
      !c ||
      !finite(c.x, -6, 72) ||
      !finite(c.z, -46, 35) ||
      !finite(c.heading, -32, 32) ||
      !finite(c.facing, -32, 32) ||
      !finite(c.pitch, -0.7, 1.3) ||
      !finite(c.range, 2.25, 8)
    )
      return false
    if (
      !Array.isArray(r.below.drum) ||
      r.below.drum.length !== 3 ||
      !r.below.drum.every((n) => Number.isInteger(n) && n >= 0 && n < 6)
    )
      return false
  }
  if (r.sailing) {
    const b = r.sailing
    if (!finite(b.x, -95, 155) || !finite(b.z, -144, 112) || !finite(b.yaw, -8, 8) || !finite(b.seconds)) return false
  }
  const p = r.anchor
  return (
    p &&
    finite(p.x, -16, 100) &&
    finite(p.z, -72, 55) &&
    finite(p.heading, -32, 32) &&
    finite(p.facing, -32, 32) &&
    finite(p.pitch, -0.7, 1.3) &&
    finite(p.range, 2.25, 8)
  )
}
export function readSave(raw: string | null): Save | null {
  if (!raw || raw.length > 200000) return null
  try {
    const s: Save = JSON.parse(raw)
    if (
      !s ||
      typeof s !== 'object' ||
      Array.isArray(s) ||
      s.version !== 1 ||
      !validRun(s.run) ||
      !Array.isArray(s.history) ||
      s.history.length > 36 ||
      !s.history.every(validRun)
    )
      return null
    if (s.history.some((q) => q.stage === 'roam')) return null
    if (!!s.stroll !== (s.run.stage === 'roam')) return null
    if (s.rail !== undefined && (!hasTrain(s.result) || s.stroll || !validRail(s.rail))) return null
    if (s.stroll) {
      const t = s.stroll
      if (
        !validRun(t.origin) ||
        t.origin.stage === 'roam' ||
        !isFate(t.ending) ||
        endings[t.ending].type === 'death' ||
        !climates.includes(t.climate) ||
        !finite(t.time, 0, 24) ||
        typeof t.flow !== 'boolean'
      )
        return null
    }
    if (!finite(s.savedAt, 0, Number.MAX_SAFE_INTEGER) || (s.result !== null && !isFate(s.result))) return null
    const m = s.memory
    if (!m || !Number.isSafeInteger(m.tides) || m.tides < 1 || !finite(m.seconds)) return null
    if (m.angling !== undefined && !validBook(m.angling)) return null
    if (m.hart !== undefined) {
      if (!m.hart) return null
      const h = m.hart
      if (
        !Number.isInteger(h.leg) ||
        !finite(h.leg, 1, 3) ||
        !finite(h.progress, 0, 1) ||
        typeof h.follow !== 'boolean'
      )
        return null
      if (h.follow && !(h.leg === 3 && h.progress === 1 && m.clues.includes('antler'))) return null
    }
    if (
      !textArray(m.clues, clueIds) ||
      !textArray(m.visits) ||
      !textArray(m.inspected, Object.keys(locations)) ||
      !textArray(m.once)
    )
      return null
    if (
      !m.deaths ||
      typeof m.deaths !== 'object' ||
      Array.isArray(m.deaths) ||
      Object.entries(m.deaths).some(([k, n]) => !isFate(k) || !Number.isSafeInteger(n) || n < 0)
    )
      return null
    if (m.reels !== undefined) {
      if (!m.reels || typeof m.reels !== 'object' || Array.isArray(m.reels)) return null
      for (const [id, scene] of Object.entries(m.reels)) {
        if (
          !isFate(id) ||
          !m.deaths[id] ||
          !scene ||
          !validRun(scene.run) ||
          !finite(scene.phase, 0, 1.1) ||
          !climates.includes(scene.climate)
        )
          return null
        if (!Number.isSafeInteger(scene.tide) || scene.tide < 1 || scene.tide > m.tides) return null
        if (
          (id === 'letter') !== !!scene.run.below ||
          (id === 'ferryman') !== !!scene.run.sailing ||
          scene.run.flight
        )
          return null
      }
    }
    return s
  } catch {
    return null
  }
}
export function readOptions(raw: string | null) {
  const values = defaults()
  if (!raw) return values
  try {
    const saved = JSON.parse(raw)
    for (const k of ['master', 'music', 'fx', 'sensitivity'] as const) {
      if (finite(saved[k], k === 'sensitivity' ? 0.32 : 0, k === 'sensitivity' ? 2.5 : 1)) values[k] = saved[k]
    }
    for (const k of ['muted', 'inverted', 'reduce', 'scare', 'guide', 'captions'] as const) {
      if (typeof saved[k] === 'boolean') values[k] = saved[k]
    }
    if (['auto', 'low', 'high'].includes(saved.quality)) values.quality = saved.quality
  } catch {
    return values
  }
  return values
}
export class StorageSlot {
  writable = true
  recovered = false
  invalid = false
  conflict = false
  private last: string | null = null
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null) {
    this.writable = !!store
  }
  load() {
    try {
      const raw = this.store?.getItem(SAVE_KEY) ?? null
      this.last = raw
      const first = readSave(raw)
      if (first) return first
      const back = this.store?.getItem(FALLBACK_KEY) ?? null
      const spare = readSave(back)
      this.recovered = !!spare
      this.invalid = !spare && !!(raw || back)
      return spare
    } catch {
      this.writable = false
      return null
    }
  }
  options() {
    try {
      return readOptions(this.store?.getItem(PREFS_KEY) ?? null)
    } catch {
      this.writable = false
      return defaults()
    }
  }
  saveOptions(o: Options) {
    try {
      this.store?.setItem(PREFS_KEY, JSON.stringify(o))
    } catch {
      this.writable = false
    }
  }
  /** 手动导入之前的完整记录另放一格，普通自动保存不能滚掉这一份。 */
  prior(): Save | null {
    try {
      return readSave(this.store?.getItem(SWITCH_KEY) ?? null)
    } catch {
      return null
    }
  }
  replace(s: Save): boolean {
    if (!this.store || !readSave(JSON.stringify(s))) return false
    try {
      const current = this.store.getItem(SAVE_KEY)
      if (current !== this.last) {
        this.conflict = true
        return false
      }
      const original = readSave(current) ? current : this.store.getItem(FALLBACK_KEY)
      if (original && readSave(original)) this.store.setItem(SWITCH_KEY, original)
      const ok = this.save(s)
      if (ok) {
        this.invalid = false
        this.recovered = false
      }
      return ok
    } catch {
      this.writable = false
      return false
    }
  }
  /** 记录写成功再更新内存标记。另一标签页已前进时，绝不拿旧位置覆盖新旅程。 */
  save(s: Save, force = false): boolean {
    if (!this.store) return false
    try {
      const current = this.store.getItem(SAVE_KEY)
      if (current !== this.last && !force) {
        this.conflict = true
        return false
      }
      // 停在同一个菜单时，失焦和设备恢复不应仅因改写时间戳让另一页误判进度冲突。
      if (!force && !this.conflict && this.writable && current && current === JSON.stringify(s)) return true
      const time = Date.now(),
        next = JSON.stringify({ ...s, savedAt: time })
      if (!readSave(next)) return false
      if (readSave(current)) this.store.setItem(FALLBACK_KEY, current!)
      this.store.setItem(SAVE_KEY, next)
      this.last = next
      s.savedAt = time
      this.conflict = false
      this.writable = true
      return true
    } catch {
      this.writable = false
      return false
    }
  }
}
export function localSlot() {
  try {
    return new StorageSlot(window.localStorage)
  } catch {
    return new StorageSlot(null)
  }
}
