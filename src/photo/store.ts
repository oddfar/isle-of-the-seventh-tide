import type { Subject } from './subjects'

export type Snap = {
  id: string
  taken: number
  place: string
  width: number
  height: number
  tide: number
  time: string
  subjects: Subject[]
  original: Blob
  thumb: Blob
  temporary?: boolean
  compact?: boolean
}
export type Caption = Pick<Snap, 'place' | 'tide' | 'time' | 'subjects'>

const storeName = 'plates'
const pocket = 'seventh-tide.photo.'
// WebKit 的本地文件窗口可能只有键值存储。备用相册保留原始 JPEG，宁可少存几张也不挤掉旅程。
const budget = 1_820_000
function fileData(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(file)
  })
}
function keys() {
  const found: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const name = localStorage.key(i)
    if (name?.startsWith(pocket)) found.push(name)
  }
  return found
}
async function smallAlbum(snap: Snap) {
  try {
    if ((snap.original.size * 4) / 3 > budget) return false
    const saved = JSON.stringify({
      ...snap,
      original: await fileData(snap.original),
      thumb: undefined,
      compact: true,
    })
    let bytes = saved.length
    for (const k of keys()) bytes += localStorage.getItem(k)?.length || 0
    if (bytes > budget) return false
    localStorage.setItem(pocket + snap.id, saved)
    return true
  } catch {
    return false
  }
}
function fromPocket() {
  const snaps: Snap[] = []
  let available = false
  try {
    const found = keys()
    available = true
    for (const key of found) {
      try {
        const raw = localStorage.getItem(key)
        if (!raw || raw.length > budget) continue
        const data = JSON.parse(raw)
        const jpg = 'data:image/jpeg;base64,'
        if (
          data.id !== key.slice(pocket.length) ||
          typeof data.original !== 'string' ||
          !data.original.startsWith(jpg)
        )
          continue
        const bin = atob(data.original.slice(jpg.length)),
          bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        const photo = new Blob([bytes], { type: 'image/jpeg' })
        const snap = { ...data, original: photo, thumb: photo, compact: true }
        if (valid(snap)) snaps.push(snap)
      } catch {
        continue
      }
    }
  } catch {
    available = false
  }
  return { available, snaps }
}
function database(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const job = indexedDB.open('seventh-tide.camera', 1)
      job.onupgradeneeded = () => {
        if (!job.result.objectStoreNames.contains(storeName))
          job.result.createObjectStore(storeName, { keyPath: 'id' })
      }
      job.onsuccess = () => {
        const db = job.result
        db.onversionchange = () => db.close()
        resolve(db)
      }
      job.onerror = job.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

function transaction<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  request: (store: IDBObjectStore) => IDBRequest<T>
) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const result = request(tx.objectStore(storeName))
    tx.oncomplete = () => resolve(result.result)
    tx.onerror = tx.onabort = () => reject(tx.error || new Error('本地相册未能写入。'))
  })
}
function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((file) => (file ? resolve(file) : reject(new Error('相机没有读到画面。'))), 'image/jpeg', quality)
    } catch (error) {
      reject(error)
    }
  })
}
function valid(value: Snap) {
  return (
    value &&
    typeof value.id === 'string' &&
    /^[a-z0-9-]+$/.test(value.id) &&
    value.original instanceof Blob &&
    value.thumb instanceof Blob &&
    Array.isArray(value.subjects) &&
    typeof value.place === 'string' &&
    typeof value.time === 'string' &&
    Number.isFinite(value.taken) &&
    Number.isSafeInteger(value.tide) &&
    value.tide > 0 &&
    Number.isSafeInteger(value.width) &&
    Number.isSafeInteger(value.height)
  )
}

/** 原图与小样写进同一笔浏览器事务。游戏存档只记发现，照片本身不受回溯影响。 */
export class AlbumStore {
  private db?: Promise<IDBDatabase | null>
  private memory = new Map<string, Snap>()
  private urls: string[] = []
  private open() {
    return (this.db ??= database())
  }
  writable = true
  async capture(canvas: HTMLCanvasElement, meta: Caption): Promise<Snap> {
    const { width, height } = canvas
    const miniature = document.createElement('canvas')
    const ratio = Math.min(1, 420 / Math.max(width, height))
    miniature.width = Math.max(1, Math.round(width * ratio))
    miniature.height = Math.max(1, Math.round(height * ratio))
    const ctx = miniature.getContext('2d', { alpha: false })!
    ctx.imageSmoothingQuality = 'high'
    // 必须在产生这一帧的渲染任务内读取 WebGL 画布。无需保留每帧缓冲，界面也不会混入照片。
    ctx.drawImage(canvas, 0, 0, miniature.width, miniature.height)
    const taken = Date.now()
    const id = taken.toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    const [original, thumb] = await Promise.all([encode(canvas, 0.949), encode(miniature, 0.836)])
    const snap = { ...meta, original, thumb, width, height, taken, id }
    const db = await this.open()
    if (db) {
      try {
        await transaction(db, 'readwrite', (store) => store.add(snap))
        this.writable = true
        return snap
      } catch {
        this.writable = false
      }
    }
    if (await smallAlbum(snap)) {
      this.writable = true
      return { ...snap, compact: true }
    }
    const temporary = { ...snap, temporary: true }
    this.memory.set(id, temporary)
    this.writable = false
    return temporary
  }
  async list() {
    const db = await this.open()
    let all: Snap[] = []
    if (db) {
      try {
        all = await transaction(db, 'readonly', (store) => store.getAll())
      } catch {
        this.writable = false
      }
    } else this.writable = false
    const alternate = fromPocket()
    if (alternate.available) this.writable = true
    return [...this.memory.values(), ...alternate.snaps, ...all.filter(valid)].sort((a, b) => b.taken - a.taken)
  }
  async remove(id: string) {
    if (this.memory.delete(id)) return true
    try {
      if (localStorage.getItem(pocket + id)) {
        localStorage.removeItem(pocket + id)
        return true
      }
    } catch {
      /* 无法使用键值存储时仍可尝试数据库。 */
    }
    const db = await this.open()
    if (!db) return false
    try {
      await transaction(db, 'readwrite', (store) => store.delete(id))
      return true
    } catch {
      return false
    }
  }
  url(file: Blob) {
    const url = URL.createObjectURL(file)
    this.urls.push(url)
    return url
  }
  release() {
    for (const url of this.urls) URL.revokeObjectURL(url)
    this.urls = []
  }
  download(s: Snap) {
    const t = new Date(s.taken)
    const date = [t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes(), t.getSeconds()]
      .map((n) => String(n).padStart(2, '0'))
      .join('')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(s.original)
    link.download = '孤魂岛-' + s.place.replace(/[^\u3400-\u9fff]/g, '') + '-' + date + '.jpg'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 8000)
  }
}
