/** 单次验收使用独立构建、回环地址与临时浏览器上下文。每场留下截图和完整日志，失败后继续其余场次。 */
import { build, preview } from 'vite'
import { spawn } from 'node:child_process'
import { mkdir, open, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const entry = 'tests/存档/绳栏真相-经过-lightDoor.json'
const rewatch = (name) => ({ FROM: 'tests/存档/重看-' + name + '.json', REWIND: '1' })
const groups = {
  smoke: [
    ['操作与碰撞', 'controls'],
    ['初见与轮回', 'first'],
    ['图形设备恢复', 'recover'],
    ['存档换回', 'portable'],
  ],
  story: [
    ['抉择边界', 'edges'],
    ['跨岸刷新', 'crossing'],
    ['普通离岛', 'normal'],
    ['清晨离岛', 'secret'],
    ['十个终点', 'endings'],
    ['留岛与替潮', 'alternate'],
    ['地下邮局', 'post'],
    ['天门引航', 'sailing', { FROM: entry, MANUAL: '1' }],
  ],
  side: [
    ['七纸归风', 'flight', { RELOAD: '1' }],
    ['白角岛鹿', 'hart'],
    ['归鸟轮', 'ferry'],
    ['海湖游泳', 'swim'],
    ['夜间遭遇', 'night'],
    ['栈桥风车', 'passengers'],
    ['潮后散步', 'stroll'],
  ],
  photo: [
    ['摄影与相册', 'photo'],
    ['留影动作', 'pose'],
  ],
  station: [
    ['车站调查', 'rail-all'],
    ['整段列车', 'rail'],
    ['断线恢复', 'rail-recovery'],
  ],
  fish: [
    ['六鱼收集', 'angling'],
    ['雨夜松紧线', 'angling-night'],
  ],
  soak: [['跨区长测', 'longrun']],
  films: ['原作十场', '替潮', '引航', '落戳', '清晨'].map((name) => ['重看' + name, 'replay', rewatch(name)]),
  touch: [
    ['竖屏探索', 'touch'],
    ['横屏探索', 'touch', { WIDE: '1' }],
    ['竖屏滑翔', 'touch', { AIR: '1' }],
    ['横屏滑翔', 'touch', { AIR: '1', WIDE: '1' }],
    ['竖屏调时', 'clock-touch'],
    ['横屏调时', 'clock-touch', { WIDE: '1' }],
    ['竖屏列车', 'rail-mobile', { ALBUM: '1' }],
    ['横屏列车', 'rail-mobile', { WIDE: '1', ALBUM: '1' }],
    ['小屏钓鱼', 'angling-touch', { W: '320', H: '568' }],
    ['横屏钓鱼', 'angling-touch', { W: '844', H: '390' }],
    ['触摸放映', 'replay', { ...rewatch('替潮'), TOUCH: '1', W: '390', H: '844' }],
  ],
  room: [
    ['潮声室九曲', 'listening'],
    ['潮声室触控', 'listening', { TOUCH: '1' }],
  ],
  product: [
    ['正式开局', 'product'],
    ['正式备份', 'portable'],
    ['正式回看', 'replay', rewatch('替潮')],
    ['正式唱片', 'listening'],
  ],
  offline: [
    ['单页开局', 'product'],
    ['单页分区', 'offline-zones'],
    ['单页存档', 'portable'],
    ['单页放映', 'replay', rewatch('清晨')],
    ['单页唱片', 'listening'],
  ],
}
const selected = process.argv.slice(2)
if (selected.includes('--help')) {
  console.log('用法 npm run verify -- smoke story side photo station fish soak films touch room product offline')
  console.log('省略分组时运行 smoke，all 运行全部网页版验收。offline 使用工程已有的孤魂岛.html。')
  process.exit(0)
}
const names = selected.length ? selected : ['smoke']
const chosen = [
  ...new Set(names.flatMap((name) => (name === 'all' ? Object.keys(groups).filter((g) => g !== 'offline') : [name]))),
]
for (const name of chosen) if (!Object.hasOwn(groups, name)) throw Error('未知验收组 ' + name)
const serial =
  new Date()
    .toISOString()
    .replaceAll(':', '-')
    .replace(/\.\d+Z$/, 'Z') +
  '-' +
  process.pid
const folder = path.join('临时', '浏览器验收', serial)
await mkdir(folder, { recursive: true })
console.log('本轮材料', folder)
const results = []
let current,
  stopped = false
process.once('SIGINT', () => {
  stopped = true
  current?.kill('SIGTERM')
})
async function run(group, url, [title, script, options]) {
  const dir = path.join(folder, title)
  await mkdir(dir, { recursive: true })
  const logFile = path.join(dir, '运行.log')
  const log = await open(logFile, 'w')
  const start = Date.now()
  console.log('开始', title, new Date().toLocaleTimeString('zh-CN'))
  let code = -1,
    signal
  try {
    const env = { ...process.env }
    for (const key of [
      'FROM',
      'SITE',
      'TOUCH',
      'WIDE',
      'W',
      'H',
      'FAST',
      'AIR',
      'QUICK',
      'MANUAL',
      'PLACE',
      'CHART',
      'SKIP',
      'DIRECT',
      'RELOAD',
      'ALBUM',
      'REWIND',
      'BRIEF',
      'STILLS',
    ])
      delete env[key]
    current = spawn(process.execPath, ['tools/' + script + '.mjs'], {
      env: { ...env, ...options, ISLE_URL: url, DIR: dir },
      stdio: ['ignore', log.fd, log.fd],
    })
    ;[code, signal] = await new Promise((resolve, reject) => {
      current.once('error', reject)
      current.once('close', (code, signal) => resolve([code, signal]))
    })
  } finally {
    current = undefined
    await log.close()
  }
  const seconds = Math.round((Date.now() - start) / 100) / 10
  results.push({
    分组: group,
    项目: title,
    脚本: script,
    通过: code === 0,
    退出码: code,
    信号: signal,
    用时秒: seconds,
  })
  console.log(code === 0 ? '通过' : '失败', title, seconds + ' 秒')
  await writeFile(path.join(folder, '结果.json'), JSON.stringify(results, null, 2))
  if (code !== 0) console.log((await readFile(logFile, 'utf8')).slice(-620))
}
for (const mode of ['verification', 'production', 'offline']) {
  const todo = chosen.filter((k) =>
    mode === 'offline'
      ? k === 'offline'
      : mode === 'production'
        ? k === 'product'
        : k !== 'product' && k !== 'offline'
  )
  if (!todo.length || stopped) continue
  let server
  let url = pathToFileURL(path.resolve('孤魂岛.html')).href
  if (mode !== 'offline') {
    const outDir = path.join(folder, mode === 'verification' ? '验收网页' : '正式网页')
    await build({ mode, build: { outDir }, logLevel: 'warn' })
    server = await preview({
      mode,
      build: { outDir },
      preview: { host: '127.0.0.1', port: 0, strictPort: true },
      logLevel: 'warn',
    })
    const address = server.httpServer.address()
    url = 'http://127.0.0.1:' + address.port + '/'
  }
  try {
    for (const name of todo)
      for (const test of groups[name]) {
        if (stopped) break
        await run(name, url, test)
      }
  } finally {
    await server?.close()
  }
}
const passed = results.filter((item) => item.通过).length
console.log('通过', passed, '/', results.length, '，记录在', folder)
if (stopped || passed !== results.length) process.exitCode = 1
