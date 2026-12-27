const symbols = {
  disc: '<circle cx="12" cy="12" r="9.3"/><circle cx="12" cy="12" r="3.3"/><path d="M5.5 12A6.5 6.5 0 0 1 11 5.6M18.5 12A6.5 6.5 0 0 1 13 18.4"/>',
  pose: '<circle cx="12" cy="12" r="9"/><path d="M8 9h.01m8 0h.01M8 14q4 5 8 0" stroke-width="1.75"/>',
  rain: '<path d="M6 14a4 4 0 0 1 0-8 6.1 6.1 0 0 1 11.6 1A3.5 3.5 0 1 1 19 14H6zm2.5 2-1.6 4m6-4-1.6 4m6-4-1.6 4"/>',
  mist: '<path d="M3 7h8m3 0h6M5 11h11m3 0h2M2 15h13m2 0h4M7 19h11"/>',
  shell:
    '<path d="M12 19 3.5 10.4Q1 8 4 6q.4-3 3.4-2.6Q10 1.4 12 3q2.1-1.6 4.5.4 3-.4 3.5 2.6 3.1 2 .3 4.7L13.7 19zM7 4l4 14m6-14-4 14M12 3v15M4 6l6.6 12.5M20 6l-6.7 12.5M10 19l-2 2h8l-2-2"/>',
  wave: '<path d="M2 9c5 0 5-6 10-6a6 6 0 0 1 6 6c-4-4-8 3-2 3 2 0 4-2 6-2M2 15q3 2 6 0t6 0 8-1M2 20q3 2 6 0t6 0 8-1"/>',
  bell: '<path d="M4.6 15.3c1.6-2.8 1.6-3.6 1.6-6.2C6 1.8 18 2 17.8 9.1q0 3.15 1.65 6.2l1.2 1.5H3.4zM10 20q2 3 4 0M12 4V2m-6 11h12"/>',
  map: '<path d="M2.4 5.4 9 2.8l6 2.6 6.6-2.6v15.8L15 21.2l-6-2.6-6.6 2.6zM9 2.8v15.8M15 5.4v15.8"/>',
  journal: '<path d="M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2Zm0 0v15M5 8l4 .8M5 12l4 .8M19 8l-4 .8"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  play: '<path d="M6 3.5v17L20 12z"/>',
  arrow: '<path d="m4 12 15.5 0M12.5 5l7 7-7 7"/>',
  resume: '<path d="M3 11a9 9 0 1 1 1.6 6.4M3 4v7h7M12 7v5l3 2"/>',
  leave: '<path d="M12 3H4v18h8m-3-9h12m-5-5 5 5-5 5"/>',
  pin: '<path d="M5 10a7 7 0 1 1 14 0c0 5-7 12-7 12s-7-7-7-12Z"/><circle cx="12" cy="10" r="2.4"/>',
  star: '<path d="M12 1 15 9l8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor" stroke="none"/>',
  bag: '<path d="M4 10Q4 6 8 6h8q4 0 4 4v10H4ZM9 6V3h6v3M4 11q8 4 16 0M12 13v3"/>',
  skull:
    '<path d="M8 17C0 15 1 2 12 2s12 13 4 15v4H8zM11 18v3m2-3v3"/><circle cx="8.5" cy="11" r="2"/><circle cx="15.5" cy="11" r="2"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6"/>',
  moon: '<path d="M19.9 15.2A9.1 9.1 0 0 1 8.8 4.1 9.05 9.05 0 1 0 19.9 15.2ZM17 3v5m-2.5-2.5h5"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 1.7v3M12 19.3v3m10.3-10.3h-3M4.7 12h-3M19.4 4.6l-2.2 2.2m-10.4 10.4-2.2 2.2m0-14.8 2.2 2.2m10.4 10.4 2.2 2.2"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  settings:
    '<path d="M4 7h3m5 0h8M4 17h8m5 0h3"/><circle cx="9.5" cy="7" r="2.7"/><circle cx="14.5" cy="17" r="2.7"/>',
  full: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  compass:
    '<circle cx="12" cy="12" r="9.3"/><path d="m7.6 16.4 2.6-6.2 6.2-2.6-2.6 6.2zM12 1v3m0 16v3M1 12h3m16 0h3"/>',
  foot: '<path d="M6 17c0-3-2-5-2-9C4 1 11 1 11 7l-.7 6M6 20l5-.8-.4-2.9-5 .9zm8-5c0-2-1.2-3.8-.5-6.5 1-4 6-4 6 1l-.5 4M15 20h4v-3h-4z"/>',
  flame:
    '<path d="M11 2C21 9 24 20 12 22 3 21 3 14 7 10q-.2 2.5 2 3Q13 8 11 2Z"/><path d="M13 13q-6 6-1 9 5-2 1-9Z"/>',
  key: '<circle cx="7" cy="9" r="4.3"/><path d="M10 12l9 9m-3-3 3-3m-6 0 2-2"/>',
  hint: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2Q12 13 12 14m0 3v.2"/>',
  wind: '<path d="M3 8h12a3 3 0 1 0-3-3M1 12h19a2 2 0 1 0-2-2M5 16h10a3 3 0 1 1-3 3"/>',
  wing: '<path d="M2 5c4 0 7 1 10 5 3-4 6-5 10-5l-3 6-4 2-3 6-3-6-4-2zM3 5l7 6m11-6-7 6m-2-1v9"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  album:
    '<rect x="3" y="6" width="17" height="15" rx="2"/><path d="M3 18l5-6 4 4 3-3 5 5M6 3h12"/><circle cx="15" cy="10" r="1"/>',
  flip: '<path d="M3 9a9 9 0 0 1 16-3l1 2m.5-5v5h-5M21 15a9 9 0 0 1-16 3l-1-2m0 5v-5h5"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
  camera: '<path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="4"/>',
  diamond:
    '<path d="M12 2l8.4 10L12 22 3.6 12Z"/><path d="m12 7 3.7 5-3.7 5-3.7-5Z" fill="currentColor" stroke="none"/>',
  save: '<path d="M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6"/>',
  hand: '<path d="M5 14c-2-2-.2-4 1.6-2l1.4 1.6V5q1.5-3 3 0v6-8q1.5-2 3 0v8-6q1.5-2 3 0v7-4q1.5-2 3 0v8q-1 6-6 6H11z"/>',
  eye: '<path d="M2 12Q12 -1 22 12 12 25 2 12Z"/><circle cx="12" cy="12" r="3.1"/>',
}
export type Glyph = keyof typeof symbols
export const icon = (name: Glyph, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`
export const ornament = `<span class="ornament" aria-hidden="true">${icon('star')}${icon('shell')}${icon('star')}</span>`
export const key = (value: string) => `<kbd>${value}</kbd>`
export const control = (name: string, text: string, extra = '', cls = '') =>
  `<button class="${cls}" data-cmd="${name}" type="button">${text}${extra}</button>`
export const tool = (name: string, display: Glyph, label: string, hint = '') =>
  `<button class="tool" aria-label="${label}" type="button" title="${label}${hint ? ' · ' + hint : ''}" data-cmd="${name}">${icon(display)}${hint ? key(hint) : ''}</button>`
export function tide(n: number) {
  const numerals = '零一二三四五六七八九'
  if (n < 10) return numerals[n]
  if (n < 100) return (n >= 20 ? numerals[Math.floor(n / 10)] : '') + '十' + (n % 10 ? numerals[n % 10] : '')
  return n + ''
}
export const duration = (seconds: number) =>
  Math.floor(seconds / 60) + ' 分 ' + (Math.floor(seconds) % 60).toString().padStart(2, '0') + ' 秒'
