import * as T from 'three'
import { Habitat } from '../../src/flora/fauna/shared'
import { ShoreLife } from '../../src/flora/fauna/shore'
import { surface } from '../../src/world/terrain'
import { Collision } from '../../src/engine/collision'
import { boulders, type Rock } from '../../src/world/ground'

declare const process: { argv: string[]; env: Record<string, string | undefined> }
const low = process.argv.includes('低')
const hz = Number(process.env.HZ || 60),
  dt = 1 / hz
const rocks: Rock[] = []
boulders(rocks)
const env = new Habitat(new T.Group(), low),
  life = new ShoreLife(env)
env.collision = new Collision()
for (const rock of rocks) env.collision.circle(rock)
const f = new T.Vector3(),
  cam = new T.PerspectiveCamera(88, 1.77, 0.06, 300)
const point = new T.Vector3(),
  mx = new T.Matrix4(),
  origin = new T.Vector3()
const mesh = (name: string) => env.root.getObjectByName(name) as T.InstancedMesh
const feet = mesh('金眶鸻 · 趾爪'),
  bodies = mesh('金眶鸻 · 背羽'),
  beaks = mesh('金眶鸻 · 觅食')
const crabs = mesh('潮蟹 · 甲壳'),
  toes = mesh('潮蟹 · 步足'),
  plumes = mesh('金眶鸻 · 飞羽')
function support(m: T.InstancedMesh, index: number) {
  const pos = m.geometry.attributes.position
  m.getMatrixAt(index, mx)
  let min = Infinity
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mx)
    const dh = point.y - surface(point.x, point.z)
    min = Math.min(min, dh)
  }
  return min
}
function location(m: T.InstancedMesh, index: number, out = origin) {
  m.getMatrixAt(index, mx)
  return out.setFromMatrixPosition(mx)
}
function describe(mm: number[]) {
  mm.sort((a, b) => a - b)
  return [mm.length, ...[0, 0.01, 0.5, 0.95, 1].map((p) => Math.round(mm[Math.floor(p * (mm.length - 1))] * 1000))]
}
let t = 0
function advance() {
  t += dt
  env.begin(dt, f, cam)
  env.shadows.clear()
  life.update(t, dt, 0)
  env.shadows.submit()
}
const report = []
for (const side of ['西', '东']) {
  const x = side === '西' ? -4.5 : 84,
    z = side === '西' ? 9.63 : 15.64
  f.set(x, surface(x, z), z)
  cam.position.set(x + (side === '西' ? 4 : -4), 3.64, z)
  cam.lookAt(x + (side === '西' ? -5 : 5), 0.3, z)
  const perch: number[] = [],
    birdSupport: number[] = [],
    beakDepth: number[] = [],
    shellFoot: number[] = [],
    shellDepth: number[] = []
  let minGap = 40,
    rock = 0,
    stuck = 0
  for (let j = 0; j < hz * 15; j++) {
    advance()
    if (j % 3) continue
    for (let i = 0; i < bodies.count; i++) {
      const p = location(bodies, i).clone()
      const a = support(feet, 2 * i),
        b = support(feet, 2 * i + 1)
      birdSupport.push(Math.min(a, b))
      perch.push(a, b)
      beakDepth.push(support(beaks, i))
      if (env.collision.inside(p.x, p.y, p.z, 0.103)) rock++
      for (let k = 0; k < i; k++) minGap = Math.min(minGap, p.distanceTo(location(bodies, k)))
    }
    for (let i = 0; i < crabs.count; i++) {
      const p = location(crabs, i).clone()
      if (env.collision.inside(p.x, p.y, p.z, 0.096)) stuck++
      let heel = Infinity
      for (let k = 0; k < 8; k++) {
        const h = support(toes, i * 8 + k)
        heel = Math.min(heel, h)
        shellFoot.push(h)
      }
      shellDepth.push(heel)
    }
  }
  const last: T.Vector3[] = [],
    flight: number[] = [],
    travel: number[] = []
  let minPlayer = 30,
    airGap = 30,
    high = -1,
    allUp = 0,
    counts = 0
  f.x = side === '西' ? -7.21 : 87.18
  for (let j = 0; j < hz * 7; j++) {
    advance()
    counts = Math.max(counts, bodies.count)
    if (plumes.count === bodies.count * 2) allUp++
    let flying = 0
    for (let i = 0; i < bodies.count; i++) {
      const p = location(bodies, i).clone()
      if (p.y > 0.41) flying++
      for (let k = 0; k < i; k++) airGap = Math.min(airGap, p.distanceTo(location(bodies, k)))
      if (last[i]) travel.push(p.distanceTo(last[i]) / dt)
      last[i] = p
      high = Math.max(p.y, high)
      minPlayer = Math.min(minPlayer, Math.hypot(f.x - p.x, f.z - p.z))
    }
    flight.push(flying)
  }
  report.push({
    side,
    low,
    hz,
    counts,
    minPlayer,
    minGap,
    airGap,
    high,
    rock,
    stuck,
    flight: Math.max(...flight),
    allUp,
    landed: flight[flight.length - 1] === 0,
    peakSpeed: Math.max(...travel),
    feet: describe(perch),
    perch: describe(birdSupport),
    beak: describe(beakDepth),
    toes: describe(shellFoot),
    shell: describe(shellDepth),
  })
}
for (const m of report) {
  console.log(JSON.stringify(m))
  if (m.rock || m.stuck || m.counts < 2 || m.flight !== m.counts || !m.allUp || !m.landed)
    throw Error('鸟群起落不稳定')
  if (m.perch[1] < -3 || m.perch[5] > 3 || m.shell[1] < -3 || m.shell[5] > 3) throw Error('足尖脱离沙面')
  if (m.beak[1] > 0) throw Error('鸻鸟无法啄到沙中食物')
}
