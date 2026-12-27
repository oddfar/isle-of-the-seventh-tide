import { makeSession } from './session.mjs'
import assert from 'node:assert/strict'
const t = await makeSession({
  url: process.env.ISLE_URL || 'http://127.0.0.1:4188/',
  dir: process.env.DIR || '临时/首轮',
})
const { load, shot, cmd, page, next, waitMode, press, advance, choose, main, waitSettled } = t
try {
  await load()
  await shot('01-标题')
  await cmd('new')
  await shot('02-初醒')
  await advance()
  await waitMode('play')
  await shot('03-沙滩')
  await press('f')
  await shot('04-椰子')
  await advance()
  await waitMode('play')
  await shot('05-见人')
  await main()
  await shot('06-婆婆')
  await next()
  await shot('07-初见')
  await advance()
  await shot('08-给鱼')
  await choose(1)
  await waitMode('end')
  await shot('09-死因', 1200)
  await cmd('rewind')
  await waitMode('play')
  await main()
  await press('f')
  await shot('10-区别')
  assert.match(await t.line(), /上回/)
  await advance()
  await choose(2)
  await advance()
  await waitMode('play')
  assert.equal((await t.state()).stage, 'fish')
  await shot('11-谢绝')
  await page.reload()
  await t.ready()
  await shot('12-续玩入口')
  await cmd('continue')
  await waitMode('play')
  await shot('13-读档')
  assert.equal((await t.state()).stage, 'fish')
  await press('p')
  await shot('14-暂停')
  await cmd('map')
  await shot('15-地图')
  await cmd('notes')
  await shot('16-手记')
  await cmd('archive')
  await shot('17-档案')
  await press('Escape')
  await cmd('settings')
  await shot('18-设置')
  await cmd('back')
  await cmd('resume')
  await main(true)
  await shot('19-鱼群')
  await press('f')
  await advance()
  await choose(1)
  await shot('20-捉鱼')
  for (let i = 0; i < 6 && (await t.mode()) === 'fishing'; i++) await press('f', 261)
  await advance()
  await waitMode('play')
  await shot('21-收获')
  assert.equal((await t.state()).stage, 'cook')
  console.log(
    '已载入音频',
    await page.evaluate(() => [
      window.preview.game.audio.status,
      window.preview.game.audio.loaded,
      window.preview.game.audio.errors,
    ])
  )
  assert.deepEqual(t.issues, [])
} catch (e) {
  await shot('失败')
  throw e
} finally {
  await t.browser.close()
}
