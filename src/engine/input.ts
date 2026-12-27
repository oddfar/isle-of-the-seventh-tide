import type { Motion } from './player'

export type Hooks = {
  key: (code: string) => void
  rotate: (x: number, y: number) => void
  zoom: (amount: number) => void
  pause: () => void
  updateLock: (locked: boolean) => void
  playing: () => boolean
  blur: () => void
  resetTouch?: () => void
}

/** 锁定指针失败时仍可拖动。只有游戏自己申请的退出会跳过暂停。 */
export class Controls {
  keys = new Set<string>()
  private jump = false
  private expectedRelease = false
  private dragging = false
  private previousX = 0
  private previousY = 0
  private wasLocked = false
  touch = { right: 0, forward: 0, sprint: false }
  constructor(
    public canvas: HTMLCanvasElement,
    private hooks: Hooks
  ) {
    window.addEventListener('keydown', (e) => {
      if (
        (document.body.dataset.pane === 'listening' &&
          (e.code === 'Tab' ||
            (e.target instanceof HTMLButtonElement && ['Enter', 'NumpadEnter'].includes(e.code)))) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof HTMLInputElement && e.target.id !== 'lens-zoom' && e.code !== 'Escape')
      )
        return
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
      if (e.repeat) return
      if (hooks.playing()) {
        this.keys.add(e.code)
        if (e.code === 'Space') this.jump = true
      }
      hooks.key(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => {
      this.clear()
      hooks.blur()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clear()
        hooks.blur()
      }
    })
    document.addEventListener('pointerlockchange', () => {
      const active = this.locked
      if (active && !hooks.playing()) {
        this.release()
        return
      }
      if (!active && this.wasLocked && !this.expectedRelease && hooks.playing()) hooks.pause()
      this.expectedRelease = false
      this.wasLocked = active
      hooks.updateLock(active)
    })
    document.addEventListener('pointerlockerror', () => hooks.updateLock(false))
    document.addEventListener('mousemove', (e) => {
      if (!hooks.playing()) return
      if (this.locked) {
        if (Math.abs(e.movementX) < 800 && Math.abs(e.movementY) < 800) hooks.rotate(e.movementX, e.movementY)
      } else if (this.dragging) hooks.rotate(e.clientX - this.previousX, e.clientY - this.previousY)
      this.previousX = e.clientX
      this.previousY = e.clientY
    })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('mousedown', (e) => {
      if (!hooks.playing() || this.locked) return
      this.dragging = true
      this.previousX = e.clientX
      this.previousY = e.clientY
      if (e.button === 0) this.capture()
    })
    window.addEventListener('mouseup', () => (this.dragging = false))
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (hooks.playing()) {
          e.preventDefault()
          hooks.zoom(Math.sign(e.deltaY) * 0.33)
        }
      },
      { passive: false }
    )
  }
  get locked() {
    return document.pointerLockElement === this.canvas
  }
  capture() {
    if (
      !this.hooks.playing() ||
      this.locked ||
      !this.canvas.requestPointerLock ||
      matchMedia('(pointer:coarse)').matches
    )
      return
    this.expectedRelease = false
    try {
      const result = this.canvas.requestPointerLock()
      result?.catch(() => this.hooks.updateLock(false))
    } catch {
      this.hooks.updateLock(false)
    }
  }
  release() {
    this.clear()
    if (this.locked) {
      this.expectedRelease = true
      document.exitPointerLock()
    }
  }
  clear() {
    this.keys.clear()
    this.jump = false
    this.dragging = false
    this.touch = { forward: 0, right: 0, sprint: false }
    this.hooks.resetTouch?.()
  }
  queueJump() {
    this.jump = true
  }
  consumeJump() {
    this.jump = false
  }
  motion(heading: number): Motion {
    const has = (k: string) => Number(this.keys.has(k))
    const jump = this.jump
    this.jump = false
    return {
      heading,
      jump,
      right: has('KeyD') - has('KeyA') + this.touch.right,
      forward: has('KeyW') - has('KeyS') + this.touch.forward,
      fast: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touch.sprint,
    }
  }
  update(dt: number) {
    const has = (k: string) => Number(this.keys.has(k))
    this.hooks.rotate(
      (has('ArrowRight') - has('ArrowLeft')) * 925 * dt,
      (has('ArrowDown') - has('ArrowUp')) * 575 * dt
    )
  }
}
