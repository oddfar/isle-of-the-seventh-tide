import type { Save } from '../story/model'
import { chapters } from '../story/model'
import type { StorageSlot } from '../story/storage'
import { endings } from '../story/endings'
import { folio, placeName } from './views'
import { control, duration, icon, tide } from './glyph'

export function summary(s: Save) {
  const title = s.rail ? '归乡站' : s.result ? endings[s.result].title : placeName(s)
  return `「${title}」 · 第${tide(s.memory.tides)}次潮汐 · 已见 ${Object.keys(s.memory.deaths).length} 个结局`
}
function location(s: Save) {
  const title = s.rail ? '归乡站' : s.result ? endings[s.result].title : placeName(s)
  const subtitle = s.rail
    ? s.rail.stage === 'travel'
      ? '归乡途中'
      : '站台番外'
    : s.result
      ? '旅程已结算'
      : chapters[s.run.stage][0]
  return `<h3>${title}</h3>
  <div class="trip-summary">${subtitle}　·　第${tide(s.memory.tides)}次潮汐</div>
  <dl><div><dt>手记线索</dt><dd>${s.memory.clues.length}</dd></div><div><dt>已见结局</dt><dd>${Object.keys(s.memory.deaths).length}</dd></div>
  <div><dt>抉择记录</dt><dd>${s.history.length}</dd></div></dl>
  <p>累计游玩　${duration(s.memory.seconds)}</p>
  ${s.savedAt ? '<p>上次保存　' + new Date(s.savedAt).toLocaleString('zh-CN', { hour12: false }) + '</p>' : ''}`
}
export function backup(s: Save | null, slot: StorageSlot) {
  const keep = slot.prior()
  return folio(
    'saves',
    `<div class="backups">
    <article>
      <div class="overline">${icon('shell')} 此刻的旅程</div>
      ${s ? location(s) : '<h3>尚未登岛</h3><p>可以直接导入从另一个浏览器或本地版本带来的进度。</p>'}
      ${
        slot.conflict
          ? '<p class="gold">另一标签页已有新进度。这里可以导出本页的旅程。刷新后再试导入。</p>'
          : !slot.writable
            ? '<p class="gold">当前浏览器无法写入自动存档，请在离开前导出文件。</p>'
            : ''
      }
      <div class="save-actions">
        ${s ? control('export-save', icon('save') + '导出进度', '', 'option primary') : ''}
        ${control('import-save', icon('resume') + '导入进度', '', s ? 'option' : 'option primary')}
        <input type="file" id="read-progress" accept="application/json,.json" hidden>
      </div>
      <p class="tip" id="save-message" role="status"></p>
    </article>
    <aside><div class="overline">${icon('wave')} 把海岛带走</div>
      <p>浏览器按访问地址保存进度。切换到另一个地址或双击离线单页前，先把当前进度导出为 JSON 文件。</p>
      <p>备份包含剧情、背包、回溯、结局演出、线索、画页和图鉴记录。设置保留在本机，照片原图请在「旅途相册」单独下载。</p>
      <p>选择文件后会先显示摘要，确认后才替换进度。</p>
      ${keep ? `<div class="prior"><h4>上次导入前的记录</h4><p>${summary(keep)}</p>${control('restore-prior', '换回这份进度', icon('arrow'), 'restore-old')}</div>` : ''}
    </aside>
  </div>`,
    true
  )
}
