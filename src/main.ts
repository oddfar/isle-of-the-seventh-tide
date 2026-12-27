import './ui/style.css'
import './ui/grotto.css'
import './ui/book.css'
import './ui/photo.css'
import './ui/compact.css'
import './ui/air.css'
import './ui/clock.css'
import './ui/backup.css'
import './rail/rail.css'
import './angling/angling.css'
import './ui/replay.css'
import './listening/listening.css'
import { Game } from './game'
import { saveDownload } from './story/portable'
import type { Save } from './story/model'
import { ornament } from './ui/glyph'

const host = document.querySelector('#game')!
host.innerHTML = `
  <canvas id="world" aria-label="孤魂岛三维游戏场景"></canvas>
  <div id="hud" hidden></div>
  <div id="effect"></div>
  <div id="panels"></div>
  <div id="veil"></div>
  <div id="notice" role="status"></div>
  <div id="splash"><div>${ornament}<p>正在听潮</p></div></div>
`
const splash = document.querySelector<HTMLElement>('#splash')!
// 只在玩家主动点击重载时减轻一次图形负担，不改长期画质偏好。
const retryKey = 'seventh-tide.low-once'
let recoverInLow = false
try {
  recoverInLow = sessionStorage.getItem(retryKey) === '1'
  sessionStorage.removeItem(retryKey)
} catch {
  /* 仍可在禁用存储的窗口中正常游玩。 */
}
function restartMessage(message: string, backup?: Save | null) {
  splash.className = 'error'
  splash.querySelector('p')!.textContent = message
  if (!splash.isConnected) host.append(splash)
  splash.querySelectorAll('button').forEach((button) => button.remove())
  if (backup) {
    const download = document.createElement('button')
    download.textContent = '导出本页进度'
    download.className = 'emergency-copy'
    download.addEventListener('click', () => {
      try {
        saveDownload(backup)
        download.textContent = '已请求下载备份'
      } catch {
        download.textContent = '导出失败，再试一次'
      }
    })
    splash.firstElementChild!.append(download)
  }
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = '流畅模式重新载入海岛'
  retry.addEventListener('click', () => {
    try {
      sessionStorage.setItem(retryKey, '1')
    } catch {
      /* 浏览器拒写时仍尝试重新载入。 */
    }
    location.reload()
  })
  splash.firstElementChild!.append(retry)
}

function start(attempt = 0) {
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!
  // 连续重开离线文件时，图形设备可能尚在回收上一页。先验证上下文，再创建场景和事件监听。
  let available = false
  try {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: attempt === 0 && !recoverInLow,
      powerPreference: 'high-performance',
    })
    available = !!gl && !gl.isContextLost() && !!gl.getContextAttributes()
  } catch {
    available = false
  }
  if (!available) {
    if (attempt < 2) {
      splash.querySelector('p')!.textContent = '画面正在恢复，请稍候'
      canvas.replaceWith(canvas.cloneNode(false))
      window.setTimeout(() => start(attempt + 1), attempt === 0 ? 480 : 1350)
    } else restartMessage('图形设备暂时不可用。请关闭多余的游戏窗口，确认浏览器支持 WebGL 2 和硬件加速。')
    return
  }
  try {
    const game = new Game(recoverInLow || attempt > 0)
    const { world } = game
    const { renderer, camera, hero, scene, sky, rig, player } = world
    if (import.meta.env.DEV || import.meta.env.MODE === 'verification')
      Object.assign(window, {
        preview: {
          game,
          camera,
          hero,
          scene,
          render: renderer,
          info: renderer.info.render,
          sky,
          island: world,
          player,
          controls: game.controls,
          rig,
        },
      })
    if (import.meta.env.MODE === 'verification') {
      Object.assign(window, {
        openWorkbench: async () => (await import('../tools/trailer/workbench')).createWorkbench(world),
      })
    }
    let suspended = false
    const hideSplash = () => {
      if (suspended) return
      splash.classList.add('gone')
      window.setTimeout(() => {
        if (!suspended) splash.remove()
      }, 900)
    }
    const lost = () => {
      if (suspended) return
      suspended = true
      const ok = game.suspendDisplay(true)
      const headline = '三维画面暂时中断，正在等待图形设备恢复。'
      const hint =
        ok === false ? '本页进度未能保存，重新载入前请先导出。' : '若仍未恢复，请关闭多余的游戏窗口再重新载入。'
      restartMessage(headline + hint, game.recoverable)
    }
    renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      lost()
    })
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      suspended = false
      game.suspendDisplay(false)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!suspended && !renderer.getContext().isContextLost()) splash.remove()
        })
      )
    })
    game.startDisplay()
    if (renderer.getContext().isContextLost()) lost()
    requestAnimationFrame(hideSplash)
  } catch (error) {
    console.error('海岛载入失败', error)
    restartMessage('海岛载入失败。请使用支持 WebGL 2 的浏览器，开启硬件加速后刷新页面。')
  }
}
requestAnimationFrame(() => start())
