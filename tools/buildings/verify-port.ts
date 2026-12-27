import * as T from 'three'
import { createBuilding, type Building } from '../../src/buildings'
import { waveAt } from '../../src/buildings/swell'
import { PIER, PIER_YAW, locations } from '../../src/world/atlas'
import { Collision } from '../../src/engine/collision'
import { Player } from '../../src/engine/player'
import { toWorld, toLocal, gap, type XZ } from '../../src/engine/math'
import { surface } from '../../src/world/terrain'
import { vistas } from '../../src/story/stroll'

function check(test: unknown, msg: string): asserts test {
  if (!test) throw new Error(msg)
}
const rootModel = (m: Building, id: string) => m.root.getObjectByName(id) as T.Mesh
const lampChecks = [
  { p: PIER, h: 0.76, s: 1, a: PIER_YAW },
  { p: [81.7, 3.8] as XZ, h: 0.61, s: 0.68, a: Math.PI },
]
let samples = 0,
  parcels = 0,
  maxRing = 0,
  maxBuoy = 0
for (const { p, h, s, a } of lampChecks) {
  const b = createBuilding('pier')
  check(b.blocks.length === 14, '桩数发生变化')
  b.root.position.set(p[0], h, p[1])
  b.root.scale.set(s, 1, 1)
  b.root.rotation.y = a
  b.root.updateMatrixWorld(true)
  const foam = rootModel(b, '浮沫').geometry.getAttribute('position')
  const ball = rootModel(b, '搁潮栈桥·浮子').geometry.getAttribute('position')
  const v = new T.Vector3(),
    w = new T.Vector3(),
    span = new T.Box3()
  for (let i = 0; i < 241; i++) {
    const t = 0.137 + i * 2.35
    b.update!(t, 0.5 + 0.5 * Math.cos(t * 0.56))
    for (let j = 0; j < foam.count; j += 2) {
      v.fromBufferAttribute(foam, j)
      w.fromBufferAttribute(foam, j + 1)
      v.lerp(w, 0.5).applyMatrix4(b.root.matrixWorld)
      maxRing = Math.max(maxRing, Math.abs(waveAt(v.x, v.z, t) + 0.014 - v.y))
      samples++
    }
    const stride = ball.count / 3
    for (let k = 0; k < 3; k++) {
      span.makeEmpty()
      // 起始的 72 个顶点属于绳子，余下的才是浮子本体。
      for (let j = k * stride + 72; j < (k + 1) * stride; j++) span.expandByPoint(v.fromBufferAttribute(ball, j))
      const [r, offset] = [
        [0.153, 0.041],
        [0.137, 0.022],
        [0.117, 0.032],
      ][k]
      check(Math.abs((span.max.x - span.min.x) * s - 2 * r) < 0.00001, '浮子被拉扁')
      span.getCenter(v)
      v.y = span.min.y + r
      v.applyMatrix4(b.root.matrixWorld)
      maxBuoy = Math.max(maxBuoy, Math.abs(waveAt(v.x, v.z, t) + offset - v.y))
      parcels++
    }
  }
}
check(maxBuoy < 0.00001 && maxRing < 0.00001, '涟漪或浮子脱离海面 ' + [maxRing, maxBuoy])
console.log(
  '两座栈桥总采样',
  samples,
  '个涟漪中心、',
  parcels,
  '个浮子，竖向偏差上限（毫米）',
  (1000 * maxRing).toFixed(5),
  (1000 * maxBuoy).toFixed(5)
)

const boat = createBuilding('boat')
const hull = rootModel(boat, '补丁船·构件')
const glass = rootModel(boat, '补丁船·灯芯')
const banner = rootModel(boat, '补丁船·艏柱的红布条')
const puff = rootModel(boat, '浮沫')
check(glass.parent === hull && banner.parent === hull && puff.parent === boat.root, '船上构件没有正确跟随船体浮动')
boat.root.position.set(locations.boat[0], 0, locations.boat[1])
boat.root.rotation.y = PIER_YAW + 1.63
for (const y of [0, -0.074, -0.312, -1.7, 0]) {
  boat.root.position.y = y
  boat.update!(4.2 - y, 1)
  check(
    glass.visible === y > -0.179 && hull.getObjectByName('灯晕')?.visible === glass.visible,
    '沉船灯火未熄灭或复位'
  )
}

const market = createBuilding('stall'),
  home = createBuilding('cottage')
