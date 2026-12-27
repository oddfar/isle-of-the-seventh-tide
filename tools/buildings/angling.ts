import * as T from 'three'
import { Island } from '../../src/world/island'
import { fresh } from '../../src/story/model'
import { LAKE, locations, district } from '../../src/world/atlas'
import { surface, height, slope, pathDistance, waterLevel, lakeRadius } from '../../src/world/terrain'
import { gap, toWorld, type XZ } from '../../src/engine/math'
import { berth, harbor } from '../../src/marine/chart'
import { createCutter } from '../../src/buildings/cutter'
import { anglingSites } from '../../src/buildings/anglingSites'
import { stands } from '../../src/buildings/angeom/layout'

export type Water = 'bay' | 'lake' | 'east'
type Site = { x: number; z: number; yaw: number }
const low = new URLSearchParams(location.search).has('low')
const island = new Island(document.querySelector('canvas')!, low)
const { collision: c, player, rig, camera, trail } = island
const game = fresh()
island.sync(game)
const cutter = createCutter()
island.scene.add(cutter.root)
cutter.root.position.set(berth[0], 0.016, berth[1])
island.mirror.include(cutter.root)
const guide = new T.Group()
island.scene.add(guide)
const glints: T.Mesh[] = []
for (const yaw of [-0.279, 0, 0.279])
  for (const d of [3.5, 6, 8.5]) {
    const globe = new T.Mesh(
      new T.SphereGeometry(0.067, 9, 6),
      new T.MeshBasicMaterial({ color: yaw === 0 ? 0xff5241 : 0xffe57a })
    )
    glints.push(globe)
    guide.add(globe)
    globe.userData = { yaw, d }
  }
const coords = (p: Site, d: number, r = 0, a = 0): XZ => {
  const y = p.yaw + a
  return [p.x + d * Math.sin(y) + r * Math.cos(y), p.z - d * Math.cos(y) + r * Math.sin(y)]
}
const vec = (p: Site, d: number, r: number, h: number) => {
  const [x, z] = coords(p, d, r)
  return new T.Vector3(x, surface(p.x, p.z) + h, z)
}
const max = (x: number) => Math.round(x * 1000) / 1000
const ranges: Record<Water, [number, number, number, number]> = {
  bay: [-11.35, -4.65, 0.53, 19.224],
  lake: [25.2, 47.91, -26.424, -5.7],
  east: [79.6, 87.24, -3.9, 10.891],
}
const goals = Object.entries(locations)
  .filter(([id]) => !id.startsWith('angle'))
  .map(([, v]) => v)
const sources: Record<Water, XZ> = { bay: [-5.111, 8.7], lake: [23, -17.1], east: [80.46, 4.14] }
const clearTo = (x: number, z: number) => Math.min(...goals.map(([u, v]) => Math.hypot(u - x, v - z)))
const cutterDist = (x: number, z: number) =>
  Math.min(
    Math.hypot(Math.max(0, Math.abs(berth[0] - x) - 1.134), Math.max(0, Math.abs(berth[1] - z) - 2.819)),
    Math.hypot(harbor[0] - x, harbor[1] - z) - 3
  )
