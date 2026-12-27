import type { Save } from '../story/model'
import type { Options } from '../story/storage'
import { folio, tools } from '../ui/views'
import { control, icon, key } from '../ui/glyph'
import { angle, clamp, mix, TAU, type XZ } from '../engine/math'
import { floorY, marks, postName, windings, type Below } from './layout'
import {
  boxes,
  collected,
  connected,
  dialGoal,
  envelopes,
  filled,
  generator,
  holding,
  isBox,
  isLetter,
  letters,
  readCount,
  receipt,
  rings,
  sent,
  sentCount,
  toPower,
  type Drum,
} from './letters'

const ink = (s: Save) => s.memory.once
export function task(s: Save) {
  const flags = ink(s)
  if (!flags.includes(generator)) return '重启东边的转轮发电机'
  if (readCount(flags) < 3) return '寻回三封退信　' + readCount(flags) + ' / 3'
  if (sentCount(flags) < 3) return '把信寄给正确的年月　' + sentCount(flags) + ' / 3'
  if (!flags.includes(receipt)) return '去柜台领一封留给你的信'
  return '回复阿沅，或返回海岛'
}
export function underHUD(s: Save, o: Options) {
  return `<div class="underground-panel">
    <div class="hud-corner">
      <button data-cmd="map" class="mini-casing" title="洞中邮路 · M" aria-label="洞中邮路">
        <canvas id="post-minimap" width="370" height="370"></canvas><i>北</i><b>${key('M')}</b>
      </button>
      <div class="destination">
        <div class="region"><b id="grotto-loc">听潮窟</b><span>${icon('wave')} <i id="water-state">涨潮</i></span></div>
        <button data-cmd="guide" class="quest"><span>${icon('diamond')} 候潮邮局</span><b>${task(s)}</b></button>
      </div>
    </div>
    ${tools(o.muted)}
    <div class="compass-hint" id="tunnel-way">${icon('arrow')}<span></span></div>
    <div class="point primary" id="mail-pin" hidden>${icon('diamond')}<small></small></div>
    <button id="interact" data-cmd="interact" hidden></button>
    <div class="quick-guide">${key('M')} 查看邮路与退信　${key('T')} 引路　${key('Q')} 呼唤　${key('R')} 返回地面</div>
    <div class="hud-bottom">
      <button data-cmd="guide" title="引路">${icon('compass')}${key('T')}</button>
      <button title="返回地面" data-cmd="surface">${icon('leave')}${key('R')}</button>
    </div>
    <div class="touch"><div id="stick"><i></i></div><button id="run" data-cmd="run" aria-label="奔跑">${icon('foot')}</button><button data-cmd="jump" aria-label="跳跃" id="jump">${icon('arrow')}</button></div>
  </div>`
}
const stations: Below[] = ['up', 'dynamo', 'mailwoman', 'hold', 'rib', 'cascade', 'now']

