import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fateIds, type Ending } from '../src/story/endings'
import { check, finish, fresh, restart, type Save } from '../src/story/model'
import { enterStroll } from '../src/story/stroll'
import { captureEnd, lookupEnd, projection } from '../src/story/replay'
import { readSave } from '../src/story/storage'

function load(name: string) {
  const raw = readFileSync(new URL('./存档/重看-' + name + '.json', import.meta.url), 'utf8')
  const s = readSave(raw)
  assert.ok(s, '无法读取浏览器留档 ' + name)
  return s
}

test('真实十五条路线都有可重看的演出，播放副本与槽位、历史和每一段留影相互独立', () => {
  const played = new Set<Ending>()
  for (const name of ['原作十场', '替潮', '引航', '清晨', '落戳']) {
    const s = load(name),
      before = JSON.stringify(s)
    for (const id of fateIds) {
      const recorded = lookupEnd(s, id)
      if (!recorded) continue
      played.add(id)
      const sample = projection(s, id)!
      assert.equal(sample.data.result, id)
      assert.equal(sample.phase, recorded.phase)
      assert.equal(sample.climate, recorded.climate)
      assert.equal(sample.data.memory.tides, recorded.tide)
      const run = sample.data.run
      run.bag.length = 0
      run.anchor.x += 3
      if (run.below) {
        run.below.drum[0]++
        run.below.anchor.x += 4
      }
      if (run.sailing) run.sailing.yaw += 0.3
      sample.data.history.length = 0
      sample.data.memory.clues.length = 0
      sample.data.memory.deaths[id] = 72
      assert.equal(JSON.stringify(s), before)
    }
  }
  assert.deepEqual([...played].sort(), [...fateIds].sort())
})

test('同一结局只替换该段的最近现场，回溯和重新登岛不会清除留影', () => {
  const s = fresh()
  check(s)
  captureEnd(s, s.run.anchor, 0.15, 'clear')
  assert.equal(s.memory.reels, undefined)
  finish(s, '11')
  captureEnd(s, s.run.anchor, 0.3, 'mist')
  restart(s)
  const a = lookupEnd(s, '11')!
  assert.equal(a.climate, 'mist')
  assert.equal(a.tide, 1)
  s.run.anchor.x = 2.2
  finish(s, '11')
  captureEnd(s, s.run.anchor, 0.27, 'rain')
  s.run.anchor.x = 4.2
  restart(s)
  const b = lookupEnd(s, '11')!
  assert.equal(b.tide, 2)
  assert.equal(b.run.anchor.x, 2.2)
  assert.deepEqual(Object.keys(s.memory.reels!), ['11'])
  assert.equal(s.memory.deaths['11'], 2)
  assert.ok(readSave(JSON.stringify(s)))
})

test('旧档只能复播仍有现场的结局，散步保留的结局也可以重看', () => {
  const s = load('原作十场')
  delete s.memory.reels
  assert.ok(readSave(JSON.stringify(s)))
  assert.equal(projection(s, '11'), undefined)
  assert.ok(projection(s, '12211221'))
  enterStroll(s)
  const live = JSON.stringify(s)
  const film = projection(s, '12211221')!
  assert.equal(film.data.stroll, undefined)
  assert.equal(film.data.run.stage, 'fork')
  assert.equal(JSON.stringify(s), live)
})

test('损坏、跨场景或不属于该轮的留影不能写进进度', () => {
  const changed = (modify: (s: Save) => void, name = '原作十场') => {
    const s = load(name)
    modify(s)
    assert.equal(readSave(JSON.stringify(s)), null)
  }
  changed((s) => {
    s.memory.reels!['11']!.tide = s.memory.tides + 1
  })
  changed((s) => {
    s.memory.reels!['11']!.phase = -1
  })
  changed((s) => {
    s.memory.reels!['11']!.run.anchor.x = 360
  })
  changed((s) => {
    s.memory.deaths['11'] = 0
  })
  changed((s) => {
    delete s.memory.reels!.ferryman!.run.sailing
  }, '引航')
  changed((s) => {
    delete s.memory.reels!.letter!.run.below
  }, '落戳')
})
