import * as T from 'three'
import { createBuilding, type BuildingKind } from '../../src/buildings/index'
import { waveAt } from '../../src/buildings/swell'
import { hullPoint, skiff } from '../../src/buildings/marine'
import { Collision } from '../../src/engine/collision'
import { Player } from '../../src/engine/player'
import { toWorld, toLocal, gap, type XZ } from '../../src/engine/math'
import { HOUSE, PIER, PIER_YAW, atHouse, atPier, locations as L } from '../../src/world/atlas'
import { height, surface } from '../../src/world/terrain'

function check(condition: unknown, detail = '建筑几何检查未通过') {
  if (!condition) throw new Error(detail)
}

const sites: [BuildingKind, XZ, number, number][] = [
  ['cottage', [HOUSE.x, HOUSE.z], HOUSE.y, HOUSE.yaw],
  ['pier', PIER, 0.76, PIER_YAW],
  ['boat', L.boat, 0, PIER_YAW + 1.63],
  ['lighthouse', L.lighthouse, height(...L.lighthouse), 0],
  ['shrine', L.shrine, height(...L.shrine), 0],
  ['wreck', L.wreck, height(...L.wreck), -0.27],
  ['stall', L.stall, height(...L.stall), 0.15],
  ['windmill', [62.1, -17.1], height(62.1, -17.1), Math.PI / 2],
  ['shed', [15.3, -20.3], height(15.3, -20.3), 0],
]
const colliders = new Collision()
let total = 0,
  farTotal = 0
for (const [kind, [x, z], y, yaw] of sites) {
  const b = createBuilding(kind)
  check(b.blocks.length > 0)
  if (kind === 'boat') {
    const body = b.root.getObjectByName(b.root.name + '·构件')!
    const probe = new T.Vector3()
    b.root.position.set(x, y, z)
    b.root.rotation.y = yaw
    let clearance = 1e4
    for (let i = 0; i < 3200; i++) {
      const t = i * 0.175
      b.update?.(t, 0)
      b.root.updateMatrixWorld()
      for (const section of skiff) {
        const u = (0.092 - section[3]) / (section[2] - section[3])
        for (let j = -3; j <= 3; j++) {
          probe.set(...hullPoint(section, j / 3, u, -0.003)).applyMatrix4(body.matrixWorld)
          clearance = Math.min(clearance, probe.y - waveAt(probe.x, probe.z, t))
        }
      }
    }
    check(clearance > 0.023, '补丁船内底的离水余量不足')
    console.log('560 秒解析波高采样，内底最小离水余量', (clearance * 100).toFixed(2), '厘米')
  }
  if (kind === 'lighthouse') {
    const beam = b.root.getObjectByName('巡海灯束') as T.Mesh
    b.update?.(1, 1)
    const before = beam.geometry.drawRange.count
    b.root.userData.repaired = true
    b.update?.(1.02, 1)
    check(before > 0 && before * 2 === beam.geometry.drawRange.count, '修复应恢复第二束灯光')
    b.root.userData.repaired = false
    b.update?.(1.05, 0)
    check(!beam.visible, '未修复时白天关闭灯束')
  }
  if (kind === 'stall' || kind === 'wreck') {
    const taken = kind === 'stall' ? 'berriesTaken' : 'boardTaken'
    const mesh = b.root.getObjectByName(kind === 'stall' ? '糖渍杨梅' : '可用的龙骨碎片')
    for (const hidden of [false, true, false]) {
      b.root.userData[taken] = hidden
      b.update?.(2, 0)
      check(mesh?.visible === !hidden, '拾取后隐藏，回溯后恢复')
    }
  }
  for (const box of b.blocks) {
    check(Object.values(box).every(Number.isFinite), kind)
    check(box.w > 0 && box.d > 0 && box.to > box.from, kind)
  }
  colliders.structure({ x, y, z, yaw }, b.blocks, kind)
  const bounds = new T.Box3().setFromObject(b.root)
  check(!bounds.isEmpty())
  const initial = b.root.matrix.clone()
  for (let t = 0; t < 100; t++) b.update?.(t * 15.1, (t % 34) / 33)
  b.root.updateMatrixWorld()
  check(initial.equals(b.root.matrix), '动画不可改动放置根节点')
  let triangles = 0,
    flat = 0,
    bytes = 0,
    draws = 0
  const levels: T.LOD[] = []
  b.root.traverse((node) => {
    check(node.matrixWorld.elements.every(Number.isFinite), kind)
    if (node instanceof T.LOD) {
      levels.push(node)
      const far = node.levels[1].object as T.Mesh
      const near = node.levels[0].object.getObjectByName(b.root.name + '·构件') as T.Mesh
      check(near.geometry.getAttribute('position') === far.geometry.getAttribute('position'), kind + ' 顶点应共享')
      check(far.geometry.drawRange.count < near.geometry.getAttribute('position').count, kind + ' 远景未减面')
    }
    if (node instanceof T.Sprite) {
      draws++
      return
    }
    if (!(node instanceof T.Mesh) || node.name.endsWith('·远景')) return
    draws++
    const g = node.geometry as T.BufferGeometry
    const n = (g.index?.count ?? g.getAttribute('position').count) / 3
    check(Number.isInteger(n) && n > 0, kind)
    triangles += n * (node instanceof T.InstancedMesh ? node.count : 1)
    for (const attr of Object.values(g.attributes)) {
      bytes += attr.array.byteLength
      check(attr.array.every(Number.isFinite), node.name)
    }
    const normal = g.getAttribute('normal')
    if (normal) {
      for (let i = 0; i < normal.count; i += 3) {
        const d = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
        if (d < 0.01) flat++
      }
    }
  })
  let farTriangles = 0
  const camera = new T.PerspectiveCamera()
  camera.position.set(0, 0, 120)
  camera.updateMatrixWorld()
  for (const lod of levels) {
    lod.update(camera)
    check(lod.getCurrentLevel() === 1 && !lod.levels[0].object.visible)
  }
  b.root.traverseVisible((node) => {
    if (node instanceof T.Mesh) {
      const g = node.geometry
      const count = Math.min(g.index?.count ?? g.getAttribute('position').count, g.drawRange.count)
      farTriangles += (count / 3) * (node instanceof T.InstancedMesh ? node.count : 1)
    }
  })
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  for (const lod of levels) {
    lod.update(camera)
    check(lod.getCurrentLevel() === 0 && lod.levels[0].object.visible)
  }
  console.log(
    b.root.name,
    '近景/远景',
    triangles,
    farTriangles,
    '提交',
    draws,
    '顶点数据',
    Math.round(bytes / 1024) + ' KB',
    '退化面',
    flat,
    '碰撞',
    b.blocks.length
  )
  check(flat === 0)
  check(draws <= 10)
  total += triangles
  farTotal += farTriangles
}
console.log('全部可见时近景/远景三角形上限', total, farTotal)