export function depotMap(s: Save, active: Below) {
  const flags = ink(s),
    power = flags.includes(generator),
    done = sentCount(flags)
  const list: Below[] = ['dynamo', 'rib', 'cascade', 'hold', 'mailwoman']
  if (holding(flags).length > 0) list.unshift(...boxes.filter((id) => !filled(flags, id)))
  const doneAt = (id: Below) =>
    isLetter(id)
      ? flags.includes(collected(id))
      : id === 'dynamo'
        ? power
        : id === 'mailwoman' && flags.includes(receipt)
  const tips = power ? '在信筒前按 F 投递，信封上的时间是关键。' : '去东岸的机房启动退潮闸，落潮后才能上湖心的邮船。'
  return folio(
    'map',
    `<div class="chart-page cellar-page">
    <div class="atlas"><canvas id="tunnel-map" width="1280" height="1280" aria-label="听潮窟水位和邮路"></canvas></div>
    <div class="map-key">
      <span class="overline">${icon('wave')} 听潮窟　·　${power ? '退潮' : '涨潮'}</span>
      <h3>候潮邮局</h3><h4>${task(s)}</h4><p>${tips}</p>
      ${list.map((id) => (id === 'hold' && !power ? '' : control('below-' + id, icon(doneAt(id) ? 'check' : active === id ? 'diamond' : 'pin') + postName[id], active === id ? '引路中' : '', 'menu-link'))).join('')}
      <h4 class="stamp-bag">退信袋　·　已投递 ${done} / 3</h4>
      ${
        envelopes
          .filter((id) => flags.includes(collected(id)))
          .map(
            (id) =>
              `<div class="hand-note ${flags.includes(sent(id)) ? 'delivered' : ''}"><b>${letters[id].name} ${icon(flags.includes(sent(id)) ? 'check' : 'journal')}</b><p>${letters[id].to}</p></div>`
          )
          .join('') || '<p>还没有找回退信。</p>'
      }
      ${control('surface', icon('leave') + '返回地面', 'R', 'menu-link')}
    </div>
  </div>`,
    true
  ).replace('海岛地图', '洞中邮路')
}

