import type { ListeningRoom } from './listening/room'
import { captureEnd, projection } from './story/replay'
import { canAngle, waterFor, type FishingPlace } from './angling/book'
import type { RodSession } from './angling/session'
import type { Railway } from './rail/episode'
import { enterStation, kinematics } from './rail/trip'
import { currentStation, isStation } from './story/hart'
import { knows } from './story/model'
import { Controls } from './engine/input'
import { Cinema } from './engine/cinema'
import { Finale, seconds } from './engine/finale'
import { damp, gap, type XZ } from './engine/math'
import { createCutter } from './buildings/cutter'
import type { UnderWalk } from './cavern/underwalk'
import { isBelow } from './cavern/layout'
import { connected, startDrums, turn } from './cavern/letters'
import { depotMap, dialHint, dials, drawDials } from './cavern/ledger'
import { Skyway } from './skyway/skyway'
import { Sailing } from './marine/sailing'
import { chartPanel, paintSeas } from './marine/dial'
import { Mixer } from './audio/mixer'
import { enterStroll, leaveStroll, lightAt, flowTime, moments, hourText, vistas } from './story/stroll'
import { clockFace } from './ui/clockface'
import { chapters, fresh, rewind, restart, has, addOnce, climates } from './story/model'
import type { Save } from './story/model'
import { byteLimit, decodeSave, saveDownload } from './story/portable'
import { backup, summary } from './ui/backup'
import { localSlot, defaults, type Options } from './story/storage'
import { endings, isFate, type Ending } from './story/endings'
import { act, end, show, idle, type Action, type Scene, type SceneID } from './story/dialogue'
import { apply, dialogueFor, reach, resumeAction, type Reaction } from './story/journey'
import { Island } from './world/island'
import { locations as L, type Site } from './world/atlas'
import { art } from './ui/drawings'
import { Gallery, type Section } from './photo/gallery'
import { Lens, viewfinder } from './photo/lens'
import { specimens, stamp } from './photo/subjects'
import { touchText } from './ui/touch'
import { Hud } from './ui/hud'
import * as view from './ui/views'
import { control, icon, key, ornament } from './ui/glyph'
import { labelFor } from './ui/map'
import type { Pane } from './ui/views'

