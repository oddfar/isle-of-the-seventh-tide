import type { Group } from 'three'
import { Workshop, type Block } from './workshop'
import { structure } from './post/structure'
import { counter, ledger } from './post/counter'
import { machine, mailboxes } from './post/services'
import { Signs, clamp, finishPost } from './post/common'
import { wings } from './post/wings'
import { Mechanism } from './post/movement'

export interface Post {
  root: Group
  blocks: Block[]
  update(time: number, power: number, delivered: number): void
}
export interface Locker {
  root: Group
  blocks: Block[]
  update(time: number, power: number): void
}

/** 正面沿 +Z，地面 y=0，演员由洞穴场景接管。 */
export function createPost(): Post {
  const b = new Workshop('候潮邮局', 751219)
  const signs = new Signs()
  const gear = new Mechanism()
  const clock = structure(b, signs, gear)
  const mouths = mailboxes(b, signs, gear)
  const press = counter(b, signs, gear)
  const sort = wings(b, signs, gear)
  ledger(b, signs)
  const sync = gear.attach(b.root)
  const { root, blocks, light } = finishPost(b, signs)
  function update(time: number, power: number, delivered: number) {
    const u = clamp(delivered)
    const received = mouths(time, clamp(power))
    light(time, power)
    press(u, received)
    sort(time, clamp(power), u, received)
    clock(time, clamp(power))
    sync()
  }
  update(0, 0, 0)
  return { root, blocks, update }
}

/** 轮机单独放置，正面朝 +Z。 */
export function createLocker(): Locker {
  const b = new Workshop('候潮发电机', 2346)
  const signs = new Signs(768, 288)
  const gear = new Mechanism()
  const run = machine(b, signs, gear)
  const sync = gear.attach(b.root)
  const { root, blocks, light } = finishPost(b, signs)
  function update(time: number, power: number) {
    const surge = run(time, clamp(power))
    light(time, power, surge)
    sync()
  }
  update(0, 0)
  return { root, blocks, update }
}