const cache = new Map<number, HTMLCanvasElement>()
/** 洞中地图直接从行走高度场绘制。退潮的浅滩会随实际水位显出。 */
function topography(level: number) {
  const phase = level > 0.46 ? 1 : 0
  if (cache.has(phase)) return cache.get(phase)!
  const canvas = document.createElement('canvas'),
    d = 480
  canvas.width = canvas.height = d
  const ctx = canvas.getContext('2d')!,
    pixels = ctx.createImageData(d, d)
  const channels = pixels.data
  for (let j = 0; j < d; j++)
    for (let i = 0; i < d; i++) {
      const x = (i / d - 0.5) * 68 + 32,
        z = (j / d - 0.5) * 68 - 7
      const h = floorY(x, z) - (phase ? 1.46 : -0.4)
      const rim = clamp(1.7 - Math.hypot((x - 32) * 0.94, z + 7) / 26.7)
      const line =
        h < -0.4
          ? [23, 77, 94]
          : h < -0.06
            ? [56, 132, 132]
            : h < 0.21
              ? [236, 212, 159]
              : h < 1.6
                ? [116, 133, 117]
                : h < 3.36
                  ? [150, 141, 111]
                  : [184, 153, 109]
      const b = (j * d + i) * 4
      for (let k = 0; k < 3; k++) channels[b + k] = mix(8, line[k], rim)
      channels[b + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  cache.set(phase, canvas)
  return canvas
}

export function paintPost(
  canvas: HTMLCanvasElement,
  level: number,
  pos: XZ,
  yaw: number,
  active: Below,
  mini = false
) {
  const c = canvas.getContext('2d')!,
    w = canvas.width,
    k = w / 68
  const xy = ([x, z]: XZ): XZ => [(x - 32) * k + w / 2, (z + 7) * k + w / 2]
  c.drawImage(topography(level), 0, 0, w, w)
  c.lineWidth = mini ? 2 : 4
  c.strokeStyle = '#f8eed0bb'
  c.setLineDash(mini ? [4, 6] : [14, 10])
  for (const [j, lane] of windings.entries()) {
    if (j === 2 && level > 0.46) continue
    c.beginPath()
    lane.forEach((p, i) => {
      if (!i) c.moveTo(...xy(p))
      else c.lineTo(...xy(p))
    })
    c.stroke()
  }
  c.setLineDash([])
  for (const id of stations) {
    if (id === 'hold' && level > 0.46) continue
    const selected = id === active || (id === 'now' && isBox(active))
    const [x, y] = xy(marks[id])
    c.beginPath()
    c.arc(x, y, mini ? (selected ? 9 : 5) : selected ? 19 : 13, 0, TAU)
    c.fillStyle = selected ? '#fac15b' : '#16333e'
    c.fill()
    c.strokeStyle = selected ? '#ffebae' : '#9aeacb'
    c.lineWidth = mini ? 2 : 4
    c.stroke()
    if (!mini) {
      c.textAlign = 'center'
      c.font = 'bold 30px "Songti SC",serif'
      const str = id === 'now' ? '投信处' : postName[id]
      const textY = y + (id === 'mailwoman' ? -33 : id === 'now' ? 61 : -39)
      c.lineWidth = 6
      c.strokeStyle = '#17293b'
      c.strokeText(str, x, textY)
      c.fillStyle = selected ? '#ffce87' : '#ffecd3'
      c.fillText(str, x, textY)
    }
  }
  c.save()
  c.translate(...xy(pos))
  c.rotate(yaw)
  const size = mini ? 12 : 21
  c.beginPath()
  c.moveTo(0, -size * 1.35)
  c.lineTo(size * 0.66, size)
  c.lineTo(0, size * 0.62)
  c.lineTo(-size * 0.66, size)
  c.closePath()
  c.lineWidth = mini ? 2 : 4
  c.strokeStyle = '#0a2635'
  c.stroke()
  c.fillStyle = '#fffcde'
  c.fill()
  c.restore()
}

function disc(i: number, d: Drum) {
  return `<button data-cmd="dial-${i}" class="gear-case" aria-label="转动第${i + 1}轮">
    <b>对准「${rings[dialGoal[i]]}」</b><i class="index-stud"></i>
    <div class="outer-wheel"><div class="inner-wheel" id="wheel-${i}" style="--spin:${-60 * d[i]}deg">
      ${rings.map((letter, j) => `<span style="--pos:${60 * j}deg"><i>${letter}</i></span>`).join('')}
      <div class="axle">${icon('shell')}</div>
    </div></div>
    <small>${key(String(i + 1))} 转动</small>
  </button>`
}
export const dials = (d: Drum) => `<section class="screen adjuster">
  <article>
    <span class="overline">${icon('wave')} 水车机房</span>
    <h2>退潮闸</h2>
    <p>从左向右，让轮顶对准「贝、潮、铃」。每一轮都将带动右邻轮反转一格。</p>
    <div class="gears">${d.map((_, i) => disc(i, d)).join('')}</div>
    <div id="adjust-hint" aria-live="polite"></div>
    <nav>${control('dial-hint', '看提示', '', 'small-link')}${control('dial-reset', '复位', '', 'small-link')}${control('dial-leave', '先离开', key('Esc'), 'small-link')}</nav>
  </article>
</section>`

export function dialHint(d: Drum) {
  const index = d.findIndex((k, i) => k !== dialGoal[i])
  return index < 0
    ? '退潮闸已通电。'
    : '先把第 ' + (index + 1) + ' 轮转 ' + toPower(d, index) + ' 格，对准「' + rings[dialGoal[index]] + '」。'
}

export function drawDials(d: Drum, start = false) {
  for (let i = 0; i < 3; i++) {
    const disc = document.getElementById('wheel-' + i)!
    const last = parseFloat(disc.style.getPropertyValue('--spin'))
    const diff = (angle(((-d[i] * 60 - last) * Math.PI) / 180) * 180) / Math.PI
    disc.style.setProperty('--spin', (start ? -d[i] * 60 : last + diff) + 'deg')
    const tile = disc.parentElement!.parentElement!
    tile.classList.toggle('matched', d[i] === dialGoal[i])
    tile.setAttribute(
      'aria-label',
      '第 ' + (i + 1) + ' 轮，现在是「' + rings[d[i]] + '」，目标「' + rings[dialGoal[i]] + '」'
    )
    disc.querySelectorAll('span').forEach((el, j) => el.classList.toggle('selected', j === d[i]))
  }
  document.getElementById('adjust-hint')!.textContent = connected(d) ? '咔嗒。水轮开始转动。' : ''
}
