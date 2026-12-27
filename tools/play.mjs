/** 只读本地运行包，地址固定在回环接口。无需安装 npm 依赖，也不接收上传和写入。 */
import { createServer } from 'node:http'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { extname, join } from 'node:path'

const host = '127.0.0.1'
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.argv.find((arg) => arg.startsWith('--port='))?.slice(7) ?? 4177)
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('端口不在有效范围内')
const types = new Map(
  Object.entries({
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.woff2': 'font/woff2',
  })
)
const files = new Map()
async function scan(relative = '') {
  const paths = await readdir(join(root, relative), { withFileTypes: true })
  for (const p of paths) {
    if (p.name.startsWith('.')) continue
    const name = relative + p.name
    if (p.isDirectory()) await scan(name + '/')
    else if (p.isFile() && types.has(extname(name))) files.set('/' + name, join(root, name))
  }
}

function launch(url) {
  console.log('《孤魂岛：第七次潮汐》 ' + url)
  if (process.argv.includes('--open') && process.platform === 'darwin') {
    const app = spawn('/usr/bin/open', [url], { stdio: 'ignore' })
    app.on('error', () => console.log('请在浏览器中打开上面的地址。'))
  }
}

async function serve(request, response) {
  const done = (code) => {
    response.statusCode = code
    response.end()
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return done(405)
  if (request.headers.host !== host + ':' + server.address().port) return done(403)
  let route
  try {
    route = decodeURIComponent((request.url || '/').split('?')[0])
  } catch {
    return done(400)
  }
  const filename = files.get(route === '/' ? '/index.html' : route)
  if (!filename) return done(404)
  const data = await readFile(filename)
  response.writeHead(200, {
    'Content-Type': types.get(extname(filename)),
    'Content-Length': data.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache',
    'Cross-Origin-Resource-Policy': 'same-origin',
  })
  response.end(request.method === 'HEAD' ? undefined : data)
}
const server = createServer((req, res) => {
  serve(req, res).catch(() => {
    res.statusCode = 500
    res.end()
  })
})
const listen = (n) =>
  new Promise((resolve, reject) => {
    const failed = (e) => {
      server.off('listening', ready)
      reject(e)
    }
    const ready = () => {
      server.off('error', failed)
      resolve(server.address().port)
    }
    server.once('error', failed)
    server.once('listening', ready)
    server.listen(n, host)
  })
async function run() {
  try {
    await scan()
  } catch {}
  if (!files.has('/index.html')) {
    console.error('没有找到 dist/index.html。请解压完整运行包，或在源码目录先执行 npm run build。')
    process.exitCode = 1
    return
  }
  let actual
  try {
    actual = await listen(port)
  } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e
    // 确认现有入口与本包完全一致，再复用同源的存档。
    const url = 'http://' + host + ':' + port + '/'
    let match = false
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(1300), redirect: 'error' })
      const html = await readFile(files.get('/index.html'), 'utf8')
      if (
        answer.ok &&
        answer.headers.get('content-type')?.startsWith('text/html') &&
        Number(answer.headers.get('content-length')) < 50000
      ) {
        match = (await answer.text()) === html
      }
    } catch {}
    if (match) {
      console.log('同版本海岛已在运行。')
      launch(url)
      return
    }
    actual = await listen(0)
    console.log('原端口已被占用，本次改用空闲端口。不同网址的存档相互独立，可以用游戏内的备份与恢复迁移。')
  }
  launch('http://' + host + ':' + actual + '/')
  console.log('玩游戏时请保留此窗口。按 Control + C 可关闭本机预览。')
  const stop = () => server.close()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
await run()
