import test from 'node:test'
import assert from 'node:assert/strict'
import { type Save, fresh, rewind, restart, knows, freedomReady, has, boards, deadCount } from '../src/story/model'
import { apply, dialogueFor, reach, resumeAction } from '../src/story/journey'
import { act, end, show, type Action, type SceneID } from '../src/story/dialogue'
import { type Site } from '../src/world/atlas'
import { fateIds, originalTree } from '../src/story/endings'
import { mainGoals } from '../src/story/targets'
import { readSave, StorageSlot, SAVE_KEY } from '../src/story/storage'

/** 通过同一份显示给玩家的选项文字推进，检查对话分支与数据，而非直接跳到目标阶段。 */
function drive(s: Save, action: Action, options: string[] = []) {
  for (let n = 0; n < 18; n++) {
    const response = apply(s, action)
    if (response.challenge === 'fishing') {
      action = show('catch')
      continue
    }
    if (response.challenge === 'bells') {
      action = show('codeWin')
      continue
    }
    if (!response.scene) return
    const scene = dialogueFor(response.scene, s)
    assert.ok(scene.lines.length > 0, response.scene)
    if (scene.options.length) {
      const label = options.shift()
      const i = scene.options.find((o) => label && o.title.includes(label))
      assert.ok(i, '缺选项 ' + label + '，场景 ' + response.scene + '，可选 ' + scene.options.map((o) => o.title))
      action = i.action
    } else action = scene.next
  }
  assert.fail('对话循环')
}
function go(s: Save, p: Site, ...options: string[]) {
  drive(s, reach(s, p), options)
}
function toGift(s: Save) {
  go(s, 'coconut')
  assert.equal(s.run.stage, 'gift')
}
function toCamp(s: Save) {
  toGift(s)
  go(s, 'granny', '自己去捉')
  go(s, 'fish', '摸鱼')
  assert.ok(has(s, 'fish'))
  go(s, 'fire')
  assert.equal(has(s, 'fish'), false)
  assert.equal(s.run.stage, 'camp')
}
function toTrust(s: Save) {
  toCamp(s)
  go(s, 'shore', '岸边过夜')
  go(s, 'meet')
  assert.equal(s.run.stage, 'trust')
}
function toHome(s: Save) {
  toTrust(s)
  go(s, 'trust', '握住')
  assert.equal(s.run.stage, 'home')
}
function toHunt(s: Save) {
  toHome(s)
  go(s, 'indoor', '准备木筏')
  go(s, 'timber')
  go(s, 'plank')
  assert.equal(boards(s), 2)
  assert.equal(s.run.stage, 'hunted')
}
function toSail(s: Save) {
  toHunt(s)
  drive(s, show('backpack'), ['点火'])
  assert.equal(s.run.stage, 'sail')
  assert.equal(boards(s), 0)
}
function toFork(s: Save) {
  toSail(s)
  go(s, 'drift', '跳下去')
  go(s, 'note')
  assert.equal(s.run.stage, 'fork')
}

