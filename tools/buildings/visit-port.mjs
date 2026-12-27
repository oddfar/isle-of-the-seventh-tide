import { makeSession } from '../session.mjs'
import { pinPreview } from './pin-preview.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'

const width = Number(process.env.W || 1152)
const height = Number(process.env.H || Math.round((width * 9) / 16))
const engine = process.env.ENGINE || 'chrome'
const dir = process.env.DIR || '临时/建筑/港口精修/' + engine + '-' + width
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:5177/tools/buildings/quay.html'
const t = await makeSession({ url, dir, width, height, engine })
const { browser, page } = t
try {
  await pinPreview(page)
  await page.goto(url)
  await page.waitForFunction(() => window.around && window.render, null, { timeout: 16000 })
  const stats = await page.evaluate(() => {
    const { island, render } = window
    const reports = {}
    function count(root) {
      let faces = 0,
        draws = 0
      root.traverseVisible((node) => {
        if (node.isSprite) {
          faces += 2
          draws++
          return
        }
        if (!node.isMesh) return
        const g = node.geometry
        const n = Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count) / 3
        const repeat = node.isInstancedMesh ? node.count : g.isInstancedBufferGeometry ? g.instanceCount : 1
        faces += n * repeat
        draws++
        for (const a of Object.values(g.attributes)) {
          if (!a.array.every(Number.isFinite)) throw Error(node.name + ' 顶点无效')
        }
      })
      return { draws, faces }
    }
    const checks = [
      ['stall', '散步夜', '旧鱼市·绢旗与手书'],
      ['cottage', '全屋夜', '潮药小屋·旧挂历与药签'],
      ['boat', '船近夜', '补丁船·艏柱的红布条'],
      ['pier', '临海夜', '搁潮栈桥·浮子'],
      ['east', '东岸夜', '搁潮栈桥·浮子'],
    ]
    for (const [key, view, name] of checks) {
      render(view)
      const model = key === 'east' ? island.eastPier : island.built.get(key)
      const root = model.root
      const paper = root.getObjectByName(name)
      if (!paper) throw Error('缺少模型 ' + name)
      const near = count(root)
      const coords = (t) => {
        model.update(t, 0.68)
        return Array.from(paper.geometry.attributes.position.array)
      }
      const a = coords(1.37),
        b = coords(4.21),
        c = coords(1.37)
      if (!a.every((v, i) => c[i] === v)) throw Error('读档后不能复原 ' + name)
      if (key !== 'cottage' && !b.some((v, i) => Math.abs(a[i] - v) > 0.002)) throw Error('动态细节没有活动 ' + name)
      // 只计模型更新本身的耗时，排除场景绘制、着色器编译和浏览器截图耗时。
      const trials = []
      let frame = 0
      for (let j = 0; j < 7; j++) {
        const start = performance.now()
        for (let i = 0; i < 180; i++) model.update(frame++ / 60, 0.843)
        trials.push((performance.now() - start) / 180)
      }
      trials.sort((a, b) => a - b)
      reports[key] = { ...near, blocks: model.blocks.length, medianMs: +trials[3].toFixed(4) }
    }
    return reports
  })
  console.log('近景模型上限及更新耗时', stats)
  await writeFile(path.join(dir, '开销.json'), JSON.stringify(stats, null, 2))
  const names = process.argv.slice(2)
  if (!names.length)
    names.push(
      '散步',
      '市西',
      '市东',
      '全市夜',
      '后街',
      '旧巷夜',
      '借据',
      '看周',
      '蟹篓',
      '登岛',
      '烟羽',
      '屋前',
      '屋前夜',
      '入户',
      '全屋夜',
      '时钟',
      '灶台夜',
      '桌上',
      '左床',
      '栈桥',
      '临海夜',
      '船侧',
      '泊位',
      '东岸夜'
    )
  for (const name of names) {
    const sig = await page.evaluate((key) => {
      const stats = window.render(key)
      const gl = window.island.renderer.getContext()
      return [stats[0], stats[1], gl.getError()]
    }, name)
    assert.equal(sig[2], 0, name + ' 渲染错误')
    await page.screenshot({ path: path.join(dir, name + '.png') })
    console.log(name, sig[0], sig[1])
  }
  assert.deepEqual(t.issues, [])
  console.log('建筑精修预览通过', engine, width, height)
} finally {
  await browser.close()
}