function replay(model: Building, id: string) {
  const get = (t: number) => {
    model.update!(t, t % 2)
    return Array.from(rootModel(model, id).geometry.getAttribute('position').array)
  }
  const a = get(3.128),
    b = get(4.611),
    c = get(3.128)
  check(
    a.every((v, i) => Number.isFinite(v) && v === c[i]),
    id + ' 未能还原同一时刻'
  )
  check(
    a.some((v, i) => Math.abs(v - b[i]) > 0.006),
    id + ' 无动作'
  )
}
replay(market, '旧鱼市·晾晒的鱼干')
replay(home, '潮药小屋·走动的旧钟')
replay(home, '灶火')
replay(boat, '补丁船·艏柱的红布条')
check(home.blocks.length === 32 && boat.blocks.length === 3, '旧木屋或船体碰撞有变')
console.log('船灯、湿没与复位、晾鱼、旧钟、炉火和红布条按时间回放通过')

// 某条涟漪在诞生的一瞬间宽度为零。只有始终未展开的面才是多余的。
function checkFoam(model: Building) {
  const g = rootModel(model, '浮沫').geometry
  const p = g.getAttribute('position')
  const index = g.index
  check(index, '涟漪缺少索引')
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const open = new Uint8Array(index.count / 3)
  for (const t of [0, 0.137, 1.271, 4.65, 8.19]) {
    model.update!(t, 0.2)
    for (let k = 0; k < index.count; k += 3) {
      a.fromBufferAttribute(p, index.getX(k))
      b.fromBufferAttribute(p, index.getX(k + 1)).sub(a)
      c.fromBufferAttribute(p, index.getX(k + 2)).sub(a)
      if (b.cross(c).lengthSq() > 1e-16) open[k / 3] = 1
    }
  }
  check(open.every(Boolean), model.root.name + ' 涟漪有永久折叠面')
  return open.length
}
console.log('栈桥与补丁船的水纹全部能展开，三角面数', checkFoam(createBuilding('pier')), checkFoam(boat))

const solids = new Collision()
solids.structure({ x: 74, y: surface(74, 6), z: 6, yaw: 0.15 }, market.blocks, '旧鱼市')
const [fx, fz] = locations.fisher
solids.circle({ x: fx, z: fz, base: surface(fx, fz), top: surface(fx, fz) + 1.55, radius: 0.276 }, '人物')
const player = new Player(solids)
const arrival = vistas.find((v) => v.name === '旧鱼市')!.anchor
const local = (x: number, z: number) => toLocal(x, z, 74, 6, 0.15)
const at = ([x, z]: XZ) => toWorld(x, z, 74, 6, 0.15)
const start = local(arrival.x, arrival.z)
const gate: XZ = [-3.609, -1.567],
  end: XZ = [5.569, -2.888]
const lanes: XZ[][] = [
  [start, [-3.411, 0.582], gate, [-2.978, -2.493], [0.373, -2.446], [2.468, -2.901], end],
  [start, [-3.478, 0.631], gate, [-2.721, -2.44], [2.416, -2.603], [2.416, -1.321], [2.416, 1.301], [2.416, 2.447]],
  [end, [5.736, -0.478], [5.396, 0.494], [4.562, 1.872], [3.763, 1.386]],
  [start, [-2.065, 3.409], [-1.42, 3.725], [-0.229, 3.105], [1.227, 2.751], [2.965, 2.636], [4.231, 2.089]],
]
let trips = 0
for (const fps of [30, 60, 120])
  for (const fast of [false, true])
    for (const path of lanes)
      for (const route of [path, [...path].reverse()]) {
        player.teleport(at(route[0]), 0)
        const pos = () => local(player.pos.x, player.pos.z)
        check(gap(route[0], pos()) < 0.01, '起点挤入实体 ' + route[0])
        for (const q of route.slice(1)) {
          let n = 0
          const to = at(q)
          while (n++ < fps * 5 && gap(pos(), q) > 0.146) {
            player.update(1 / fps, {
              heading: Math.atan2(to[0] - player.pos.x, player.pos.z - to[1]),
              fast,
              jump: false,
              forward: 1,
              right: 0,
            })
          }
          check(gap(pos(), q) < 0.15 && !player.wet, '街巷通行受阻 ' + JSON.stringify({ fps, fast, q, at: pos() }))
        }
        trips++
      }
console.log('散步起点、山道、前后两排市集、狭巷、东岸方向', trips, '次双向步行与冲刺通过')
