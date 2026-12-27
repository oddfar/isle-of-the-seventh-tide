import { clamp, damp, mix, smooth } from '../engine/math'
import { fishAt, kinds, type Kind, type Water } from './book'

export type AnglingPhase = 'ready' | 'cast' | 'wait' | 'bite' | 'hook' | 'reel' | 'land' | 'release' | 'missed'
export type Miss = 'late' | 'snap' | 'slack'
export type AnglingCue =
  'cast' | 'splash' | 'nibble' | 'bite' | 'hook' | 'click' | 'high' | 'low' | 'missed' | 'land' | 'release'
const step = 1 / 120
const TAU = Math.PI * 2
/** 以固定步长模拟浮漂、吃口、鱼线松紧和鱼的横向游动。画面帧率不影响起竿窗口。 */
export class AnglingFlow {
  phase: AnglingPhase = 'ready'
  miss: Miss = 'late'
  age = 0
  time = 0
  hold = false
  assist = false
  charge = 0
  tension = 0
  pull = 0
  progress = 0
  risk = 0
  castNumber = 0
  failed = 0
  flank = 0
  size = 0
  kind: Kind
  private waitTime = 0
  private stroke = 0
  private nextClick = 0
  private danger: 'low' | 'high' | '' = ''
  private remainder = 0
  private offset = 0
  private cue: (event: AnglingCue) => void
  constructor(
    readonly water: Water,
    private random: () => number = Math.random,
    cue: (event: AnglingCue) => void = () => {}
  ) {
    this.kind = fishAt(water, 0)
    this.cue = cue
  }
  get turns() {
    return this.stroke * 1.126
  }
  get biteWindow() {
    return 1.65 + 0.34 * Math.min(this.failed, 3)
  }
  get distance() {
    return mix(3.5 + this.charge * 5, 3.38, this.progress)
  }
  get nibble() {
    if (this.phase !== 'wait') return 0
    const a = this.age - 0.59,
      b = this.age - this.waitTime + 0.67
    return Math.max(Math.exp(-a * a * 92), Math.exp(-b * b * 114))
  }
  get lean() {
    return this.phase === 'reel'
      ? clamp(0.19 * this.flank, -1, 1)
      : this.phase === 'cast'
        ? 0.26 * Math.sin(this.age * 3.8)
        : 0
  }
  get dangerSide() {
    return this.danger
  }
  private setPhase(p: AnglingPhase) {
    this.phase = p
    this.age = 0
    if (p === 'cast') {
      this.charge = Math.max(0.16, this.charge)
      this.kind = fishAt(this.water, this.charge)
      this.waitTime = 1.98 + this.random() * 1.14
      this.offset = this.random() * TAU
      this.castNumber++
      this.cue('cast')
    } else if (p === 'wait') this.cue('splash')
    else if (p === 'bite') this.cue('bite')
    else if (p === 'hook') {
      this.cue('hook')
      this.tension = 0.28
    } else if (p === 'reel') {
      this.nextClick = 0.13
      this.stroke = 0
    } else if (p === 'land') {
      this.hold = false
      this.failed = 0
      const [min, max] = kinds[this.kind].size
      this.size = Math.round(10 * mix(min, max, 0.12 + 0.81 * this.random() + 0.07 * this.charge)) / 10
      this.cue('land')
    } else if (p === 'missed') {
      this.hold = false
      this.failed++
      this.cue('missed')
    } else if (p === 'release') {
      this.hold = false
      this.cue('release')
    }
    if (p === 'ready') {
      this.charge = this.tension = this.progress = this.flank = this.pull = this.risk = this.stroke = 0
      this.hold = false
      this.danger = ''
    }
  }
  down() {
    if (this.hold) return
    if (this.phase === 'land' && this.age >= 1) {
      this.setPhase('release')
      return
    }
    if (this.phase === 'missed' && this.age > 0.45) {
      this.setPhase('ready')
      return
    }
    if (this.phase === 'bite') this.setPhase('hook')
    if (this.phase === 'ready' || this.phase === 'hook' || this.phase === 'reel') this.hold = true
  }
  up() {
    const fire = this.hold && this.phase === 'ready'
    this.hold = false
    if (fire) this.setPhase('cast')
  }
  breakHold() {
    this.hold = false
    if (this.phase === 'ready') this.charge = 0
  }
  update(dt: number) {
    if (!(dt > 0) || !Number.isFinite(dt)) return
    this.remainder += Math.min(dt, 0.25)
    while (this.remainder + 1e-10 >= step) {
      this.age += step
      this.time += step
      this.remainder -= step
      this.tick()
    }
  }
  private tick() {
    const t = this.age
    switch (this.phase) {
      case 'ready':
        if (this.hold) this.charge = clamp(this.charge + step)
        break
      case 'cast':
        if (t >= 0.84) this.setPhase('wait')
        break
      case 'wait':
        if ((t >= 0.59 && t - step < 0.59) || (t >= this.waitTime - 0.67 && t - step < this.waitTime - 0.67))
          this.cue('nibble')
        if (t >= this.waitTime) this.setPhase('bite')
        break
      case 'bite':
        if (this.assist && t >= 0.48) this.setPhase('hook')
        else if (t > this.biteWindow) {
          this.miss = 'late'
          this.setPhase('missed')
        }
        break
      case 'hook':
        this.tension = 0.28 + 0.175 * smooth(0, 0.325, t)
        if (t >= 0.48) this.setPhase('reel')
        break
      case 'reel':
        this.fight()
        break
      case 'land':
        this.tension = damp(this.tension, 0.26, 6, step)
        break
      case 'release':
        if (t >= 1.12) this.setPhase('ready')
        break
      case 'missed':
        this.tension = damp(this.tension, 0, 9, step)
        if (t >= 2.28) this.setPhase('ready')
        break
    }
  }
  private fight() {
    const t = this.age,
      a = t * 2.35 + this.offset
    const surge = smooth(-0.15, 0.84, Math.sin(a))
    this.pull = 0.19 + 0.57 * surge + 0.19 * Math.sin(t * 5.1 + this.offset)
    const maxSwing = Math.min(this.distance * 0.21, 1.18)
    this.flank = damp(this.flank, maxSwing * Math.sin(a * 0.86 + 0.16 * Math.cos(t * 2.51)), 4.9, step)
    const relaxed = this.assist
    const pull = this.pull
    const target = this.hold
      ? relaxed
        ? 0.53 + 0.174 * pull
        : 1.04 + 0.39 * pull
      : relaxed
        ? 0.245
        : 0.025 + 0.046 * pull
    this.tension = clamp(damp(this.tension, target, this.hold ? 0.846 : 0.91, step))
    const danger = this.tension > 0.86 ? 'high' : this.tension < 0.155 ? 'low' : ''
    if (danger && this.danger !== danger) this.cue(danger)
    if (danger !== this.danger) this.risk = 0
    this.danger = danger
    this.risk = clamp(this.risk + step * (danger === 'high' ? 1 / 1.26 : danger === 'low' ? 1 / 3.62 : -1.84))
    if (this.risk >= 1) {
      this.miss = danger === 'high' ? 'snap' : 'slack'
      this.setPhase('missed')
      return
    }
    if (this.hold) {
      const inBand = this.tension > 0.28 && this.tension < 0.795
      this.progress = clamp(
        this.progress + (step * (inBand ? 1 : 0.48) * (0.356 - 0.117 * pull)) / (1 + this.charge * 0.31)
      )
      this.stroke += step * (1.34 - 0.82 * pull)
      if (this.stroke > this.nextClick) {
        this.cue('click')
        this.nextClick = this.stroke + 0.149
      }
    } else if (!relaxed) this.progress = clamp(this.progress - step * 0.035 * pull)
    if (this.progress >= 1) this.setPhase('land')
  }
}
