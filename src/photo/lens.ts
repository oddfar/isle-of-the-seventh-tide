import * as T from 'three'
import { angle, clamp } from '../engine/math'
import { icon, key, control, type Glyph } from '../ui/glyph'
import type { Options } from '../story/storage'
import type { Save } from '../story/model'
import { cameraOf, currentPlace, measure, photoCaption, specimens, type Framed, type Viewport } from './subjects'
import { AlbumStore, type Snap } from './store'

const gestures = [
  ['camera', '相机'],
  ['portraitV', '比耶'],
  ['portraitHeart', '比心'],
  ['portraitBreeze', '听风'],
  ['portraitRain', '接雨'],
  ['idle', '自然'],
] as const
type LensMode = 'together' | 'look'
type Seat = { yaw: number; pitch: number; tilt: number; fov: number; range: number; lift: number; mode: LensMode }
const initial: Seat = { yaw: 0, pitch: 0.1, tilt: 0, fov: 49, range: 4.29, lift: 0, mode: 'together' }
const tool = (id: string, name: string, glyph: Glyph, hot = '') =>
  `<button data-cmd="lens-${id}" aria-label="${name}" title="${name}${hot ? ' · ' + hot : ''}">${icon(glyph)}<span>${name}</span>${hot ? key(hot) : ''}</button>`
const query = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export function viewfinder() {
  return `<section class="screen viewfinder" id="viewfinder">
    <div class="frame-lines" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div id="gridlines" hidden></div>
    <div class="photo-locus">${icon('camera')}<span id="photo-locus"></span><b id="lens-fov"></b></div>
    <div class="lens-menu">
      ${tool('still', '定格', 'pause', 'G')}
      ${tool('grid', '网格', 'grid', 'Tab')}
      ${tool('album', '相册', 'album', 'L')}
      ${tool('close', '返回', 'close', 'Esc')}
    </div>
    <div class="focus-point" id="focus-point"><i></i><i></i><i></i><i></i><span id="target-tag"></span></div>
    <div class="lens-ring"><div class="modes">
      ${control('lens-together', '同行', '', 'pose-btn')}${control('lens-look', '风景', '', 'pose-btn')}
    </div>
    <button class="shutter" data-cmd="lens-shoot" title="拍照 · F" aria-label="拍照"><i></i>${key('F')}</button>
    <div class="focal-length">
      <button data-cmd="lens-minus" aria-label="缩小">−</button>
      <input id="lens-zoom" type="range" min="0" max="60" value="29" aria-label="焦距">
      <button data-cmd="lens-plus" aria-label="放大">＋</button>
    </div></div>
    <div class="tripod">
      <div id="gesture-list" hidden>${gestures.map(([_, name], i) => control('lens-pick-' + i, name, key(String(i + 3)), 'gesture')).join('')}</div>
      ${tool('pose', '姿势', 'pose', 'Z')}${tool('reset', '复位', 'resume', 'R')}${tool('swap', '转身', 'flip', 'X')}</div>
    <div class="camera-help">拖动画面或方向键取景　·　滚轮变焦　·　W S 升降　·　Q E 倾斜</div>
    <button class="last-photo" data-cmd="lens-album" id="last-photo" hidden><img alt="刚拍的照片"><span></span></button>
    <div id="shutter-flash"></div>
  </section>`
}

