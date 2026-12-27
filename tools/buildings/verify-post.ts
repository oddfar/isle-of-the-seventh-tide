import * as T from 'three'
import { createPostwoman } from '../../src/actors/postwoman'
import { createPost, createLocker } from '../../src/buildings/post'
import { boxCenters } from '../../src/buildings/post/services'
import { Collision } from '../../src/engine/collision'
import { FollowCamera } from '../../src/engine/camera'
import { Player } from '../../src/engine/player'
import { gap, type XZ } from '../../src/engine/math'
import { floorY, locker, marks, post, prepareFloor, quay, roomFactor, waterHigh } from '../../src/cavern/layout'
import { geology } from '../../src/cavern/stone'
import { relics } from '../../src/cavern/relics'

function check(test: unknown, why: string) {
  if (!test) throw new Error(why)
}
prepareFloor()
const office = createPost(),
  engine = createLocker()
const solids = new Collision(floorY, () => waterHigh)
geology(solids, false)
if (typeof document !== 'undefined') relics(solids)
for (const [site, center] of [
  [office, post],
  [engine, locker],
] as const) {
  const x = center[0],
    z = center[1],
    y = floorY(x, z)
  site.root.position.set(x, y, z)
  site.root.updateMatrixWorld(true)
  solids.structure({ x, y, z, yaw: 0 }, site.blocks, site.root.name)
  for (const block of site.blocks) check(block.w > 0 && block.d > 0 && block.from < block.to, '碰撞盒异常')
  let calls = 0,
    tris = 0
  site.root.traverseVisible((obj) => {
    if (!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return
    const g = obj.geometry as T.BufferGeometry
    for (const a of Object.values(g.attributes)) check(a.array.every(Number.isFinite), obj.name + ' 非有限顶点')
    const n = g instanceof T.InstancedBufferGeometry ? g.instanceCount : 1
    tris += (Math.min(g.drawRange.count, g.index?.count ?? g.getAttribute('position').count) * n) / 3
    calls++
  })
  console.log(site.root.name, '碰撞盒数', site.blocks.length, '三角面与提交数（不含阴影）', tris, calls)
}
solids.circle({ x: 32, z: -25.62, radius: 0.289, base: quay, top: quay + 1.6 }, '人物')
const player = new Player(solids)
const here = (): XZ => [player.pos.x, player.pos.z]
const local = (x: number, z: number): XZ => [post[0] + x, post[1] + z]
const passage: XZ[][] = [
  [local(0, 5.638), marks.mailwoman],
  [local(-1.34, 4.758), local(-1.344, 0.264)],
  [local(1.34, 4.758), local(1.344, 0.264)],
  [
    local(0, 1.21),
    local(2.662, 0.867),
    local(2.652, -1.827),
    local(1.332, -2.389),
    local(-1.274, -2.389),
    local(-2.828, -1.768),
    local(-2.817, 0.892),
    local(0, 0.993),
  ],
  [local(-0.72, 4.262), marks.before, marks.now, marks.after],
  [
    local(1.24, 5.39),
    local(6.063, 5.39),
    local(6.063, -5.117),
    local(-6.181, -5.117),
    local(-6.181, 5.413),
    local(1.24, 5.413),
  ],
  [[locker[0], locker[1] + 3.56], marks.dynamo],
]
let runs = 0
for (const rate of [30, 60, 120])
  for (const fast of [false, true])
    for (const reverse of [false, true]) {
      for (const line of passage) {
        const path = reverse ? [...line].reverse() : line
        player.teleport(path[0], 0)
        check(gap(here(), path[0]) < 0.09, '路线起点被阻挡 ' + path[0])
        for (const dest of path.slice(1)) {
          let remaining = rate * (2 + gap(here(), dest) / 2.32)
          while (gap(here(), dest) > 0.167 && remaining-- > 0) {
            const heading = Math.atan2(dest[0] - player.pos.x, player.pos.z - dest[1])
            player.update(1 / rate, { heading, forward: 1, right: 0, jump: false, fast })
          }
          check(gap(here(), dest) < 0.17, '无法通过 ' + JSON.stringify({ rate, fast, reverse, from: here(), dest }))
          player.stop()
        }
        runs++
      }
    }
console.log('实景地势、碰撞和前后通道通过', runs)

const rig = new FollowCamera(solids, roomFactor)
let views = 0
for (const site of [marks.mailwoman, marks.before, marks.now, marks.after, marks.dynamo]) {
  for (const h of [-0.336, 0, 0.346])
    for (const pitch of [0.014, 0.136, 0.284, 0.426]) {
      player.teleport(site, h)
      check(gap(here(), site) < 0.02, '交互落点被占用 ' + site)
      rig.center(h, pitch, true)
      rig.update(player, 1 / 60, 0, true)
      const p = rig.camera.position
      check(!rig.fadeBody && !solids.inside(p.x, p.y, p.z, 0.093), '第三人称镜头受阻 ' + [...site, h, pitch])
      views++
    }
}
console.log('交互落点与相机通过', views)

// 实际演员递出信纸时，在中央垫布上测量信纸最低点。
const woman = createPostwoman()
woman.root.position.set(0, 0, -1.62)
woman.root.rotation.y = Math.PI
const letter = woman.root.getObjectByName('候潮邮局的信')!
const box = new T.Box3()
let lowest = Infinity
for (let i = 0; i < 157; i++) {
  const t = i / 80
  woman.update({
    action: 'deliver',
    actionTime: t,
    time: 19 + t,
    night: 0.48,
    dt: 1 / 80,
    speed: 0,
    turn: 0,
    vy: 0,
    airborne: false,
  })
  woman.root.updateMatrixWorld(true)
  box.setFromObject(letter, true)
  if (box.max.z >= -1.22) lowest = Math.min(lowest, box.min.y)
}
check(lowest > 0.9239 && lowest < 0.927, '角色信封过低或有明显悬空')
check(box.max.z < -0.518 && box.min.x > -0.35 && box.max.x < 0.26, '演员递信越过桌垫')
console.log('阿沅信封最低点（米）', lowest.toFixed(5))

const mesh = (root: T.Group, name: string) => (root.getObjectByName(name) as T.Mesh).geometry
const moving = mesh(office.root, '候潮邮局·机件')
const machinery = moving.getAttribute('position')
const idle = moving.drawRange.count
check(idle > 0 && idle < machinery.count, '待机时仍在绘制隐藏的信和面碗')
console.log('邮局机件待机、满载三角面', idle / 3, machinery.count / 3)
const lights = mesh(office.root, '候潮邮局·收件灯')
const active = () => {
  const flags = boxCenters.map(() => false)
  const p = lights.getAttribute('position'),
    c = lights.getAttribute('color')
  for (let i = 0; i < p.count; i++) {
    const j = boxCenters.findIndex((x) => Math.abs(p.getX(i) - x) < 0.437)
    if (j >= 0 && c.getX(i) > 0.48) flags[j] = true
  }
  return flags
}
const count = (x: number, y: number, z: number, r = 0.09) => {
  let seen = 0
  for (let i = 0; i < moving.drawRange.count; i++) {
    if (Math.hypot(machinery.getX(i) - x, machinery.getY(i) - y, machinery.getZ(i) - z) < r) seen++
  }
  return seen
}
const slots = [false, false, false]
office.root.userData.received = slots
for (let i = 0; i < 3; i++) {
  const start = i * 3.25 + 3.416
  slots[i] = true
  office.update(start, 1, 0)
  office.update(start + 0.449, 1, 0)
  check(moving.drawRange.count > idle && count(boxCenters[i], 1.053, 3.902, 0.214) > 0, '没有投出实体信')
  office.update(start + 2.42, 1, 0)
  check(
    active().every((lit, j) => lit === slots[j]),
    '未收到的邮筒提前亮灯'
  )
  check(count(boxCenters[i], 1.053, 3.902, 0.214) === 0, '信封滞留在信口')
}
check(count(1.961, 0.035, 3.792) > 0.1, '花背回执没有落地')
check(count(-0.728, 1.026, -0.998, 0.151) > 0, '值班面碗没有送达')
office.update(13.517, 1, 0.408)
let stampBottom = Infinity
for (let i = 0; i < moving.drawRange.count; i++) {
  const radius = Math.hypot(machinery.getX(i) + 1.199, machinery.getZ(i) + 0.774)
  if (radius > 0.067 && radius < 0.084) stampBottom = Math.min(stampBottom, machinery.getY(i))
}
check(Math.abs(stampBottom - 1.065) < 0.001, '公章未落下')
slots.fill(false)
office.update(16.224, 0, 0)
check(
  active().every((v) => !v) && count(1.961, 0.035, 3.792) === 0 && moving.drawRange.count === idle,
  '投信状态没有复位'
)
// 合批后的可见前缀会伸缩，抽查连续投递和回读后，所有可见坐标、法线和颜色一致。
function letters(at: number) {
  const attrs = ['position', 'normal', 'color'].map((id) => moving.getAttribute(id))
  const result: number[][] = []
  for (const dt of [0, 0.142, 0.337, 0.507, 0.942, 1.304, 2.733, 3.318]) {
    slots[0] = true
    slots[1] = dt >= 0.142
    slots[2] = dt >= 0.337
    office.update(at + dt, 1, 0)
    const n = moving.drawRange.count
    check(n >= idle && n <= machinery.count && n % 3 === 0, '机件绘制范围越界')
    for (const a of attrs) result.push(Array.from(a.array.slice(0, n * 3)))
  }
  return result
}
function reset(at: number) {
  slots.fill(false)
  office.update(at, 0, 0)
  check(moving.drawRange.count === idle, '回溯后有隐藏物品留在绘制区')
}
const sequence = letters(18.214)
reset(21.86)
const repeated = letters(18.214)
check(
  sequence.every((a, k) => a.length === repeated[k].length && a.every((v, i) => v === repeated[k][i])),
  '复位后机件显示不一致'
)
reset(22.11)
console.log('三筒连续投信和回溯重播的可见坐标、法线与着色全部一致')
const wheel = mesh(engine.root, '候潮发电机·机件').getAttribute('position')
engine.update(2.16, 0)
const first = wheel.array.slice()
engine.root.userData.starts = 1
engine.update(2.19, 0)
engine.update(2.481, 0.72)
check(
  first.some((n, i) => Math.abs(n - wheel.array[i]) > 0.14),
  '电机没有合闸'
)
engine.update(4.49, 1)
const spinning = wheel.array.slice()
engine.update(4.61, 1)
check(
  spinning.some((n, i) => Math.abs(n - wheel.array[i]) > 0.033),
  '通电后飞轮没有转动'
)
console.log('投信、亮灯、花背回执、面碗、落戳、复位、合闸与连续转动均通过')
