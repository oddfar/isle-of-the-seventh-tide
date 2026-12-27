import { control, icon, key, tide, tool } from '../ui/glyph'
import { touchDevice } from '../ui/touch'
import type { Save } from '../story/model'
import { collectedFish, fishAt, kinds, lengthText, postcard, rivers, species, type Kind, type Water } from './book'
import type { AnglingFlow } from './flow'

const fishLine = `<svg class="icon" viewBox="0 0 42 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19C9 10 20 8 30 17l8-6-2 8 2 7-8-5C21 30 8 26 3 19Z"/><path d="M12 12 19 6l5 6M16 26l5 4 2-4M14 13q-4 5 0 11M20 17l4 4-5 1"/><circle cx="8.7" cy="18.2" r="1" fill="currentColor"/><path d="M3 31q3 2 7 0t7 0m10 0q3 2 7 0t5 0"/></svg>`
const close = (label: string) =>
  control('angle-back', icon('close') + key('Esc'), '', 'close').replace(
    '<button',
    '<button aria-label="' + label + '" title="' + label + '"'
  )
const mark = (sub: string) => `<div class="rod-label">${fishLine}<div><h2>逐浪垂钓</h2><p>${sub}</p></div></div>`
export function playPanel(spot: Water) {
  return `<section class="screen angling">
    <div class="rod-head">${mark(rivers[spot].name)}<nav>
      ${tool('angle-book', 'journal', '潮间鱼谱', 'J')}${tool('angle-look', 'eye', '切换镜头', 'T')}
      ${tool('angle-pause', 'pause', '暂歇', 'P')}${close('收竿离开')}
    </nav></div>
    <div class="rod-float" id="rod-float" hidden><span></span><i></i></div>
    <article id="fish-prize" hidden></article>
    <section class="rod-instruction">
      <div id="rod-main"></div><div id="rod-sub"></div>
      <div class="rod-meter" id="rod-meter">
        <div class="rod-lane"><i></i><b></b><em></em><span></span></div>
        <div class="rod-ends"><span></span><small></small><span></span></div>
      </div>
    </section>
    <div class="rod-buttons">
      <button data-cmd="angle-help" id="rod-help">${icon('shell')}<span></span>${key('B')}</button>
      <button id="rod-grip" type="button">${fishLine}<b></b>${key('F')}</button>
      <button id="rod-pic" data-cmd="angle-photo">${icon('camera')}<span>拍照</span>${key('C')}</button>
    </div>
  </section>`
}
export function breakPanel(s: Save, spot: Water) {
  return `<section class="pause-screen screen"><div class="pause-body">
    <div class="overline">${fishLine} 逐浪垂钓　/　${rivers[spot].name}</div>
    <h2>水面暂歇</h2>
    <nav>
      ${control('angle-pause', icon('play') + '接着钓', key('P'), 'menu-link')}
      ${control('angle-book', icon('journal') + '潮间鱼谱　' + collectedFish(s.memory.angling).length + ' / 6', key('J'), 'menu-link')}
      ${control('angle-leave', icon('leave') + '收竿离开', key('Esc'), 'menu-link')}
    </nav>
    <p class="rail-guide-note">钓获记录会跟随存档，照片保存在当前浏览器。离开后下次重新抛竿。</p>
  </div></section>`
}
export function catchNote(q: AnglingFlow, fresh: boolean, record: boolean, full: boolean) {
  const k = kinds[q.kind]
  return `<div class="rod-stamp">${icon('shell')}${full ? '收齐六种鱼 · 鱼谱有新留言' : fresh ? '新收录 · 潮间鱼谱' : record ? '刷新个人纪录' : '又见面了'}</div>
    <h2>${k.name}<small>${lengthText(q.size)}</small></h2>
    <p>「${k.words}」</p>`
}
export function journal(s: Save, kind: Kind) {
  const book = s.memory.angling
  const known = collectedFish(book),
    count = known.length
  const item = kinds[kind]
  const found = book?.[kind],
    area = rivers[item.water]
  const source = area.name + '　·　' + (item.far ? '远投' : '近投')
  return `<section class="screen fish-journal">
    <header><span>${fishLine}潮间鱼谱</span><i></i><small>已收录　${count} / 6</small>${close('合上鱼谱')}</header>
    <div id="fish-rotate" aria-label="拖动观察鱼的外形"><p>${icon('flip')}左右拖动　·　转一转</p></div>
    <article><div class="overline">${icon('pin')}${source}</div>
      <h2>${found ? item.name : '未曾相遇'}</h2>
      <p>${found ? item.note : item.far ? '抛远些。等指针越过金线再松开，听见漂铃再起竿。' : '轻点抛竿就够了，留意浮漂下沉时的水纹。'}</p>
      ${found ? `<dl><div><dt>最长</dt><dd>${lengthText(found.longest)}</dd></div><div><dt>钓获</dt><dd>${found.count} 次</dd></div><div><dt>初遇</dt><dd>第${tide(found.first)}次潮汐</dd></div><div><dt>夜钓</dt><dd>${found.night ? '已见' : '未见'}</dd></div></dl>` : ''}
      ${count === 6 ? `<p class="fish-letter">${postcard}</p>` : ''}
    </article>
    <nav>${species
      .map(
        (
          id,
          i
        ) => `<button data-cmd="angle-species-${id}" style="--scale-ink:${kinds[id].ink}" aria-pressed="${kind === id}" aria-label="${book?.[id] ? kinds[id].name : '未收录的第' + (i + 1) + '种鱼'}">
      ${book?.[id] ? fishLine : icon('lock')}<b>${book?.[id] ? kinds[id].name : rivers[kinds[id].water].name}</b>
      <span>${kinds[id].far ? '远' : '近'}</span>
    </button>`
      )
      .join('')}</nav>
  </section>`
}