/** 取景期间保留现场日夜、水位和动物，不改写角色位置或原来的跟随镜头。 */
export class Lens {
  active = false
  frozen = false
  elapsed = 0
  private start: Seat = { ...initial }
  private current: Seat = { ...initial }
  private viewport?: Viewport
  private save?: Save
  private quality?: Options
  private down?: { id: number; x: number; y: number }
  private keys = new Set<string>()
  private showGrid = false
  private ready = false
  private cooldown = 0
  private writing = false
  private flipped = false
  private gesture = 0
  private changedAt = 0
  private choosing = false
  private review?: string
  private life = 0
  private lastTick = -1
  private shotTimer = 0
  private token = 0
  private focus = new T.Vector3()
  private point = new T.Vector3()
  private fwd = new T.Vector3()
  private right = new T.Vector3()
  private view = document.getElementById('game')!
  constructor(
    private store: AlbumStore,
    private saved: (snap: Snap, owner: Save) => string,
    private notify: (message: string) => void,
    private sound: () => void
  ) {
    this.view.addEventListener('pointerdown', (e) => {
      if (!this.active || (e.target as Element).closest('button,input')) return
      e.preventDefault()
      this.down = { id: e.pointerId, x: e.clientX, y: e.clientY }
      this.view.setPointerCapture(e.pointerId)
    })
    this.view.addEventListener('pointermove', (e) => {
      if (!this.active || !this.down || this.down.id !== e.pointerId) return
      const { x, y } = this.down
      const speed = ((e.pointerType === 'mouse' ? 0.0042 : 0.0062) * this.current.fov) / 50
      this.shift((e.clientX - x) * speed, (e.clientY - y) * speed)
      this.down.x = e.clientX
      this.down.y = e.clientY
    })
    const release = (e: PointerEvent) => {
      if (this.down?.id === e.pointerId) this.down = undefined
    }
    this.view.addEventListener('pointerup', release)
    this.view.addEventListener('pointercancel', release)
    this.view.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return
        e.preventDefault()
        this.current.fov = clamp(this.current.fov + clamp(e.deltaY * 0.09, -4, 4), 16, 76)
        this.refresh()
      },
      { passive: false }
    )
    this.view.addEventListener('input', (e) => {
      if (!this.active || (e.target as HTMLElement).id !== 'lens-zoom') return
      this.current.fov = 76 - Number((e.target as HTMLInputElement).value)
      this.refresh()
    })
    window.addEventListener('keydown', (e) => {
      if (this.active && !e.altKey && !e.ctrlKey && !e.metaKey) this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.keys.clear())
  }
  open(v: Viewport, s: Save, o: Options) {
    this.active = true
    this.viewport = v
    this.save = s
    this.quality = o
    this.elapsed = 0
    this.token++
    this.ready = false
    this.gesture = 0
    this.changedAt = 0
    this.choosing = false
    this.shotTimer = 0
    this.lastTick = -1
    this.cooldown = 0
    this.flipped = false
    const cam = cameraOf(v),
      dir = cam.getWorldDirection(this.fwd)
    const land = v.cave?.active ? v.cave : v.w
    this.start = {
      mode: 'together',
      yaw: Math.atan2(dir.x, -dir.z),
      pitch: Math.asin(-dir.y),
      tilt: 0,
      fov: cam.fov,
      range: v.flight ? (v.flight.deck ? 3.5 : 6.72) : v.sea.active ? 7.68 : land.rig.range,
      lift: 0,
    }
    this.current = { ...this.start }
    this.frozen = v.w.player.swimming || !!v.w.pursuit.active || v.sea.active || !!v.flight || v.w.visitor.present
    this.refresh()
    query('photo-locus').textContent = currentPlace(v)
  }
  close() {
    this.token++
    this.active = false
    this.down = undefined
    this.keys.clear()
    this.ready = false
    if (this.review) URL.revokeObjectURL(this.review)
    this.review = undefined
    this.viewport = undefined
    this.save = undefined
  }
  get action() {
    return gestures[this.gesture][0]
  }
  get time() {
    if (this.gesture !== 0) return this.elapsed - this.changedAt
    if (this.shotTimer > 0) return 0.72 + 0.54 - this.shotTimer
    return Math.min(0.72, this.elapsed * 1.41)
  }
  get hidden() {
    return this.current.mode === 'look'
  }
  get matching() {
    return this.current.mode === 'together'
  }
  get heroFacing() {
    return this.flipped ? angle(this.current.yaw + Math.PI) : undefined
  }
  private shift(dx: number, dy: number) {
    const c = this.current,
      k = this.quality?.sensitivity || 1
    c.yaw = angle(c.yaw + dx * k)
    c.pitch = clamp(c.pitch + dy * k * (this.quality?.inverted ? -1 : 1), -1.42, 1.42)
  }
  private refresh() {
    if (!this.active) return
    const c = this.current
    query('photo-locus').parentElement!.classList.toggle('still', this.frozen)
    query('lens-fov').textContent = Math.round(24 / (2 * Math.tan((c.fov * Math.PI) / 360))) + ' 毫米'
    query<HTMLInputElement>('lens-zoom').value = String(76 - c.fov)
    query('gridlines').hidden = !this.showGrid
    document
      .querySelectorAll<HTMLElement>('.modes button')
      .forEach((el) => el.classList.toggle('active', el.dataset.cmd === 'lens-' + c.mode))
    const button = document.querySelector<HTMLElement>('[data-cmd="lens-still"]')!
    button.classList.toggle('active', this.frozen)
    button.querySelector('span')!.textContent = this.frozen ? '流动' : '定格'
    button.querySelector('svg')!.outerHTML = icon(this.frozen ? 'play' : 'pause')
    button.setAttribute('aria-label', this.frozen ? '让时间流动' : '定格此刻')
    document.querySelector<HTMLElement>('[data-cmd="lens-grid"]')!.classList.toggle('active', this.showGrid)
    const swap = document.querySelector<HTMLElement>('[data-cmd="lens-swap"]')!
    swap.hidden =
      !!this.viewport?.w.player.swimming ||
      !!this.viewport?.sea.active ||
      this.hidden ||
      (!!this.viewport?.flight && !this.viewport.flight.deck)
    swap.classList.toggle('active', this.flipped)
    const pose = document.querySelector<HTMLElement>('[data-cmd="lens-pose"]')!
    pose.hidden = swap.hidden
    if (pose.hidden) this.choosing = false
    pose.setAttribute('aria-expanded', String(this.choosing))
    pose.classList.toggle('active', this.choosing || this.gesture !== 0)
    pose.querySelector('span')!.textContent = this.gesture === 0 ? '姿势' : gestures[this.gesture][1]
    const list = query('gesture-list')
    list.hidden = !this.choosing
    list.querySelectorAll('button').forEach((el, i) => el.setAttribute('aria-pressed', String(i === this.gesture)))
  }
  command(id: string) {
    if (!this.active) return
    const c = this.current
    if (id.startsWith('pick-') || id === 'pose') {
      if (
        this.hidden ||
        this.viewport?.w.player.swimming ||
        this.viewport?.sea.active ||
        (this.viewport?.flight && !this.viewport.flight.deck)
      )
        return
      if (id === 'pose') this.choosing = !this.choosing
      else {
        const chosen = Number(id.slice(5))
        if (!gestures[chosen]) return
        this.gesture = chosen
        this.changedAt = this.elapsed
        this.flipped = chosen !== 0
        this.choosing = false
      }
      this.refresh()
      return
    }
    this.choosing = false
    switch (id) {
      case 'reset':
        this.current = { ...this.start }
        this.flipped = false
        this.gesture = 0
        break
      case 'grid':
        this.showGrid = !this.showGrid
        break
      case 'still':
        this.frozen = !this.frozen
        break
      case 'look':
      case 'together':
        c.mode = id
        break
      case 'swap':
        if (
          !this.viewport?.w.player.swimming &&
          !this.viewport?.sea.active &&
          (!this.viewport?.flight || this.viewport.flight.deck) &&
          !this.hidden
        )
          this.flipped = !this.flipped
        break
      case 'minus':
      case 'plus':
        c.fov = clamp(c.fov + (id === 'minus' ? 5 : -5), 16, 76)
        break
      case 'shoot':
        query('gesture-list').hidden = true
        if (this.ready || this.writing || this.cooldown > 0) return
        this.ready = true
        this.shotTimer = 0.54
        this.cooldown = 0.42
        return
    }
    this.refresh()
  }
  key(code: string) {
    if (['KeyF', 'Space', 'Enter', 'NumpadEnter'].includes(code)) this.command('shoot')
    if (code === 'KeyG') this.command('still')
    if (code === 'Tab') this.command('grid')
    if (code === 'KeyX') this.command('swap')
    if (code === 'KeyZ') this.command('pose')
    if (/^Digit[3-8]$/.test(code)) this.command('pick-' + (Number(code.slice(-1)) - 3))
    if (code === 'KeyR') this.command('reset')
    if (code === 'Digit1') this.command('together')
    if (code === 'Digit2') this.command('look')
    if (code === 'KeyH') query('viewfinder').classList.toggle('invisible-lens')
  }
  step(dt: number) {
    this.elapsed += dt
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.shotTimer = Math.max(0, this.shotTimer - dt)
    const h = (k: string) => Number(this.keys.has(k)),
      c = this.current
    const factor = (dt * (h('ShiftLeft') ? 2.54 : 1.28) * c.fov) / 49
    const dx = h('ArrowRight') - h('ArrowLeft') + h('KeyD') - h('KeyA')
    const dy = h('ArrowDown') - h('ArrowUp')
    if (dx || dy) this.shift(factor * dx, factor * dy)
    const elevation = h('KeyW') - h('KeyS')
    c.lift = clamp(c.lift + dt * 1.27 * elevation, -0.95, 1.37)
    c.tilt = clamp(c.tilt + (h('KeyE') - h('KeyQ')) * dt * 0.61, -0.58, 0.58)
    if (this.life > 0) {
      this.life -= dt
      if (this.life <= 0) query('last-photo').hidden = true
    }
  }
  /** 相机放在视线和障碍物之间。船上风景模式从船首眺望，避开桅杆。 */
  frame = (cam: T.PerspectiveCamera) => {
    const v = this.viewport
    if (!v) return
    const c = this.current,
      under = v.cave?.active ? v.cave : undefined
    const hull = v.sea.helm
    const p = (under || v.w).player.pos,
      solids = under?.solids || v.w.collision
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw)
    const f = this.fwd.set(sin * Math.cos(c.pitch), -Math.sin(c.pitch), -cos * Math.cos(c.pitch))
    this.right.set(cos, 0, sin)
    const center = this.focus.copy(p)
    center.y += hull ? 1.12 : 1.39
    const eye = this.point.copy(center)
    if (this.hidden) {
      if (hull) {
        const a = hull.state.yaw
        eye.x += Math.sin(a) * 2.12
        eye.z -= Math.cos(a) * 2.12
        eye.y += 0.32 + c.lift
      } else {
        eye.y += 0.18 + c.lift
        eye.addScaledVector(f, 0.13)
      }
    } else {
      eye.addScaledVector(f, -c.range)
      eye.addScaledVector(this.right, hull ? -0.37 : 0.16)
      eye.y += c.lift
    }
    if (hull) eye.y = Math.max(0.31, eye.y)
    else eye.lerpVectors(center, eye, solids.cameraLimit(center, eye))
    cam.position.copy(eye)
    cam.rotation.set(-c.pitch, -c.yaw, c.tilt, 'YXZ')
    cam.fov = c.fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const rig = (under || v.w).rig
    rig.fadeBody = this.hidden || (!hull && eye.distanceTo(center) < 0.69)
  }
  private subject(choices: Framed[]) {
    const focus = query('focus-point'),
      spot = choices[0]
    focus.classList.toggle('found', !!spot)
    const point = spot?.pixel
    focus.style.left = (point ? (1 + point.x) * 50 : 50) + '%'
    focus.style.top = (point ? (1 - point.y) * 50 : 50) + '%'
    const text = spot ? specimens[spot.id][0] : ''
    if (query('target-tag').textContent !== text) query('target-tag').textContent = text
  }
  expose() {
    const v = this.viewport,
      s = this.save
    if (!v || !s || !this.active) return
    if (!this.ready && this.elapsed - this.lastTick < 0.106) return
    this.lastTick = this.elapsed
    const framed = measure(v)
    this.subject(framed)
    if (!this.ready) return
    this.ready = false
    this.writing = true
    const token = this.token
    const frame = photoCaption(v, s, framed)
    const job = this.store.capture(v.w.renderer.domElement, frame)
    this.sound()
    const white = query('shutter-flash')
    white.className = ''
    void white.offsetWidth
    white.className = 'snap'
    void job
      .then((photo) => {
        const response = this.saved(photo, s)
        if (!this.active || token !== this.token) return
        const el = query('last-photo')
        if (this.review) URL.revokeObjectURL(this.review)
        this.review = URL.createObjectURL(photo.thumb)
        el.querySelector('img')!.src = this.review
        el.querySelector('span')!.textContent = photo.temporary
          ? '仅暂存在当前页面，请下载保存。'
          : photo.compact
            ? response + '（备用相册）'
            : response
        el.hidden = false
        this.life = photo.temporary ? 10 : 4.1
      })
      .catch(() => this.notify('快门没有记录到画面，请再试一次。'))
      .finally(() => (this.writing = false))
  }
}
