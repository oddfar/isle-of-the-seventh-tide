import { control, icon, key, ornament, tool, type Glyph } from '../ui/glyph'
import { touchDevice } from '../ui/touch'
import { actions, type RailTalk } from './lines'
import { allVisited, stops, stopKeys, rideDuration, type RailState, type Stop } from './trip'

const link = (cmd: string, name: string, glyph: Glyph, hot = '') =>
  control('rail-' + cmd, icon(glyph) + '<span>' + name + '</span>', hot ? key(hot) : '', 'menu-link')
const ticketMark = `<svg class="icon" viewBox="0 0 42 38" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M10 26V9q0-5 5-5h12q5 0 5 5v17q0 3-4 3H14q-4 0-4-3Z M10 10h22M10 20h22M21 11v9M17 7h8M15 29l-5 6M27 29l5 6M14 32h14"/><circle cx="15" cy="24" r="1.5"/><circle cx="27" cy="24" r="1.5"/></svg>`
const camera = () => tool('rail-photo', 'camera', '留一张纪念照', 'C')
const extras = (muted: boolean) =>
  `<div class="top-tools">${camera()}${tool('sound', muted ? 'mute' : 'sound', muted ? '开启声音' : '静音', 'V')}${tool('rail-pause', 'pause', '暂停', 'Esc')}</div>`
export function stationBar(r: RailState, muted: boolean) {
  return `<div class="rail-hud">
    <div class="rail-sign">
      <button data-cmd="rail-guide" aria-label="归乡导览">${ticketMark}</button>
      <button data-cmd="rail-aim" id="rail-aim">
        <b>归乡站 <i>第七号月台</i></b><small></small>
      </button>
    </div>
    ${extras(muted)}
    <div id="rail-pin" hidden>${icon('diamond')}<small></small></div>
    <div id="rail-turn" class="compass-hint" hidden>${icon('arrow')}<span></span></div>
    <button id="interact" data-cmd="rail-use" hidden></button>
    <div class="quick-guide">${key('WASD')} 移动　${key('T')} 引路　${key('M')} 车站导览　${key('H')} 隐藏界面</div>
    <div class="hud-bottom">
      <button data-cmd="rail-guide" title="车站导览">${icon('map')}${key('M')}</button>
      <button data-cmd="rail-leaf" title="我的车票" class="${r.checked ? 'ticket-done' : ''}">${icon('journal')}${key('J')}</button>
    </div>
    <div class="touch"><div id="stick"><i></i></div><button id="run" data-cmd="run" aria-label="奔跑">${icon('foot')}</button></div>
  </div>`
}
export const interactName = (where: Stop, r: RailState) =>
  where === 'ticket' && r.checked ? '和乔姨说话' : actions[where]
export function railLine(scene: RailTalk, n: number) {
  const line = scene.lines[n],
    end = n === scene.lines.length - 1,
    choices = end && scene.answers
  return `<section class="talk-screen screen ${choices ? 'deciding' : ''}" data-cmd="rail-next">
    <div class="letterbox"></div>
    ${choices ? `<nav class="answers">${choices.map((o, i) => control('rail-answer-' + i, key(String(i + 1)) + '<span>' + o.title + '</span>', icon('diamond'), 'answer')).join('')}</nav>` : ''}
    <article class="speech">
      <div class="speaker"><i></i>${line.who}<i></i></div>
      <p class="words">${line.words}</p>
      ${choices ? '' : `<button data-cmd="rail-next" class="more">${key('F')} ${end ? '继续' : '下一句'}${icon('diamond')}</button>`}
    </article>
    <div class="read-progress">${scene.lines.map((_, i) => '<i class="' + (i <= n ? 'lit' : '') + '"></i>').join('')}</div>
  </section>`
}

