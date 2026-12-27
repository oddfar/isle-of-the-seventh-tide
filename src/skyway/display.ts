import type { Options } from '../story/storage'
import type { Save } from '../story/model'
import { icon, key, control } from '../ui/glyph'
import { tools } from '../ui/views'
import { touchDevice } from '../ui/touch'
import { wingCount } from './gliding'

export function flightHud(s: Save, settings: Options) {
  const deck = s.run.flight!.deck,
    count = wingCount(s.memory.once)
  const hint = deck ? '沿跳板起飞，右手边有望远镜' : '靠近空中飘摇的七只纸燕'
  const desktop = deck
    ? key('WASD') + ' 走动　' + key('F') + ' 互动　' + key('空格') + ' 起飞　' + key('R') + ' 下塔'
    : key('A D') +
      ' 转向　' +
      key('S') +
      ' 减速　' +
      key('空格') +
      ' 收展翼　' +
      key('Q') +
      ' 借风　' +
      key('T') +
      ' 引航'
  return `<div id="aerie-ui">
    <div class="hud-corner">
      <button data-cmd="map" class="mini-casing" title="海岛地图 · M" aria-label="海岛地图"><canvas id="air-map" width="370" height="370"></canvas><i>北</i><b>${key('M')}</b></button>
      <div class="destination">
        <div class="region"><b>${deck ? '归鸟观测台' : '乘风'}</b><span id="altitude"></span></div>
        <button data-cmd="air-guide" class="quest"><span>${icon('diamond')} 七纸归风　<b id="kites-total">${count} / 7</b></span><b id="air-objective">${hint}</b></button>
      </div>
    </div>
    ${tools(settings.muted)}
    <div class="point primary" id="kite-mark" hidden>${icon('diamond')}<small></small></div>
    <div class="compass-hint" id="kite-dir" hidden>${icon('arrow')}<span></span></div>
    <button id="interact" data-cmd="interact" hidden></button>
    <div id="lift-meter" ${deck ? 'hidden' : ''}><span></span><div><i></i></div></div>
    <div class="quick-guide">${desktop}</div>
    <div class="hud-bottom">
      ${deck ? '' : `<button title="借风抬升" id="air-lift" data-cmd="air-lift">${icon('wind')}${key('Q')}<small></small></button>`}
      <button title="引航" data-cmd="air-guide">${icon('compass')}${key('T')}</button>
      <button title="返回" data-cmd="air-return">${icon('resume')}${key('R')}</button>
    </div>
    <div class="touch"><div id="stick"><i></i></div>
      <button data-cmd="air-jump" id="jump" aria-label="起飞和开合纸鸢">${icon('wing')}</button>
    </div>
  </div>`
}
export const scopeHud = () => `<div class="telescope">
  <div class="reticle"><i></i><b></b><small></small></div>
  <div class="scope-north"><span id="heading"></span></div>
  <div class="scope-bottom">
    <div id="landmark"></div>
    <div class="optics">
      ${control('scope-less', '−', '', 'scope-btn')}
      <span id="scope-zoom"></span>
      ${control('scope-more', '＋', '', 'scope-btn')}
    </div>
    <div class="optics">
      ${control('air-guide', icon('compass') + '下一处', key('T'), 'scope-cycle')}
      ${control('interact', icon('pin') + '标记地点', key('F'), 'scope-tag')}
      ${control('scope-close', '收起', key('R'), 'scope-cycle')}
    </div>
  </div>
  <p>${touchDevice() ? '拖动画面调整方向' : '鼠标或方向键取景，滚轮变焦'}</p>
</div>`