function walk(from: XZ, to: XZ, fast: boolean, dt = 1 / 60) {
  const player = new Player(colliders)
  const dir = Math.atan2(to[0] - from[0], from[1] - to[1])
  player.teleport(from, dir)
  const t = gap(from, to) / (fast ? 6.72 : 3.34)
  for (let i = 0; i < Math.ceil((t + 0.119) / dt); i++) {
    player.update(dt, { forward: 1, right: 0, fast, jump: false, heading: dir })
    if (gap([player.pos.x, player.pos.z], to) < 0.136) break
  }
  return player.pos
}

function near(p: T.Vector3, marker: XZ) {
  check(gap([p.x, p.z], marker) < 0.26, JSON.stringify({ result: p.toArray(), target: marker }))
}

for (const fast of [true, false]) {
  for (const rate of [30, 60, 120]) {
    const dt = 1 / rate
    const center = atHouse(0, 0.229)
    const outer = atHouse(0, 4.393)
    near(walk(outer, center, fast, dt), center)
    near(walk(center, outer, fast, dt), outer)
    const throughWall = walk(atHouse(2.093, 4.43), atHouse(2.093, 1.68), fast, dt)
    const [, z] = toLocal(throughWall.x, throughWall.z, HOUSE.x, HOUSE.z, HOUSE.yaw)
    check(z > 3.14, '不能穿过正墙')
    const dock = atPier(-9.45, 0)
    near(walk(atPier(-0.141, 0), dock, fast, dt), dock)
    near(walk(dock, atPier(-0.141, 0), fast, dt), atPier(-0.141, 0))
    const entry: XZ = [33.073, 39.892]
    const inside = toWorld(0.297, 0.061, ...L.wreck, -0.27)
    near(walk(entry, inside, fast, dt), inside)
    near(walk(inside, entry, fast, dt), entry)
  }
}
function at(p: XZ, y: number) {
  return new T.Vector3(p[0], y, p[1])
}
for (const [eye, object] of [
  [at(atHouse(0, 0.22), HOUSE.y + 1.57), at(L.desk, HOUSE.y + 1.027)],
  [at(atHouse(0, -0.72), HOUSE.y + 1.57), at(L.cape, HOUSE.y + 0.774)],
  [at(atHouse(0, 1.173), HOUSE.y + 1.57), at(L.indoor, HOUSE.y + 1.373)],
  [at(atPier(-8.1, 0.228), 2.101), at(L.boat, 0.741)],
  [at([31.2, 39.3], height(...L.wreck) + 1.49), at(L.logbook, height(...L.wreck) + 1.08)],
]) {
  check(colliders.visible(eye, object), JSON.stringify({ eye: eye.toArray(), object: object.toArray() }))
}
for (const key of ['door', 'indoor', 'dock', 'lightDoor', 'shrineBell', 'fisher', 'plank', 'overlook'] as const) {
  const loc = L[key]
  const p = at(loc, surface(loc[0], loc[1]))
  colliders.resolve(p)
  near(p, loc)
}
console.log('木屋出入、墙体阻挡、栈桥往返、沉船破口、五条调查视线、地标站位及道具复位通过')
