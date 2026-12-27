import * as T from 'three'
import { createActor } from '../../src/actors'
import { Collision } from '../../src/engine/collision'
import { FollowCamera } from '../../src/engine/camera'
import { Player } from '../../src/engine/player'
import { createBuilding } from '../../src/buildings'
import { ContactShadows, footShadow } from '../../src/world/occlusion'
import { HOUSE, PIER, PIER_YAW, locations } from '../../src/world/atlas'
import { height, surface } from '../../src/world/terrain'
import { boulders, groundMesh, pebbles, verge, type Rock } from '../../src/world/ground'
import { createSky } from '../../src/world/sky'
import { horizon, gulls } from '../../src/world/horizon'
import { growIsland, type Trunk } from '../../src/world/forest'

// 本页只固定海岛美术构图和镜头，不启动剧情控制器、不写玩家存档。
const render = new T.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
})
render.setSize(innerWidth, innerHeight)
document.body.appendChild(render.domElement)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(49, innerWidth / innerHeight, 0.065, 430)
const sky = createSky(scene, render)
const hero = createActor('hero'),
  bird = gulls(),
  cabin = createBuilding('cottage')
const params = new URLSearchParams(location.search)
const low = params.has('low'),
  cull = !params.has('nocull')
const trunks: Trunk[] = [],
  rocks: Rock[] = []
const { root: pier } = createBuilding('pier')
const boat = createBuilding('boat')
pier.position.set(PIER[0], 0.76, PIER[1])
pier.rotation.y = PIER_YAW
boat.root.position.set(locations.boat[0], 0, locations.boat[1])
boat.root.rotation.y = PIER_YAW + 1.63
const start = performance.now(),
  flora = growIsland(trunks, low),
  init = performance.now() - start
cabin.root.position.set(HOUSE.x, HOUSE.y, HOUSE.z)
cabin.root.rotation.y = HOUSE.yaw
scene.add(
  groundMesh(),
  verge(),
  pebbles(),
  boulders(rocks),
  horizon(),
  pier,
  boat.root,
  flora.root,
  hero.root,
  cabin.root,
  bird.root
)
hero.root.position.set(0, surface(0, 0), 0)
hero.root.rotation.y = -0.23
const shadow = footShadow(),
  shade = new ContactShadows()
for (const r of rocks) shade.add(r.x, r.z, r.radius * 1.93, r.radius * 1.91, 0.54, 9)
for (const t of trunks) shade.add(t.x, t.z, 1 + t.radius * 1.9, 1 + t.radius * 1.9, 0.55)
shade.add(HOUSE.x, HOUSE.z, 6.1, 6.1, 0.42, 26)
scene.add(shade.finish(), shadow.mesh)
const walls = new Collision()
for (const r of rocks) walls.circle(r)
for (const t of trunks) walls.circle(t, '树木')
const rig = new FollowCamera(walls),
  player = new Player(walls)
