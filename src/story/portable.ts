import type { Save } from './model'
import { readSave } from './storage'

const label = 'seventh-tide'
export const byteLimit = 600000

export function encodeSave(s: Save) {
  return JSON.stringify({ game: label, format: 1, progress: s })
}

/** 接受本作导出的备份和早期版本的单份原档。文件内容不参与生成网页结构。 */
export function decodeSave(text: string): Save | null {
  if (text.length > byteLimit) return null
  try {
    const pack = JSON.parse(text.replace(/^\uFEFF/, ''))
    const bare = pack?.version === 1
    if (!bare && (pack?.game !== label || pack?.format !== 1)) return null
    const result = readSave(JSON.stringify(bare ? pack : pack.progress))
    if (!result) return null
    if (result.result === 'ferryman' && !result.run.sailing) return null
    if (result.result === 'letter' && !result.run.below) return null
    return result
  } catch {
    return null
  }
}

export function saveDownload(s: Save) {
  const blob = new Blob([encodeSave(s)], { type: 'application/json;charset=utf-8' })
  const t = new Date()
  const date = [t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes(), t.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join('')
  const link = document.createElement('a')
  link.download = '孤魂岛-第' + s.memory.tides + '次潮汐-' + date + '.json'
  link.href = URL.createObjectURL(blob)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 8000)
}
