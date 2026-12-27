import * as T from 'three'
import { createBuilding } from '../../src/buildings/index'
import { growIsland, type Trunk } from '../../src/world/forest'
import { boulders, type Rock } from '../../src/world/ground'
import { surface } from '../../src/world/terrain'
import { locations } from '../../src/world/atlas'
import { Collision } from '../../src/engine/collision'
import { TAU, type XZ } from '../../src/engine/math'
import { Player } from '../../src/engine/player'
import { createWildlife } from '../../src/flora/wildlife'

declare const process: { argv: string[]; env: Record<string, string | undefined> }

function check(test: unknown, msg: string) {
  if (!test) throw Error(msg)
}
const walls = new Collision()
const trunks: Trunk[] = [],
  rocks: Rock[] = []
const low = process.argv.includes('低')
const flora = growIsland(trunks, low),
  wildlife = createWildlife(low)
boulders(rocks)
for (const r of rocks) walls.circle(r)
for (const t of trunks) walls.circle(t, '树木')
const [sx, sz] = locations.stall,
  [fx, fz] = locations.fisher
walls.structure({ x: sx, z: sz, y: surface(sx, sz), yaw: 0.15 }, createBuilding('stall').blocks, '鱼摊')
walls.circle({ x: fx, z: fz, base: surface(fx, fz), top: surface(fx, fz) + 1.55, radius: 0.276 }, '人物')
wildlife.bind(flora, walls)
const player = new Player(walls)
const f = player.pos,
  cat = wildlife.catPosition,
  home = cat.clone()
const camera = new T.PerspectiveCamera(54, 1.77, 0.062, 374)
const dt = 1 / Number(process.env.HZ || 60)
let clock = 0,
  steps = 0,
  penetrations = 0,
  nearest = 10
let scene = '',
  cause = ''
const xy = (p: T.Vector3) => [+p.x.toFixed(3), +p.z.toFixed(3)]
const gap = (p: T.Vector3, q: T.Vector3) => Math.hypot(p.x - q.x, p.z - q.z)
const visible = (p: T.Vector3) => !walls.inside(p.x, p.y + 0.23, p.z, 0.218)
function run(seconds: number, move?: () => void) {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    move?.()
    clock += dt
    camera.position.copy(f)
    camera.position.y += 1.67
    camera.position.z += 3.8
    camera.lookAt(cat)
    wildlife.update(clock, dt, 0, f, camera)
    if (!visible(cat)) penetrations++
    const d = gap(cat, f)
    if (d < nearest) {
      nearest = d
      cause = JSON.stringify([scene, clock, xy(f), xy(cat), state(), player.speed])
    }
    ++steps
    if (!Number.isFinite(cat.x + cat.y + cat.z) || Math.abs(cat.y - surface(cat.x, cat.z)) > 1e-4)
      throw Error('猫未站在地面')
  }
}
function land(at: XZ) {
  player.teleport(at, 0)
  wildlife.update(clock, 0, 0, f, camera)
}
const state = () => wildlife.catState
const greet: XZ = [71.37, 9.53]
function initial() {
  land([0, 0])
  land([home.x, home.z + 5.9])
}
initial()
run(0.24)
check(state() === '趴睡', '猫在鱼摊向阳处入睡失败')
run(15.56)
check(state() === '洗脸', '午睡后未抬爪洗脸')
initial()
land(greet)
run(0.53)
check(state() === '打哈欠', '玩家接近后没有打哈欠')
check(wildlife.contact() && wildlife.pet(), '摸猫触发失败')
check(!wildlife.pet(), '不能在抚摸期间再次触发')
run(0.71)
check(Math.abs(gap(cat, f) - 0.637) < 0.00001, '掌心与猫头未能对齐')
run(1.81)
check(state() === '陪走', '抚摸后未陪走')
land([0, 0])
check(!wildlife.contact(), '离开场景仍可触发')
initial()
land(greet)
check(wildlife.pet(), '走开取消前未能触发')
run(0.43)
run(0.14, () => player.update(dt, { forward: 1, right: 0, jump: false, fast: false, heading: Math.PI }))
check(state() !== '蹭手', '移动未取消抚猫')
initial()
run(0.72, () => player.update(dt, { forward: 1, right: 0, jump: false, fast: true, heading: 0 }))
check(state() === '受惊', '冲向小猫时未能受惊')
land([home.x - 4, home.z + 6])
run(9)
check(gap(cat, home) < 0.21, '受惊后未回到鱼摊')
initial()
land(greet)
f.y += 0.21
wildlife.update(clock, 0, 0, f, camera)
check(!wildlife.contact(), '空中不应触发互动')
initial()
const travel: {
  degrees: number
  speeds: number
  max: number
  end: number
  state: string
  position: number[]
  focus: number[]
}[] = []
const samples = Number(process.env.CASES || 24)
for (const speeds of [0.49, 1]) {
  for (let i = 0; i < samples; ++i) {
    scene = String(i) + '/' + speeds + '迎接'
    initial()
    land(greet)
    run(0.46)
    check(wildlife.pet(), '触发陪走失败')
    run(2.49)
    const heading = (TAU * i) / samples
    scene = String(i) + '/' + speeds + '陪走'
    let max = 0
    run(8.7 / (3.34 * speeds), () => {
      player.update(dt, { forward: speeds, right: 0, jump: false, fast: false, heading })
      max = Math.max(max, gap(home, cat))
    })
    scene = String(i) + '/' + speeds + '回家'
    land([home.x - 4, home.z + 6.6])
    run(11.25)
    travel.push({
      degrees: Math.round((heading * 180) / Math.PI),
      speeds,
      max: +max.toFixed(2),
      end: +gap(home, cat).toFixed(2),
      state: state(),
      position: xy(cat),
      focus: xy(f),
    })
  }
}
const failed = travel.filter((a) => a.end > 0.185)
console.log(
  JSON.stringify({
    low,
    dt,
    steps,
    penetrations,
    nearest,
    cause,
    followTests: travel.length,
    followed: travel.filter((t) => t.max > 2).length,
    farthest: Math.max(...travel.map((a) => a.max)),
    failures: failed.length,
    failed: failed.slice(0, 8),
  })
)
check(nearest > 0.479, '猫和人物的水平间距过小')
check(penetrations === 0, '猫穿入碰撞体')
check(!failed.length, '存在未能返回鱼摊的路线')
