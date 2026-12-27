import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const args = process.argv.slice(2)
if (args.includes('--help')) {
  console.log('用法  node tools/buildings/recheck.mjs [--island]')
  console.log('默认执行离线几何、碰撞和动画验证。--island 另需本机 Chrome 和 5177 开发服务。')
  console.log('指定 PREVIEW_DIR 可更改临时/建筑/ 下的输出子目录。')
  process.exit(0)
}
if (args.some((arg) => arg !== '--island')) throw new Error('暂只接受 --island，查看帮助请用 --help')

const cwd = resolve(import.meta.dirname, '../..')
const base = resolve(cwd, '临时/建筑')
const output = process.env.PREVIEW_DIR || '建筑复验'
const folder = resolve(base, output)
if (!folder.startsWith(base + sep)) throw new Error('请把 PREVIEW_DIR 设为临时/建筑/ 下的子目录')
mkdirSync(folder, { recursive: true })
console.log('本轮输出', folder)

/** 顺序执行，限制同机浏览器与几何检查争抢资源。只读工程，不做打包和部署。 */
function run(script, file, params = {}) {
  const cmd = script.endsWith('.ts') ? ['--import', 'tsx'] : []
  const result = spawnSync(process.execPath, [...cmd, 'tools/buildings/' + script], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, PREVIEW_DIR: output, PREVIEW_URL: '', LOW: '', ...params },
    maxBuffer: 8 * 1024 * 1024,
  })
  if (result.error) throw result.error
  writeFileSync(resolve(folder, file), result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  if (result.status !== 0) throw new Error(script + ' 检查失败，请查看 ' + file)
  return result.stdout
}
for (const name of [
  'verify',
  'verify-port',
  'verify-aerie',
  'verify-cutter',
  'verify-post',
  'verify-train',
  'verify-afterstation',
]) {
  const log = run(name + '.ts', name + '.txt')
  console.log('通过', name, log.trim().split('\n').at(-1))
}

const faces = JSON.parse(run('check-faces.ts', '三角面复测.json'))
const overlap = JSON.parse(run('surface-audit.ts', '平面复测.json'))
const issues = []
for (const [site, report] of Object.entries(faces)) {
  if (!report.all || !Array.isArray(overlap[site])) throw new Error('检查范围缺失 ' + site)
  if (overlap[site].length) issues.push(site + ' 同面候选 ' + overlap[site].length)
  for (const mesh of report.found) {
    // 水纹在出生时宽度为零，verify-port 已逐面验证它们能够展开。
    const foam = ['pier', 'boat'].includes(site) && mesh.name === '浮沫'
    if (mesh.repeats || (mesh.degenerate && !foam)) issues.push(site + ' ' + mesh.name + ' 的退化面或重复面')
  }
}
if (issues.length) throw new Error(issues.join('\n'))
console.log('通过', Object.keys(faces).length, '组局部网格检查')
if (args.includes('--island')) {
  const survey = run('survey.mjs', '主地图复测.txt')
  console.log('通过', survey.trim().split('\n').slice(-5).join(' '))
  for (const [name, LOW] of [
    ['标准', ''],
    ['轻量', '1'],
  ]) {
    const reports = JSON.parse(run('verify-angling.mjs', name + '航线摘要.json', { LOW }))
    if (reports.length !== 3) throw new Error('三处钓场未全部加载')
    const sum = (key) => reports.reduce((n, data) => n + data[key], 0)
    console.log('通过', name, '三处钓场', sum('总路线'), '条道路和', sum('游泳'), '次下水返回')
  }
}
console.log('建筑复核完成')
