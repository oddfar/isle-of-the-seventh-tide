import type { WebGLRenderer } from 'three'
import { Vector3 } from 'three'
import type { Controls } from '../engine/input'
import { angle, gap } from '../engine/math'
import type { Options } from '../story/storage'
import type { Save } from '../story/model'
import type { Mixer } from '../audio/mixer'
import type { AlbumStore } from '../photo/store'
import { icon, key } from '../ui/glyph'
import { touchDevice } from '../ui/touch'
import { createConductor } from '../actors/conductor'
import type { Station } from '../buildings/afterstation/shared'
import { RailRoom } from './room'
import { guide, interactName, paper, pauseRail, railLine, rideBar, stationBar } from './overlay'
import { aside, lineFor, type RailTalk } from './lines'
import {
  allVisited,
  depart,
  isStop,
  kinematics,
  railObjective,
  railViews,
  resetRide,
  rideDuration,
  stops,
  tickRide,
  visit,
  type Stop,
} from './trip'

interface Hooks {
  controls: Controls
  hud: HTMLElement
  audio: Mixer
  store: AlbumStore
  open: (markup?: string, capture?: boolean) => void
  mute: () => void
  exit: () => void
  notify: (text: string, seconds?: number) => void
  persist: () => void
}
type Overlay = 'guide' | 'leaf' | 'pause' | 'talk'
const query = (id: string) => document.getElementById(id)!
const visible = (value: string) => (touchDevice() ? '' : value)

