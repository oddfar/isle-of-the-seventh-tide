import * as T from 'three'
import { clamp } from '../engine/math'
import type { Collision } from '../engine/collision'
import type { Bloom } from './meadow'
import { Habitat } from './fauna/shared'
import { StallCat } from './fauna/cat'
import { IslandWings } from './fauna/wings'
import { ShoreLife } from './fauna/shore'

/** 岛上的常住小动物。仅随游戏时钟前进，独立于剧情和读档，均不改变玩家碰撞。 */
export function createWildlife(low = false) {
  const root = new T.Group()
  root.name = '岛上生灵'
  const env = new Habitat(root, low)
  const cat = new StallCat(env)
  const insects = new IslandWings(env)
  const shore = new ShoreLife(env)

  function bind(flora: { blooms: readonly Bloom[] }, collision: Collision) {
    env.collision = collision
    insects.bind(flora.blooms)
  }

  function update(time: number, dt: number, night: number, focus: T.Vector3, camera: T.Camera) {
    dt = clamp(dt, 0, 0.1)
    env.begin(dt, focus, camera)
    env.shadows.clear()
    insects.update(time, dt, night)
    shore.update(time, dt, night)
    cat.update(time, dt, night, camera)
    env.shadows.submit()
  }

  return {
    root,
    bind,
    update,
    contact: () => cat.contact(),
    pet: () => cat.pet(),
    get catPosition() {
      return cat.position
    },
    get catState() {
      return cat.status
    },
  }
}