type Conversation = { id: SceneID; scene: Scene; index: number; selected: number; site?: Site }
type Portal = { t: number; mid: number; total: number; applied: boolean; job: () => void }
const sheets: Pane[] = ['map', 'bag', 'notes', 'archive', 'history', 'album']
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export class Game {
  slot = localSlot()
  options = this.slot.options()
  saved = this.slot.load()
  data = this.saved || fresh()
  mode: Pane = 'title'
  stack: Pane[] = []
  world: Island
  cine: Cinema
  sailing: Sailing
  skyway: Skyway
  cave?: UnderWalk
  railway?: Railway
  private angling?: RodSession
  private listening?: ListeningRoom
  private rodOrigin: Pane = 'play'
  private dialDelay = 0
  private caveShot = (dt: number) => {
    const c = this.cave
    if (!c?.active) return false
    const id = this.films.id
    if (id === 'letter') {
      this.films.t += dt
      this.films.ready = this.films.t >= seconds.letter
    }
    c.update(this.world.time, dt, id === 'letter' ? this.films.t : 0)
    return true
  }
  films: Finale
  controls: Controls
  hud: Hud
  audio = new Mixer(this.options)
  talk?: Conversation
  activeSite?: Site
  loading = false
  panel = get('panels')
  veil = get('veil')
  fx = get('effect')
  toast = get('notice')
  portal?: Portal
  clock = 0
  private last = 0
  private graphicsPaused = false
  private disposed = false
  private lastSave = 0
  private lastAlert = 0
  private cooldown = 0
  private actionTime = 0
  private petTime = 0
  private selectedEnd?: Ending
  private replay?: {
    id: Ending
    live: Save
    title: boolean
    origin: Pane
    stack: Pane[]
    scroll: number
    sample: NonNullable<ReturnType<typeof projection>>
    paused: boolean
    returning: boolean
  }
  private candidate?: Save
  private choiceToken = 0
  private gallery = new Gallery()
  private lens = new Lens(
    this.gallery.store,
    (photo, owner) => {
      const added = photo.subjects.filter((s) => !owner.memory.once.includes(stamp(s)))
      for (const id of added) addOnce(owner.memory.once, stamp(id))
      if (this.data === owner) this.persist()
      if (this.mode === 'album' && this.gallery.section === 'photos') this.showGallery('photos', true)
      return added.length ? '图鉴点亮　·　' + added.map((id) => specimens[id][0]).join('、') : '已存入「我的留影」'
    },
    (text) => this.alert(text),
    () => this.audio.play('shutter')
  )
  private leaf = 0
  private magnify = false
  private confirm = { title: '', body: '', cmd: '', yes: '' }
  private touchStart?: { id: number; x: number; y: number }
  private joystick?: number
  private secondaryTouches = new WeakMap<HTMLElement, number>()
  private drag?: { id: number; x: number; y: number }
  private readonly coarse = matchMedia('(pointer:coarse)').matches
  private fishingStart = 0
  private fishValue = 0
  private misses = 0
  private sequence: number[] = []
  private ringDelay = 0
  private idleSeconds = 0
  private afterSteps = false
  private nextGesture = 7.6
  private idleGesture?: { id: 'portraitBreeze' | 'portraitRain'; age: number }
  private walked = 0
  private rearTime = 0
  private hintLimit = 0
  private begun = false
  private turnId = 0
  private locks = 0
  private warned = false

  constructor(recoverInLow = false) {
    const low = recoverInLow || this.options.quality === 'low' || (this.options.quality === 'auto' && this.coarse)
    const canvas = get<HTMLCanvasElement>('world')
    this.world = new Island(canvas, low)
    this.cine = new Cinema(this.world)
    this.films = new Finale(this.world, (cue, pan, gain) => this.audio.play(cue, pan, gain))
    this.sailing = new Sailing(
      this.world,
      createCutter(),
      (text) => this.alert(text),
      (cue, pan, gain) => this.audio.play(cue, pan, gain)
    )
    this.skyway = new Skyway(
      this.world,
      (message, duration) => this.alert(message, duration),
      (cue, pan, gain) => this.audio.play(cue, pan, gain)
    )
    this.world.framing = (dt) => {
      if (this.angling?.active) {
        this.angling.frame(dt)
        return
      }
      if (this.sailing.active) {
        if (this.films.id === 'ferryman') {
          this.films.t += dt
          this.films.ready = this.films.t >= seconds.ferryman
        }
        this.sailing.frame(
          dt,
          this.films.id === 'ferryman' ? this.films.t : 0,
          this.talk?.id,
          this.lens.active ? this.lens.frame : undefined
        )
        return
      }
      this.sailing.frame(dt)
      if (this.skyway.frame(dt, this.lens)) return
      if (this.lens.active) {
        this.lens.frame(this.world.camera)
        this.world.directorPose = {
          action: this.lens.action,
          actionTime: this.lens.time,
          facing: this.lens.heroFacing,
          speed: 0,
        }
        return
      }
      if (this.films.id) this.films.render(dt)
      else this.cine.update(dt)
      if (this.idleGesture && this.mode === 'play' && !this.world.action) {
        const { id, age } = this.idleGesture
        const local = age > 3.32 ? Math.max(0, 3.98 - age) : age
        this.world.directorPose = { action: id, actionTime: local, speed: 0 }
      }
      if (this.world.action === 'pet' && this.mode === 'play') {
        this.cine.pet(this.petTime)
        this.world.directorPose = { action: 'pet', actionTime: this.petTime, expression: 'smile' }
      }
    }
    this.hud = new Hud(get('hud'), this.world)
    this.controls = new Controls(canvas, {
      key: (k) => this.key(k),
      rotate: (x, y) => this.rotate(x, y),
      zoom: (n) =>
        this.railway?.active
          ? this.railway.room.rig.zoom(n)
          : this.skyway.active
            ? this.skyway.zoom(n)
            : this.sailing.active
              ? this.sailing.zoom(n)
              : this.cave?.active
                ? this.cave.rig.zoom(n)
                : this.world.rig.zoom(n),
      pause: () => this.pause(),
      resetTouch: () => {
        this.joystick = undefined
        this.touchStart = undefined
        this.drag = undefined
        const stick = this.hud.layer.querySelector<HTMLElement>('#stick i')
        if (stick) stick.style.transform = ''
        const run = this.hud.layer.querySelector<HTMLElement>('#run')
        run?.classList.remove('active')
        run?.setAttribute('aria-pressed', 'false')
      },
      updateLock: (locked) => {
        if (
          !locked &&
          this.mode === 'play' &&
          !this.railway?.active &&
          !this.sailing.active &&
          !this.skyway.active &&
          !this.cave?.active &&
          !this.coarse &&
          this.locks++ === 0
        )
          this.hud.subtitle('单击画面捕获鼠标，或按住右键拖动')
      },
      playing: () => this.mode === 'play' && !this.portal && !this.graphicsPaused,
      blur: () => {
        this.persist()
        if (this.mode === 'play') this.pause()
        else if (this.mode === 'angling') this.angling?.suspend()
        else if (this.mode === 'listening') this.listening?.sleep()
      },
    })
    this.world.ferry.sound = (pan, gain) => this.audio.play('whistle', pan, gain)
    this.world.hart.onHoof = (pan, gain) => this.audio.play('hoof', pan, gain)
    this.world.player.onEffect = (event) => {
      if (event === 'deep') {
        if (this.mode === 'play')
          this.hud.tell(
            this.world.player.swimArea ? '这里的回流太急了。去东岸找一条船吧。' : '先避开身后的东西，再下水。',
            2.2
          )
      } else {
        if (event === 'plunge') {
          this.world.trail.clear()
          this.world.visitor.clear()
          this.world.action = undefined
          this.walked = 0
          if (!this.data.memory.once.includes('splash')) {
            this.hud.tell(
              this.coarse ? '推摇杆游动，点脚印加速。随时可以回岸。' : 'WASD 游动，Shift 加速，按 F 或 R 回岸。',
              4.21
            )
            addOnce(this.data.memory.once, 'splash')
          }
        }
        if (event === 'water') this.world.wake.wade()
        if (event === 'step') this.world.prints.walk(this.world.player.pos, this.world.player.facing, this.world.time)
        this.audio.play(event)
      }
    }
    this.bind()
    this.configure()
    this.audio.prime()
  }

  /** 在设备事件监听就绪后预热首帧。即使中断发生在首次编译中，也要保留恢复后的渲染循环。 */
  startDisplay() {
    const gl = this.world.renderer.getContext()
    const firstFrame = (dt: number) => {
      if (gl.isContextLost()) return
      try {
        this.world.update(dt, true)
      } catch (error) {
        if (!gl.isContextLost()) throw error
      }
    }
    const opening = fresh()
    this.world.player.teleport(L.start, 0.21)
    this.world.sync(opening)
    firstFrame(0.001)
    this.showTitle()
    firstFrame(0.016)
    requestAnimationFrame(this.tick)
  }

  /** 重看时带走玩家本来的旅程，不把用于演出的临时副本写进备份。 */
  get recoverable() {
    return this.replay?.live ?? this.currentSave
  }

  private bind() {
    window.addEventListener('resize', () => {
      this.world.resize()
      this.cave?.resize()
    })
    window.addEventListener('pagehide', (event) => {
      this.listening?.sleep()
      this.persist()
      if (!event.persisted) {
        this.disposed = true
        this.audio.dispose()
        this.world.renderer.dispose()
      }
    })
    document.addEventListener('visibilitychange', () =>
      this.audio.silence(document.hidden || this.graphicsPaused || !!this.replay?.paused)
    )
    document.addEventListener('contextmenu', (e) => e.preventDefault())
    document.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-cmd]')
      if (!el || this.portal || el.matches(':disabled')) return
      // 有些浏览器还会在第二根手指抬起后补发一次点击。只过滤已处理过的同一按钮。
      const at = this.secondaryTouches.get(el)
      if (
        at !== undefined &&
        e.detail > 0 &&
        performance.now() - at < 650 &&
        (!(e instanceof PointerEvent) || e.pointerType !== 'mouse')
      ) {
        this.secondaryTouches.delete(el)
        e.preventDefault()
        return
      }
      e.preventDefault()
      this.command(el.dataset.cmd!)
    })
    this.panel.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement
      if (el.id === 'hour-slider' && this.data.stroll) {
        const t = this.data.stroll
        t.time = Number(el.value) / 60
        get('hour-readout').textContent = hourText(t.time)
        get('sun-hand').style.transform = 'rotate(' + (t.time - 12) * 15 + 'deg)'
        this.panel
          .querySelectorAll('[data-cmd^="hour-"]')
          .forEach((btn, i) => btn.setAttribute('aria-pressed', String(moments[i].hour === t.time)))
        return
      }
      const k = el.dataset.set as 'master' | 'fx' | 'music' | 'sensitivity' | undefined
      if (k) {
        this.options[k] = Number(el.value) / 100
        el.nextElementSibling!.textContent = el.value + '%'
        this.configure()
      }
    })
    this.panel.addEventListener('change', (e) => {
      const el = e.target as HTMLInputElement
      if (el.id === 'hour-slider') this.persist()
      if (el.id === 'read-progress' && el.files?.[0]) void this.openFile(el.files[0])
    })
    this.panel.addEventListener('click', (e) => {
      if (this.replay && this.mode === 'film' && !this.portal && !(e.target as HTMLElement).closest('button')) {
        this.panel.querySelector('.replay-stage')?.classList.toggle('clean')
        return
      }
      if (this.mode !== 'map' || (e.target as HTMLElement).id !== 'isle-map') return
      this.hud.chart.select(e.target as HTMLCanvasElement, e.clientX, e.clientY)
      this.mapContents()
    })
    this.touch()
  }
  private rotate(x: number, y: number) {
    if (!x && !y) return
    if (this.railway?.active) this.railway.room.rotate(x, y)
    else if (this.skyway.active) this.skyway.turnCamera(x, y)
    else if (this.sailing.active) this.sailing.turnCamera(x, y)
    else if (this.cave?.active) {
      this.cave.trail.freeLook()
      this.cave.rig.rotate(x, y)
    } else {
      this.world.trail.freeLook()
      this.world.rig.rotate(x, y)
    }
  }
  private touch() {
    const root = get('game')
    root.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || this.mode !== 'play' || this.portal) return
      const el = e.target as HTMLElement
      const button = el.closest<HTMLElement>('button[data-cmd]')
      if (button && this.hud.layer.contains(button)) {
        if (e.pointerType === 'touch' && !e.isPrimary && !button.matches(':disabled')) {
          // 左手仍压着摇杆时，许多触屏不会为第二根手指合成点击。
          e.preventDefault()
          this.secondaryTouches.set(button, performance.now())
          this.command(button.dataset.cmd!)
        } else this.secondaryTouches.delete(button)
        return
      }
      if (el.id === 'stick') {
        const r = el.getBoundingClientRect()
        this.joystick = e.pointerId
        this.touchStart = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 }
      } else if (el.id === 'world') {
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      } else return
      el.setPointerCapture(e.pointerId)
    })
    root.addEventListener('pointermove', (e) => {
      if (this.mode !== 'play' || e.pointerType === 'mouse') return
      if (this.drag?.id === e.pointerId) {
        this.rotate((e.clientX - this.drag.x) * 1.84, (e.clientY - this.drag.y) * 1.84)
        this.drag.x = e.clientX
        this.drag.y = e.clientY
      }
      if (this.touchStart?.id === e.pointerId) {
        const stick = document.getElementById('stick')
        if (!stick || !stick.clientWidth) {
          this.joystick = undefined
          this.touchStart = undefined
          this.controls.touch.right = this.controls.touch.forward = 0
          return
        }
        const r = stick.clientWidth * 0.33
        const dx = e.clientX - this.touchStart.x,
          dy = e.clientY - this.touchStart.y
        const len = Math.max(r, Math.hypot(dx, dy))
        this.controls.touch.right = dx / len
        this.controls.touch.forward = -dy / len
        stick.querySelector('i')!.style.transform = 'translate(' + (dx / len) * r + 'px,' + (dy / len) * r + 'px)'
      }
    })
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.drag?.id) this.drag = undefined
      if (e.pointerId === this.joystick) {
        this.joystick = undefined
        this.touchStart = undefined
        this.controls.touch.right = this.controls.touch.forward = 0
        const knob = get('stick')?.querySelector('i')
        if (knob) knob.style.transform = ''
      }
    }
    root.addEventListener('pointerup', release)
    root.addEventListener('pointercancel', release)
  }
  configure() {
    const { rig } = this.world,
      o = this.options
    this.cine.drama.allowScares = o.scare
    this.world.ferry.scare = o.scare
    if (!o.scare) this.world.visitor.clear()
    this.cave?.configure(o)
    this.railway?.room.configure(o)
    rig.inverted = o.inverted
    rig.sensitivity = o.sensitivity
    rig.stable = o.reduce
    this.audio.options = o
    this.audio.configure()
    this.slot.saveOptions(o)
    document.body.classList.toggle('reduced', o.reduce)
  }
  private alert(text: string, delay = 3.8) {
    this.toast.textContent = touchText(text)
    this.lastAlert = this.clock + delay
  }
  persist(force = false) {
    if (!this.begun || this.replay || this.disposed) return
    this.railway?.write()
    if (!this.data.result && !this.data.run.sailing && !this.data.run.flight && this.mode === 'play') {
      if (this.data.run.below) this.cave?.write()
      else this.data.run.anchor = this.world.rig.anchor(this.world.player)
    }
    const ok = this.slot.save(this.data, force)
    if (ok || !this.slot.conflict) this.saved = this.data
    if (!ok && !this.warned) {
      this.alert(
        this.slot.conflict
          ? '另一标签页已有新进度，本页已暂停写入。'
          : '浏览器未允许写入存档，本次进度仅在当前页面保留。',
        8
      )
      this.warned = true
    }
    this.lastSave = this.clock
    return ok
  }
  private paint(mode: Pane, markup = '') {
    if (this.mode === 'saves' && mode !== 'saves') this.choiceToken++
    if (mode !== 'ask') this.candidate = undefined
    if (this.mode === 'album' && mode !== 'album' && mode !== 'ask') this.gallery.invalidate()
    if (this.lens.active && mode !== 'camera') {
      this.lens.close()
      if (this.cave) this.cave.photo = undefined
    }
    this.mode = mode
    if (['talk', 'film', 'title', 'end', 'transition'].includes(mode)) this.world.visitor.clear()
    if (mode !== 'play') {
      this.world.trail.clear()
      this.cave?.trail.clear()
      this.idleGesture = undefined
    }
    if (mode !== 'play') {
      this.world.rig.glance = false
      this.rearTime = 0
      this.controls.release()
    }
    document.body.dataset.pane = mode
    this.hud.layer.hidden = mode !== 'play'
    this.panel.innerHTML = this.coarse ? touchText(markup) : markup
  }
  private openListening() {
    if (this.mode !== 'title' || this.loading) return
    if (!this.options.muted) void this.audio.enable()
    const enter = () => {
      if (this.disposed) return
      this.loading = false
      this.paint('listening')
      this.alert('', 0)
      this.listening!.open(this.panel)
    }
    if (this.listening) {
      enter()
      return
    }
    this.loading = true
    this.paint(
      'transition',
      '<section class="loading-post screen"><div>' + ornament + '<p>推开临海的木窗</p></div></section>'
    )
    void import('./listening')
      .then(({ createListeningRoom }) => {
        if (this.disposed) return
        this.listening = createListeningRoom(
          this.world.renderer,
          this.audio,
          this.world.sky.sun.shadow.mapSize.x < 2048,
          (cmd) => {
            if (this.mode !== 'listening') return
            if (cmd === 'sound') this.command('sound')
            else if (cmd === 'configure') this.configure()
            else {
              this.listening!.close()
              this.showTitle()
            }
          }
        )
        enter()
      })
      .catch((error) => {
        this.loading = false
        this.listening?.close()
        this.listening = undefined
        if (this.disposed) return
        this.showTitle()
        this.alert('唱片室没有打开。稍后可以再来听。')
        console.error('潮声室加载失败', error)
      })
  }
  private showTitle() {
    this.railway?.unbind()
    this.sailing.reset()
    this.skyway.reset()
    this.cave?.reset()
    this.world.prints.clear()
    this.world.alternate = undefined
    this.begun = false
    this.audio.resetMusic()
    this.stack = []
    this.talk = undefined
    this.activeSite = undefined
    const w = this.world
    w.player.teleport(L.start, 0.21)
    w.rig.center(-0.007, 0.109, true)
    w.phase = 0
    w.rig.range = 4.29
    w.pursuit.stop()
    w.cast.talk()
    w.action = undefined
    w.sync(this.data, true)
    this.cine.set('title')
    this.paint('title', view.title(this.saved, this.options))
    if (this.slot.invalid) this.alert('本机进度无法读取。可以开始新的旅程。', 6)
    if (this.slot.recovered) this.alert('已从上一份完整存档恢复进度。', 5)
  }
  private play(capture = false) {
    this.cave?.release()
    this.stack = []
    this.talk = undefined
    this.activeSite = undefined
    this.world.cast.talk()
    this.cine.set('play')
    this.paint('play')
    this.hud.hidden = false
    this.hud.layer.classList.remove('no-hud')
    this.controls.clear()
    if (capture) this.controls.capture()
  }
  private bank(place?: FishingPlace) {
    if (this.loading || this.angling?.active || this.data.result || this.railway?.active) return
    const w = this.world
    this.rodOrigin = this.mode
    this.persist()
    const leave = () => {
      if (this.rodOrigin === 'play') {
        if (this.hud.chart.marker && canAngle(this.hud.chart.marker)) this.hud.chart.marker = undefined
        this.sync()
        this.play(false)
        this.persist()
      } else this.draw(this.rodOrigin)
    }
    const start = () => {
      if (place) {
        addOnce(this.data.memory.inspected, place)
        w.action = undefined
        this.actionTime = 0
        w.player.stop()
        w.visitor.clear()
        w.trail.clear()
        this.walked = 0
      }
      this.angling!.begin(this.data, this.options, place ? waterFor[place] : undefined)
    }
    if (this.angling) {
      start()
      return
    }
    this.loading = true
    this.paint(
      'transition',
      '<section class="loading-post screen"><div>' + ornament + '<p>水面泛起细小的波纹</p></div></section>'
    )
    void import('./angling/session')
      .then(({ RodSession }) => {
        this.loading = false
        this.angling = new RodSession(w, w.sky.sun.shadow.mapSize.x < 2048, {
          paint: (html) => {
            this.paint('angling', html)
            this.alert('', 0)
          },
          sound: (cue, pan, gain) => this.audio.play(cue, pan, gain),
          store: this.gallery.store,
          write: () => this.persist(),
          leave,
        })
        start()
      })
      .catch((error) => {
        this.loading = false
        this.angling?.close()
        console.error('载入垂钓场景失败', error)
        leave()
        this.alert('钓具暂未载入，已保留进度。刷新后可以再来。', 6)
      })
  }
  private prepareRail(capture = true) {
    if (this.loading || !enterStation(this.data)) return
    const embark = () => {
      if (!this.railway) return
      this.films.stop()
      this.sailing.reset()
      this.skyway.reset()
      this.cave?.reset()
      this.begun = true
      this.hud.hidden = false
      this.world.alternate = (dt) => {
        if (!this.railway?.active) return false
        this.railway.render(dt)
        return true
      }
      this.railway.bind(this.data, this.options, capture)
      this.audio.prepare('coach')
      this.audio.prepare('windowsill')
      this.persist()
    }
    if (this.railway) {
      embark()
      return
    }
    this.loading = true
    this.paint(
      'transition',
      '<section class="loading-post screen"><div>' + ornament + '<p>归乡号正在进站</p></div></section>'
    )
    void Promise.all([import('./rail/episode'), import('./buildings/afterstation')])
      .then(([rail, place]) => {
        const low = this.world.sky.sun.shadow.mapSize.x < 2048
        this.railway = new rail.Railway(this.world.renderer, place.createAfterStation(low), low, {
          controls: this.controls,
          hud: this.hud.layer,
          audio: this.audio,
          store: this.gallery.store,
          open: (markup, lock) => {
            if (markup) this.paint('rail', markup)
            else this.play(!!lock)
          },
          mute: () => this.command('sound'),
          exit: () =>
            this.transition('把票根收好。', () => {
              this.railway?.unbind()
              delete this.data.rail
              this.world.alternate = undefined
              this.restore()
            }),
          notify: (text, delay) => this.alert(text, delay),
          persist: () => this.persist(),
        })
        this.loading = false
        embark()
      })
      .catch((error) => {
        this.loading = false
        console.error('归乡站载入失败', error)
        // 加载失败时不写结算档，避免覆盖上一次有效的乘车进度。
        this.showTitle()
        this.alert('车站资源暂未载入，已保留进度。请刷新后继续旅程。', 8)
      })
  }
  private prepareCave(ready: () => void) {
    if (this.cave) {
      ready()
      return
    }
    if (this.loading) return
    this.loading = true
    this.paint(
      'transition',
      '<section class="loading-post screen"><div>' + ornament + '<p>正在点亮洞里的灯</p></div></section>'
    )
    void import('./cavern/underwalk')
      .then(({ UnderWalk }) => {
        this.cave = new UnderWalk(
          this.world.renderer,
          this.world.sky.sun.shadow.mapSize.x < 2048,
          (text) => this.alert(text),
          (cue, pan, gain) => this.audio.play(cue, pan, gain)
        )
        this.loading = false
        ready()
      })
      .catch((error) => {
        this.loading = false
        console.error('听潮窟载入失败', error)
        this.showTitle()
        this.alert('洞中邮路暂时打不开。进度已保留，请刷新后再试。', 8)
      })
  }
  private sync() {
    this.world.sync(this.data)
    if (this.data.run.stage === 'decide' && knows(this.data, 'scar')) this.films.prepare()
    if (this.data.run.stage === 'note' || this.data.run.stage === 'fork') {
      this.films.prepare()
      this.audio.prepare('homeDate')
    }
    this.sailing.sync(this.data, this.hud.layer, this.options)
    if (this.sailing.active) return
    if (this.data.run.below && this.cave) {
      this.cave.refresh(this.data, this.hud.layer, this.options)
      this.world.alternate = this.caveShot
      return
    } else if (this.cave?.active) {
      this.cave.reset()
      this.world.alternate = undefined
      const a = this.data.run.anchor
      this.world.player.teleport([a.x, a.z], a.facing)
      this.world.rig.restore(a)
    }
    this.hud.sync(this.data, this.options)
    this.skyway.sync(this.data, this.hud, this.options)
    if (this.skyway.active) {
      this.audio.prepare('swallows')
      return
    }
    this.hud.update(0.016, this.data, this.options, this.cooldown)
  }
  private restore(intro = false, capture = false) {
    if (this.data.rail && this.data.result) {
      this.prepareRail(capture)
      return
    }
    if (this.data.run.below && !this.cave) {
      this.prepareCave(() => this.restore(intro, capture))
      return
    }
    this.sailing.reset()
    this.skyway.reset()
    this.cave?.reset()
    this.world.prints.clear()
    this.world.alternate = undefined
    this.begun = true
    const { run, result } = this.data
    this.hud.chart.marker =
      this.data.memory.hart && !knows(this.data, 'antler') ? currentStation(this.data) : undefined
    const { player, rig, pursuit } = this.world
    const showing = this.replay && !this.replay.returning ? this.replay.sample : undefined
    this.world.phase = showing?.phase ?? lightAt(this.data)
    this.world.climate = showing?.climate ?? this.data.stroll?.climate ?? 'clear'
    this.world.action = undefined
    this.world.ring = 0
    this.cooldown = 0
    this.actionTime = 0
    this.idleSeconds = 0
    this.walked = 0
    this.nextGesture = 7.6
    this.idleGesture = undefined
    this.world.sync(this.data)
    player.teleport([run.anchor.x, run.anchor.z], run.anchor.facing)
    rig.restore(run.anchor)
    this.world.cast.talk()
    pursuit.stop()
    if (!result && (run.stage === 'rush' || run.stage === 'hunted')) pursuit.start(run.stage, player.pos, rig.heading)
    this.sync()
    this.play(capture && !intro && !result)
    this.world.update(0.001, true)
    if (result) {
      if (showing) this.showFilm(result)
      else this.settle()
      return
    }
    const pending = resumeAction(this.data)
    if (pending.kind !== 'idle') this.respond(pending)
    else if (intro) this.read('intro')
    this.persist()
  }
  private pause() {
    if (this.mode !== 'play' || this.portal) return
    if (this.railway?.active) {
      this.railway.pause()
      return
    }
    this.persist()
    this.push('pause')
  }
  private push(mode: Pane) {
    if (this.mode !== mode) this.stack.push(this.mode)
    this.draw(mode)
  }
  private draw(mode: Pane) {
    const s = this.data
    switch (mode) {
      case 'title':
        this.showTitle()
        break
      case 'play':
        if (this.railway?.active) this.railway.cmd('back')
        else this.play(true)
        break
      case 'rail':
        this.railway?.restoreMenu()
        break
      case 'help':
        this.paint(mode, view.help())
        break
      case 'clock':
        if (!s.stroll) {
          this.play()
          break
        }
        this.paint('clock', clockFace(s, this.options.muted ? '' : this.audio.title))
        break
      case 'settings':
        this.paint(mode, view.settings(this.options))
        break
      case 'saves':
        this.paint('saves', backup(this.currentSave, this.slot))
        break
      case 'notes':
        this.paint(mode, view.notes(s))
        break
      case 'bag':
        this.paint(mode, view.bag(s))
        break
      case 'album':
        this.paint(
          'album',
          view.folio(
            'album',
            this.gallery.panel(s, this.leaf, this.magnify, !this.begun || !!s.result),
            !this.begun || !!s.result
          )
        )
        this.panel.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        break
      case 'map':
        if (this.cave?.active) {
          this.paint(mode, depotMap(s, this.cave.dest))
          this.cave.map(get('tunnel-map'))
        } else if (this.sailing.active) {
          this.paint(mode, chartPanel(s))
          paintSeas(get('seas'), s, this.sailing.path)
        } else {
          this.paint(mode, view.mapView(s))
          this.mapContents()
        }
        break
      case 'history':
        this.paint(mode, view.history(s))
        break
      case 'archive': {
        this.paint(mode, view.archive(s, this.selectedEnd, !this.begun || !!s.result))
        const list = this.panel.querySelector<HTMLElement>('.archive-split article')
        const active = list?.querySelector<HTMLElement>('.archive-line.active')
        if (list && active && list.scrollHeight > list.clientHeight) {
          list.scrollTop =
            active.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight * 0.42
        }
        break
      }
      case 'end':
        this.settle()
        break
      case 'ask':
        this.paint(
          'ask',
          view.confirmPanel(this.confirm.title, this.confirm.body, this.confirm.cmd, this.confirm.yes)
        )
        break
      case 'pause':
        this.paint(mode, view.pause(s, this.slot.writable && !this.slot.conflict))
        break
      case 'talk':
        this.renderLine()
        break
      default:
        this.play()
    }
  }
  private choose(title: string, body: string, cmd: string, yes = '确认') {
    this.confirm = { title, body, cmd, yes }
    this.push('ask')
  }
  private back() {
    if (this.mode === 'title' || this.mode === 'end' || this.loading) return
    if (this.mode === 'camera') {
      this.play(true)
      return
    }
    if (this.mode === 'album' && this.magnify) {
      this.magnify = false
      this.draw('album')
      return
    }
    if (this.mode === 'dials') {
      if (!this.dialDelay) this.play(true)
      return
    }
    if (this.mode === 'talk') {
      if (this.talk?.scene.options.some((c) => c.action.kind === 'idle')) this.respond(idle)
      else if (this.talk && !this.talk.scene.options.length) this.next()
      return
    }
    this.draw(this.stack.pop() || (this.begun ? 'play' : 'title'))
  }
  private mapContents() {
    const { chart, targets } = this.hud
    chart.render(get('isle-map'), this.data, targets)
    get('map-targets').innerHTML = targets
      .filter((t) => t.main)
      .map((t) => control('pin-' + t.site, icon('diamond') + t.label, '', 'menu-link'))
      .join('')
    get('tracking').textContent = chart.marker ? '正在追踪　' + labelFor(chart.marker, targets) : '选择一个标记'
  }

  private transition(text: string, job: () => void, rewinding = false) {
    this.controls.release()
    this.veil.textContent = ''
    if (text) {
      const label = document.createElement('b')
      label.textContent = text
      this.veil.append(label)
    }
    const mid = this.options.reduce ? 0.092 : 0.56
    this.veil.setAttribute('aria-busy', 'true')
    this.veil.className = 'cover' + (rewinding ? ' rewind' : '')
    this.portal = { t: 0, mid, total: mid + (this.options.reduce ? 0.12 : 0.49), applied: false, job }
    if (rewinding) this.audio.play('rewind')
  }

  private replayFilm(id: Ending) {
    if (
      this.replay ||
      this.loading ||
      (this.mode !== 'end' && this.mode !== 'archive') ||
      (this.begun && !this.data.result)
    )
      return
    const sample = projection(this.data, id)
    if (!sample) return
    const title = !this.begun,
      live = this.data,
      origin = this.mode,
      stack = this.stack.slice()
    const scroll = this.panel.querySelector('.archive-split article')?.scrollTop || 0
    const begin = () => {
      this.replay = { id, sample, title, live, origin, stack, scroll, paused: false, returning: false }
      this.transition('', () => {
        this.data = sample.data
        this.restore()
      })
    }
    if (sample.data.run.below && !this.cave) this.prepareCave(begin)
    else begin()
  }
  private stopReplay() {
    const view = this.replay
    if (!view || view.returning) return
    view.returning = true
    view.paused = false
    this.audio.silence(document.hidden)
    this.films.stop()
    this.paint('transition')
    this.transition('', () => {
      this.data = view.live
      if (view.title) this.showTitle()
      else this.restore()
      if (view.origin === 'archive') {
        this.stack = view.stack
        this.selectedEnd = view.id
        this.draw('archive')
        const article = this.panel.querySelector('.archive-split article')
        if (article) article.scrollTop = view.scroll
      }
      this.replay = undefined
    })
  }
  private pauseProjection() {
    const view = this.replay
    if (!view || view.returning || this.mode !== 'film') return
    view.paused = !view.paused
    this.audio.silence(document.hidden || view.paused)
    const button = this.panel.querySelector('[data-cmd="pause-replay"]')
    if (button) button.innerHTML = (view.paused ? icon('play') + '继续' : icon('pause') + '暂停') + key('P')
  }
  private showFilm(id: Ending) {
    this.world.action = undefined
    this.world.cast.talk()
    this.cine.set('ending')
    this.films.begin(id, this.options.scare)
    if (this.replay) {
      this.paint('film', view.replayPanel(id, this.data.memory.tides))
      return
    }
    this.paint(
      'film',
      '<section class="film screen"><p id="reel-text"></p><button class="skip" data-cmd="skip">跳过演出 ' +
        key('空格') +
        '</button></section>'
    )
  }
  private settle() {
    if (this.replay && !this.replay.returning) {
      this.stopReplay()
      return
    }
    this.films.stop()
    if (this.cave?.active) {
      this.world.alternate = this.caveShot
      this.cave.release()
    }
    this.stack = []
    this.talk = undefined
    const id = this.data.result!
    this.selectedEnd = id
    this.world.cast.talk()
    this.world.pursuit.stop()
    this.cine.set('ending')
    this.world.action = endings[id].type === 'death' ? 'fall' : undefined
    this.paint('end', view.settlement(this.data))
    this.persist()
  }
  private read(id: SceneID, site = this.activeSite) {
    const scene = dialogueFor(id, this.data)
    this.talk = { id, scene, index: 0, selected: -1, site }
    this.renderLine()
  }
  private renderLine() {
    const t = this.talk
    if (!t) return
    const { id, scene, index, site } = t
    const l = scene.lines[index],
      w = this.world
    this.paint('talk', view.conversation(scene, index))
    if (this.cave?.active) this.cave.show(id, l, index)
    w.cast.talk(id, l)
    this.cine.drama.knownMirror = this.data.memory.clues.includes('glass')
    this.cine.set('conversation', site, id, l, index)
    w.action = l.who === '许汐' ? l.pose : l.cue === 'flare' ? 'light' : undefined
    if (l.cue === 'scare' || l.cue === 'mirror') this.shock()
    else if (l.cue) this.audio.play(l.cue)
    if (l.cue === 'bell') w.ring = 1
  }
  private next(selected?: number) {
    if (this.mode !== 'talk' || this.portal || !this.talk) return
    const t = this.talk
    if (t.index + 1 < t.scene.lines.length) {
      t.index++
      this.renderLine()
      return
    }
    if (t.scene.options.length) {
      const i = selected ?? t.selected
      if (i < 0) {
        this.selectTalk(0)
        return
      }
      if (!t.scene.options[i]) return
      this.respond(t.scene.options[i].action)
    } else this.respond(t.scene.next)
  }
  private selectTalk(i: number) {
    const options = this.panel.querySelectorAll('.answer')
    if (!this.talk || !options.length) return
    this.talk.selected = (i + options.length) % options.length
    options.forEach((v, j) => v.classList.toggle('focused', j === this.talk?.selected))
  }
  private shock() {
    this.audio.play('scare')
    if (!this.options.scare) return
    if (!this.options.reduce) this.world.rig.shake = 1.34
    this.fx.className = ''
    void this.fx.offsetWidth
    this.fx.className = 'shock'
  }

  private respond(action: Action) {
    if (action.kind === 'act' && action.id === 'descend' && !this.cave) {
      this.prepareCave(() => this.respond(action))
      return
    }
    const s = this.data,
      w = this.world
    const before = s.memory.clues.length
    const priorStage = s.run.stage
    const reaction = apply(s, action)
    if (isStation(this.activeSite) && action.kind === 'act') {
      this.hud.chart.marker = knows(s, 'antler') ? undefined : currentStation(s)
    }
    const site = this.activeSite
    if (
      site &&
      site === this.hud.chart.marker &&
      !isStation(site) &&
      action.kind !== 'idle' &&
      !reaction.scene &&
      !reaction.challenge
    ) {
      this.hud.chart.marker = undefined
    }
    if (site && action.kind !== 'scene' && (action.kind !== 'idle' || site === 'dock' || site === 'overlook'))
      addOnce(s.memory.inspected, site)
    this.talk = undefined
    w.cast.talk()
    w.action = undefined
    if (reaction.sound) this.audio.play(reaction.sound)
    if (s.result) {
      captureEnd(s, w.rig.anchor(w.player), w.phase, w.climate)
      this.persist()
      this.showFilm(s.result)
      return
    }
    if (reaction.challenge) {
      if (reaction.challenge === 'dials' && s.run.below) {
        this.dialDelay = 0
        this.paint('dials', dials(s.run.below.drum))
        drawDials(s.run.below.drum, true)
        return
      }
      if (reaction.challenge === 'bells') {
        this.sequence = []
        this.ringDelay = 0
        this.paint('bells', view.bells(s))
        this.updateRings()
        return
      }
      this.fishingStart = this.clock
      this.misses = 0
      w.action = 'fish'
      this.cine.set('fishing')
      this.paint('fishing', view.fishing())
      return
    }
    const done = () => {
      if (action.kind === 'act' && ['disembark', 'ascend', 'downTower', 'backTower'].includes(action.id))
        this.toast.textContent = ''
      if (
        priorStage !== s.run.stage ||
        action.kind === 'act' ||
        action.kind === 'discover' ||
        action.kind === 'lantern' ||
        action.kind === 'post' ||
        action.kind === 'collect'
      )
        this.sync()
      if (priorStage !== s.run.stage) this.applyStage(reaction)
      if (reaction.scene) {
        this.read(reaction.scene, site)
      } else {
        this.play(!reaction.transition)
        if (reaction.pose) {
          w.action = reaction.pose
          this.actionTime = 0.9
        }
        if (this.sailing.active || this.skyway.active || this.cave?.active) {
          if (reaction.caption) this.alert(reaction.caption)
        } else if (reaction.caption) this.hud.tell(reaction.caption, 3.8)
        else if (s.memory.clues.length > before) this.hud.tell('线索已收入潮汐手记　·　J')
      }
      this.persist()
    }
    if (reaction.transition) {
      const captions = {
        climb: '归鸟岬　·　观测台',
        descendTower: '脚下又是陆地了。',
        up: '青萝径　·　回到海风里',
        down: '石阶尽头　·　听潮窟',
        wake: '子夜　·　别回头',
        hearth: '日落　·　海风转凉',
        shelter: '风铃坡　·　红瓦药舍',
        tomorrow: '几日后　·　得造一只筏子',
        return: '潮水把你推回了另一边',
        ash: '天亮了',
        menace: '你的影子，动了。',
      }
      this.transition(captions[reaction.transition], done)
    } else done()
  }

  private applyStage(r: Reaction) {
    const w = this.world,
      s = this.data,
      stage = s.run.stage
    const { player, rig, pursuit } = w
    player.stop()
    if (r.transition) w.phase = chapters[stage][2]
    if (stage === 'note') {
      const a = s.run.anchor
      player.teleport([a.x, a.z], a.facing)
      rig.restore(a)
    } else if (stage === 'fork') {
      rig.center(0, 0.15, true)
      player.facing = 0
    } else if (r.face) {
      rig.point(player, L[r.face], !!r.transition)
      player.face(L[r.face])
    }
    if (stage === 'hunted' || stage === 'rush') {
      pursuit.start(stage, player.pos, rig.heading)
      this.cooldown = 0
    } else pursuit.stop()
    if (stage === 'rush')
      this.hud.tell(this.coarse ? '跑向风铃坡，用铜铃赶走孤魂。' : '往风铃坡跑　·　Q 摇铃　·　按住 E 回头看', 4)
    if (stage === 'sail') this.hud.tell('旧栈桥旁有一艘小船，还有一根浮木。')
    if (stage === 'trust') this.hud.tell('走到她们身边，选择相信谁。')
    s.run.anchor = rig.anchor(player)
    if (r.transition) w.prints.clear()
    this.cine.set('play')
  }

  private interact() {
    if (this.mode !== 'play') return
    if (this.skyway.active) {
      const what = this.skyway.interact()
      if (what === 'map') this.command('map')
      else if (what === 'exit') this.read('exitTower')
      else if (what === 'save') this.persist()
      return
    }
    if (this.cave?.active) {
      const id = this.cave.interact()
      if (id) this.read(id)
      return
    }
    if (this.sailing.active) {
      const id = this.sailing.interaction
      if (id) {
        this.sailing.stop()
        this.read(id)
      } else this.alert('靠近海灯、栈桥或天门崖，再按 F 倾听。')
      return
    }
    const { player, rig } = this.world
    if (player.swimming) {
      this.recoverSwimmer()
      return
    }
    this.data.run.anchor = rig.anchor(player)
    if (this.data.run.stage === 'hunted') {
      this.read('backpack')
      return
    }
    if (this.hud.pet) {
      const pet = this.world.wildlife.contact()
      if (pet && this.world.wildlife.pet()) {
        player.stop()
        player.face([pet.position.x, pet.position.z])
        rig.center(player.facing, 0.39)
        this.world.action = 'pet'
        this.actionTime = 2.38
        this.petTime = 0
        this.audio.play('cat', 0, 1.14)
        const first = !this.data.memory.once.includes('cat')
        addOnce(this.data.memory.once, 'cat')
        this.hud.subtitle(first ? '七两把头拱进了你的手心。它想跟你走一小段。' : '七两眯起了眼睛。', 3)
        this.persist()
        return
      }
    }
    const target = this.hud.close
    if (target) {
      if (!player.grounded) {
        this.hud.subtitle('先站稳脚跟')
        return
      }
      player.stop()
      player.face(
        isStation(target.site) ? [this.world.hart.root.position.x, this.world.hart.root.position.z] : L[target.site]
      )
      if (canAngle(target.site)) {
        this.bank(target.site)
        return
      }
      this.activeSite = target.site
      this.data.run.anchor = rig.anchor(player)
      this.respond(reach(this.data, target.site))
    } else if (
      this.hud.way &&
      isStation(this.hud.way.site) &&
      !this.world.hart.ready &&
      gap([player.pos.x, player.pos.z], L[this.hud.way.site]) < 3
    ) {
      this.hud.subtitle('等等拾月，它正在往这边跑。')
    } else if (this.hud.way) {
      this.hud.subtitle('靠近「' + this.hud.way.label + '」再交互，按 T 转向目标。')
    }
  }

  private recoverSwimmer() {
    const { player, rig, trail } = this.world
    if (!player.swimming || this.portal) return
    const safe: XZ = [player.safe.x, player.safe.z]
    this.audio.play('surf', 0, 0.76)
    this.transition('浪把你送回岸边。', () => {
      trail.clear()
      player.teleport(safe, player.facing + Math.PI)
      rig.center(player.facing, 0.14, true)
      this.play(true)
      this.persist()
    })
  }
  private ringBell() {
    if (this.skyway.active) {
      this.skyway.boost()
      return
    }
    if (this.cave?.active) {
      this.cave.ring()
      return
    }
    if (this.sailing.active) {
      this.sailing.ring()
      return
    }
    if (!has(this.data, 'chime')) {
      this.hud.tell('风铃坡的老树上，有一枚铜铃。')
      return
    }
    if (this.cooldown > 0) return
    this.cooldown = 6.4
    this.world.ring = 1
    this.world.visitor.dismiss()
    this.world.air.echo(this.world.player.pos)
    this.audio.play('bell')
    this.world.action = 'bell'
    this.actionTime = 0.91
    if (this.world.pursuit.active) this.world.pursuit.repel()
    else if (this.world.ferry.signal()) this.hud.subtitle('西边的海面上，有盏灯亮起来了。', 2.4)
    else this.hud.subtitle('回声让附近的旧物亮了一瞬。', 1.8)
  }
  private grab() {
    if (this.mode !== 'fishing') return
    const tolerance = Math.min(0.52, 0.136 + this.misses * 0.091)
    if (Math.abs(this.fishValue - 0.5) < tolerance) {
      this.audio.play('water')
      this.respond(show('catch'))
    } else {
      this.misses++
      get('fish-tip').textContent = this.misses >= 4 ? '它游累了。现在伸手！' : '哎，滑走了！再试一次。'
      const width = Math.min(1, 0.27 + 0.182 * this.misses)
      const stripe = this.panel.querySelector<HTMLElement>('.fish-track i')!
      stripe.style.left = stripe.style.right = (1 - width) * 50 + '%'
    }
  }
  private updateRings() {
    if (this.mode !== 'bells') return
    if (this.sequence.length < 3) get('bell-tip').textContent = '听一听潮水的回答。'
    get('sequence').innerHTML = [0, 1, 2].map((n) => '<i>' + (this.sequence[n] || '·') + '</i>').join('')
  }
  private chime(n: number) {
    if (this.mode !== 'bells' || this.ringDelay > 0) return
    if (this.sequence.length >= 3) this.sequence = []
    this.sequence.push(n)
    this.updateRings()
    const turn = this.turnId
    for (let i = 0; i < n; i++)
      setTimeout(() => {
        if (!this.graphicsPaused && turn === this.turnId && this.mode === 'bells') {
          this.world.ring = 1
          this.audio.play('bell', 0, 0.67)
        }
      }, i * 216)
    this.ringDelay = (n - 1) * 0.216 + 0.12
    if (this.sequence.length === 3) {
      if (this.sequence.join('') === '322') {
        get('bell-tip').textContent = '海上响起了回声。'
        // 用游戏时钟等最后一声落下，显卡被收回时不推进剧情。
        this.ringDelay = 0.42
      } else get('bell-tip').textContent = '只听见一阵风。再试一次吧。'
    }
  }

  private shoot() {
    if (!this.begun || this.data.result || this.loading || this.portal) return
    if (this.mode === 'play') this.persist()
    if (this.skyway.usingScope) this.skyway.closeScope()
    if (this.cave?.active) this.cave.player.stop()
    else if (!this.sailing.active && !this.skyway.active) this.world.player.stop()
    this.world.action = undefined
    this.stack = []
    this.magnify = false
    this.paint('camera', viewfinder())
    this.lens.open(
      { w: this.world, cave: this.cave, sea: this.sailing, flight: this.data.run.flight },
      this.data,
      this.options
    )
    if (this.cave?.active) this.cave.photo = this.lens
  }
  private showGallery(section: Section, first = false) {
    this.gallery.section = section
    this.magnify = false
    if (first) this.gallery.selected = 0
    if (section === 'photos') {
      const ready = this.gallery.load()
      void ready.then((current) => {
        if (current && this.mode === 'album' && this.gallery.section === 'photos') this.draw('album')
      })
    }
    this.draw('album')
  }
  private get currentSave() {
    return this.begun ? this.data : this.saved
  }

  private async openFile(file: File) {
    const token = ++this.choiceToken
    const warn = get('save-message')
    warn.textContent = ''
    if (file.size > byteLimit) {
      warn.textContent = '文件太大，请选择本作导出的 JSON 文件。'
      return
    }
    try {
      const data = decodeSave(await file.text())
      if (token !== this.choiceToken || this.mode !== 'saves') return
      if (!data) {
        warn.textContent = '没有找到可用的游戏进度，当前记录未更改。'
        return
      }
      this.confirmImport(data, false)
    } catch {
      if (warn.isConnected) warn.textContent = '读不到这份文件，当前进度已保留。'
    }
  }
  private confirmImport(s: Save, swap: boolean) {
    if (this.slot.conflict) {
      get('save-message').textContent = '此页的进度较旧，先导出本页记录再刷新。'
      return
    }
    const note = this.currentSave ? '继续后会替换当前旅程，另留一份替换前的进度。' : '确认后将从这份进度继续。'
    this.candidate = s
    this.choose(
      swap ? '换回上次的进度？' : '导入这份进度？',
      summary(s) + '。' + (this.slot.writable ? note : '浏览器未允许写入，只能在本页继续。请记得导出进度。'),
      'accept-import',
      '确认载入'
    )
  }
  private useFile() {
    const s = this.candidate
    if (!s || this.mode !== 'ask') return
    const ephemeral = !this.slot.writable
    if (!this.slot.replace(s) && (!ephemeral || this.slot.conflict)) {
      this.back()
      get('save-message').textContent = this.slot.conflict
        ? '另一标签页刚刚保存了新进度。已停止替换，请刷新。'
        : '未能写入新存档，原进度保留。请检查浏览器的可用空间。'
      return
    }
    void this.audio.enable()
    if (this.railway?.active) this.railway.unbind()
    this.data = this.saved = s
    this.warned = false
    this.hud.chart.marker = undefined
    this.choicesClear()
    this.transition('浪把脚印送回岸边。', () => {
      this.restore()
      if (!this.loading && this.slot.writable) this.alert('已载入进度。')
    })
  }
  private choicesClear() {
    this.candidate = undefined
    this.choiceToken++
    this.stack = []
    this.activeSite = undefined
    this.talk = undefined
    this.turnId++
  }
  private command(cmd: string) {
    if (this.portal || this.graphicsPaused) return
    if (cmd === 'listen') {
      this.openListening()
      return
    }
    if (this.mode === 'listening' && cmd !== 'sound') return
    if (!['next', 'grab', 'sound', 'lens-shoot'].includes(cmd)) this.audio.play('select')
    if (this.mode === 'angling' && cmd.startsWith('angle-')) {
      this.angling?.command(cmd.slice(6))
      return
    }
    if (this.mode === 'notes' && cmd === 'fish-book') {
      this.bank()
      return
    }
    if (cmd === 'afterstation' && this.mode === 'end') {
      this.prepareRail(false)
      return
    }
    if (this.railway?.active && cmd.startsWith('rail-')) {
      if (cmd === 'rail-album' || cmd === 'rail-saves') {
        this.railway.hold()
        this.persist()
        if (cmd === 'rail-album') {
          this.stack.push(this.mode)
          this.showGallery('photos', true)
        } else this.push('saves')
      } else this.railway.cmd(cmd.slice(5))
      return
    }
    if (cmd === 'companion' && this.mode === 'bag' && !this.data.result && knows(this.data, 'antler')) {
      const h = this.data.memory.hart
      if (!h) return
      h.follow = !h.follow
      this.world.hart.sync(this.data)
      this.audio.play('bell', 0, 0.66)
      this.play(true)
      this.persist()
      this.alert(h.follow ? '铜牌响了一声。拾月会在陆地上与你同行。' : '拾月回停针湖等小满了。')
      return
    }
    if (cmd === 'saves') {
      this.persist()
      this.push('saves')
      return
    }
    if (cmd === 'export-save' && this.mode === 'saves') {
      const current = this.currentSave
      if (current) {
        try {
          saveDownload(current)
          get('save-message').textContent = '已请求下载备份，请在浏览器中查看。'
        } catch {
          get('save-message').textContent = '文件下载没有成功，请检查浏览器设置。'
        }
      }
      return
    }
    if (cmd === 'import-save' && this.mode === 'saves') {
      const el = get<HTMLInputElement>('read-progress')
      el.value = ''
      el.click()
      return
    }
    if (cmd === 'restore-prior' && this.mode === 'saves') {
      const old = this.slot.prior()
      if (old) this.confirmImport(old, true)
      return
    }
    if (cmd === 'accept-import') {
      this.useFile()
      return
    }
    if (cmd === 'camera') {
      this.shoot()
      return
    }
    if (cmd.startsWith('lens-')) {
      if (cmd === 'lens-close') this.play(true)
      else if (cmd === 'lens-album') {
        this.play(false)
        this.stack.push('play')
        this.showGallery('photos', true)
      } else this.lens.command(cmd.slice(5))
      return
    }
    if (cmd.startsWith('shelf-')) {
      this.showGallery(cmd.slice(6) as Section)
      return
    }
    if (cmd.startsWith('print-open-')) {
      this.gallery.go(Number(cmd.slice(11)))
      this.draw('album')
      return
    }
    if (cmd === 'print-download') {
      const p = this.gallery.photo
      if (p) this.gallery.store.download(p)
      return
    }
    if (cmd === 'print-delete') {
      this.choose(
        '删除这张照片？',
        '只删除本机相册里的这一张。已点亮的图鉴和剧情进度会保留。',
        'remove-print',
        '删除'
      )
      return
    }
    if (cmd === 'remove-print') {
      const photo = this.gallery.photo
      if (!photo) return
      this.stack.pop()
      this.draw('album')
      void this.gallery.store.remove(photo.id).then((ok) => {
        if (!ok) this.alert('未能删除照片，请稍后再试。')
        if (this.mode === 'album') this.showGallery('photos')
      })
      return
    }
    if (cmd === 'pause-replay') {
      this.pauseProjection()
      return
    }
    if (cmd === 'hide-replay') {
      this.panel.querySelector('.replay-stage')?.classList.add('clean')
      return
    }
    if (cmd.startsWith('replay-')) {
      const id = cmd.slice(7)
      if (isFate(id)) this.replayFilm(id)
      return
    }
    if (cmd === 'skip' && this.mode === 'film') {
      this.settle()
      return
    }
    if (cmd === 'sound') {
      this.options.muted = !this.options.muted
      this.configure()
      if (!this.options.muted) void this.audio.enable()
      document.querySelectorAll<HTMLButtonElement>('[data-cmd="sound"]').forEach((el) => {
        const title = this.options.muted ? '开启声音' : '静音'
        el.innerHTML = icon(this.options.muted ? 'mute' : 'sound') + key('V')
        el.setAttribute('aria-label', title)
        el.title = title + ' · V'
      })
      if (this.mode === 'settings') this.draw('settings')
      if (this.mode === 'listening') this.listening?.soundChanged()
      return
    }
    if (cmd === 'full') {
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => this.alert('可在浏览器窗口中继续探索。'))
      else if (document.documentElement.requestFullscreen)
        void document.documentElement.requestFullscreen().catch(() => this.alert('可在浏览器窗口中继续探索。'))
      else this.alert('当前浏览器不支持切换全屏。')
      return
    }
    if (cmd.startsWith('toggle-')) {
      const field = cmd.substring(7) as 'muted' | 'guide' | 'scare' | 'captions' | 'reduce' | 'inverted'
      this.options[field] = !this.options[field]
      this.configure()
      const el = this.panel.querySelector('[data-cmd="' + cmd + '"]')
      el?.setAttribute('aria-checked', String(field === 'scare' ? !this.options[field] : this.options[field]))
      return
    }
    if (cmd.startsWith('quality-')) {
      this.options.quality = cmd.slice(8) as Options['quality']
      this.configure()
      this.panel
        .querySelectorAll<HTMLElement>('.qualities button')
        .forEach((el) => el.classList.toggle('active', el.dataset.cmd === cmd))
      return
    }
    if (cmd.startsWith('choice-')) {
      this.next(Number(cmd.slice(7)))
      return
    }
    if (cmd.startsWith('chime-')) {
      this.chime(Number(cmd.slice(6)))
      return
    }
    if (cmd.startsWith('leaf-') || cmd === 'art-prev' || cmd === 'art-next' || cmd === 'art-expand') {
      if (cmd.startsWith('leaf-')) this.gallery.section = 'book'
      if (this.gallery.section === 'photos') {
        if (cmd === 'art-expand' && this.gallery.photo) this.magnify = !this.magnify
        else this.gallery.go(this.gallery.selected + (cmd === 'art-next' ? 1 : -1))
        this.draw('album')
        return
      }
      if (this.gallery.section === 'collection') return
      if (cmd === 'art-expand') {
        if (!art[this.leaf].earned(this.data)) return
        this.magnify = !this.magnify
      } else {
        this.leaf = cmd.startsWith('leaf-')
          ? Number(cmd.slice(5))
          : (this.leaf + art.length + (cmd === 'art-next' ? 1 : -1)) % art.length
        this.magnify = false
      }
      if (this.mode === 'album') this.draw('album')
      else this.push('album')
      return
    }
    if (cmd.startsWith('fate-')) {
      const id = cmd.slice(5)
      if (isFate(id)) {
        const pos = this.panel.querySelector('.archive-split article')!.scrollTop
        this.selectedEnd = id
        this.draw('archive')
        this.panel.querySelector('.archive-split article')!.scrollTop = pos
      }
      return
    }
    const visit = this.data.stroll
    if (visit && this.mode === 'clock') {
      if (cmd === 'flow' || cmd.startsWith('hour-') || cmd.startsWith('climate-')) {
        if (cmd === 'flow') visit.flow = !visit.flow
        else if (cmd.startsWith('hour-')) {
          const next = moments[Number(cmd.slice(5))]
          if (next) visit.time = next.hour
        } else {
          const climate = climates.find((c) => c === cmd.slice(8))
          if (climate) visit.climate = climate
        }
        const offset = this.panel.querySelector('article')?.scrollTop || 0
        this.draw('clock')
        this.panel.querySelector('article')!.scrollTop = offset
        this.persist()
        return
      }
      if (cmd.startsWith('vista-') && !this.skyway.active && !this.sailing.active && !this.cave?.active) {
        const v = vistas[Number(cmd.slice(6))]
        if (v)
          this.transition(v.name, () => {
            this.data.run.anchor = { ...v.anchor }
            this.hud.chart.marker = undefined
            this.world.visitor.clear()
            this.restore()
          })
        return
      }
    }
    if (cmd.startsWith('dial-') && this.mode === 'dials' && this.data.run.below) {
      if (this.dialDelay) return
      const data = this.data.run.below
      if (cmd === 'dial-hint') {
        get('adjust-hint').textContent = dialHint(data.drum)
        return
      }
      if (cmd === 'dial-leave') {
        this.back()
        return
      }
      if (cmd === 'dial-reset') data.drum = startDrums()
      else {
        const n = Number(cmd.slice(5))
        if (![0, 1, 2].includes(n)) return
        turn(data.drum, n)
      }
      drawDials(data.drum)
      this.audio.play('gear', 0, 0.75)
      if (connected(data.drum)) {
        this.dialDelay = 0.54
        this.audio.play('seven', 0, 0.32)
      }
      this.persist()
      return
    }
    if (cmd.startsWith('below-') && this.cave?.active) {
      const dest = cmd.slice(6)
      if (isBelow(dest)) {
        this.play(true)
        this.cave.select(dest)
      }
      return
    }
    if (cmd.startsWith('sail-to-') && this.sailing.active) {
      this.sailing.select(cmd.slice(8))
      this.play(true)
      return
    }
    if (cmd.startsWith('pin-') || cmd.startsWith('track-')) {
      if (this.cave?.active) {
        this.alert('返回地面后可以追踪岛上的地点。')
        return
      }
      if (this.sailing.active) {
        this.alert('靠岸后可以追踪岛上的地点。')
        return
      }
      const site = cmd.split('-')[1] as Site
      if (!this.hud.targets.some((t) => t.site === site)) {
        this.alert('这里暂时不能追踪。先处理眼前的事。')
        return
      }
      this.hud.chart.marker = site === this.hud.chart.marker ? undefined : site
      if (this.mode === 'map') this.mapContents()
      else this.draw('map')
      return
    }
    if (cmd.startsWith('rewind-')) {
      const i = Number(cmd.slice(7))
      if (!this.data.history[i]) return
      const run = this.data.history[i]
      this.choose(
        '回到「' + (run.below ? '候潮邮局' : run.sailing ? '天门崖下' : chapters[run.stage][0]) + '」',
        '这之后拿到的物品将还原，已见的线索与结局仍会保留。',
        'restore-' + i,
        '回溯'
      )
      return
    }
    if (cmd.startsWith('restore-') || cmd === 'rewind') {
      const index = cmd === 'rewind' ? this.data.history.length - 1 : Number(cmd.slice(8))
      this.transition(
        '浪声倒流。',
        () => {
          rewind(this.data, index)
          this.restore()
          if (this.cave?.active) this.alert('潮声倒转。寄出的信有了回音。')
          else if (this.sailing.active) this.alert('又一轮潮汐。灯还亮着。')
          else if (this.mode === 'play') this.hud.tell('第 ' + this.data.memory.tides + ' 次潮汐　·　记忆还在。')
        },
        true
      )
      return
    }
    if (sheets.includes(cmd as Pane)) {
      const mode = cmd as Pane
      if (mode === 'bag' && this.mode === 'play' && !this.data.result && this.data.run.stage === 'hunted') {
        this.interact()
        return
      }
      // 结局中只提供记录和回溯。背包与地图操作要在恢复行走后才能执行。
      if ((!this.begun || this.data.result) && ['bag', 'map', 'notes'].includes(mode)) return
      if (mode === 'album' && this.mode !== 'album') {
        this.gallery.section = 'book'
        this.magnify = false
        if (!art[this.leaf].earned(this.data))
          this.leaf = Math.max(
            0,
            art.findIndex((p) => p.earned(this.data))
          )
      }
      if (this.mode === mode) this.back()
      else if (sheets.includes(this.mode)) this.draw(mode)
      else {
        this.persist()
        this.push(mode)
      }
      return
    }
    switch (cmd) {
      case 'stroll':
        if (enterStroll(this.data)) {
          this.hud.chart.marker = undefined
          this.transition('风又吹起来了。', () => {
            this.restore()
            this.hud.tell(
              this.coarse ? '点左上的潮汐钟，选个时辰出发。' : '按 N 拨动潮汐钟。可以从钟面返回原结局。',
              5.45
            )
          })
        }
        break
      case 'walk-again':
        if (visit && this.data.result) {
          this.data.result = null
          this.transition('继续散步', () => this.restore())
        }
        break
      case 'clock':
        if (!visit || this.data.result) return
        if (this.mode === 'clock') {
          this.back()
          return
        }
        this.persist()
        this.push('clock')
        break
      case 'end-walk':
        if (visit)
          this.choose(
            '结束这次散步？',
            '回到原结局，恢复当时的随身物品与抉择。散步中新见的线索、画页和照片都会留下。',
            'finish-walk',
            '回去'
          )
        break
      case 'finish-walk':
        if (leaveStroll(this.data)) this.transition('把今天折进手记。', () => this.restore())
        break
      case 'new':
        this.data = fresh()
        void this.audio.enable()
        this.restore(true)
        break
      case 'continue':
        if (!this.saved) return
        this.data = this.saved
        void this.audio.enable()
        this.restore(false, true)
        break
      case 'restart':
        this.choose(
          '重新登岛',
          '回到最初醒来的海滩。随身物品与本轮抉择会清空，已见线索和结局会保留。',
          'start-again',
          '登岛'
        )
        break
      case 'start-again':
        void this.audio.enable()
        this.transition(
          '又是那个下午。',
          () => {
            restart(this.data)
            this.restore()
          },
          true
        )
        break
      case 'pause':
        this.pause()
        break
      case 'resume':
        this.play(true)
        break
      case 'settings':
      case 'help':
        this.push(cmd)
        break
      case 'defaults':
        this.options = defaults()
        this.configure()
        this.draw('settings')
        break
      case 'title':
        this.persist()
        if (this.data.savedAt) this.saved = this.data
        this.showTitle()
        break
      case 'hint':
        get('panels').querySelector<HTMLElement>('.end-hint')!.hidden = false
        break
      case 'back':
        this.back()
        break
      case 'next':
        this.next()
        break
      case 'interact':
        this.interact()
        break
      case 'ring':
        this.ringBell()
        break
      case 'sea-guide':
        this.sailing.guide()
        break
      case 'anchor':
        this.sailing.brake()
        break
      case 'port':
        this.sailing.stop()
        this.read('seaPort')
        break
      case 'surface':
        this.cave?.write()
        this.read('up')
        break
      case 'air-guide':
        this.guide()
        break
      case 'air-lift':
        this.skyway.boost()
        break
      case 'air-jump':
        this.controls.queueJump()
        break
      case 'air-return':
        if (this.skyway.usingScope) this.skyway.closeScope()
        else if (this.skyway.active) this.read('exitTower')
        break
      case 'scope-close':
        this.skyway.closeScope()
        break
      case 'scope-less':
        this.skyway.zoom(0.66)
        break
      case 'scope-more':
        this.skyway.zoom(-0.66)
        break
      case 'jump':
        if (!this.spread()) this.controls.queueJump()
        break
      case 'guide':
        this.guide()
        break
      case 'glance':
        this.rearTime = this.rearTime > 0 ? 0 : 2.04
        break
      case 'run': {
        const run = this.hud.layer.querySelector<HTMLElement>('#run')
        if (!run || this.mode !== 'play') break
        const on = (this.controls.touch.sprint = !this.controls.touch.sprint)
        run.classList.toggle('active', on)
        run.setAttribute('aria-pressed', String(on))
        break
      }
      case 'grab':
        this.grab()
        break
      case 'reset-bells':
        this.turnId++
        this.sequence = []
        this.ringDelay = 0
        this.updateRings()
        break
      case 'unstick': {
        if (this.skyway.active) {
          this.respond(act('downTower'))
          break
        }
        if (this.cave?.active) {
          this.respond(act('ascend'))
          break
        }
        if (this.sailing.active) {
          this.respond(act('disembark'))
          break
        }
        const s = this.data.run.stage
        const safe: Partial<Record<typeof s, Site>> = {
          fish: 'start',
          cook: 'fire',
          camp: 'fire',
          rush: 'shore',
          trust: 'meet',
          home: 'door',
          decide: 'door',
          wood: 'door',
          hunted: 'jetty',
          sail: 'jetty',
          note: 'ashore',
          fork: 'note',
        }
        const location = L[safe[s] || 'start']
        this.world.player.teleport(location, 0)
        this.world.rig.center(0, 0.122, true)
        if (s === 'hunted' || s === 'rush') this.world.pursuit.start(s, this.world.player.pos, 0)
        this.play(true)
        this.persist()
        break
      }
    }
  }

  private key(k: string) {
    if (this.portal || this.graphicsPaused) return
    if (this.mode === 'listening') {
      this.listening?.key(k)
      return
    }
    const code = Number(k.match(/^(?:Digit|Numpad)([1-9])$/)?.[1] || 0)
    const accept = ['KeyF', 'Enter', 'Space', 'NumpadEnter'].includes(k)
    if (k === 'KeyV') {
      if (this.mode === 'rail' && this.railway?.active && this.railway.show === 'pause') this.railway.cmd('mute')
      else this.command('sound')
      return
    }
    if (this.mode === 'angling') {
      this.angling?.key(k)
      return
    }
    if (this.railway?.active) {
      if (this.mode === 'play' || this.mode === 'rail') {
        if (k === 'KeyL' && this.railway.show !== 'talk') this.command('rail-album')
        else this.railway.key(k)
        return
      }
      if (this.mode === 'album' && k === 'KeyL') {
        this.back()
        return
      }
    }
    if (k === 'KeyN' && this.data.stroll && ['play', 'pause', 'clock'].includes(this.mode)) {
      this.command('clock')
      return
    }
    if (this.mode === 'film') {
      if (this.replay && (k === 'KeyP' || k === 'Space')) this.pauseProjection()
      else if (this.replay && k === 'KeyH') this.panel.querySelector('.replay-stage')?.classList.toggle('clean')
      else if ((accept || k === 'Escape') && (this.replay || this.films.t > 0.26)) this.settle()
      return
    }
    if (k === 'Escape') {
      if (this.mode === 'play' && this.skyway.usingScope) this.skyway.closeScope()
      else if (this.mode === 'play') this.pause()
      else this.back()
      return
    }
    if (this.mode === 'camera') {
      if (k === 'KeyL') this.command('lens-album')
      else if (k === 'KeyC') this.play(true)
      else this.lens.key(k)
      return
    }
    if (k === 'KeyC' && ['play', 'album', 'pause'].includes(this.mode)) {
      this.shoot()
      return
    }
    if (this.mode === 'title') {
      if (k === 'KeyO') this.command('listen')
      else if (accept) this.command(this.saved ? 'continue' : 'new')
      return
    }
    if (this.mode === 'ask') {
      if (accept) this.command(this.confirm.cmd)
      return
    }
    if (this.mode === 'end') {
      if (k === 'KeyR' && this.data.history.length) this.command('rewind')
      return
    }
    if (this.mode === 'talk') {
      if (code && this.talk && this.talk.index === this.talk.scene.lines.length - 1) this.next(code - 1)
      else if (k === 'ArrowUp' || k === 'KeyW') this.selectTalk((this.talk?.selected ?? 0) - 1)
      else if (k === 'ArrowDown' || k === 'KeyS') this.selectTalk((this.talk?.selected ?? 0) + 1)
      else if (accept) this.next()
      return
    }
    if (this.mode === 'fishing') {
      if (accept) this.grab()
      return
    }
    if (this.mode === 'dials') {
      if (code >= 1 && code <= 3) this.command('dial-' + (code - 1))
      return
    }
    if (this.mode === 'bells') {
      if (code >= 1 && code <= 4) this.chime(code)
      return
    }
    if (this.mode === 'album') {
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        this.command(k === 'ArrowLeft' ? 'art-prev' : 'art-next')
        return
      }
      if (this.gallery.section === 'book' && code > 0 && code <= art.length) {
        this.command('leaf-' + (code - 1))
        return
      }
      if (accept) {
        this.command('art-expand')
        return
      }
    }
    if (this.mode === 'play' || sheets.includes(this.mode) || this.mode === 'pause') {
      if (!this.begun || this.data.result) return
      if (k === 'KeyL') {
        this.command('album')
        return
      }
      if (k === 'KeyM' || k === 'KeyB' || k === 'KeyJ' || k === 'Tab') {
        this.command(k === 'KeyM' ? 'map' : k === 'KeyB' ? 'bag' : 'notes')
        return
      }
    }
    if (this.mode !== 'play') return
    if (k === 'Space' && this.spread()) return
    if (k === 'KeyF' || k === 'Enter') this.interact()
    if (k === 'KeyQ') this.ringBell()
    if (k === 'KeyE' && !this.cave?.active && !this.sailing.active && !this.skyway.active) this.rearTime = 0.62
    if (k === 'KeyH') {
      this.hud.hidden = !this.hud.hidden
      this.world.trail.clear()
    }
    if (k === 'KeyR') {
      if (this.skyway.active) this.command('air-return')
      else if (this.cave?.active) this.command('surface')
      else if (this.sailing.active) this.command('port')
      else if (this.world.player.swimming) this.recoverSwimmer()
      else {
        this.world.trail.clear()
        this.world.rig.center(this.world.player.facing, 0.113)
      }
    }
    if (k === 'KeyT') this.guide()
    if (k === 'KeyP') this.pause()
  }

  private spread() {
    if (this.world.player.swimming || this.world.player.wet) return false
    if (!this.skyway.burst(this.data, this.hud, this.options)) return false
    // 地面的触屏跑步是开关，不能把它带到没有跑步键的空中变成持续俯冲。
    this.controls.touch.sprint = false
    this.controls.consumeJump()
    this.persist()
    return true
  }
  private guide() {
    if (this.skyway.active) {
      this.skyway.guideNext()
      return
    }
    if (this.cave?.active) {
      this.cave.guide()
      return
    }
    if (this.sailing.active) {
      this.sailing.guide()
      return
    }
    const { player, rig, trail } = this.world
    if (player.swimming) {
      rig.point(player, [player.safe.x, player.safe.z])
      this.hud.subtitle('面向下水的岸边。沿这个方向游，或直接回岸。')
      return
    }
    const site = this.hud.way
    if (this.data.run.stage === 'fork' && !this.hud.chart.marker) {
      // 只凭两三步的距离差不能替玩家选路。地图明确选边后才允许画足迹。
      trail.clear()
      this.hud.subtitle('两条岔路都在前面。自己走过去，或在地图上选一边。', 3.3)
      return
    }
    if (!site) {
      if (this.data.stroll) this.hud.subtitle('先在地图上标记一处想去的地方。')
      return
    }
    if (trail.leading && trail.site === site.site) {
      trail.clear()
      this.hud.subtitle('已关闭引路。', 1.5)
      return
    }
    const from: XZ = [player.pos.x, player.pos.z]
    const first = trail.mark(from, site.site, site.main)
    const close = this.hud.close?.site === site.site
    rig.point(player, first && !close && gap(from, first) > 1.16 ? first : L[site.site])
    const fork = this.data.run.stage === 'fork' && site.main
    trail.align(!!first && !close && !fork)
    if (fork) this.hud.subtitle('已点亮「' + site.label + '」。走进岔路就会做出选择。', 2.8)
    else if (!first && !close) this.hud.subtitle('沿路标寻找「' + site.label + '」')
    else if (!close)
      this.hud.subtitle(
        this.coarse ? '向前推动摇杆，左右转向可离开路线。' : '按住 W 沿足迹前进，转动视角可随时离开。',
        2.1
      )
  }
  private story(dt: number) {
    if (this.railway?.active) {
      this.data.memory.seconds += dt
      this.controls.update(dt)
      this.railway.step(dt)
      if (this.clock - this.lastSave > 2) this.persist()
      return
    }
    const w = this.world,
      { player, pursuit, rig } = w
    const s = this.data,
      stage = s.run.stage
    s.run.seconds += dt
    s.memory.seconds += dt
    flowTime(s, dt)
    this.actionTime -= dt
    this.petTime += dt
    if (this.actionTime < 0 || (w.action === 'pet' && player.speed > 0.28)) w.action = undefined
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.controls.update(dt)
    if (this.cave?.active) {
      this.cave.step(this.controls.motion(this.cave.rig.heading), dt)
      this.hud.layer.classList.toggle('no-hud', this.hud.hidden)
      if (this.clock - this.lastSave > 3) this.persist()
      return
    }
    if (this.sailing.active) {
      this.sailing.step(this.controls.motion(0), dt)
      this.hud.layer.classList.toggle('no-hud', this.hud.hidden)
      if (this.clock - this.lastSave > 3) this.persist()
      return
    }
    if (this.skyway.active) {
      const landed = this.skyway.step(this.controls.motion(0), dt)
      if (landed) {
        this.sync()
        this.persist()
      } else if (this.clock - this.lastSave > 2) this.persist()
      this.hud.layer.classList.toggle('no-hud', this.hud.hidden)
      return
    }
    this.rearTime = Math.max(0, this.rearTime - dt)
    rig.glance = this.rearTime > 0 || this.controls.keys.has('KeyE')
    rig.inputStep(dt)
    const motion = this.controls.motion(rig.heading)
    if (w.trail.leading) {
      w.trail.steer([player.pos.x, player.pos.z], motion, rig, dt, this.hud.close?.site === w.trail.site)
    }
    player.update(dt, motion)
    w.hart.step(dt)
    this.hud.update(dt, s, this.options, this.cooldown)
    if (this.hud.close?.walk && player.grounded) {
      this.interact()
      return
    }
    if (pursuit.active) {
      pursuit.update(player.pos, dt, w.time, w.night)
      if (stage === 'rush' && pursuit.nearest < 0.83 && pursuit.elapsed > 1.8) {
        this.respond(end('tide'))
        return
      }
      if (stage === 'hunted' && (pursuit.nearest < 1.56 || pursuit.elapsed > 5.3)) {
        this.read('backpack')
        return
      }
    }
    if (player.speed > 0.9) {
      this.walked += dt
      this.idleSeconds = 0
      this.afterSteps = false
    } else this.idleSeconds += dt
    const rest =
      player.speed < 0.085 &&
      player.grounded &&
      !player.wet &&
      !w.action &&
      !pursuit.active &&
      !rig.glance &&
      !w.visitor.present
    if (!rest) {
      this.nextGesture = w.climate === 'rain' ? 3.74 : 7.6
      this.idleGesture = undefined
    } else if (this.idleGesture) {
      this.idleGesture.age += dt
      if (this.idleGesture.age >= 3.98) this.idleGesture = undefined
    } else if ((this.nextGesture -= dt) < 0) {
      const inRain = w.weather.rain > 0.7 && w.weather.cover < 0.22
      if (inRain || w.night < 0.72) this.idleGesture = { id: inRain ? 'portraitRain' : 'portraitBreeze', age: 0 }
      this.nextGesture = 19.5 + Math.random() * 9
    }
    if (
      !player.wet &&
      player.grounded &&
      this.walked > 2.2 &&
      !this.afterSteps &&
      this.idleSeconds > 0.57 &&
      w.night > 0.7 &&
      this.clock > this.hintLimit
    ) {
      this.walked = 0
      this.afterSteps = true
      this.hintLimit = this.clock + 24
      this.audio.play('extraSteps')
      this.world.prints.haunt(player.pos, player.facing, this.world.time)
      const surprise = this.options.scare && !pursuit.active
      if (surprise) w.visitor.arrive(player.pos, rig.heading, w.collision)
      if (this.options.captions)
        this.hud.subtitle(
          '你停下了。身后的脚步多走了两步。' + (surprise ? '　' + (this.coarse ? '点眼睛回头' : '按住 E 回头') : ''),
          3.7
        )
    }
    if (w.visitor.update(player.pos, w.camera, w.time, dt)) {
      this.audio.play('cold', 0.28, 0.6)
      const seen = s.memory.once.includes('observed')
      addOnce(s.memory.once, 'observed')
      if (this.options.captions)
        this.hud.subtitle(seen ? '那双脚又停在了你身后。' : '潮声里，有人问了一句……「船还来吗？」', 3.3)
    }
    if (this.clock - this.lastSave > 4) this.persist()
  }
  /** 图形设备断开时冻结海潮与追逐，恢复后从同一帧继续，不补算丢失的时间。 */
  suspendDisplay(lost: boolean) {
    if (this.disposed || lost === this.graphicsPaused) return
    this.graphicsPaused = lost
    let saved = true
    if (lost) {
      this.listening?.sleep()
      if (this.mode === 'angling') this.angling?.suspend()
      saved = this.persist() !== false
      this.controls.release()
    }
    this.last = 0
    this.audio.silence(lost || document.hidden || !!this.replay?.paused)
    return saved
  }
  private tick = (stamp: number) => {
    if (this.disposed) return
    if (!this.graphicsPaused) {
      const gl = this.world.renderer.getContext()
      if (!gl.isContextLost()) {
        try {
          this.frame(stamp)
        } catch (error) {
          if (!gl.isContextLost()) throw error
        }
      }
    }
    requestAnimationFrame(this.tick)
  }
  private frame(stamp: number) {
    const dt = this.last ? Math.min(0.0833, (stamp - this.last) * 0.001) : 1 / 60
    this.last = stamp
    this.clock += dt
    const w = this.world
    if (this.toast.textContent && this.clock > this.lastAlert) this.toast.textContent = ''
    if (this.mode === 'listening' && this.listening?.active) {
      if (!document.hidden) this.listening.update(dt)
      return
    }
    if (this.portal) {
      const flow = this.portal
      flow.t += dt
      if (!flow.applied && flow.t >= flow.mid) {
        flow.applied = true
        flow.job()
        this.veil.classList.replace('cover', 'lifting')
      }
      if (flow.t >= flow.total) {
        this.portal = undefined
        this.veil.className = ''
        this.veil.removeAttribute('aria-busy')
      }
    } else if (this.mode === 'camera') {
      this.lens.step(dt)
    } else if (this.mode === 'play') {
      this.story(dt)
    } else if (this.mode === 'angling') {
      this.angling?.step(dt)
    } else if (this.mode === 'fishing') {
      const t = (this.clock - this.fishingStart) * Math.max(1.05, 2.77 - 0.35 * this.misses)
      this.fishValue = 0.5 + 0.485 * Math.sin(t - 1.42)
      get('shoal').style.left = this.fishValue * 100 + '%'
    } else if (this.mode === 'dials' && this.dialDelay > 0) {
      this.dialDelay = Math.max(0, this.dialDelay - dt)
      if (!this.dialDelay) this.respond(act('power'))
    } else if (this.mode === 'bells' && this.ringDelay > 0) {
      this.ringDelay = Math.max(0, this.ringDelay - dt)
      if (!this.ringDelay && this.sequence.join('') === '322') this.respond(show('codeWin'))
    }
    if (this.begun && !this.lens.active && !this.replay?.paused) {
      const nightMoment = this.talk && (this.talk.id === 'wake' || this.talk.id === 'haunt')
      w.phase = damp(
        w.phase,
        this.replay && !this.replay.returning
          ? this.replay.sample.phase
          : this.data.stroll
            ? lightAt(this.data)
            : this.sailing.active
              ? this.sailing.phase
              : nightMoment
                ? 1
                : lightAt(this.data),
        this.mode === 'clock' ? 5.4 : 1.26,
        dt
      )
    }
    w.climate =
      this.replay && !this.replay.returning
        ? this.replay.sample.climate
        : this.begun && !this.data.result && this.data.stroll
          ? this.data.stroll.climate
          : 'clear'
    // 回看淡入时保持首帧，确保最短的一段演出也能完整看到。
    const holdFilm = this.replay && (this.replay.paused || this.portal)
    const frameDt = holdFilm || (this.lens.active && this.lens.frozen) ? 0 : dt
    if (w.pursuit.active && this.mode !== 'play') w.pursuit.update(w.player.pos, frameDt, w.time, w.night, true)
    if (!document.hidden) {
      w.update(frameDt)
      if (this.mode === 'angling') this.angling?.expose()
      if (this.lens.active) this.lens.expose()
      if (this.railway?.active) {
        const r = this.railway
        const volume = this.mode === 'play' ? 1 : r.show === 'talk' ? 0.64 : 0.36
        this.audio.update(
          w,
          volume,
          r.moving ? 'riding' : 'station',
          r.room.yaw,
          kinematics(r.r.seconds).speed,
          r.soundInfo
        )
      } else
        this.audio.update(
          w,
          this.mode === 'play'
            ? 1
            : this.mode === 'angling'
              ? 0.86
              : this.mode === 'talk'
                ? 0.66
                : this.mode === 'film'
                  ? 0.78
                  : 0.43,
          this.cave?.active
            ? 'post'
            : this.sailing.active
              ? 'sea'
              : this.skyway.flying
                ? 'air'
                : this.begun && (this.data.result === 'dawn' || this.data.result === '12211221')
                  ? 'train'
                  : 'land',
          this.sailing.active ? this.sailing.heading : (this.skyway.stats?.yaw ?? w.rig.heading),
          this.sailing.helm?.speed ?? this.skyway.stats?.speed
        )
      if (this.replay && this.mode === 'film' && !this.replay.returning) {
        const id = this.replay.id
        const length = id === 'dawn' || id === '12211221' ? 15.8 : seconds[id]
        const bar = this.panel.querySelector<HTMLElement>('.replay-track i')
        if (bar) bar.style.transform = 'scaleX(' + Math.min(1, this.films.t / length) + ')'
      }
      if (this.films.ready && this.mode === 'film') this.settle()
    }
  }
}
