import test from 'node:test'
import assert from 'node:assert/strict'
import { accessSync } from 'node:fs'
import { scores } from '../src/audio/score'
import { Mixer } from '../src/audio/mixer'
import { Deck } from '../src/listening/deck'
import { Mechanism, afterTrack, records, recordTime, trackAt } from '../src/listening/discs'
import { defaults } from '../src/story/storage'

test('唱片目录覆盖九首游戏配乐，任一唱片都有对应文件和完整的两位时间码', () => {
  assert.equal(records.length, 9)
  assert.deepEqual(new Set(records.map((t) => t.id)), new Set(Object.keys(scores)))
  for (const [i, t] of records.entries()) {
    accessSync('public/audio/' + t.id + '.mp3')
    assert.ok(t.night >= 0 && t.night <= 1)
    assert.equal(t.index, i)
    assert.match(recordTime(t.seconds), /^\d{2}:[0-5]\d$/)
    assert.ok(t.line.length > 8)
    assert.equal(trackAt(i + 9 * 47), i)
    assert.equal(trackAt(i - 9 * 27), i)
  }
  assert.equal(recordTime(121.38), '02:01')
  assert.equal(recordTime(-0.01), '00:00')
})
test('最后一曲可回第一面、重放或停在结尾，上一首也可以绕回', () => {
  assert.equal(afterTrack(8, 0), 0)
  assert.equal(afterTrack(8, 1), 8)
  assert.equal(afterTrack(8, 2), null)
  assert.equal(trackAt(-1), 8)
  for (const i of [1, 2, 4, 7]) {
    assert.equal(afterTrack(i, 0), i + 1)
    assert.equal(afterTrack(i, 1), i)
    assert.equal(afterTrack(i, 2), null)
  }
})
test('换片先抬针，反复切换只落到最后一张。唱盘转速独立于帧率', () => {
  for (const hz of [15, 30, 60, 90, 120, 165]) {
    const p = new Mechanism()
    const run = (n: number, playing: boolean) => {
      for (let i = 0; i < Math.round(hz * n); i++) p.step(1 / hz, playing, false)
    }
    run(2, true)
    assert.equal(p.lift, 0)
    const start = p.angle
    run(9, true)
    const delta = Math.abs(start - p.angle)
    assert.ok(Math.min(delta, Math.abs(delta - 2 * Math.PI)) < 0.0001)
    p.choose(3)
    p.step(1 / hz, false, false)
    assert.equal(p.change, 0)
    assert.ok(p.lift > 0)
    for (const n of [6, 4, 1, 2, 3, 7, 0, 8]) {
      p.choose(n)
      p.step(1 / hz, false, false)
      assert.ok(p.change === 0 || p.lift > 0.96)
    }
    run(1.05, false)
    assert.equal(p.track, 8)
    assert.ok(!p.changing)
    assert.equal(p.lift, 1)
    run(0.5, true)
    assert.equal(p.lift, 0)
    p.choose(4)
    p.step(1 / hz, true, true)
    assert.equal(p.track, 4)
    assert.ok(!p.changing)
  }
})
test('进入静音的潮声室不私自开启声音，暂停与换片时保持进度范围', () => {
  const options = defaults()
  options.muted = true
  const d = new Deck(new Mixer(options))
  d.open()
  assert.equal(d.requested, false)
  d.seek(1.43, true)
  d.finishSeek()
  assert.equal(d.position, 1)
  d.seek(-2)
  assert.equal(d.position, 0)
  d.select(4)
  assert.equal(d.current.id, 'crosswind')
  d.play()
  assert.equal(d.requested, false)
  assert.equal(options.muted, true)
  d.close()
  assert.equal(d.playing, false)
})
test('离开唱片室后迟到的音频启用结果不能让它恢复播放', async () => {
  let done!: (allowed: boolean) => void
  const mixer = new Mixer(defaults())
  mixer.enable = () =>
    new Promise<boolean>((resolve) => {
      done = resolve
    })
  const d = new Deck(mixer)
  d.open()
  assert.equal(d.requested, true)
  d.close()
  done(true)
  await Promise.resolve()
  d.step(1 / 60)
  assert.equal(d.requested, false)
  assert.equal(d.playing, false)
})