const show = (n: HTMLElement, s: string) => {
  if (n.textContent !== s) n.textContent = s
}
const hidden = (n: HTMLElement, v: boolean) => {
  if (n.hidden !== v) n.hidden = v
}
const nodes = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
export class GripHud {
  private sheet = nodes('.angling')
  private main = nodes('#rod-main')
  private sub = nodes('#rod-sub')
  private dial = nodes('#rod-meter')
  private point = nodes('#rod-float')
  private bob = nodes('#rod-float span')
  private ends = Array.from(document.querySelectorAll<HTMLElement>('.rod-ends>*'))
  private grip = nodes<HTMLButtonElement>('#rod-grip')
  private action = nodes('#rod-grip b')
  private help = nodes('#rod-help')
  private assist = nodes('#rod-help span')
  private prize = nodes('#fish-prize')
  private touch = touchDevice()
  constructor(html: string) {
    this.prize.innerHTML = html
  }
  update(q: AnglingFlow, x: number, y: number, paused: boolean, picture: string) {
    const p = q.phase,
      ready = p === 'ready',
      t = q.age
    const landed = p === 'land' && t >= 0.82
    const meter = ready || p === 'reel' || p === 'bite'
    let label = '',
      tip = '',
      verb = '',
      a = '',
      b = '',
      mid = '',
      progress = 0
    if (this.sheet.dataset.phase !== p) this.sheet.dataset.phase = p
    if (ready) {
      const id = fishAt(q.water, q.charge)
      label = q.hold ? (kinds[id].far ? '松开，投向远水' : '松开，投向近岸') : '选一处落点'
      tip =
        !q.hold && q.castNumber === 0 && t < 3.12
          ? rivers[q.water].hello
          : '轻点近投，按住蓄力。越过金线再松开就是远投。'
      a = '近投'
      b = '远投'
      mid = q.hold ? (3.5 + Math.max(0.16, q.charge) * 5).toFixed(1) + ' 米' : ''
      verb = q.hold ? '松开抛竿' : '按住抛竿'
      progress = q.charge
    } else if (p === 'cast') {
      label = '鱼线出去了'
      tip = '看浮漂。'
      verb = '抛投中'
    } else if (p === 'wait') {
      label = q.nibble > 0.37 ? '它在试探……' : '等浮漂沉下去'
      tip = q.assist ? '轻松模式会替你起竿。' : '小动静先别急，听见铃响再提竿。'
      verb = '等一等'
    } else if (p === 'bite') {
      label = '咬钩了！'
      tip = q.assist ? '正在起竿' : '现在提竿'
      verb = '起竿'
      progress = 1 - t / q.biteWindow
    } else if (p === 'hook') {
      label = '钩住了！'
      tip = '看好鱼线松紧。'
      verb = '收线'
    } else if (p === 'reel') {
      const high = q.tension > 0.75,
        low = q.tension < 0.23
      label = q.assist
        ? '按住就能收线'
        : high
          ? '松手！让它游一会儿'
          : low
            ? '线松了，按住收线'
            : q.hold
              ? '稳住，红区前松手'
              : '按住收线'
      tip = q.assist ? '轻松模式已帮你护住鱼线。' : '松手放线，按住收线。尽量停在青色区。'
      a = '松'
      b = '紧'
      mid = '已收 ' + Math.round(q.progress * 100) + '%'
      verb = q.hold ? '松手放线' : '按住收线'
      progress = q.tension
    } else if (p === 'land') {
      verb = '放生'
      tip = landed ? '放它回水里之前，留一张合照吧。' : ''
    } else if (p === 'release') {
      label = '游回去吧。'
      verb = '放生中'
    } else if (p === 'missed') {
      label = q.miss === 'late' ? '晚了一步。' : q.miss === 'snap' ? '线绷断了。' : '鱼悄悄松了口。'
      tip =
        q.failed >= 2
          ? '试试轻松模式，会自动提竿并保护鱼线。'
          : q.miss === 'snap'
            ? '看到指针进红区，先松一下。'
            : '没关系，再试一次。'
      verb = '再试一次'
    }
    show(this.main, label)
    show(this.sub, picture || tip)
    show(this.action, verb)
    if (this.grip.getAttribute('aria-label') !== verb) this.grip.setAttribute('aria-label', verb)
    this.grip.classList.toggle('held', q.hold)
    this.grip.classList.toggle(
      'idle',
      paused || p === 'cast' || p === 'wait' || p === 'release' || (p === 'land' && t < 1)
    )
    if (this.help.getAttribute('aria-pressed') !== String(q.assist))
      this.help.setAttribute('aria-pressed', String(q.assist))
    show(this.assist, q.assist ? '轻松已开' : '轻松模式')
    hidden(this.dial, !meter)
    hidden(this.prize, !landed)
    if (meter) {
      show(this.ends[0], a)
      show(this.ends[1], mid)
      show(this.ends[2], b)
      this.dial.style.setProperty('--rod-level', (Math.max(0, Math.min(progress, 1)) * 100).toFixed(2) + '%')
      this.dial.style.setProperty('--rod-risk', String(q.risk))
    }
    const showPoint =
      (ready || p === 'bite' || p === 'wait' || p === 'reel') && Math.abs(x) < 0.949 && Math.abs(y) < 0.86
    hidden(this.point, !showPoint)
    if (showPoint) {
      this.point.style.left = (x * 0.5 + 0.5) * 100 + '%'
      this.point.style.top = (0.5 - y * 0.5) * 100 + '%'
      show(
        this.bob,
        p === 'bite' ? '！' : ready && q.hold ? (kinds[fishAt(q.water, q.charge)].far ? '远' : '近') : ''
      )
    }
    this.sheet.classList.toggle('pulling', p === 'reel' && q.tension > 0.75)
    this.sheet.classList.toggle('landed', landed)
    this.sheet.classList.toggle('touch-rod', this.touch)
  }
}
