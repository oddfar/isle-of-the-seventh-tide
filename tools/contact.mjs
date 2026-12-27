import { chromium } from 'playwright'
import { readdir, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const [folder = '临时/结局取景', regexp = '.', name = '校样', cols = '3', wide = '480'] = process.argv.slice(2)
const files = (await readdir(folder))
  .filter((f) => /\.(png|webp|jpg)$/i.test(f) && new RegExp(regexp).test(f))
  .sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }))
const dir = path.resolve('临时/校样')
await mkdir(dir, { recursive: true })
const html = path.join(dir, name + '.html')
const images = files.map(
  (f) => '<div><img src="' + pathToFileURL(path.resolve(folder, f)).href + '"><span>' + f + '</span></div>'
)
await writeFile(
  html,
  '<!doctype html><meta charset="UTF-8"><style>body{display:grid;grid-template-columns:repeat(' +
    cols +
    ',1fr);margin:0;background:#0d1a26;color:white}div{display:block;position:relative;}img{width:100%;display:block}span{font:13px sans-serif;display:block;margin:4px}</style>' +
    images.join('')
)
const c = await chromium.launch({ channel: 'chrome', headless: true })
const p = await c.newPage({ viewport: { width: Number(wide) * Number(cols), height: 200 } })
await p.goto(pathToFileURL(html).href)
await p.screenshot({ path: path.join(dir, name + '.png'), fullPage: true })
await c.close()
