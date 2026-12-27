import { hourText, moments, skies, vistas } from '../story/stroll'
import { climates, type Save } from '../story/model'
import { endings } from '../story/endings'
import { control, icon, key } from './glyph'

const face = Array.from({ length: 48 }, (_, k) => {
  const t = (k * Math.PI) / 24,
    x = Math.sin(t),
    y = -Math.cos(t),
    inner = k % 6 === 0 ? 62 : k % 2 === 0 ? 68 : 71
  return '<path d="M' + (80 + inner * x) + ' ' + (80 + inner * y) + 'L' + (80 + 75 * x) + ' ' + (80 + 75 * y) + '"/>'
}).join('')

export function clockFace(s: Save, song: string) {
  const u = s.stroll!
  const travel = s.run.below
    ? '回到地面后才能改变天气。'
    : s.run.sailing
      ? '靠岸后可移步别处。'
      : s.run.flight
        ? '回到地面后可移步别处。'
        : ''
  const chosen = moments.find((m) => m.hour === u.time)
  return `<section class="screen tide-panel">
    <button class="sky-shade" aria-label="收起潮汐钟" data-cmd="back"></button>
    <article>
      <header><span class="overline">${icon('wave')} 潮后散步</span>${control('back', icon('close'), key('Esc'), 'close')}</header>
      <div class="dial-row">
        <div class="sun-dial" aria-hidden="true">
          <svg viewBox="0 0 160 160"><g stroke="currentColor" stroke-width="1">${face}</g><circle cx="80" cy="80" r="57" fill="none" stroke="#ffe0a673"/>
          <path d="M29 80h102m-90 7q19-7 39 0t39 0m-67 7q16-4 28 0t28 0" stroke="currentColor" stroke-width="1.25" fill="none"/>
          <path d="M59 74a22 22 0 0 1 42 0Z" fill="currentColor"/></svg>
          <div class="sun-hand" id="sun-hand" style="transform:rotate(${(u.time - 12) * 15}deg)"><i></i></div>
          <b>昼</b><em>夜</em>
        </div>
        <div>
          <h2>潮汐钟</h2>
          <output id="hour-readout">${hourText(u.time)}</output>
          <button role="switch" aria-checked="${u.flow}" data-cmd="flow" class="switch stroll-flow"><span>昼夜流转</span><i></i></button>
        </div>
      </div>
      <div class="hour-track"><input type="range" min="0" max="1439" step="1" value="${Math.floor(u.time * 60)}" aria-label="岛上时间" id="hour-slider"></div>
      <div class="day-options">${moments.map((t, i) => '<button data-cmd="hour-' + i + '" aria-pressed="' + (t === chosen) + '">' + t.name + '</button>').join('')}</div>
      <h3>天色</h3>
      <div class="day-options rain-or-sun">${climates.map((c) => '<button data-cmd="climate-' + c + '" aria-pressed="' + (u.climate === c) + '">' + icon(c === 'clear' ? 'sun' : c === 'rain' ? 'rain' : 'mist') + skies[c] + '</button>').join('')}</div>
      <h3>移步</h3>
      ${travel ? '<p>' + travel + '</p>' : '<div class="jump-to">' + vistas.map((v, i) => control('vista-' + i, icon('pin') + v.name, '', 'scene-link')).join('') + '</div>'}
      <footer>
        <p>${song ? icon('sound') + song : '顺着海风走，不必赶时间。'}</p>
        ${control('end-walk', '回到「' + endings[u.ending].title + '」', icon('arrow'), 'return-fate')}
      </footer>
    </article>
  </section>`
}
