import * as T from 'three'
import { Habitat } from '../../src/flora/fauna/shared'
import { ShoreLife } from '../../src/flora/fauna/shore'
import { IslandWings } from '../../src/flora/fauna/wings'
import { createSilverSchool } from '../../src/flora/fauna/silver-school'
import { Collision } from '../../src/engine/collision'
import { boulders, type Rock } from '../../src/world/ground'
import { surface } from '../../src/world/terrain'
import { locations } from '../../src/world/atlas'
import { growIsland, type Trunk } from '../../src/world/forest'

declare const process: { argv: string[]; env: Record<string, string | undefined> }
const low = process.argv.includes('低')
const hz = Number(process.env.HZ || 24)
const dt = 1 / hz
const rocks: Rock[] = [],
  trees: Trunk[] = []
boulders(rocks)
const env = new Habitat(new T.Group(), low)
env.collision = new Collision()
for (const x of rocks) env.collision.circle(x)
const flora = growIsland(trees, low)
for (const x of trees) env.collision.circle(x, '树木')
const life = new ShoreLife(env),
  school = createSilverSchool(),
  wings = new IslandWings(env)
wings.bind(flora.blooms)
const fish = school.root.children[0] as T.InstancedMesh
const mesh = (name: string) => env.root.getObjectByName(name) as T.InstancedMesh
const focus = new T.Vector3(),
  cam = new T.PerspectiveCamera(31, 1.77, 0.061, 400)
const p = new T.Vector3(),
  target = new T.Vector3(),
  eye = new T.Vector3(),
  m = new T.Matrix4()
function location(o: T.InstancedMesh, j: number) {
  o.getMatrixAt(j, m)
  p.setFromMatrixPosition(m)
  return p
}
function pos(x: number, z: number, y = surface(x, z)) {
  focus.set(x, y, z)
  env.begin(dt, focus, cam)
  env.shadows.clear()
}
const birds = mesh('金眶鸻 · 背羽')
let blocked = 0,
  passed = 0,
  worst = 0,
  longest = 0,
  peak = 0,
  near = 999
let close: unknown
const frames = hz * Number(process.env.SECONDS_TEST || 36)
cam.position.set(-8.81, 2.56, 13.3)
cam.lookAt(-11, 0.023, 9.79)
cam.rotateX(-0.114)
for (let i = 0; i < frames; i++) {
  const t = i / hz
  const side = Math.sin(0.73 * t)
  pos(-6.411 + 1.041 * side, 10.19 + 0.78 * Math.cos(0.58 * t))
  life.update(t, dt, 0)
  school.update(t, 0, focus)
  let hits = 0
  for (let b = 0; b < birds.count; b++) {
    const q = location(birds, b)
    const gap = q.distanceTo(cam.position)
    if (gap < near) {
      near = gap
      close = { t, b, p: q.toArray() }
    }
    if (q.y < 0.3) continue
    q.project(cam)
    if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) continue
    eye.copy(q)
    passed++
    for (let j = 0; j < fish.count; j++) {
      location(fish, j).project(cam)
      if (Math.hypot((eye.x - p.x) * cam.aspect, eye.y - p.y) < 0.135) hits++
    }
  }
  worst = Math.max(worst, hits)
  if (hits) {
    blocked++
    peak = Math.max(peak, ++longest)
  } else longest = 0
}
console.log(
  '摸鱼镜头 · 鸻鸟',
  JSON.stringify({ low, frames, passed, blocked, worst, near, close, longest: peak / hz })
)

const moth = mesh('灰月蛾 · 羽状触角')
const { bell } = locations
const bellObject = flora.root.getObjectByName('风铃 · 贝纹')!
let flight = 0,
  nearest = 2,
  bellHits = 0
for (let i = 0; i < frames; i++) {
  const t = i / hz
  cam.position.set(0.35, 3.8, -0.81)
  cam.lookAt(2.9, 4.24, -2.05)
  pos(1.23, -1.7)
  const ring = 0.5 + 0.5 * Math.sin(t)
  flora.update(t, 1, ring, focus, cam)
  wings.update(t, dt, 1)
  bellObject.getWorldPosition(target)
  for (let j = 0; j < moth.count; j++) {
    const q = location(moth, j)
    if (Math.hypot(q.x - bell[0], q.z - bell[1]) > 1.3) continue
    const d = q.distanceTo(target)
    flight++
    nearest = Math.min(nearest, d)
    if (d < 0.207) bellHits++
  }
}
console.log('夜铃 · 灰月蛾', { flight, nearest, bellHits })

const dragon = mesh('湖面 · 红蜻蜓')
const stations = [
  [28.96, -15.91],
  [34.17, -21.04],
  [39.24, -10.07],
  [42.64, -14.28],
  [32.21, -11.54],
]
let faces = 0,
  maxTri = 0,
  seen = 0,
  mismatch = 0,
  players = 0
for (let i = 0; i < frames; i++) {
  const t = i / hz
  const [x, z] = stations[Math.floor((i / frames) * stations.length)]
  cam.position.set(36.5, 6.1, -16)
  cam.lookAt(x, 2.76, z)
  pos(x + 0.51 * Math.sin(1.88 * t), z + 0.53 * Math.cos(1.38 * t), 1.44)
  wings.update(t, dt, 0)
  const glass = mesh('湖面 · 蜻蜓薄翼')
  if (dragon.count * 4 !== glass.count) mismatch++
  for (let j = 0; j < dragon.count; j++) {
    const q = location(dragon, j)
    seen++
    if (Math.hypot(q.x - focus.x, q.z - focus.z) < 0.27 && q.y < focus.y + 1.71) players++
  }
  faces = dragon.geometry.index!.count / 3 + (glass.geometry.index!.count * 4) / 3
  maxTri = Math.max(maxTri, faces * dragon.count)
}
console.log('湖面 · 红蜻蜓', { seen, faces, maxTri, mismatch, players })
if (!flight || !seen || players || mismatch || bellHits || worst > 2 || peak > hz * 0.45)
  throw Error('近景动物检查未通过')
