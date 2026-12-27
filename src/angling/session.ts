import type { Save } from '../story/model'
import type { Options } from '../story/storage'
import type { Island } from '../world/island'
import type { AlbumStore } from '../photo/store'
import { createReefFish } from '../flora/reefFish'
import { breakPanel, catchNote, GripHud, journal, playPanel } from './guide'
import { AnglingView } from './view'
import { TidePool } from './tank'
import { AnglingFlow, type AnglingCue, type AnglingPhase } from './flow'
import { collectedFish, kinds, markFish, rivers, species, type Kind, type Water } from './book'

type Screen = 'casting' | 'pause' | 'journal'
type Hooks = {
  paint: (html: string) => void
  sound: (name: string, pan?: number, gain?: number) => void
  write: () => void
  leave: () => void
  store: AlbumStore
}
const keys = ['KeyF', 'Space', 'Enter', 'NumpadEnter']
export class RodSession {
  active = false
  private bookOnly = false
  private flow!: AnglingFlow
  private state!: Save
  private station!: Water
  private config!: Options
  private hud?: GripHud
  private page: Screen = 'casting'
  private resume: Screen = 'casting'
  private last?: AnglingPhase
  private view: AnglingView
  private pool?: TidePool
  private current: Kind = 'silver'
  private taking = false
  private pending = false
  private note = ''
  private print = ''
  private printUntil = 0
  private paused = false
  private lens?: Island['alternate']
  private token = 0
  private events?: AbortController
  private pressing = ''
  private drag?: { id: number; x: number }
  private light = false
  constructor(
    private w: Island,
    private low: boolean,
    private host: Hooks
  ) {
    this.view = new AnglingView(w, low, createReefFish)
  }
  begin(s: Save, config: Options, place?: Water) {
    this.state = s
    this.config = config
    this.token++
    this.station = place ?? 'bay'
    this.bookOnly = !place
    this.active = true
    this.last = undefined
    this.note = this.print = ''
    this.printUntil = 0
    this.paused = this.pending = false
    this.lens = this.w.alternate
    this.flow = new AnglingFlow(this.station, Math.random, this.cue)
    this.flow.assist = this.light
    this.current = place ? rivers[place].pair[0] : (collectedFish(s.memory.angling)[0] ?? 'silver')
    if (place) {
      this.view.bind(place, this.flow, config.reduce)
      this.show('casting')
    } else this.show('journal')
    this.listen()
  }
  close() {
    if (!this.active) return
    this.active = false
    this.token++
    this.events?.abort()
    this.events = undefined
    this.drag = undefined
    this.hud = undefined
    this.release(true)
    this.w.alternate = this.lens
    if (!this.bookOnly) this.view.end()
  }
  private leave() {
    this.close()
    this.host.leave()
  }
  private cue = (id: AnglingCue) => {
    const { sound } = this.host
    if (id === 'cast') sound('castLine', 0.24, 0.94)
    if (id === 'splash') sound('water', 0.09, 0.77)
    if (id === 'nibble') sound('nibble', -0.115, 0.45)
    if (id === 'bite') sound('bell', 0.078, 0.85)
    if (id === 'hook') sound('plunge', 0.1, 0.76)
    if (id === 'click') sound('crank', -0.217, 0.79)
    if (id === 'high') sound('strain', -0.15, 0.89)
    if (id === 'missed') sound('rustle', 0.35)
    if (id === 'release') sound('surf', -0.167, 0.68)
    if (id === 'land') {
      const q = this.flow
      const result = markFish(this.state, q.kind, q.size, this.w.night > 0.56)
      this.current = q.kind
      this.note = catchNote(q, result.fresh, result.best, result.complete)
      sound('bell', 0.17, 0.77)
      this.host.write()
    }
  }
  private show(page: Screen) {
    this.release(true)
    this.drag = undefined
    this.hud = undefined
    this.pending = false
    const old = this.page
    this.page = page
    this.paused = page !== 'casting'
    const { host } = this
    if (page === 'journal') {
      if (old !== 'journal') this.resume = old
      const pool = (this.pool ??= new TidePool(this.w.renderer, this.low))
      pool.show(this.current, !!this.state.memory.angling?.[this.current], this.config.reduce)
      this.w.alternate = pool.render
      host.paint(journal(this.state, this.current))
    } else {
      this.w.alternate = this.lens
      if (page === 'pause') host.paint(breakPanel(this.state, this.station))
      else {
        host.paint(playPanel(this.station))
        this.hud = new GripHud(this.note)
        this.last = this.flow.phase
      }
    }
  }
  suspend() {
    this.release(true)
    if (this.active && this.page === 'casting') this.show('pause')
  }
  private press(source: string) {
    if (this.page !== 'casting' || this.pressing || !this.active) return
    this.pressing = source
    this.flow.down()
  }
  private release(abort = false) {
    this.pressing = ''
    if (abort) this.flow.breakHold()
    else this.flow.up()
  }
  private listen() {
    this.events?.abort()
    const { signal } = (this.events = new AbortController())
    window.addEventListener(
      'keyup',
      (event) => {
        if (this.pressing === event.code) this.release()
      },
      { signal }
    )
    const root = document.getElementById('panels')!
    root.addEventListener(
      'pointerdown',
      (event) => {
        const node = event.target as HTMLElement
        if (event.button !== 0) return
        const control = node.closest<HTMLElement>('#rod-grip,#fish-rotate')
        if (!control) return
        event.preventDefault()
        control.setPointerCapture(event.pointerId)
        if (control.id === 'rod-grip') this.press('p' + event.pointerId)
        else this.drag = { id: event.pointerId, x: event.clientX }
      },
      { signal }
    )
    root.addEventListener(
      'pointermove',
      (event) => {
        if (this.drag?.id !== event.pointerId) return
        this.pool?.rotate(event.clientX - this.drag.x)
        this.drag.x = event.clientX
      },
      { signal }
    )
    const stop = (e: PointerEvent) => {
      if (this.drag?.id === e.pointerId) this.drag = undefined
      if (this.pressing === 'p' + e.pointerId) this.release(e.type !== 'pointerup')
    }
    root.addEventListener('pointerup', stop, { signal })
    root.addEventListener('pointercancel', stop, { signal })
    root.addEventListener('lostpointercapture', stop, { signal })
  }
  private backward() {
    if (this.bookOnly) {
      this.leave()
      return
    }
    if (this.page === 'journal') this.show(this.resume)
    else if (this.page === 'pause') this.show('casting')
    else this.leave()
  }
  private select(kind: Kind) {
    if (!species.includes(kind)) return
    this.current = kind
    this.show('journal')
  }
  command(cmd: string) {
    if (!this.active) return
    if (cmd === 'back') {
      this.backward()
      return
    }
    if (cmd === 'leave') {
      this.leave()
      return
    }
    if (cmd === 'book') {
      if (this.page === 'journal') this.backward()
      else this.show('journal')
      return
    }
    if (this.page === 'journal') {
      if (cmd.startsWith('species-')) this.select(cmd.slice(8) as Kind)
      return
    }
    if (cmd === 'pause') {
      this.show(this.paused ? 'casting' : 'pause')
      return
    }
    if (this.paused) return
    if (cmd === 'help') {
      this.light = this.flow.assist = !this.flow.assist
      this.tell(this.light ? '已开启自动起竿和护线。' : '切回手动起竿。')
    } else if (cmd === 'look') {
      this.view.cycle()
      this.tell({ auto: '自动取景', wide: '岸边全景', near: '贴近水面' }[this.view.lens])
    } else if (cmd === 'photo' && !this.taking) {
      this.pending = true
    }
  }
  key(code: string) {
    if (!this.active) return
    if (code === 'Escape') {
      this.backward()
      return
    }
    if (code === 'KeyJ') {
      this.command('book')
      return
    }
    if (this.page === 'journal') {
      if (/^Digit[1-6]$/.test(code)) {
        this.select(species[Number(code.at(-1)) - 1])
        return
      }
      if (['ArrowRight', 'ArrowLeft', 'KeyA', 'KeyD'].includes(code)) {
        const dir = code === 'ArrowRight' || code === 'KeyD' ? 1 : -1
        this.select(species[(species.indexOf(this.current) + dir + species.length) % species.length])
      }
      return
    }
    if (code === 'KeyP') {
      this.command('pause')
      return
    }
    if (this.paused) {
      if (keys.includes(code)) this.command('pause')
      return
    }
    if (code === 'KeyB') this.command('help')
    if (code === 'KeyC') this.command('photo')
    if (code === 'KeyT') this.command('look')
    if (keys.includes(code)) this.press(code)
  }
  private tell(note: string) {
    this.print = note
    this.printUntil = this.flow.time + 1.86
  }
  step(dt: number) {
    if (!this.active || this.paused) return
    this.state.memory.seconds += dt
    this.flow.update(dt)
    if (this.last !== this.flow.phase) {
      this.last = this.flow.phase
      this.print = ''
      if (this.flow.phase === 'land') this.hud = new GripHud(this.note)
    }
  }
  frame(dt: number) {
    if (!this.active || this.bookOnly) return
    this.view.frame(this.paused ? 0 : dt)
  }
  expose() {
    if (!this.active || this.page !== 'casting') return
    const { x, y } = this.view.indicator,
      q = this.flow
    if (this.hud) this.hud.update(q, x, y, this.paused, this.printUntil > q.time ? this.print : '')
    if (this.pending && !this.taking) {
      this.pending = false
      this.taking = true
      this.host.sound('shutter')
      const at = rivers[this.station].name
      const label = at + ' · ' + (q.phase === 'land' ? kinds[q.kind].name : '垂钓')
      const stamp = this.token
      void this.host.store
        .capture(this.w.renderer.domElement, {
          tide: this.state.memory.tides,
          time: this.w.night > 0.5 ? '夜钓' : '垂钓',
          subjects: [],
          place: label,
        })
        .then((p) => {
          if (this.active && stamp === this.token)
            this.tell(p.temporary ? '相片只在本页暂存，离开前记得下载。' : '已拍下「' + label + '」')
        })
        .catch(() => {
          if (this.active && stamp === this.token) this.tell('照片未能写入，请检查本机空间。')
        })
        .finally(() => {
          this.taking = false
        })
    }
  }
}