rig.resize(innerWidth, innerHeight)
const sample: Record<string, number[]> = {
  crownA: [30.672523887257828, -42.48400635081922, 1.2566370614359172, 0.94, 4.29, 0],
  crownB: [76.53380965295185, -29.55224881989373, 1.8849555921538759, 0.109, 4.29, 0],
  crownC: [65.73486093465075, -23.3280800760258, 3.7699111843077517, 0.24, 4.29, 0.94],
  crownD: [54.5683, -50.03, Math.PI, -0.31, 2.53, 0],
  crownE: [3.1, -0.76, Math.PI, 0.94, 4.29, 0],
  crownF: [3, -2.25, 0, 0.24, 4.29, 0.94],
}
function view(name = 'opening', time = 2.2, phase = 0, ring = 0) {
  hero.root.rotation.y = -0.23
  hero.root.visible = name === 'opening' || name === 'forest' || name === 'lake'
  hero.root.position.set(0, surface(0, 0), 0)
  if (name === 'opening') {
    camera.position.set(0.59, height(0, 0) + 2.047, 4.262)
    camera.rotation.set(-0.109, 0.007, 0, 'YXZ')
  } else if (name === 'bell') {
    camera.position.set(2.49, 4.52, -0.43)
    camera.lookAt(3.19, 4.71, -2.12)
  } else if (name === 'bark') {
    camera.position.set(0.34, 3.35, 0.97)
    camera.lookAt(4.21, 3.32, -2.32)
  } else if (name === 'forest') {
    hero.root.position.set(40, surface(40, -36), -36)
    camera.position.set(40.59, hero.root.position.y + 2.047, -31.74)
    camera.rotation.set(-0.109, 0.007, 0, 'YXZ')
  } else if (name === 'elevated') {
    hero.root.visible = true
    hero.root.position.set(1.7, surface(1.7, -3.86), -3.86)
    camera.position.set(2.13, hero.root.position.y + 4, -0.81)
    camera.lookAt(2.21, hero.root.position.y + 0.72, -3.86)
  } else if (name === 'lake') {
    hero.root.position.set(27, surface(27, -16), -16)
    camera.position.set(26.59, hero.root.position.y + 1.57, -13.68)
    camera.lookAt(31, hero.root.position.y + 0.45, -18)
  } else if (name === 'beach') {
    hero.root.position.set(-5, surface(-5, 7), 7)
    camera.position.set(-6.19, hero.root.position.y + 1.59, 10.12)
    camera.lookAt(-4.4, hero.root.position.y + 2.86, 5)
  } else if (sample[name]) {
    const [x, z, yaw, pitch, distance, jump] = sample[name]
    player.teleport([x, z], yaw)
    player.pos.y += jump
    rig.restore({ x, z, heading: yaw, pitch, range: distance, facing: yaw })
    rig.update(player, 1 / 60, time, true)
    camera.copy(rig.camera)
    hero.root.visible = !rig.fadeBody
    hero.root.position.copy(player.pos)
    hero.root.rotation.y = -yaw
  } else if (name === 'full') {
    camera.position.set(-0.68, 6.11, 9.43)
    camera.lookAt(2.89, 5.64, -2.35)
  }
  shadow.mesh.visible = hero.root.visible
  shadow.update(hero.root.position)
  sky.update(time, phase, camera, hero.root.position)
  boat.update?.(time, phase)
  bird.update(time, phase)
  flora.update(time, phase, ring, hero.root.position, cull ? camera : undefined)
  cabin.update?.(time, phase)
  hero.update({ blockers: trunks, dt: 1 / 60, time, speed: 0, turn: 0, airborne: false, vy: 0, night: phase })
  render.render(scene, camera)
  const cpu = render.info.render
  const meshCounts: Record<string, number[]> = {}
  let total = 0
  flora.root.traverseVisible((obj) => {
    if (obj instanceof T.Mesh) {
      const tri = (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3
      const count = obj instanceof T.InstancedMesh ? obj.count : 1
      total += tri * count
      const a = meshCounts[obj.name] || [0, 0, 0]
      meshCounts[obj.name] = [a[0] + tri, a[1] + count, a[2] + tri * count]
    }
  })
  const stamp = new T.Vector3(2.9, height(4.1, -2.35) - 0.235 + 2.94, -2.05).project(camera)
  return {
    name,
    calls: cpu.calls,
    triangles: cpu.triangles,
    total,
    bell: [(stamp.x + 1) * 0.5, (1 - stamp.y) * 0.5],
    meshCounts,
  }
}
async function bench(name = 'opening', n = 120, shadows = true, onlyPlants = false) {
  render.shadowMap.enabled = shadows
  if (onlyPlants) for (const o of scene.children) if (!(o instanceof T.Light) && o !== flora.root) o.visible = false
  view(name)
  const times: number[] = []
  const start = performance.now()
  let prev = start
  for (let i = 0; i < n; ++i) {
    await new Promise<void>((r) => requestAnimationFrame(() => r()))
    const t = performance.now()
    const time = t / 1000
    hero.root.position.x += 0.035
    camera.position.x += 0.035
    sky.update(time, 0, camera, hero.root.position)
    bird.update(time, 0)
    flora.update(time, 0, 0, hero.root.position, cull ? camera : undefined)
    cabin.update?.(time, 0)
    shadow.update(hero.root.position)
    hero.update({ blockers: trunks, dt: 1 / 60, time, speed: 2.1, turn: 0, airborne: false, vy: 0, night: 0 })
    render.render(scene, camera)
    times.push(t - prev)
    prev = t
  }
  times.sort((a, b) => a - b)
  return {
    name,
    n,
    shadows,
    onlyPlants,
    fps: Math.round((n * 1000) / (prev - start)),
    median: times[Math.floor(times.length * 0.5)],
    p95: times[Math.floor(times.length * 0.95)],
    p99: times[Math.floor(times.length * 0.99)],
  }
}
/** 在同一时刻关、开视锥筛选，直接读取 WebGL 帧缓冲，比较每个像素的三个颜色通道。 */
function compare(name = 'opening', phase = 0, stale = false) {
  const time = 2.2
  view(name, time, phase)
  const gl = render.getContext()
  const w = gl.drawingBufferWidth,
    h = gl.drawingBufferHeight
  const pixels = () => {
    const p = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p)
    return p
  }
  const paint = (useCamera: boolean) => {
    flora.update(time, phase, 0, hero.root.position, useCamera ? camera : undefined)
    render.render(scene, camera)
    return { p: pixels(), triangles: render.info.render.triangles }
  }
  const full = paint(false)
  if (stale) {
    // 故意以刚好低于刷新阈值的位置、角度和焦距访问上次的视锥。
    const previous = camera.clone()
    previous.rotateY(0.088)
    previous.position.x += 0.49
    previous.fov -= 0.93
    previous.updateProjectionMatrix()
    flora.update(time, phase, 0, hero.root.position, previous)
  }
  const clipped = paint(true)
  let changed = 0,
    maximum = 0,
    visibleChange = 0
  for (let i = 0; i < full.p.length; i += 4) {
    const d = Math.max(
      Math.abs(full.p[i] - clipped.p[i]),
      Math.abs(full.p[i + 1] - clipped.p[i + 1]),
      Math.abs(full.p[i + 2] - clipped.p[i + 2])
    )
    if (d > 0) ++changed
    if (d > 8) ++visibleChange
    maximum = Math.max(maximum, d)
  }
  return {
    name,
    phase,
    full: full.triangles,
    clipped: clipped.triangles,
    saved: full.triangles - clipped.triangles,
    changed,
    visibleChange,
    maximum,
  }
}
const anchors = [
  [0, 0],
  [40, -36],
  [27, -16],
  [69.8, -51.24],
  [4.3, -1.7],
  [-5, 7],
  [15, 26],
  [77, -17],
]
function sweep(total = 32) {
  const checks = []
  for (let i = 0; i < total; i++) {
    const [x, z] = anchors[i % anchors.length]
    const yaw = i * 2.399
    const pitch = [-0.52, 0.109, 0.42, 0.83, 1.08][i % 5]
    sample.turn = [x, z, yaw, pitch, [2.53, 4.29, 7.25][i % 3], i % 4 === 0 ? 0.73 : 0]
    const phase = [0.03, 0.5, 1][i % 3]
    const compareOld = compare('turn', phase, true)
    checks.push({ index: i, ...compareOld, fresh: compareOld.changed ? compare('turn', phase, false) : undefined })
  }
  return {
    total,
    countWithChange: checks.filter((c) => c.changed).length,
    maxChange: Math.max(...checks.map((c) => c.maximum)),
    meanSaved: Math.round(checks.reduce((sum, c) => sum + c.saved, 0) / checks.length),
    worst: checks.sort((a, b) => b.visibleChange - a.visibleChange)[0],
    changes: checks.filter((c) => c.changed).map(({ index, changed }) => [index, changed]),
  }
}
/** 如对照失败，逐类关闭投影，定位漏掉的屏外遮光物。 */
function troubleshoot(i = 89) {
  const [x, z] = anchors[i % anchors.length]
  sample.turn = [
    x,
    z,
    i * 2.399,
    [-0.52, 0.109, 0.42, 0.83, 1.08][i % 5],
    [2.53, 4.29, 7.25][i % 3],
    i % 4 === 0 ? 0.73 : 0,
  ]
  const phase = [0.03, 0.5, 1][i % 3]
  const casters: T.Mesh[] = []
  flora.root.traverse((o) => {
    if (o instanceof T.Mesh && o.castShadow) casters.push(o)
  })
  const controls = ['全部', '无阴影', '仅树', '仅花', '野灌木', '凤尾蕨', '蓝花铃', '珍珠菊', '夕照百合']
  const result: Record<string, number> = {}
  for (const key of controls) {
    for (const o of casters) {
      const flower = o.name.endsWith(' · 近')
      o.castShadow =
        key === '全部' || (key === '仅树' && !flower) || (key === '仅花' && flower) || o.name.startsWith(key)
    }
    result[key] = compare('turn', phase, true).changed
  }
  for (const o of casters) o.castShadow = true
  return result
}
Object.assign(window, { floraPreview: { view, bench, compare, sweep, troubleshoot, init, summary: { low, cull } } })
view()