/** 番外始终保留海岛的终点和选择记录。这里的每次操作只写乘车进度和手记。 */
export class Railway {
  readonly room: RailRoom
  private save!: Save
  private options!: Options
  private modal?: Overlay
  private conversation?: { id: Stop; script: RailTalk; line: number }
  private takePhoto = false
  private recording = false
  private effect = 0
  private lastLabel = ''
  private selected = -1
  private hasClipped = false
  private pendingAdvance = false
  private coords = new Vector3()
  active = false
  private hidden = false
  get r() {
    return this.save.rail!
  }
  get moving() {
    return this.active && this.r.stage === 'travel'
  }
  get soundInfo() {
    return { elapsed: this.r.seconds, open: this.room.window, paused: this.room.paused }
  }
  get show() {
    return this.modal
  }
  constructor(
    renderer: WebGLRenderer,
    station: Station,
    low: boolean,
    private host: Hooks
  ) {
    this.room = new RailRoom(renderer, station, createConductor(), low)
    this.room.player.onEffect = (cue) => this.host.audio.play(cue, 0.02, 0.78)
  }
  bind(s: Save, settings: Options, capture: boolean) {
    this.save = s
    this.options = settings
    this.room.station.root.userData.pair = s.result === 'dawn'
    this.room.bind(this.r, settings)
    this.active = true
    this.modal = undefined
    this.conversation = undefined
    this.takePhoto = false
    this.hidden = false
    this.effect = 0
    this.pendingAdvance = false
    this.rebuild(capture)
    if (this.r.stage === 'walk')
      this.host.notify(
        this.r.checked
          ? '归乡号还在等你。'
          : '持票去找乔姨。' + (touchDevice() ? '点左上的站名可以引路。' : '按 T 引路，M 打开车站导览。')
      )
  }
  unbind() {
    this.active = false
    this.modal = undefined
    this.conversation = undefined
    this.host.hud.classList.remove('no-hud', 'on-rail', 'exposing')
    this.room.speak()
  }
  private rebuild(capture = true) {
    this.modal = undefined
    this.room.paused = false
    this.hidden = false
    this.lastLabel = ''
    const el = this.host.hud
    el.classList.remove('no-hud', 'swimming')
    el.classList.add('on-rail')
    el.innerHTML =
      this.r.stage === 'walk' ? stationBar(this.r, this.options.muted) : rideBar(this.r, this.options.muted)
    this.host.open(undefined, capture)
    this.updateBar()
  }
  hold() {
    this.room.paused = true
    this.room.player.stop()
    this.host.notify('', 0)
  }
  restoreMenu() {
    if (this.modal) this.showModal(this.modal)
    else this.rebuild()
  }
  private showModal(mode: Overlay) {
    this.modal = mode
    this.room.paused = mode !== 'talk'
    this.room.player.stop()
    let content = ''
    if (mode === 'guide') content = guide(this.r)
    if (mode === 'leaf') content = paper(this.r, this.save.result === 'dawn')
    if (mode === 'pause') content = pauseRail(this.r, this.options.muted)
    if (mode === 'talk' && this.conversation) content = railLine(this.conversation.script, this.conversation.line)
    this.host.notify('', 0)
    this.host.open(content)
  }
  write() {
    if (!this.active) return
    this.room.write()
  }
  pause() {
    if (!this.active || this.modal) return
    this.host.persist()
    this.showModal('pause')
  }
  private begin(id: Stop) {
    this.room.write()
    const script = lineFor(id, this.save)
    this.conversation = { id, script, line: 0 }
    this.present()
  }
  private present() {
    const talk = this.conversation!
    const l = talk.script.lines[talk.line]
    this.hasClipped = false
    this.pendingAdvance = false
    this.selected = -1
    this.room.speak(talk.id, l)
    if (l.cue === 'bell' || l.cue === 'glass' || l.cue === 'page' || l.cue === 'rustle')
      this.host.audio.play(l.cue, 0, 0.7)
    this.showModal('talk')
  }
  private pick(delta: number) {
    const choices = this.conversation?.script.answers
    const buttons = document.querySelectorAll<HTMLButtonElement>('[data-cmd^="rail-answer-"]')
    if (!choices || buttons.length !== choices.length) return
    this.selected =
      this.selected === -1
        ? delta === 1
          ? 0
          : choices.length - 1
        : (this.selected + delta + choices.length) % choices.length
    buttons.forEach((v, j) => v.classList.toggle('focused', j === this.selected))
    buttons[this.selected].scrollIntoView({ block: 'nearest' })
  }
  private next(index?: number) {
    const talk = this.conversation
    if (!talk) return
    const l = talk.script.lines[talk.line]
    if (l.cue === 'punch' && this.room.actionTime < 2.34) {
      this.pendingAdvance = true
      return
    }
    const end = talk.line === talk.script.lines.length - 1
    if (!end) {
      talk.line++
      this.present()
      return
    }
    const answers = talk.script.answers
    if (answers && index === undefined) {
      if (this.selected < 0) {
        this.pick(1)
        return
      }
      index = this.selected
    }
    if (answers && (index === undefined || !answers[index])) return
    const choice = index === undefined ? undefined : answers?.[index]
    const id = talk.id
    const collected = allVisited(this.r)
    this.conversation = undefined
    this.room.speak()
    // 在出站口决定留下也算到访。玩家可以在补齐见闻后继续坐车。
    if (id === 'gate') visit(this.save, id)
    if (choice?.leave) {
      this.host.exit()
      return
    }
    if (id !== 'gate' && !choice?.later) {
      if (choice?.reply) {
        this.r.reply = choice.reply
        this.host.notify('盖上了昨天的邮戳。')
        this.host.audio.play('page')
      }
      visit(this.save, id)
      if (id === 'ticket') {
        this.host.audio.play('bell', 0.1, 0.38)
        this.host.notify('车票已剪。去七号车，找靠窗的位置。')
      } else if (id === 'seat' && !this.r.checked) this.r.destination = 'ticket'
      else if (this.r.checked && this.r.stage === 'walk' && id === 'board') this.host.notify('车门就在面前，往里走。')
    }
    if (!collected && allVisited(this.r)) {
      this.host.audio.play('bell', 0.14, 0.6)
      this.host.notify('十六处都走过了。车票背面多了一枚归乡纪念章。', 5.9)
    }
    this.rebuild()
    this.host.persist()
  }
  private prepare() {
    if (!this.active || this.modal === 'talk') return
    const h = this.host,
      r = this.r
    if (r.stage === 'walk') {
      if (this.room.near) this.begin(this.room.near)
      else this.cmd('aim')
    } else if (r.stage === 'seated') {
      if (!depart(this.save)) return
      this.room.clearLook()
      h.audio.beginRide()
      h.audio.play('departure', -0.46, 0.86)
      this.rebuild(false)
      h.persist()
    } else if (r.stage === 'arrival') h.exit()
    else this.cmd('look')
  }
  private arrive() {
    this.room.wave()
    this.host.audio.play('bell', -0.28, 0.6)
    this.rebuild(false)
    this.host.persist()
  }
  private snapshot() {
    if (this.recording || this.takePhoto) return
    if (this.modal) this.rebuild(false)
    this.takePhoto = true
    this.host.audio.play('page', 0, 0.91)
  }
  private async print() {
    const room = this.room,
      r = this.r
    this.recording = true
    try {
      const shot = await this.host.store.capture(room.renderer.domElement, {
        tide: this.save.memory.tides,
        place: room.location,
        time: r.seconds >= 47 ? '初夜' : '傍晚',
        subjects: [],
      })
      if (this.active)
        this.host.notify(
          shot.temporary ? '此相片仅在本次页面保留，请及时下载。' : '已拍下「' + room.location + '」　·　旅途相册'
        )
    } catch {
      this.host.notify('没有成功留下照片。请检查浏览器存储空间。')
    } finally {
      this.recording = false
    }
  }
  private direct(id: Stop) {
    this.r.destination = id
    this.rebuild()
    this.room.trail.clear()
    this.cmd('aim')
  }
  private taken() {
    const { room, host } = this
    if (!this.takePhoto || this.recording) return
    this.takePhoto = false
    void this.print()
    host.hud.classList.remove('exposing')
    void host.hud.offsetWidth
    host.hud.classList.add('exposing')
    this.effect = 0.37
    room.write()
  }
  cmd(id: string) {
    const { host, room, r } = this
    if (id.startsWith('to-')) {
      const place = id.slice(3)
      if (r.stage === 'walk' && isStop(place)) this.direct(place)
      return
    }
    if (id.startsWith('answer-')) {
      this.next(Number(id.slice(7)))
      return
    }
    switch (id) {
      case 'aim': {
        if (r.stage !== 'walk') {
          this.cmd('look')
          return
        }
        if (!r.destination) r.destination = r.checked ? (room.player.pos.z < -1.27 ? 'seat' : 'board') : 'ticket'
        if (room.near === r.destination) {
          host.notify('靠近了。' + (touchDevice() ? '点互动按钮。' : '按 F 互动。'))
          return
        }
        const was = room.trail.leading,
          ok = room.hint()
        host.notify(
          ok
            ? touchDevice()
              ? '向前推摇杆沿光点走。'
              : '按住 W 沿光点前进。'
            : was
              ? '已关闭引路。'
              : '沿站内标记前进。',
          2.24
        )
        return
      }
      case 'back':
        if (this.modal === 'talk') {
          room.speak()
          this.conversation = undefined
        }
        this.rebuild()
        return
      case 'pause':
        this.pause()
        return
      case 'guide':
        if (r.stage === 'walk') this.showModal('guide')
        return
      case 'leaf':
        this.showModal('leaf')
        return
      case 'mute':
        host.mute()
        if (this.modal === 'pause') this.showModal('pause')
        return
      case 'reset':
      case 'again':
        resetRide(r)
        room.bind(r, this.options)
        this.rebuild()
        host.persist()
        return
      case 'leave':
        host.exit()
        return
      case 'next':
        this.next()
        return
      case 'go':
      case 'use':
        this.prepare()
        return
      case 'open':
        if (r.stage === 'walk' || r.open) return
        if (room.openPane()) {
          host.audio.play('openPane', 0.54)
          this.rebuild(false)
          host.persist()
        }
        return
      case 'stand':
        if (r.stage !== 'seated') return
        r.stage = 'walk'
        r.open = false
        r.destination = 'seat'
        room.bind(r, this.options)
        this.rebuild()
        host.persist()
        return
      case 'look':
        if (r.stage === 'walk' || room.openingPane) return
        r.view = (r.view + 1) % railViews.length
        room.clearLook()
        if (this.modal) this.rebuild()
        host.notify(railViews[r.view] + visible('　·　T 切换视角'), 1.64)
        return
      case 'photo':
        this.snapshot()
        return
      case 'end':
        if (this.moving && tickRide(this.save, rideDuration)) this.arrive()
        return
    }
  }
  key(k: string) {
    if (this.modal === 'talk') {
      if (k === 'Escape') {
        this.cmd('back')
        return
      }
      if (k === 'KeyW' || k === 'ArrowUp') {
        this.pick(-1)
        return
      }
      if (k === 'KeyS' || k === 'ArrowDown') {
        this.pick(1)
        return
      }
      if (['KeyF', 'Enter', 'Space', 'NumpadEnter'].includes(k)) {
        this.next()
        return
      }
      if (/^(Digit|Numpad)[1-3]$/.test(k)) this.next(Number(k.at(-1)) - 1)
      return
    }
    if (this.modal) {
      if (
        k === 'Escape' ||
        k === 'KeyP' ||
        (k === 'KeyM' && this.modal === 'guide') ||
        (k === 'KeyJ' && this.modal === 'leaf')
      )
        this.cmd('back')
      else if (k === 'KeyM' && this.r.stage === 'walk' && (this.modal === 'pause' || this.modal === 'leaf'))
        this.cmd('guide')
      else if (k === 'KeyJ' && this.modal === 'pause' && this.r.stage === 'walk') this.cmd('leaf')
      else if (k === 'KeyC' && this.modal === 'pause') this.cmd('photo')
      else if (k === 'KeyT' && this.modal === 'pause' && this.r.stage !== 'walk') this.cmd('look')
      return
    }
    const current = this.r.stage
    if (k === 'Escape' || k === 'KeyP') {
      this.pause()
      return
    }
    if (k === 'KeyT') {
      this.cmd(current === 'walk' ? 'aim' : 'look')
      return
    }
    if (k === 'KeyM') {
      this.cmd('guide')
      return
    }
    if (k === 'KeyJ') {
      this.cmd('leaf')
      return
    }
    if (k === 'KeyC') {
      this.snapshot()
      return
    }
    if (k === 'KeyQ') {
      this.cmd('open')
      return
    }
    if (k === 'KeyR') {
      if (current === 'walk') this.room.rig.center(this.room.player.facing, 0.14)
      else this.cmd(current === 'seated' ? 'stand' : current === 'travel' ? 'end' : 'again')
      return
    }
    if (k === 'KeyH') {
      this.hidden = !this.hidden
      this.host.hud.classList.toggle('no-hud', this.hidden)
      return
    }
    if (['KeyF', 'Enter', 'Space', 'NumpadEnter'].includes(k)) {
      this.prepare()
      return
    }
    if (current !== 'walk' && /^Digit[0-5]$/.test(k)) {
      this.r.view = Number(k.at(-1))
      this.room.clearLook()
      this.host.notify(railViews[this.r.view], 1.53)
    }
  }
  step(dt: number) {
    const { room, r } = this
    if (r.stage === 'walk') room.move(dt, this.host.controls.motion(room.yaw))
    else if (r.stage === 'travel') {
      const before = r.seconds
      if (tickRide(this.save, dt)) {
        this.arrive()
        return
      }
      if (before < 54.16 && r.seconds >= 54.16) room.wave()
    }
    this.updateBar()
  }
  render(dt: number) {
    const { room } = this
    room.render(dt)
    this.taken()
    if (this.effect > 0 && (this.effect -= dt) <= 0) this.host.hud.classList.remove('exposing')
    if (room.speech?.cue === 'punch') {
      if (room.actionTime >= 0.889 && !this.hasClipped) {
        this.hasClipped = true
        this.host.audio.play('clipTicket', -0.08, 0.87)
      }
      if (room.actionTime >= 2.34 && this.pendingAdvance) this.next()
    }
  }
  updateBar() {
    if (!this.active || this.modal) return
    const { r, room } = this
    if (r.stage !== 'walk') {
      const k = kinematics(r.seconds)
      const label = railViews[room.current]
      const text =
        r.stage === 'seated'
          ? label + ' · 靠窗入座'
          : r.stage === 'arrival'
            ? label + ' · 已到站'
            : label +
              ' · ' +
              Math.round(k.distance) +
              ' 米' +
              (window.innerWidth < 520 ? '' : '　' + Math.round(k.speed * 3.6) + ' 公里/时')
      if (query('ride-locale').textContent !== text) query('ride-locale').textContent = text
      const note = aside(r, this.save.result === 'dawn')
      const sub = this.host.hud.querySelector<HTMLElement>('.rail-aside')!
      if (sub.textContent !== note) sub.textContent = note
      sub.hidden = !note || r.stage !== 'travel'
      const progress = this.host.hud.querySelector<HTMLElement>('.ride-track i')
      if (progress) progress.style.width = (100 * r.seconds) / rideDuration + '%'
      return
    }
    const label = room.near ? interactName(room.near, r) : ''
    if (this.lastLabel !== label) {
      query('interact').innerHTML = key('F') + '<span>' + label + '</span>' + icon('arrow')
      query('interact').hidden = !label
      this.lastLabel = label
    }
    const lead = railObjective(r)
    const hint = query('rail-aim').querySelector('small')!
    if (hint.textContent !== lead) hint.textContent = lead
    const pin = query('rail-pin'),
      turn = query('rail-turn')
    const dest = r.destination
    if (!dest || dest === room.near || this.hidden) {
      pin.hidden = true
      turn.hidden = true
      return
    }
    const q = room.station.locations[dest],
      d = gap(room.here, q)
    const p = this.coords.set(q[0], room.station.ground(...q) + 1.08, q[1]).project(room.camera)
    const visible = p.z < 1 && p.z >= 0 && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.69
    pin.hidden = !visible
    turn.hidden = visible || d < 1.53
    const msg = stops[dest] + '　' + Math.ceil(d) + ' 米'
    if (visible) {
      pin.style.left = (p.x + 1) * 50 + '%'
      pin.style.top = (1 - p.y) * 50 + '%'
      const slot = pin.querySelector('small')!
      if (slot.textContent !== msg) slot.textContent = msg
    } else if (!turn.hidden) {
      const theta = Math.atan2(q[0] - room.here[0], room.here[1] - q[1])
      turn.querySelector('svg')!.style.transform = 'rotate(' + angle(theta - room.yaw - Math.PI / 2) + 'rad)'
      const slot = turn.querySelector('span')!
      if (slot.textContent !== msg) slot.textContent = msg
    }
  }
}