test('原作七处分支，所有节点唯一可达，八死一生', () => {
  const seen = new Set<string>(),
    leaves: string[] = []
  function visit(id: string) {
    assert.ok(!seen.has(id))
    seen.add(id)
    const chain = originalTree[id as keyof typeof originalTree]
    if (chain)
      chain.forEach((v, i) => {
        assert.equal(id + String(i + 1), v)
        visit(v)
      })
    else leaves.push(id)
  }
  visit('1')
  assert.equal(seen.size, 16)
  assert.equal(leaves.length, 9)
  assert.deepEqual(leaves.sort(), fateIds.filter((id) => /^\d+$/.test(id)).sort())
})
test('烤鱼死亡，回溯改口，线索不消失，背包回到当时', () => {
  const s = fresh()
  go(s, 'bell')
  toGift(s)
  go(s, 'granny', '吃掉')
  assert.equal(s.result, '11')
  assert.equal(deadCount(s.memory), 1)
  rewind(s)
  assert.ok(knows(s, 'wind'))
  assert.ok(has(s, 'chime'))
  assert.ok(has(s, 'coconut'))
  assert.match(dialogueFor('granny', s).lines[0].text, /上回/)
  go(s, 'granny', '吃掉')
  rewind(s)
  assert.equal(s.memory.deaths['11'], 2)
  assert.equal(s.memory.tides, 3)
  go(s, 'granny', '自己去捉')
  assert.equal(s.run.stage, 'fish')
  restart(s)
  assert.equal(s.run.bag.length, 0)
  assert.ok(knows(s, 'wind'))
  assert.equal(s.memory.tides, 4)
})
test('原稿所有分支在同一存档中可回溯后重选', () => {
  const s = fresh()
  toCamp(s)
  go(s, 'brush', '睡下')
  assert.equal(s.result, '121')
  rewind(s)
  go(s, 'shore', '岸边过夜')
  assert.equal(s.run.stage, 'rush')
  drive(s, end('tide'))
  rewind(s)
  assert.equal(s.run.stage, 'camp')
  assert.ok(!has(s, 'chime'))
  go(s, 'shore', '岸边过夜')
  go(s, 'meet')
  go(s, 'woman', '跟着')
  assert.equal(s.result, '1222')
  rewind(s)
  go(s, 'trust', '握住')
  go(s, 'indoor', '留在岛上')
  assert.equal(s.result, '12212')
  rewind(s)
  assert.equal(s.run.stage, 'decide')
  assert.ok(has(s, 'match'))
  go(s, 'indoor', '准备木筏')
  go(s, 'timber')
  go(s, 'plank')
  for (const [text, ending] of [
    ['蜡烛', '122111'],
    ['小刀', '122113'],
    ['刀', '122113'],
  ]) {
    drive(s, show('backpack'), [text])
    assert.equal(s.result, ending)
    rewind(s)
    assert.equal(boards(s), 2)
  }
  drive(s, show('backpack'), ['打火机'])
  go(s, 'boat', '登上')
  assert.equal(s.result, '1221121')
  rewind(s)
  go(s, 'drift', '跳下去')
  go(s, 'note')
  go(s, 'right')
  assert.equal(s.result, '12211222')
  rewind(s)
  go(s, 'left')
  assert.equal(s.result, '12211221')
  assert.equal(s.history.length, 7)
})
test('从空白记录不死亡、不做支线，普通离岛', () => {
  const s = fresh()
  toFork(s)
  go(s, 'left')
  assert.equal(s.result, '12211221')
  assert.equal(s.memory.tides, 1)
  assert.equal(deadCount(s.memory), 0)
})
test('物证、口信和七声铜铃可在首次登岛解锁三个隐藏结局', () => {
  const s = fresh()
  go(s, 'bell')
  go(s, 'desk')
  go(s, 'mirror')
  go(s, 'cape')
  go(s, 'fisher')
  go(s, 'lens')
  go(s, 'lightDoor')
  go(s, 'fisher')
  go(s, 'stones')
  go(s, 'shrineBell', '敲铃')
  go(s, 'girl')
  go(s, 'cove')
  go(s, 'girl')
  toTrust(s)
  go(s, 'woman', '小满')
  go(s, 'girl')
  go(s, 'trust', '握住')
  go(s, 'indoor', '旧斗篷', '接过钥匙')
  assert.equal(s.result, 'keeper')
  rewind(s)
  assert.ok(freedomReady(s))
  go(s, 'mirror', '让给她')
  assert.equal(s.result, 'exchange')
  rewind(s)
  go(s, 'indoor', '准备木筏')
  go(s, 'plank')
  go(s, 'logbook', '取走')
  drive(s, show('backpack'), ['打火机'])
  go(s, 'drift', '跳下去')
  go(s, 'note')
  go(s, 'left', '牵住')
  assert.equal(s.result, 'dawn')
})
test('意外在追逐演出前刷新，下次进入能继续', () => {
  const s = fresh()
  toHome(s)
  go(s, 'indoor', '准备木筏')
  apply(s, act('timber'))
  apply(s, act('plank'))
  const copy = readSave(JSON.stringify(s))!
  assert.equal(copy.run.stage, 'wood')
  drive(copy, resumeAction(copy))
  assert.equal(copy.run.stage, 'hunted')
  drive(copy, show('backpack'), ['打火机'])
  assert.equal(copy.run.stage, 'sail')
})
test('本机持久化、格式保护、备份恢复、多标签页保护', () => {
  const store = new Map<string, string>()
  const local = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
  const a = new StorageSlot(local),
    s = fresh()
  assert.equal(a.load(), null)
  assert.ok(a.save(s))
  const b = new StorageSlot(local),
    s2 = b.load()!
  assert.equal(s2.run.stage, 'beach')
  toCamp(s)
  assert.ok(a.save(s))
  assert.equal(b.save(s2), false)
  assert.equal(b.conflict, true)
  const c = new StorageSlot(local)
  assert.equal(c.load()!.run.stage, 'camp')
  store.set(SAVE_KEY, '{"version":1,"run":')
  const d = new StorageSlot(local)
  assert.equal(d.load()!.run.stage, 'beach')
  assert.ok(d.recovered)
  const malformed = fresh()
  malformed.run.anchor.x = 1e9
  assert.equal(readSave(JSON.stringify(malformed)), null)
  assert.equal(readSave('null'), null)
  assert.equal(new StorageSlot(null).save(s), false)
})

test('拆船板前翻日记要先读到正文，翻完仍能取走木板', () => {
  const s = fresh()
  s.run.stage = 'wood'
  const front = dialogueFor('logbook', s)
  const open = front.options.find((c) => c.title === '先翻日记')
  assert.ok(open)
  const result = apply(s, open.action)
  assert.ok(result.scene)
  assert.equal(knows(s, 'diary'), false)
  const diary = dialogueFor(result.scene, s)
  assert.equal(diary.lines.length, 4)
  assert.ok(diary.lines.some((l) => l.text.includes('就让她一直活在今天吧')))
  apply(s, diary.next)
  assert.ok(knows(s, 'diary'))
  assert.equal(boards(s), 0)
  go(s, 'logbook', '取走')
  assert.ok(has(s, 'boardWreck'))
  assert.equal(boards(s), 1)
})
