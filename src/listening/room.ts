import type { Mixer } from '../audio/mixer'
import { icon } from '../ui/glyph'
import { Deck } from './deck'
import { orderNames, recordTime, type PlayOrder } from './discs'
import { RecordStage, lensNames, weatherNames } from './stage'
import { roomPanel, linework } from './view'

type Buttons = 'power' | 'play' | 'order' | 'lens' | 'light' | 'list'
const call = (el: HTMLElement, name: string, glyph: string, k: string) => {
  el.setAttribute('aria-label', name)
  el.title = name + ' · ' + k
  el.innerHTML = glyph
}

/** 只从标题进入。唱片室没有玩家存档引用，快进、换片与退出都只影响本次试听。 */
export class ListeningRoom {
  readonly deck: Deck
  active = false
  private root!: HTMLElement
  private stage!: HTMLElement
  private tracks!: HTMLElement[]
  private list!: HTMLElement
  private notice!: HTMLElement
  private position!: HTMLInputElement
  private volume!: HTMLInputElement
  private start!: HTMLElement
  private end!: HTMLElement
  private compact = false
  private openList = true
  private clean = false
  private lastW = 0
  private lastH = 0
  private lastTip = 0
  private hideAt = 0
  private prev = ''
  private lastTime = ''
  private timer = 0
  private light = ''
  private touches = new Map<number, { x: number; y: number; d: number }>()
  private get unmute() {
    return !this.mixer.options.muted
  }
  constructor(
    private world: RecordStage,
    private mixer: Mixer,
    private action: (command: 'return' | 'sound' | 'configure') => void
  ) {
    this.deck = new Deck(mixer)
  }
  private el<T extends HTMLElement = HTMLElement>(s: string) {
    return this.root.querySelector<T>(s)!
  }
  private btn(name: Buttons) {
    return this.el('[data-disc="' + name + '"]')
  }
  open(panel: HTMLElement) {
    this.active = true
    this.clean = false
    this.prev = this.lastTime = this.light = ''
    this.timer = this.lastTip = 0
    this.lastW = this.lastH = 0
    this.touches.clear()
    panel.innerHTML = roomPanel()
    this.root = panel.querySelector<HTMLElement>('.listening-room')!
    this.list = this.el('.listen-tracks')
    this.tracks = Array.from(this.list.querySelectorAll('button'))
    this.notice = this.el('.listen-message')
    this.stage = this.el('.listen-touch')
    this.position = this.el<HTMLInputElement>('.listen-time input')
    this.volume = this.el<HTMLInputElement>('.listen-utils input')
    this.start = this.el('.listen-time time')
    this.end = this.el('.listen-time time:last-child')
    this.root.addEventListener('click', (e) => {
      const action = (e.target as Element).closest<HTMLElement>('[data-disc]')?.dataset.disc
      if (!action) return
      e.preventDefault()
      this.command(action)
    })
    const seek = () => this.deck.seek(+this.position.value / 10000, this.position.matches(':active'))
    this.position.addEventListener('input', seek)
    this.position.addEventListener('change', () => this.deck.finishSeek())
    this.position.addEventListener('pointerup', () => this.deck.finishSeek())
    this.position.addEventListener('pointercancel', () => this.deck.finishSeek())
    this.position.addEventListener('blur', () => this.deck.finishSeek())
    this.volume.addEventListener('input', () => {
      const before = this.deck.silent
      this.mixer.options.music = Number(this.volume.value) / 100
      this.action('configure')
      if (before && !this.deck.silent) this.deck.play()
    })
    this.volume.addEventListener('change', () => this.volume.blur())
    this.position.addEventListener('change', () => this.position.blur())
    this.bindPointers()
    this.world.reset()
    this.deck.open()
    this.layout()
    this.render(true)
  }
  close() {
    this.active = false
    this.touches.clear()
    this.deck.close()
    this.root.replaceChildren()
  }
  sleep() {
    if (!this.active) return
    this.touches.clear()
    if (this.deck.requested) this.deck.pause()
  }
  get openTracks() {
    return this.openList
  }
  private bindPointers() {
    const pad = this.stage
    pad.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.world.magnify(Math.sign(e.deltaY) * 0.096)
      },
      { passive: false }
    )
    pad.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 2) return
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, d: 0 })
      if (this.touches.size > 1) for (const v of this.touches.values()) v.d = 20
      pad.setPointerCapture(e.pointerId)
    })
    pad.addEventListener('pointermove', (e) => {
      const p = this.touches.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      const other = Array.from(this.touches.values()).find((item) => item !== p)
      if (other) {
        const a = Math.hypot(p.x - other.x, p.y - other.y),
          b = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        if (a > 15 && b > 15) this.world.magnify(Math.log(a / b))
      } else this.world.rotate(dx, dy)
      p.d += Math.abs(dx) + Math.abs(dy)
      p.x = e.clientX
      p.y = e.clientY
    })
    pad.addEventListener('pointercancel', (e) => this.touches.delete(e.pointerId))
    pad.addEventListener('lostpointercapture', (e) => this.touches.delete(e.pointerId))
    pad.addEventListener('pointerup', (e) => {
      const p = this.touches.get(e.pointerId)
      this.touches.delete(e.pointerId)
      if (!p || p.d > 8 || e.button !== 0) return
      if (this.clean) {
        this.command('hide')
        return
      }
      const hit = this.world.pick(e.clientX, e.clientY)
      if (hit) this.command(hit)
      else if (this.compact && this.openList) this.command('away')
    })
  }
  private layout() {
    const narrow = innerWidth <= 950 || innerHeight <= 610
    if (!this.lastW || this.compact !== narrow) this.openList = !narrow
    this.compact = narrow
    this.lastW = innerWidth
    this.lastH = innerHeight
    this.root.classList.toggle('has-list', this.openList)
    this.root.classList.toggle('unframed', this.clean)
    this.btn('list').setAttribute('aria-expanded', String(this.openList))
    this.el('.listen-shelf').inert = !this.openList || this.clean
    this.el('.listen-tools').inert = this.el('.listen-deck').inert = this.clean
    const l =
      this.clean || !this.openList || this.compact ? 0 : this.el('.listen-shelf').getBoundingClientRect().right
    const top = this.clean ? 0 : this.el('.listen-tools').getBoundingClientRect().bottom
    const bottom = this.clean ? 0 : innerHeight - this.el('.listen-deck').getBoundingClientRect().top
    this.world.fit(l, top, 0, bottom)
    this.el('.listen-tipline').textContent = this.compact
      ? '拖动转动视角　·　双指缩放'
      : '拖动转动视角　·　滚轮缩放　·　点唱片播放'
    this.hideAt = this.timer + 5.5
    this.reveal()
  }
  private reveal() {
    if (!this.openList) return
    const el = this.tracks[this.deck.index]
    const rect = el.getBoundingClientRect()
    const area = this.list.getBoundingClientRect()
    if (rect.top < area.top || rect.bottom > area.bottom)
      this.list.scrollTop += rect.top - area.top - (area.height - rect.height) * 0.5
  }
  private say(text: string) {
    this.notice.textContent = text
    this.lastTip = this.timer + 2.55
  }
  private startPlaying() {
    if (!this.unmute) {
      this.say('已静音，点音量图标开启声音。')
      return
    }
    this.deck.play()
  }
  soundChanged() {
    this.prev = ''
    if (!this.deck.silent && !this.deck.requested) this.deck.play()
  }
  private command(cmd: string) {
    if (!this.active) return
    const d = this.deck
    if (cmd === 'return') {
      this.action('return')
      return
    }
    if (cmd === 'play') {
      if (d.requested) d.pause()
      else this.startPlaying()
    } else if (cmd === 'next' || cmd === 'prev') {
      d.select(d.index + (cmd === 'next' ? 1 : -1), !d.silent)
    } else if (cmd.startsWith('track-')) {
      const id = Number(cmd.slice(6))
      if (id === d.index) d.toggle()
      else d.select(id, !d.silent)
      if (this.compact) {
        this.openList = false
        this.layout()
      }
    } else if (cmd === 'list' || cmd === 'closeList' || cmd === 'away') {
      this.openList = cmd === 'list' ? !this.openList : false
      this.layout()
    } else if (cmd === 'order') {
      d.order = ((d.order + 1) % 3) as PlayOrder
      this.say(orderNames[d.order])
    } else if (cmd === 'power') this.action('sound')
    else if (cmd === 'light') {
      this.world.lightMode = (this.world.lightMode + 1) % weatherNames.length
      this.say('天色　·　' + weatherNames[this.world.lightMode])
    } else if (cmd === 'lens' || cmd === 'horn' || cmd === 'reset') {
      this.world.setView(cmd === 'reset' ? 0 : cmd === 'horn' ? (this.world.lens === 2 ? 0 : 2) : this.world.lens + 1)
      this.say(lensNames[this.world.lens])
    } else if (cmd === 'hide') {
      this.clean = !this.clean
      if (this.compact) this.openList = false
      this.layout()
    }
    this.render(true)
  }
  key(k: string) {
    if (k === 'Escape') {
      this.command(this.clean ? 'hide' : this.compact && this.openList ? 'away' : 'return')
      return
    }
    const n = Number(k.match(/^(?:Digit|Numpad)([1-9])$/)?.[1])
    if (n) {
      this.command('track-' + (n - 1))
      return
    }
    const cmds: Record<string, string> = {
      Space: 'play',
      KeyF: 'play',
      KeyP: 'play',
      Enter: 'play',
      NumpadEnter: 'play',
      KeyH: 'hide',
      KeyR: 'reset',
      KeyT: 'lens',
      KeyL: 'list',
      KeyB: 'order',
      KeyN: 'light',
      ArrowRight: 'next',
      ArrowLeft: 'prev',
      KeyO: 'return',
      KeyV: 'power',
    }
    if (cmds[k]) this.command(cmds[k])
  }
  private render(force = false) {
    const deck = this.deck,
      record = deck.current,
      m = deck.mechanism
    const state = [
      deck.index,
      deck.playing,
      deck.requested,
      m.changing,
      deck.order,
      deck.error,
      this.world.lightMode,
      this.mixer.options.muted,
      deck.silent,
    ].join(',')
    if (force || state !== this.prev) {
      this.prev = state
      this.tracks.forEach((v, i) => v.setAttribute('aria-pressed', String(i === deck.index)))
      this.root.classList.toggle('spinning', deck.playing)
      this.root.classList.toggle('transferring', m.changing)
      this.el('.listen-info h3').textContent = record.title
      this.el('.listen-info em').textContent = record.place
      this.el('.listen-info p').textContent = record.line
      call(this.btn('play'), deck.requested ? '暂停' : '播放', icon(deck.requested ? 'pause' : 'play'), '空格')
      call(this.btn('power'), this.unmute ? '静音' : '开启声音', icon(this.unmute ? 'sound' : 'mute'), 'V')
      call(
        this.btn('order'),
        orderNames[deck.order],
        linework((['order', 'single', 'stop'] as const)[deck.order]),
        'B'
      )
      call(
        this.btn('light'),
        '天色　·　' + weatherNames[this.world.lightMode],
        this.world.lightMode === 0 ? linework('dayNight') : icon(this.world.lightMode === 1 ? 'sun' : 'moon'),
        'N'
      )
      this.end.textContent = recordTime(deck.duration)
      this.reveal()
    }
    const msg =
      deck.error ||
      (this.timer < this.lastTip
        ? this.notice.textContent
        : m.changing
          ? '正在换片'
          : deck.silent
            ? !this.unmute
              ? '已静音　·　点音量图标开启声音'
              : this.mixer.options.master === 0
                ? '主音量为零，可在标题设置中调整。'
                : '请调高配乐音量'
            : deck.requested && !deck.playing && !deck.seeking
              ? '正在落针'
              : '')
    if (msg !== this.light || this.notice.textContent !== msg) {
      this.light = msg
      this.notice.textContent = msg
    }
    const tag = recordTime(deck.time)
    if (this.lastTime !== tag || force) {
      this.lastTime = tag
      this.start.textContent = tag
      this.position.setAttribute('aria-valuetext', tag + ' / ' + recordTime(deck.duration))
    }
    if (!deck.seeking) this.position.value = String(Math.round(deck.position * 10000))
    this.volume.value = String(Math.round(this.mixer.options.music * 100))
    this.volume.style.setProperty('--pos', this.volume.value + '%')
    this.position.style.setProperty('--pos', String(deck.position * 100) + '%')
    this.el('.listen-tipline').hidden = this.timer > this.hideAt || (this.compact && this.openList) || !!msg
    this.root.style.setProperty('--beat', String(Math.max(0.12, deck.energy)))
  }
  update(dt: number) {
    this.timer += dt
    if (innerWidth !== this.lastW || innerHeight !== this.lastH) this.layout()
    this.deck.step(dt)
    this.world.update(dt, this.deck, this.mixer.options.reduce)
    this.mixer.listenAtWindow(this.world.lens === 3 && this.deck.playing, this.world.night)
    this.render()
  }
}
