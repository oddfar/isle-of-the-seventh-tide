import * as T from 'three'
import { Habitat } from '../../src/flora/fauna/shared'
import { ShoreLife } from '../../src/flora/fauna/shore'
import { Collision } from '../../src/engine/collision'
import { boulders, type Rock } from '../../src/world/ground'
import { height } from '../../src/world/terrain'

declare const process: { argv: string[]; env: Record<string, string | undefined> }
const low = process.argv.includes('低')
const hz = Number(process.env.HZ || 60),
  dt = 1 / hz
const rocks: Rock[] = []
boulders(rocks)
const env = new Habitat(new T.Group(), low)
env.collision = new Collision()
for (const x of rocks) env.collision.circle(x)
const life = new ShoreLife(env),
  focus = new T.Vector3(),
  cam = new T.PerspectiveCamera(88, 1.77, 0.061, 400)
type Member = { position: T.Vector3; flight: number; u: number; v: number; landing: number; cooldown: number }
const flocks = (life as unknown as { flocks: { birds: Member[] }[] }).flocks
const count = hz * Number(process.env.SECONDS_TEST || 430)
const moving = +(process.env.FAST || 0)
for (let side = 0; side < 2; side++) {
  const fl = flocks[side]
  let min = Infinity,
    when,
    peak = 0,
    cause,
    collisions = 0,
    repeat = 0,
    minPlayer = Infinity,
    worldHit = 0,
    speedTotal = 0,
    live = 0
  let closest, rock
  const last = fl.birds.map((b) => b.position.clone())
  for (let i = 0; i < count; ++i) {
    const t = i / hz
    const x = side ? 87.21 + 0.53 * Math.cos(0.74 * t) : -7.98 + 0.69 * Math.cos(0.61 * t)
    const z = side
      ? 16.8 + Math.sin(t * (moving ? 1.86 : 0.68)) * 3.43
      : 10.91 + Math.sin(t * (moving ? 1.81 : 0.71)) * 3.62
    focus.set(x, height(x, z), z)
    env.begin(dt, focus, cam)
    env.shadows.clear()
    life.update(t, dt, 0)
    for (let j = 0; j < fl.birds.length; j++) {
      const b = fl.birds[j],
        p = b.position
      const v = p.distanceTo(last[j]) * hz
      if (v > peak) {
        peak = v
        cause = [i, j, v, b.flight, p.toArray()]
      }
      last[j].copy(p)
      if (b.flight > 0) {
        speedTotal += v
        live++
      }
      if (b.flight === 0 || (b.flight > 0 && b.flight < dt / 4.01)) repeat++
      if (env.collision.inside(p.x, p.y + 0.101, p.z, 0.106)) {
        worldHit++
        if (!rock) rock = [i, j, b.flight, p.toArray()]
      }
      const player = Math.hypot(p.x - x, p.z - z)
      if (p.y < 1.6 && minPlayer > player) {
        minPlayer = player
        closest = [i, j, b.flight, p.toArray()]
      }
      for (let k = 0; k < j; k++) {
        const a = fl.birds[k]
        const gap = p.distanceTo(a.position)
        if (gap < min) {
          min = gap
          when = [i, j, k, b.flight, a.flight, p.toArray(), a.position.toArray()]
        }
        if (gap < 0.19) collisions++
      }
    }
  }
  console.log(
    JSON.stringify({
      side,
      min,
      peak,
      collisions,
      repeat,
      minPlayer,
      worldHit,
      mean: speedTotal / live,
      airRatio: live / count / fl.birds.length,
    })
  )
  if (collisions || worldHit || minPlayer < 0.31 || peak > 14)
    throw Error('海岸群飞出现异常 ' + JSON.stringify({ when, cause, closest, rock }))
}
