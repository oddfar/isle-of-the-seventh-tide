import { gap, TAU, type XZ } from '../engine/math'
import { coast } from '../world/atlas'
import { control, icon, key, tide } from '../ui/glyph'
import { folio, tools } from '../ui/views'
import { allLights, archStones, channel, gate, harbor, isLit, signals, signalCount } from './chart'
import type { Save } from '../story/model'
import type { Options } from '../story/storage'

export function seaHud(s: Save, o: Options) {
  return `<div class="sailing-panel">
    <div class="hud-corner">
      <button data-cmd="map" class="mini-casing" title="航海图 · M" aria-label="航海图">
        <canvas id="nautical" width="370" height="370"></canvas><i>北</i><b>${key('M')}</b>
      </button>
      <div class="destination">
        <div class="region"><b>寻灯号</b><span>${icon('wave')} 第${tide(s.memory.tides)}次潮汐</span></div>
        <button data-cmd="sea-guide" class="quest"><span>${icon('diamond')}归航灯　${signalCount(s.memory.once)} / 4</span><b id="sea-goal">沿海岸航行</b></button>
      </div>
    </div>
    ${tools(o.muted)}
    <div class="compass-hint" id="course">${icon('arrow')}<span></span></div>
    <div class="point primary" id="sea-pin" hidden>${icon('diamond')}<small></small></div>
    <button id="interact" data-cmd="interact" hidden></button>
    <div class="quick-guide">${key('W')} 扬帆　${key('A D')} 转舵　${key('S')} 倒船　${key('空格')} 刹停　${key('T')} 引航　${key('R')} 返港</div>
    <div class="hud-bottom"><span id="knots"></span>
      <button title="切换引航" data-cmd="sea-guide">${icon('compass')}${key('T')}</button>
      <button title="返港" data-cmd="port">${icon('resume')}${key('R')}</button>
    </div>
    <div class="touch"><div id="stick"><i></i></div><button id="run" data-cmd="run" aria-label="满帆">${icon('wave')}</button><button data-cmd="anchor" aria-label="停船" id="jump">${icon('pause')}</button></div>
  </div>`
}
export function chartPanel(s: Save) {
  const b = s.run.sailing!,
    p: XZ = [b.x, b.z]
  return folio(
    'map',
    `<div class="chart-page">
    <div class="atlas"><canvas id="seas" width="1220" height="1220" aria-label="近海航行图"></canvas></div>
    <div class="map-key">
      <span class="overline">${icon('wave')} 天门近海</span><h3>寻灯号</h3>
      <h4>归航灯　${signalCount(s.memory.once)} / 4</h4>
      <p>靠近引航灯按 F 倾听。四盏灯都亮起后，到西北的天门崖下看一看。</p>
      ${signals.map((item) => control('sail-to-' + item.id, icon(isLit(s.memory.once, item.id) ? 'check' : 'pin') + item.name, Math.ceil(gap(p, item.at)) + ' 米', 'menu-link')).join('')}
      ${allLights(s.memory.once) ? control('sail-to-gate', icon('star') + '天门崖', Math.ceil(gap(p, gate)) + ' 米', 'menu-link') : ''}
      ${control('sail-to-home', icon('resume') + '东岸鱼市', Math.ceil(gap(p, harbor)) + ' 米', 'menu-link')}
      <p class="tip">选择目的地后按住 W 扬帆。可随时用 A、D 接手转向，按 R 直接回港。</p>
    </div>
  </div>`,
    true
  ).replace('海岛地图', '近海航图')
}

export function paintSeas(canvas: HTMLCanvasElement, s: Save, path: XZ[], small = false) {
  const b = s.run.sailing!,
    p: XZ = [b.x, b.z]
  const c = canvas.getContext('2d')!,
    w = canvas.width
  const side = small ? 181 : 277,
    k = w / side,
    cx = small ? b.x : 26,
    cz = small ? b.z : -14
  const map = ([x, z]: XZ): XZ => [(x - cx) * k + w / 2, (z - cz) * k + w / 2]
  c.clearRect(0, 0, w, w)
  c.fillStyle = '#20566c'
  c.fillRect(0, 0, w, w)
  const circle = (p: XZ, r: number, fill: string, outline = '') => {
    c.beginPath()
    c.arc(...map(p), r, 0, TAU)
    c.fillStyle = fill
    c.fill()
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = small ? 2 : 3
      c.stroke()
    }
  }
  const line = (list: XZ[], color: string, thick: number, fill?: string) => {
    c.beginPath()
    for (let i = 0; i < list.length; i++) {
      const [x, y] = map(list[i])
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = color
    c.lineWidth = thick
    c.stroke()
  }
  for (let n = -160; n < 180; n += 20) {
    line(
      [
        [n, -160],
        [n, 160],
      ],
      '#9bcfcd25',
      1.3
    )
    line(
      [
        [-180, n],
        [180, n],
      ],
      '#9bcfcd25',
      1.3
    )
  }
  line(coast, '#71bdb8', 5 * k, '#aea')
  line(coast, '#e7d2a0', 1.5 * k, '#849b6c')
  for (const [x, z, r] of archStones) circle(channel(x, z), r * k, '#79a087', '#eedaae')
  c.setLineDash(small ? [6, 6] : [14, 10])
  line(path, '#ffe6a3', small ? 2.45 : 4.2)
  c.setLineDash([])
  const text = (at: XZ, name: string, d = 0) => {
    c.font = '600 25px "Songti SC",serif'
    c.textAlign = 'center'
    const [x, z] = map(at)
    c.lineWidth = 5
    c.strokeStyle = '#23343e'
    c.strokeText(name, x, z + d)
    c.fillStyle = '#fff4d7'
    c.fillText(name, x, z + d)
  }
  for (const item of signals) {
    const lit = isLit(s.memory.once, item.id)
    circle(item.at, small ? 6 : 14, lit ? '#ffe827' : '#0a384e', lit ? '#fdf4cd' : '#ffa965')
    if (!small) text(item.at, item.name.slice(0, 2), -25)
  }
  circle(gate, small ? 5.4 : 11, '#fc7b54', '#ffdda3')
  circle(harbor, small ? 6 : 11, '#eaf6ff', '#193d56')
  if (!small) {
    text(gate, '天门崖', -58)
    text(harbor, '东岸栈桥', 48)
    text([37, -4], '孤魂岛')
  }
  const [x, z] = map(p)
  c.save()
  c.translate(x, z)
  c.rotate(b.yaw)
  const size = small ? 12 : 19
  c.beginPath()
  c.moveTo(0, -size * 1.32)
  c.lineTo(size * 0.68, size)
  c.lineTo(0, size * 0.62)
  c.lineTo(-size * 0.68, size)
  c.closePath()
  c.lineWidth = 3.35
  c.strokeStyle = '#0c3544'
  c.stroke()
  c.fillStyle = '#fff5ce'
  c.fill()
  c.restore()
}
