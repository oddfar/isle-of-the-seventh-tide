import { icon } from '../ui/glyph'
import { recordTime, records } from './discs'

export const indexText = (n: number) => String(n + 1).padStart(2, '0')
const bespoke = {
  disc: '<circle cx="12" cy="12" r="9.3"/><circle cx="12" cy="12" r="3.3"/><path d="M5.5 12A6.5 6.5 0 0 1 11 5.6M18.5 12A6.5 6.5 0 0 1 13 18.4"/>',
  list: '<path d="M8 5h12M8 12h12M8 19h12M3 5h.3M3 12h.3M3 19h.3"/>',
  back: '<path d="M10 5 3 12l7 7M3.5 12h12a5.5 5.5 0 0 1 5.5 5.5V19"/>',
  next: '<path d="M19 5v14" stroke-width="2.3"/><path d="M5 5.3v13.4L15 12Z" fill="currentColor"/>',
  prev: '<path d="M5 5v14" stroke-width="2.3"/><path d="M19 5.3v13.4L9 12Z" fill="currentColor"/>',
  order: '<path d="m16 2 3 3-3 3M5 14V9a4 4 0 0 1 4-4h10M8 22l-3-3 3-3m11-6v5a4 4 0 0 1-4 4H5"/>',
  single: '<path d="m16 2 3 3-3 3M5 14V9a4 4 0 0 1 4-4h10M8 22l-3-3 3-3m11-6v5a4 4 0 0 1-4 4H5m5-9 2-1v6"/>',
  stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="1.5"/>',
  dayNight: '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4a8.6 8.6 0 0 0 0 17.2Z" fill="currentColor"/>',
}
export function linework(type: keyof typeof bespoke) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    bespoke[type] +
    '</svg>'
  )
}
const button = (id: string, label: string, graphic: string, hotkey: string, show = false) =>
  '<button type="button" class="listen-' +
  id +
  '" data-disc="' +
  id +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  (hotkey ? ' · ' + hotkey : '') +
  '">' +
  graphic +
  (show ? '<span>' + label + '</span>' : '') +
  '</button>'

export function roomPanel() {
  const tracks = records
    .map(
      (item, i) =>
        '<button data-disc="track-' +
        i +
        '" aria-label="' +
        (i + 1) +
        '　' +
        item.title +
        '"><span class="listen-index">' +
        indexText(i) +
        '</span><span class="listen-text">' +
        item.title +
        '</span><span class="listen-rpm"><i></i><i></i><i></i></span><time>' +
        recordTime(item.seconds) +
        '</time></button>'
    )
    .join('')
  return [
    '<section class="listening-room" aria-label="潮声室">',
    '<div class="listen-touch" tabindex="0" role="application" aria-label="拖看留声机，点唱片播放，点摇柄换曲"></div>',
    '<div class="listen-wash"></div>',
    '<button class="listen-away" data-disc="away" aria-label="收起唱片目录"></button>',
    '<aside class="listen-shelf">',
    '<header>' +
      linework('disc') +
      '<h2>潮声室</h2><span>海岛原声</span>' +
      button('closeList', '收起目录', icon('close'), 'L') +
      '</header>',
    '<div class="listen-row"><span>唱片目录</span><em>共九首</em></div>',
    '<div class="listen-tracks">' + tracks + '</div>',
    '<div class="listen-tips">选曲 <kbd>1</kbd> — <kbd>9</kbd>　　切换视角 <kbd>T</kbd></div>',
    '</aside>',
    '<nav class="listen-tools" aria-label="潮声室操作">',
    button('list', '曲目', linework('list'), 'L', true),
    button('light', '天色', linework('dayNight'), 'N'),
    button('lens', '切换视角', icon('camera'), 'T'),
    button('hide', '隐藏界面', icon('eye'), 'H'),
    button('return', '返回标题', linework('back'), 'Esc', true),
    '</nav>',
    '<div class="listen-tipline"></div>',
    '<footer class="listen-deck">',
    '<div class="listen-time"><time>00:00</time><input type="range" min="0" max="10000" value="0" aria-label="播放进度"><time>00:00</time></div>',
    '<div class="listen-bottom">',
    '<div class="listen-info"><div><em></em><h3></h3></div><p></p></div>',
    '<div class="listen-keys">',
    button('prev', '上一首', linework('prev'), '←'),
    button('play', '播放', icon('play'), '空格'),
    button('next', '下一首', linework('next'), '→'),
    '</div>',
    '<div class="listen-utils">',
    button('order', '顺序播放', linework('order'), 'B'),
    '<i></i>' + button('power', '静音', icon('sound'), 'V'),
    '<input type="range" min="0" max="100" step="1" value="57" aria-label="配乐音量" title="配乐音量">',
    '</div>',
    '</div>',
    '</footer>',
    '<div class="listen-message" role="status"></div>',
    '</section>',
  ].join('')
}
