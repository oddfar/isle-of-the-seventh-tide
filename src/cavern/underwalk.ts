import * as T from 'three'
import { Chamber } from './chamber'
import { angle, gap, type XZ } from '../engine/math'
import type { Motion } from '../engine/player'
import type { Options } from '../story/storage'
import type { Save } from '../story/model'
import { icon, key } from '../ui/glyph'
import { floorY, marks, place, postName, type Below } from './layout'
import { collected, isBox, isLetter, postAction, remaining } from './letters'
import { paintPost, underHUD } from './ledger'

const entries = Object.keys(marks) as Below[]
const pos = (p: T.Vector3): XZ => [p.x, p.z]

/** 地下探索只接管洞中角色。进度仍由主故事管理，地图和自动保存使用同一份位置。 */
export class UnderWalk extends Chamber {
  dest: Below = 'dynamo'
  near?: Below
  private save?: Save
  private option?: Options
  private seen = ''
  private pulse = 0
  private mapTimer = 0
  private point = new T.Vector3()
  constructor(
    renderer: T.WebGLRenderer,
    low: boolean,
    private message: (text: string) => void,
    private sound: (cue: string, pan?: number, gain?: number) => void
  ) {
    super(renderer, low)
    this.player.onEffect = (cue) => {
      if (cue === 'deep') {
        this.message(this.flooded ? '水太深。先去东边打开退潮闸。' : '水底有暗流，沿着挂灯的小路走。')
      } else this.sound(cue, 0, 0.94)
    }
  }
  refresh(s: Save, hud: HTMLElement, o: Options) {
    const was = this.active
    this.save = s
    this.option = o
    this.configure(o)
    this.sync(s, !was)
    this.closest()
    this.trail.clear()
    hud.innerHTML = underHUD(s, o)
    this.seen = ''
    this.mapTimer = 0
    this.present(0)
  }
  override reset() {
    super.reset()
    this.save = undefined
    this.near = undefined
  }
  write() {
    if (this.save?.run.below) this.save.run.below.anchor = this.rig.anchor(this.player)
  }
  private closest() {
    if (!this.save) return
    const here = pos(this.player.pos)
    const list = remaining(this.save.memory.once)
    list.sort((a, b) => gap(here, marks[a]) - gap(here, marks[b]))
    this.dest = list[0]
  }
  select(id: Below) {
    this.dest = id
    this.trail.clear()
    this.guide()
  }
  ring() {
    this.pulse = 2.2
    this.sound('bell', 0, 0.75)
    this.message('回声指向「' + postName[this.dest] + '」。')
  }
  guide() {
    const { rig, player, trail, dest } = this
    if (trail.leading) {
      trail.clear()
      return
    }
    const here = pos(player.pos)
    const first = trail.mark(here, marks[dest])
    if (!first) {
      this.message(
        this.flooded && dest === 'hold' ? '潮水正在退下。等石阶露出水面再走。' : '先沿着挂灯的小路走几步。'
      )
      return
    }
    const close = this.near === dest
    rig.point(player, close ? marks[dest] : first)
    if (!close) {
      trail.align(true)
      this.message(
        matchMedia('(pointer:coarse)').matches ? '向前推动摇杆，跟随脚下的光。' : '按住 W 沿路前进，转向可接手。'
      )
    }
  }
  step(input: Motion, dt: number) {
    const { rig, player, trail } = this
    rig.inputStep(dt)
    input.heading = rig.heading
    if (trail.leading) trail.steer(pos(player.pos), input, rig, dt, this.near === this.dest)
    player.update(dt, input)
    this.pulse = Math.max(0, this.pulse - dt)
    this.present(dt)
  }
  interact() {
    const id = this.near
    if (!id) {
      this.message('靠近信件、机关或柜台，再按 F。')
      return
    }
    if (!this.player.grounded) {
      this.message('先站稳脚跟。')
      return
    }
    this.player.stop()
    if (isBox(id)) this.player.face([marks[id][0], -20.88])
    else if (id === 'mailwoman') this.player.face([32, -25.62])
    else this.player.face(marks[id])
    this.write()
    return id
  }
  map(canvas: HTMLCanvasElement) {
    if (!this.save) return
    paintPost(canvas, this.level, pos(this.player.pos), this.rig.heading, this.dest)
  }
  private present(dt: number) {
    const s = this.save
    if (!s) return
    const map = document.getElementById('post-minimap') as HTMLCanvasElement | null
    if (!map) return
    const p = pos(this.player.pos)
    this.mapTimer -= dt
    if (this.mapTimer <= 0) {
      paintPost(map, this.level, p, this.rig.heading, this.dest, true)
      document.getElementById('grotto-loc')!.textContent = place(p)
      document.getElementById('water-state')!.textContent =
        this.level > 1.41 ? '涨潮' : this.level > -0.32 ? '潮水退去' : '退潮'
      this.mapTimer = 0.092
    }
    let best = Infinity,
      near: Below | undefined
    for (const id of entries) {
      if (id === 'hold' && this.flooded) continue
      const mark = marks[id]
      const d = gap(mark, p)
      const reach = id === 'up' ? 2.27 : id === 'mailwoman' ? 2.07 : isBox(id) ? 1.37 : 1.99
      if (d > reach || Math.abs(this.player.pos.y - floorY(mark[0], mark[1])) > 2.16) continue
      if (isBox(id) && p[1] < -20.48) continue
      if (id === 'mailwoman' && p[1] < -25.3) continue
      const bias = id === this.dest ? -0.025 : isLetter(id) && s.memory.once.includes(collected(id)) ? 0.33 : 0
      if (d + bias < best) {
        near = id
        best = d + bias
      }
    }
    this.near = near
    const el = document.getElementById('interact')!
    const label = near ? postAction(near, s.memory.once) : ''
    if (label !== this.seen) {
      this.seen = label
      el.innerHTML = key('F') + '<span>' + label + '</span>' + icon('arrow')
    }
    el.hidden = !label
    const bearing = this.dest
    const mark = marks[bearing]
    const remaining = gap(p, mark)
    const pin = document.getElementById('mail-pin')!
    const q = this.point
      .set(
        mark[0],
        floorY(mark[0], mark[1]) + (bearing === 'mailwoman' ? 2.25 : isLetter(bearing) ? 1.39 : 2.08),
        mark[1]
      )
      .project(this.camera)
    pin.hidden =
      remaining < 1.6 ||
      near === bearing ||
      q.z > 1 ||
      q.z < 0 ||
      Math.abs(q.x) > 0.898 ||
      Math.abs(q.y) > 0.68 ||
      (!this.option?.guide && this.pulse <= 0)
    if (!pin.hidden) {
      pin.style.transform =
        'translate3d(' + ((q.x + 1) * innerWidth) / 2 + 'px,' + ((1 - q.y) * innerHeight) / 2 + 'px,0)'
      pin.querySelector('small')!.textContent = postName[bearing] + '　' + Math.ceil(remaining) + ' 米'
      pin.classList.toggle('calling', this.pulse > 0)
    }
    const direction = document.getElementById('tunnel-way')!
    direction.hidden = near === bearing || !pin.hidden || (!this.option?.guide && this.pulse <= 0)
    if (!direction.hidden) {
      const theta = Math.atan2(mark[0] - p[0], p[1] - mark[1]) - this.rig.heading
      direction.querySelector('svg')!.style.transform = 'rotate(' + angle(theta - Math.PI / 2) + 'rad)'
      direction.querySelector('span')!.textContent = postName[bearing] + '　' + Math.ceil(remaining) + ' 米'
    }
  }
}
