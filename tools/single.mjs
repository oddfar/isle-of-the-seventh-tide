import { readFile, readdir, writeFile, rename, copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

/** 把已经合并为单一入口的网页变成离线 HTML，不需要服务器、网络或额外字体。 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const input = path.resolve(root, '临时/单页')
const target = path.resolve(root, '孤魂岛.html')
const read = async (file) => readFile(path.join(input, file), 'utf8')
const data = async (file) => (await readFile(path.join(input, file))).toString('base64')
const source = await read('index.html')
const assets = await readdir(path.join(input, 'assets'))
const js = assets.filter((a) => a.endsWith('.js')),
  css = assets.filter((a) => a.endsWith('.css'))
assert.equal(js.length, 1, '存在需要网络请求的其他脚本')
assert.equal(css.length, 1, '存在未合并的样式')
const main = await read('assets/' + js[0])
const style = await read('assets/' + css[0])
assert.ok(!/\bimport\s*\(/u.test(main), '离线版仍然含有动态加载模块')
assert.ok(!main.includes('window.preview'), '离线版中存在调试入口')
const icon = await data('shell.svg')
const mark = await data('art/mark.png')
const fullCSS = style.replace(
  /url\(\s*['"]?[^)]*?art\/mark\.png['"]?\s*\)/g,
  () => 'url("data:image/png;base64,' + mark + '")'
)
assert.ok(fullCSS.includes(mark) && !/url\(\s*["']?(?!data:)[.\/]/.test(fullCSS), '离线样式中仍有路径')
const embedded = []
for (const [folder, kind, ext] of [
  ['audio', 'sound', '.mp3'],
  ['art', 'illustration', '.webp'],
]) {
  let count = 0
  for (const name of (await readdir(path.join(input, folder))).sort()) {
    if (!name.endsWith(ext)) continue
    const id = name.slice(0, -ext.length)
    assert.match(id, /^[a-zA-Z0-9_-]+$/)
    embedded.push(
      '<script type="application/octet-stream" id="' +
        kind +
        '-' +
        id +
        '">' +
        (await data(folder + '/' + name)) +
        '</script>'
    )
    count++
  }
  console.log(folder === 'art' ? '画页数量' : '音轨数量', count)
}
const license = await readFile(path.join(root, 'node_modules/three/LICENSE'), 'utf8')
const complete = source
  .replace('./shell.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + fullCSS + '</style>')
  .replace(/<script type="module"[^>]+><\/script>/, '')
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="license-three">' +
      license +
      '</script>\n' +
      embedded.join('\n') +
      '\n<script type="module">' +
      main.replace(/<\/script/gi, '<\\/script') +
      '</script>\n  </body>'
  )
assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(complete))
assert.ok(!/<link\b[^>]*href="\.\//i.test(complete))
await mkdir(path.join(root, '临时'), { recursive: true })
const temp = path.join(root, '临时/即将交付.html')
await writeFile(temp, complete)
await rename(temp, target)
console.log('单页已生成', path.basename(target), (Buffer.byteLength(complete) / 1048576).toFixed(1) + ' MiB')
if (process.env.ISLE_COPY) await copyFile(target, path.resolve(process.env.ISLE_COPY))