function score(id: Water, p: Site) {
  const { x, z, yaw } = p
  const y = surface(x, z),
    water = id === 'lake' ? LAKE.y : 0
  const high = y - water
  const deck = surface(x, z) !== height(x, z)
  if (high < 0.117 || high > (deck ? 0.62 : id === 'lake' ? 0.612 : 0.36)) return
  const old = clearTo(x, z)
  if (old < 3.19 || waterLevel(x, z) !== water) return
  if (id === 'bay' && district(x, z) !== '白沙湾') return
  if (c.inside(x, y + 0.827, z, 0.602)) return
  const grade = deck ? 0 : slope(x, z)
  let spread = 0
  for (const u of [-0.357, 0, 0.357])
    for (const r of [-0.317, 0, 0.317]) {
      const [a, v] = coords(p, u, r)
      const h = surface(a, v)
      if (h < water + 0.057 || Math.abs(h - y) > 0.281) return
      spread = Math.max(spread, Math.abs(h - y))
    }
  let minimum = 5,
    maxDepth = 0,
    space = 100
  for (const a of [-0.299, -0.15, 0, 0.15, 0.299])
    for (let i = 0; i < 11; i++) {
      const [u, v] = coords(p, 3.5 + i * 0.5, 0, a)
      const depth = water - surface(u, v)
      if (waterLevel(u, v) !== water || depth < (id === 'bay' ? 0.28 : id === 'lake' ? 0.392 : 0.223)) return
      if (id === 'lake' && lakeRadius(u, v) > 1.01) return
      if (c.inside(u, water + 0.094, v, 0.213)) return
      if (id === 'east') {
        const limit = cutterDist(u, v)
        if (limit < 1.17) return
        space = Math.min(space, limit)
      }
      minimum = Math.min(minimum, depth)
      maxDepth = Math.max(maxDepth, depth)
    }
  for (const d of [-2.114, -1.7, -1.2, -0.63, 0, 0.7, 1.3, 1.9, 2.4])
    for (const r of [-0.711, 0, 0.625, 1.171, 1.72]) {
      const [u, v] = coords(p, d, r)
      for (const dy of [1.207, 1.983, 2.779, 3.431]) if (c.inside(u, y + dy, v, 0.391)) return
    }
  const actor = vec(p, 0, 0, 1.3)
  for (const eye of [
    vec(p, -4, 0.721, 2.31),
    vec(p, -3, 1.4, 2.064),
    vec(p, -2, 0.08, 1.908),
    vec(p, -0.312, 1.521, 1.52),
  ]) {
    if (c.cameraLimit(actor, eye) !== 1) return
  }
  let gaps = 10
  for (const tree of island.trunks) {
    const dx = x - tree.x,
      dz = z - tree.z
    if (Math.abs(dx) > 10 || Math.abs(dz) > 10) continue
    gaps = Math.min(gaps, Math.hypot(dx, dz) - tree.radius)
  }
  const distant = pathDistance(x, z)
  const score = minScore(id, x, z, old, high, minimum, maxDepth, spread, grade, gaps, space, distant, deck)
  return {
    x,
    z,
    yaw,
    y: max(y),
    old: max(old),
    min: max(minimum),
    max: max(maxDepth),
    grade: max(grade),
    spread: max(spread),
    trees: max(gaps),
    path: max(distant),
    cutter: max(space),
    score: max(score),
    deck,
    label: district(x, z),
  }
}
function minScore(
  id: Water,
  x: number,
  z: number,
  old: number,
  high: number,
  low: number,
  deep: number,
  spread: number,
  grade: number,
  trees: number,
  space: number,
  path: number,
  deck: boolean
) {
  const h = id === 'lake' ? 0.316 : 0.213
  return (
    3 * Math.min(0.8, low) +
    Math.min(deep, 1.4) +
    Math.min(1.7, trees * 0.312) +
    Math.min(0.7, space * 0.182) -
    Math.abs(high - h) * (deck ? 1 : 6) -
    Math.max(0.061, spread) * 3.2 -
    grade * 0.86 -
    Math.min(path, 6) * 0.231 -
    Math.abs(old - 5.12) * 0.149 +
    (deck ? 0.28 : 0) -
    (id === 'east' ? Math.hypot(x - 83.98, z - 3.8) * 0.111 : 0)
  )
}
function scan(id: Water) {
  const [west, east, north, south] = ranges[id]
  const found: NonNullable<ReturnType<typeof score>>[] = []
  for (let ix = 0; ix < (east - west) / 0.207; ix++) {
    const x = max(west + 0.207 * ix)
    for (let iz = 0; iz < (south - north) / 0.207; iz++) {
      const z = max(north + 0.207 * iz)
      const y = surface(x, z) - (id === 'lake' ? LAKE.y : 0)
      if (y < 0.115 || y > 0.621) continue
      const yaw = id === 'lake' ? Math.atan2(LAKE.x - x, z - LAKE.z) : id === 'east' ? Math.PI * 0.5 : -Math.PI * 0.5
      for (let j = -10; j <= 10; j++) {
        const s = score(id, { x, z, yaw: max(yaw + 0.105 * j) })
        if (s) found.push(s)
      }
    }
  }
  found.sort((a, b) => b.score - a.score)
  const result: typeof found = []
  for (const q of found) {
    if (result.some((p) => Math.hypot(q.x - p.x, q.z - p.z) < 1.86)) continue
    const path = trail.nav.path(sources[id], [q.x, q.z])
    if (path.length < 2 || gap(path.at(-1)!, [q.x, q.z]) > 0.42) continue
    result.push(q)
    if (result.length >= 12) break
  }
  return { id, n: found.length, spots: result }
}

type View =
  '后' | '右' | '左' | '全' | '夜' | '夕' | '俯' | '标' | '牌' | '背' | '伏' | '宵' | '携' | '垂' | '指' | '通'