const close = () => control('rail-back', icon('close'), key('Esc'), 'close')
function printTicket(r: RailState) {
  return `<section class="train-ticket ${r.checked ? 'punched' : ''}">
    <div><small>孤魂岛　／　第七次潮汐</small>
      <h3>归乡 ${icon('arrow')} 故乡</h3>
      <p>六月初七　·　七号车　·　临窗</p>
      <div class="punch-place">${r.checked ? '验讫' : '候检'}</div>
    </div>
    <aside>${ticketMark}<b>07</b><span>许　汐</span></aside>
  </section>`
}
function page(label: string, html: string) {
  return `<section class="rail-layer screen"><section class="rail-sheet"><header>${ticketMark}<h2>${label}</h2>${close()}</header>${html}</section></section>`
}
export function paper(r: RailState, paired: boolean) {
  return page(
    '一张回程票',
    `<article class="rail-sheet-in ticket-fold">
    <div class="paper-half">
    ${printTicket(r)}
    ${allVisited(r) ? `<div class="rail-seal"><div>${ticketMark}<b>归乡</b></div><p>十六处见闻，换一枚纪念章。<br>走遍小站，仍有人在等你。</p></div>` : ''}
    </div>
    <div class="paper-half"><div class="stub-info">
      ${r.checked ? '乔姨剪去一弯小月亮，把票推到我手边。' : '这张票还没有剪过。检票员在站房里等我。'}
      ${paired ? '还有一张，在她的旧斗篷口袋里。' : ''}
    </div>
    ${r.reply ? `<div class="stub-card"><small>寄给${r.reply === 1 ? '昨天的自己' : '方小满'}</small><p>${r.reply === 1 ? '别怕。路上有人等你。' : '车到麦田时，我会替你把窗打开。'}</p><i>六月初七　许汐</i></div>` : ''}
    ${r.stage === 'walk' ? link('guide', '车站导览', 'map', 'M') : link('album', '旅途相册', 'journal', 'L')}
    </div>
  </article>`
  )
}
export function guide(r: RailState) {
  const button = (id: Stop) => {
    const seen = r.seen.includes(id)
    return control(
      'rail-to-' + id,
      icon(id === r.destination ? 'pin' : seen ? 'check' : 'diamond') + '<span>' + stops[id] + '</span>',
      icon('arrow'),
      'rail-stop ' + (id === r.destination ? 'here' : seen ? 'seen' : '')
    )
  }
  return page(
    '归乡站导览',
    `<article class="rail-sheet-in">
    <div class="rail-line-map">
      <i></i>${[
        ['站房', '检票'],
        ['月台', '上车'],
        ['七号车', '临窗'],
        ['六号车', '餐车'],
      ]
        .map(
          ([name, label], j) =>
            `<div class="${r.checked ? (j === 2 ? 'now' : '') : j === 0 ? 'now' : ''}"><b>${name}</b><span></span><small>${label}</small></div>`
        )
        .join('')}
    </div>
    <div class="rail-groups">
      <section><h3>车站内外</h3>${stopKeys.slice(0, 9).map(button).join('')}</section>
      <section><h3>归乡号</h3>${stopKeys.slice(9).map(button).join('')}</section>
    </div>
    <p class="rail-guide-note">已到访 ${r.seen.length} / ${stopKeys.length}　·　${touchDevice() ? '点地点，向前推摇杆沿光点走。' : '选中地点后按住 W 沿光点走。T 开关引路。'}</p>
  </article>`
  )
}
export function pauseRail(r: RailState, muted: boolean) {
  const here = r.stage === 'walk' ? '归乡站' : '归乡号'
  return `<section class="pause-screen screen"><div class="pause-body">
    <div class="overline">${ticketMark} 番外 · 临窗的座位</div>
    <h2>${here}</h2>
    <nav>
      ${link('back', '继续旅程', 'play', 'Esc')}
      ${r.stage === 'walk' ? link('guide', '车站导览', 'map', 'M') + link('leaf', '我的车票', 'journal', 'J') : link('look', '切换视角', 'eye', 'T')}
      ${link('photo', '留一张纪念照', 'camera', 'C')}
      ${link('album', '旅途相册', 'journal', 'L')}
      ${link('saves', '备份与恢复', 'save')}
      ${link('mute', muted ? '开启声音' : '静音', muted ? 'mute' : 'sound', 'V')}
      ${r.stage === 'walk' ? link('reset', '回到站前', 'resume') : ''}
      ${link('leave', '回到结局页', 'leave')}
    </nav>
    <p class="rail-guide-note">离开会保留车票和见闻。再次来访从站前出发。</p>
  </div></section>`
}
const rideKey = (cmd: string, label: string, glyph: Glyph, hint: string, accent = false) =>
  control(
    'rail-' + cmd,
    icon(glyph) + '<span>' + label + '</span>',
    key(hint),
    accent ? 'ride-action chief' : 'ride-action'
  )
export function rideBar(r: RailState, muted: boolean) {
  const stopped = r.stage === 'seated',
    arrived = r.stage === 'arrival'
  return `<section class="rail-hud ride-hud">
    <div class="rail-sign">
      <button data-cmd="rail-leaf" aria-label="我的车票">${ticketMark}</button>
      <div><b>归乡号 <i>七号车厢</i></b><small id="ride-locale">靠窗　·　七号</small></div>
    </div>
    ${extras(muted)}
    <nav class="ride-commands">
      ${!r.open ? rideKey('open', '打开车窗', 'wind', 'Q') : ''}
      ${rideKey('look', '换个视角', 'eye', 'T')}
      ${
        stopped
          ? rideKey('stand', '起身', 'foot', 'R') + rideKey('go', '准备出发', 'play', 'F', true)
          : arrived
            ? rideKey('again', '重返站台', 'resume', 'R') + rideKey('leave', '回到结局页', 'leave', 'F', true)
            : rideKey('end', '直接到站', 'arrow', 'R')
      }
    </nav>
    <div class="rail-aside"></div>
    ${r.stage === 'travel' ? '<div class="ride-track" aria-label="行车进度"><i style="width:' + (100 * r.seconds) / rideDuration + '%"></i></div>' : ''}
    ${arrived ? '<div class="ride-title">' + ornament + '<h2>故乡</h2><p>下车前，请带好你自己。</p></div>' : ''}
  </section>`
}
