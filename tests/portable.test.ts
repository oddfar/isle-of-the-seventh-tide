import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, check, finish, remember } from '../src/story/model'
import { enterStroll } from '../src/story/stroll'
import { StorageSlot, SAVE_KEY, SWITCH_KEY } from '../src/story/storage'
import { decodeSave, encodeSave, byteLimit } from '../src/story/portable'
import { readyToLaunch } from '../src/skyway/gliding'

const fake = () => {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v)
    },
  }
}
test('备份允许通关、空中与散步，拒绝无关、损坏、错版和过大的文件', () => {
  const s = fresh()
  check(s)
  finish(s, '12211221')
  enterStroll(s)
  s.run.flight = { ...readyToLaunch(), deck: false, y: 26, gate: 3, guide: true }
  const good = encodeSave(s)
  assert.deepEqual(decodeSave(good), JSON.parse(JSON.stringify(s)))
  assert.deepEqual(decodeSave('\uFEFF' + good), decodeSave(good))
  assert.equal(decodeSave(' '.repeat(byteLimit) + good), null)
  assert.equal(decodeSave(good.replace('seventh-tide', 'other')), null)
  assert.equal(decodeSave(good.replace('"format":1', '"format":2')), null)
  assert.equal(decodeSave('{"version":1}'), null)
  assert.equal(decodeSave(good.slice(0, -14)), null)
  s.run.flight.gate = 8
  assert.equal(decodeSave(encodeSave(s)), null)
})
test('手动档替换保留单独备份，后续自动存档不冲掉，换回后可以再换回来', () => {
  const store = fake(),
    slot = new StorageSlot(store)
  const a = fresh(),
    b = fresh()
  remember(a, 'scar')
  remember(b, 'wind')
  assert.equal(slot.load(), null)
  assert.ok(slot.save(a))
  assert.ok(slot.replace(b))
  const prior = store.getItem(SWITCH_KEY)
  remember(b, 'lamp')
  slot.save(b)
  slot.save(b)
  assert.equal(store.getItem(SWITCH_KEY), prior)
  assert.deepEqual(slot.prior()?.memory.clues, ['scar'])
  assert.ok(slot.replace(slot.prior()!))
  assert.deepEqual(slot.prior()?.memory.clues, ['wind', 'lamp'])
  assert.deepEqual(slot.load()?.memory.clues, ['scar'])
})
test('同源另一个页面已有进展时拒绝导入，写入失败时不覆盖当前进度', () => {
  const store = fake(),
    a = new StorageSlot(store),
    b = new StorageSlot(store)
  const x = fresh()
  a.save(x)
  const initial = b.load()!
  remember(x, 'pair')
  a.save(x)
  const raw = store.getItem(SAVE_KEY)
  assert.equal(b.replace(initial), false)
  assert.equal(b.conflict, true)
  assert.equal(store.getItem(SAVE_KEY), raw)
  store.setItem = (k, v) => {
    if (k === SWITCH_KEY) throw Error('空间不足')
    store.values.set(k, v)
  }
  assert.equal(a.replace(initial), false)
  assert.equal(store.getItem(SAVE_KEY), raw)
})

test('暂停后内容不变的请求不重写备份，别的标签页可以正常继续', () => {
  const store = fake(),
    a = new StorageSlot(store)
  const x = fresh()
  assert.ok(a.save(x))
  const b = new StorageSlot(store),
    y = b.load()!
  let writes = 0
  const original = store.setItem
  store.setItem = (k, v) => {
    writes++
    original(k, v)
  }
  assert.ok(a.save(x))
  assert.equal(writes, 0)
  remember(y, 'pair')
  assert.ok(b.save(y))
  assert.ok(writes > 0)
  assert.equal(a.save(x), false)
  assert.ok(a.conflict)
})