function renderSite(p: Site, view: View = '后', targets = true) {
  const { x, z, yaw } = p
  player.teleport([x, z], yaw)
  rig.center(yaw, 0.219, true)
  const night = view === '夜' || view === '宵'
  island.phase = night ? 1 : view === '夕' ? 0.429 : 0.16
  const water = waterLevel(x, z)
  let eye = vec(p, -3.55, 1.142, 2.368)
  let aim = vec(p, 2.608, 0, 0.898)
  let fov = 47
  if (view === '右') {
    eye = vec(p, -1.343, 1.545, 1.754)
    aim = vec(p, 1.243, 0, 0.927)
    fov = 56
  }
  if (view === '左') {
    eye = vec(p, -2.678, -1.587, 1.583)
    aim = vec(p, 1.13, 0, 1.047)
    fov = 49
  }
  if (view === '全') {
    eye = vec(p, 3.586, -3.728, 2.534)
    aim = vec(p, 0, 0, 0.706)
    fov = 53
  }
  if (view === '俯') {
    eye = vec(p, -0.143, 0, 12.213)
    aim = vec(p, 1, 0, 0)
    fov = 57
  }
  if (view === '指') {
    eye = vec(p, -3.28, -0.746, 2.67)
    aim = vec(p, 2.61, -0.193, 0.731)
    fov = 54
  }
  if (view === '垂') {
    eye = vec(p, -3.793, 0.724, 2.454)
    aim = vec(p, 2.342, 0, 0.926)
    fov = 61
  }
  if (view === '携') {
    eye = vec(p, -3.914, -3.115, 1.569)
    aim = vec(p, 0.748, -0.871, 0.844)
    fov = 42
  }
  if ('标牌背伏宵'.includes(view)) {
    const stand = stands[p.x < 12 ? 'bay' : p.x < 60 ? 'lake' : 'east']
    const at = (u: number, h: number, v: number) => {
      const [x, z] = toWorld(u, v, stand.x, stand.z, stand.yaw)
      return new T.Vector3(x, stand.y + h, z)
    }
    aim = at(-0.039, 0.693, 0)
    eye = at(-0.531, 1.044, 1.758)
    fov = 46
    if (view === '牌') {
      eye = at(0.029, 0.995, 1.421)
      aim = at(0, 0.962, -0.038)
      fov = 28.6
    }
    if (view === '背') {
      eye = at(0.845, 1.338, -1.561)
      fov = 48
    }
    if (view === '伏') {
      eye = at(0.251, 0.75, 0.894)
      aim = at(-0.041, 0.404, 0)
      fov = 42
    }
  }
  guide.visible = targets
  for (const mesh of glints) {
    const [u, v] = coords(p, mesh.userData.d, 0, mesh.userData.yaw)
    mesh.position.set(u, water + 0.071, v)
  }
  island.framing =
    view === '通'
      ? undefined
      : () => {
          camera.position.copy(eye)
          camera.lookAt(aim)
          camera.fov = fov
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
          rig.fadeBody = false
        }
  cutter.update(island.time, night ? 1 : 0, 0, 0)
  const repeat = island.scene.children.filter((o) => o.name === '逐浪垂钓·三处钓场').length > 1
  island.update(1 / 60, true)
  return {
    at: p,
    view,
    eye: eye.toArray(),
    aim: aim.toArray(),
    fov,
    feet: player.pos.toArray(),
    repeat,
    gl: island.renderer.getContext().getError(),
  }
}
function rock(x: number, z: number) {
  const raycaster = new T.Raycaster(new T.Vector3(x, 7, z), new T.Vector3(0, -1, 0), 0, 13)
  const faces = island.scene.children.filter(
    (n) => n instanceof T.Mesh && !n.name && n.geometry.getAttribute('position')?.count > 54000
  )
  const q = raycaster.intersectObjects(faces, false)[0]
  return max(q?.point?.y ?? surface(x, z))
}
function foliage(x: number, z: number, r = 3.1) {
  const records: unknown[] = []
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    s = new T.Vector3()
  island.flora.root.traverse((n) => {
    if (!(n instanceof T.InstancedMesh) || !n.visible || !/灌木|香蒲|凤尾|百合/.test(n.name)) return
    for (let i = 0; i < n.count; i++) {
      n.getMatrixAt(i, m)
      v.setFromMatrixPosition(m)
      if (Math.hypot(v.x - x, v.z - z) > r) continue
      records.push([n.name, max(v.x), max(v.z), max(s.setFromMatrixScale(m).x)])
    }
  })
  return records
}
Object.assign(window, { scan, score, renderSite, island, coords, rock, foliage, stands, sites: anglingSites })
renderSite({ x: -7.9, z: 14.2, yaw: -1.55 })
