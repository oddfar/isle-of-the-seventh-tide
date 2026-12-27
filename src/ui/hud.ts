import { isStation } from '../story/hart'
import { Vector3 } from 'three'
import { angle, clamp, type XZ } from '../engine/math'
import { chapters, has, type Save } from '../story/model'
import type { Options } from '../story/storage'
import { objective, extraGoals, mainGoals, type Target } from '../story/targets'
import { district, locations, type Site } from '../world/atlas'
import { type Island } from '../world/island'
import { surface } from '../world/terrain'
import { hourText, skies } from '../story/stroll'
import { Chart, labelFor } from './map'
import { icon, key, tide } from './glyph'
import { touchText } from './touch'
import { tools } from './views'

const prompt = (text: string) => key('F') + '<span>' + text + '</span>' + icon('arrow')
export function coord(site: Site, h = 0) {
  const [x, z] = locations[site]
  const y = site === 'boat' || site === 'drift' ? 0 : surface(x, z)
  return new Vector3(x, y + h, z)
}

export class Hud {
  readonly chart = new Chart()
  targets: Target[] = []
  close: Target | undefined
  way: Target | undefined
  lastPlace = ''
  hidden = false
  pet = false
  private marker: HTMLDivElement[] = []
  private prompts = ''
  private clock = 0
  private toastTime = 0
  private tipTime = 0
  private zoneTime = 0
  private map!: HTMLCanvasElement
  private place!: HTMLElement
  private goal!: HTMLElement
  private interact!: HTMLElement
  private ring!: HTMLElement
  private hint!: HTMLElement
  private toast!: HTMLElement
  private banner!: HTMLElement
  private controls!: HTMLElement
  private glance!: HTMLElement
  private direction!: HTMLElement
  private frame!: HTMLElement
  private danger!: HTMLElement
  private coords: Vector3[] = []
  constructor(
    readonly layer: HTMLElement,
    readonly island: Island
  ) {}
  sync(s: Save, o: Options) {
    const active = mainGoals(s)
    this.targets = active.concat(extraGoals(s).filter((a) => !active.some((t) => t.site === a.site)))
    if (!this.targets.some((t) => t.site === this.chart.marker)) this.chart.marker = undefined
    const name = chapters[s.run.stage][0]
    const bell = has(s, 'chime')
    this.layer.innerHTML = `
      <div class="threat"></div>
      <div class="hud-corner">
        <button data-cmd="map" class="mini-casing" title="海岛地图 · M" aria-label="海岛地图">
          <canvas width="332" height="332"></canvas><i>北</i><b>${key('M')}</b>
        </button>
        <div class="destination">
          <div class="region"><b id="region">风铃坡</b><span>${icon(this.island.phase > 0.68 ? 'moon' : 'sun')} 第${tide(s.memory.tides)}次潮汐</span></div>
          <button data-cmd="${s.stroll ? 'clock' : 'guide'}" title="${s.stroll ? '潮汐钟 · N' : '点亮引路足迹 · T'}" class="quest"><span>${icon(s.stroll ? 'sun' : 'diamond')}${name}</span><b id="quest">${objective(s)}</b></button>
        </div>
      </div>
      ${tools(o.muted)}
      <div class="pins">${this.targets.map(() => '<div class="point" hidden>' + icon('diamond') + '<small></small></div>').join('')}</div>
      <div class="compass-hint" hidden>${icon('arrow')}<span></span></div>
      <div class="district" hidden></div>
      <div class="popup" hidden></div>
      <div class="caption" hidden></div>
      <button id="interact" data-cmd="interact" hidden></button>
      <div class="quick-guide">${key('WASD')} 移动　${key('Shift')} 跑　${key('空格')} 跳跃　${key('T')} 引路</div>
      <button title="回头看" class="glance" data-cmd="glance">${icon('eye')}${key('E')}</button>
      <div class="hud-bottom">
        ${bell ? `<button data-cmd="ring" title="摇响铜铃" id="ring">${icon('bell')}${key('Q')}<small></small></button>` : ''}
        <button data-cmd="bag" title="随身物品">${icon('bag')}${key('B')}</button>
      </div>
      <div class="touch"><div id="stick"><i></i></div><button id="run" data-cmd="run" aria-label="奔跑">${icon('foot')}</button><button data-cmd="jump" id="jump" aria-label="跳跃">${icon('arrow')}</button></div>
    `
    const find = <T extends HTMLElement = HTMLElement>(s: string) => this.layer.querySelector(s) as T
    this.map = find('canvas')
    this.place = find('#region')
    this.goal = find('#quest')
    this.interact = find('#interact')
    this.ring = find('#ring')
    this.toast = find('.popup')
    this.hint = find('.caption')
    this.banner = find('.district')
    this.direction = find('.compass-hint')
    this.glance = find('.glance')
    this.controls = find('.quick-guide')
    this.frame = find('.hud-corner')
    this.danger = find('.threat')
    this.marker = Array.from(this.layer.querySelectorAll<HTMLDivElement>('.point'))
    this.coords = this.targets.map((t) => coord(t.site, t.height))
    this.prompts = ''
    this.tipTime = 0
    this.toastTime = 0
    this.zoneTime = 0
    this.controls.hidden = s.run.seconds > 21
  }
  tell(text: string, seconds = 3) {
    if (!text) return
    this.toastTime = seconds
    this.toast.innerHTML = icon('star') + '<span></span>'
    this.toast.querySelector('span')!.textContent = touchText(text)
    this.toast.hidden = false
  }
  subtitle(text: string, seconds = 2.4) {
    this.tipTime = seconds
    this.hint.textContent = touchText(text)
    this.hint.hidden = false
  }
  update(dt: number, s: Save, o: Options, cooldown: number) {
    const { player, camera, rig, pursuit, collision } = this.island
    const p = player.pos,
      here: XZ = [p.x, p.z]
    this.clock += dt
    const zone = district(...here)
    this.place.textContent = zone
    if (this.lastPlace !== zone) {
      this.lastPlace = zone
      if (!s.memory.visits.includes(zone)) {
        s.memory.visits.push(zone)
        if (s.run.seconds > 6) {
          this.zoneTime = 3.24
          this.banner.textContent = zone
          this.banner.hidden = false
          this.banner.style.animation = 'none'
          void this.banner.offsetWidth
          this.banner.style.animation = ''
        }
      }
    }
    const tracked = this.chart.marker
    if (s.stroll) {
      this.goal.parentElement!.dataset.cmd = tracked ? 'guide' : 'clock'
      this.goal.parentElement!.title = tracked ? '点亮引路足迹 · T' : '潮汐钟 · N'
    }
    const labelText = tracked
      ? '追踪　' + labelFor(tracked, this.targets)
      : s.stroll
        ? hourText(s.stroll.time) + '　' + skies[s.stroll.climate] + '　·　潮汐钟'
        : objective(s)
    if (this.goal.textContent !== labelText) this.goal.textContent = labelText
    this.chart.mini(this.map, here, rig.heading, this.targets, this.clock)
    this.controls.hidden = s.run.seconds > 21 || pursuit.active !== undefined || player.swimming
    this.toastTime -= dt
    this.tipTime -= dt
    this.zoneTime -= dt
    this.toast.hidden = this.toastTime <= 0
    this.hint.hidden = this.tipTime <= 0
    this.banner.hidden = this.zoneTime <= 0
    let best = Infinity,
      near = Infinity
    this.way = undefined
    this.close = undefined
    const view = new Vector3()
    camera.getWorldDirection(view)
    const head = new Vector3(p.x, p.y + 1.23, p.z)
    let markerInSight = false
    const inHunt = s.run.stage === 'hunted'
    const offset = innerWidth < 720 ? 0.68 : 0.84
    for (const [i, g] of this.targets.entries()) {
      const q = this.coords[i],
        dx = q.x - p.x,
        dz = q.z - p.z
      const d = Math.hypot(dx, dz)
      const marker = this.marker[i]
      const target = g.site === tracked || g.main
      const active = g.site === tracked || (g.main && !tracked)
      const approaching = isStation(g.site) && !this.island.hart.ready
      const isNear = d <= g.radius && Math.abs(q.y - p.y) < 3.54 && !approaching
      const visible = d < 5.5 ? collision.visible(head, q) : true
      const allowed = g.site === 'oath' || g.site === 'grave' || g.site === 'bell' || visible
      // 玩家明确追踪并且能碰到的目标优先，避免旁边的主线人物或小猫抢走互动键。
      const score =
        g.site === tracked ? -1 : d + (g.main ? 0 : 0.46) + clamp((1 - (dx * view.x + dz * view.z) / (d || 1)) * 0.31)
      if (active && d < best) {
        best = d
        this.way = g
      }
      if (isNear && allowed && score < near) {
        this.close = g
        near = score
      }
      const extraRange = this.island.ring > 0.02 ? 22 : 8.7
      if (
        (!target && (d > extraRange || (s.memory.inspected.includes(g.site) && d > 3.7))) ||
        (target && !o.guide && d > g.radius) ||
        d < 0.78 ||
        (isNear && allowed)
      ) {
        marker.hidden = true
        continue
      }
      const projected = q.clone().project(camera)
      const inSight =
        projected.z >= -1 && projected.z <= 1 && Math.abs(projected.x) < 0.944 && Math.abs(projected.y) < offset
      if (active && inSight) markerInSight = true
      marker.hidden = !inSight || (!target && !visible)
      if (marker.hidden) continue
      const u = (projected.x + 1) * innerWidth * 0.5,
        v = (1 - projected.y) * innerHeight * 0.5
      marker.className = 'point ' + (g.site === tracked ? 'tracked' : target ? 'primary' : 'minor')
      marker.style.transform = 'translate3d(' + Math.round(u) + 'px,' + Math.round(v) + 'px,0)'
      const label = marker.lastElementChild as HTMLElement
      const value = approaching && d < 3 ? '等一等拾月' : target ? Math.ceil(d) + ' 米' : ''
      if (label.textContent !== value) label.textContent = value
    }
    let label = this.close && !this.close.walk ? this.close.label : ''
    const cat = this.island.wildlife.contact()
    this.pet =
      !!cat &&
      cat.distance < near - 0.23 &&
      !pursuit.active &&
      !this.close?.main &&
      !(tracked && tracked === this.close?.site)
    if (this.pet) label = '摸摸七两'
    if (inHunt) label = '打开背包自卫'
    if (player.swimming) {
      label = '回到岸上'
      this.pet = false
      this.close = undefined
    }
    this.layer.classList.toggle('swimming', player.swimming)
    if (this.prompts !== label) {
      this.prompts = label
      this.interact.innerHTML = prompt(label)
    }
    this.interact.hidden = !label
    const deciding = s.run.stage === 'fork' && !tracked
    this.direction.hidden = deciding || !this.way || markerInSight || best < 2.6 || !o.guide || !!this.close
    if (!this.direction.hidden && this.way) {
      const [x, z] = locations[this.way.site]
      const a = angle(Math.atan2(x - p.x, p.z - z) - rig.viewHeading)
      const dir = this.direction.querySelector('svg')!
      dir.style.transform = 'rotate(' + (a - Math.PI / 2) + 'rad)'
      this.direction.querySelector('span')!.textContent = this.way.label + '　' + Math.ceil(best) + ' 米'
    }
    if (this.ring) {
      this.ring.classList.toggle('cooling', cooldown > 0.05)
      this.ring.querySelector('small')!.textContent = cooldown > 0.05 ? Math.ceil(cooldown) + '' : ''
    }
    this.danger.style.opacity = String(pursuit.active ? clamp(1 - pursuit.nearest / 7) * 0.91 : 0)
    this.glance.classList.toggle('active', rig.glance)
    this.glance.hidden = this.island.night < 0.41
    this.frame.classList.toggle('dark', this.island.night > 0.7)
    this.layer.classList.toggle('no-hud', this.hidden)
  }
}
