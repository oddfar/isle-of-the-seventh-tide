import type { Save } from '../story/model'
import { book } from '../ui/drawings'
import { control, icon, key, tide } from '../ui/glyph'
import { credited, isSubject, specimens, subjectIds } from './subjects'
import { AlbumStore, type Snap } from './store'

export type Section = 'book' | 'photos' | 'collection'
const print = (s: string) => s.replace(/[&<>"']/g, (v) => '&#' + v.charCodeAt(0) + ';')
const day = (n: number) => {
  const d = new Date(n)
  const pad = (v: number) => String(v).padStart(2, '0')
  return (
    d.getFullYear() +
    ' 年 ' +
    (d.getMonth() + 1) +
    ' 月 ' +
    d.getDate() +
    ' 日　' +
    pad(d.getHours()) +
    ' 时 ' +
    pad(d.getMinutes()) +
    ' 分'
  )
}
const display = (photo: Snap, store: AlbumStore, show: boolean) => {
  const image = '<img alt="在' + print(photo.place) + '拍下的照片" src="' + store.url(photo.original) + '">'
  if (show)
    return `<button data-cmd="art-expand" class="view-original" title="收起大图">${image}<span>${icon('close')}</span></button>`
  return `<button class="plate-image photo-image" data-cmd="art-expand" title="放大照片">${image}${icon('full')}</button>`
}
function pagePhoto(all: Snap[], id: number, store: AlbumStore, magnify: boolean, readOnly: boolean) {
  if (!all.length)
    return `<div class="blank-album">
    ${icon('camera')}<h3>留一张岛上的照片</h3>
    <p>探索时按 C 打开取景器。照片保存在当前浏览器的相册中，潮汐和回溯都不会带走它。</p>
    ${!readOnly ? control('camera', '打开相机', key('C'), 'option primary') : ''}
    ${!store.writable ? '<p>浏览器未允许写入照片。拍照后请及时下载。</p>' : ''}</div>`
  const current = all[id],
    start = Math.min(Math.max(0, id - 2), Math.max(0, all.length - 5))
  if (magnify) return display(current, store, true)
  const labels = current.subjects.filter(isSubject)
  return `<section class="book">
    <div class="book-plate">${display(current, store, false)}</div>
    <div class="book-description photo-caption">
      <div class="overline">${icon('camera')} 第${tide(current.tide)}次潮汐　·　${print(current.time)}</div>
      <h3>${print(current.place)}</h3>
      <p class="postmark">${current.width} × ${current.height}　·　${day(current.taken)}</p>
      <div class="observations">
        ${labels.length ? labels.map((id) => '<b>' + icon('check') + specimens[id][0] + '</b>').join('') : '<p>旅途掠影</p>'}
      </div>
      ${current.temporary ? '<p class="local-warning">照片只保留到当前页面关闭，请及时下载。</p>' : current.compact ? '<p class="local-warning">原图保存在小容量相册，建议及时下载。</p>' : ''}
      <div class="film-actions">
        ${control('print-download', icon('save') + '下载原图', '', 'download')}${control('print-delete', icon('trash') + '删除照片', '', 'erase')}
      </div>
      <div class="turns">
        ${control('art-prev', icon('arrow'), '', 'back-leaf')}
        <span>${id + 1} / ${all.length}</span>
        ${control('art-next', icon('arrow'), '', 'next-leaf')}
      </div>
      <div class="thumbs exposures">${all
        .slice(start, start + 5)
        .map(
          (shot, i) =>
            `<button aria-label="第 ${start + i + 1} 张" data-cmd="print-open-${start + i}" class="${start + i === id ? 'open' : ''}"><img alt="" src="${store.url(shot.thumb)}"></button>`
        )
        .join('')}</div>
    </div>
  </section>`
}
function discoveries(s: Save) {
  const marks = credited(s)
  return `<section class="collection">
    <div class="collection-intro"><span class="overline">${icon('compass')} 岛屿图鉴　${marks.length} / ${subjectIds.length}</span>
    <p>${marks.length === subjectIds.length ? '十八枚纪念印都收齐了。小岛没有忘记你的脚步。' : '用取景器找到目标，金框亮起时按 F 拍照，解锁一枚纪念印。'}</p></div>
    <div class="collection-grid">${subjectIds
      .map((id, i) => {
        const known = marks.includes(id)
        const [name, hint] = specimens[id]
        return `<article class="plate-stamp ${known ? 'collected' : ''}">
        <i>${known ? icon('shell') : String(i + 1).padStart(2, '0')}</i>
        <div><h4>${name}${known ? icon('check') : ''}</h4><p>${hint}</p></div>
      </article>`
      })
      .join('')}</div>
  </section>`
}

/** 照片仅在相册打开时取出，关闭时释放全部临时地址和大图引用。 */
export class Gallery {
  store = new AlbumStore()
  section: Section = 'book'
  selected = 0
  busy = false
  private shots: Snap[] = []
  private stamp = 0
  get count() {
    return this.shots.length
  }
  get photo() {
    return this.shots[this.selected]
  }
  invalidate() {
    this.shots = []
    this.stamp++
    this.busy = false
    this.store.release()
  }
  async load() {
    const token = ++this.stamp
    this.busy = true
    const list = await this.store.list()
    if (this.stamp !== token) return false
    this.shots = list
    this.selected = Math.max(0, Math.min(list.length - 1, this.selected))
    this.busy = false
    return true
  }
  go(i: number) {
    if (this.shots.length) this.selected = (i + this.shots.length) % this.shots.length
  }
  panel(s: Save, leaf: number, enlarged: boolean, only: boolean) {
    this.store.release()
    const block = (section: Section, title: string) =>
      control('shelf-' + section, title, '', this.section === section ? 'shelf active' : 'shelf')
    const body =
      this.section === 'book'
        ? book(s, leaf, enlarged)
        : this.section === 'photos'
          ? this.busy
            ? '<div class="blank-album">正在装入相纸</div>'
            : pagePhoto(this.shots, this.selected, this.store, enlarged, only)
          : discoveries(s)
    if (enlarged) return body
    return `<div class="shelf-area"><div class="shelves">
      ${block('book', '许汐的画页')}${block('photos', '我的留影')}${block('collection', '岛屿图鉴')}
      ${only ? '' : control('camera', icon('camera') + '拍照', key('C'), 'new-frame')}
    </div><div class="film-body">${body}</div></div>`
  }
}
