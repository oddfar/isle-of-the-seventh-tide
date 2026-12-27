import * as T from 'three'
import { Workshop } from './workshop'
import { passenger, coachLength, coachPivots } from './rail/coach'
import { locomotive } from './rail/engine'
import { platform } from './rail/platform'
import { meadow } from './rail/meadow'
import { atmosphere } from './rail/atmosphere'
import { wheels, coupling } from './rail/rolling'
import { trackZ, trainOffset, type SetPiece } from './rail/shared'

/** 仅在播放站台结局时动态导入本模块。天空、日照、人物与镜头由外层独立管理。 */
export function createTerminus(): SetPiece {
  const root = new T.Group()
  root.name = '归乡 · 第七号月台'
  const train = new T.Group()
  train.name = '归乡号'
  const station = platform(),
    engine = locomotive(),
    field = meadow(),
    air = atmosphere()
  const main = passenger(true),
    tail = passenger(false)
  tail.root.position.x = -coachLength
  const joint = new Workshop('车厢连接', 708)
  coupling(joint, -11.042)
  train.add(main.root, tail.root, joint.finish().root, engine.root)
  const rolling = wheels(train, [...coachPivots, ...coachPivots.map((x) => x - coachLength)])
  root.add(field.root, station.root, train, air.root)
  function update(elapsed: number, time: number) {
    const t = Math.max(0, Math.min(15, elapsed))
    station.update(t, time)
    field.update(t, time)
    air.update(t, time)
    train.position.set(trainOffset(t), 0, trackZ)
    main.update(t, time)
    tail.update(t, time)
    engine.update(t, time)
    rolling(t, time)
  }
  update(0, 0)
  return { root, update }
}
