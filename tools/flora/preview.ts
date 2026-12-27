import * as T from 'three'
import { createFlora, type PlantKind } from '../../src/flora'
import { random } from '../../src/flora/model'
import { height, coastDistance, pathDistance, slope } from '../../src/world/terrain'
import { boulders, groundMesh, pebbles, verge } from '../../src/world/ground'

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(1)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
document.body.appendChild(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color(0x82c9fc)
scene.fog = new T.FogExp2(0xafd9ed, 0.012)
const camera = new T.PerspectiveCamera(49, innerWidth / innerHeight, 0.04, 300)
const sun = new T.DirectionalLight(0xfff1d2, 2.2)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -21
sun.shadow.camera.right = 21
sun.shadow.camera.top = 21
sun.shadow.camera.bottom = -21
sun.shadow.camera.near = 0.1
sun.shadow.camera.far = 105
sun.shadow.normalBias = 0.027
sun.shadow.bias = -0.00015
const hemi = new T.HemisphereLight(0xfffaff, 0xb6cbff, 1.7)
scene.add(sun, sun.target, hemi)
const root = new T.Group()
scene.add(root)
const q = new URLSearchParams(location.search)
const trunkY = height(4.1, -2.35) - Number(q.get('sink') || 0.235)
const heroY = height(0, 0)
const sea = new T.Mesh(new T.PlaneGeometry(340, 340), new T.MeshBasicMaterial({ color: 0x1494ca }))
sea.rotation.x = -Math.PI * 0.5
sea.receiveShadow = true
scene.add(sea)
const ground = new T.Group()
ground.add(groundMesh(), verge(), pebbles())
if (!q.has('plain')) ground.add(boulders([]))
scene.add(ground)
const flora = createFlora(q.has('low'))
const rnd = random(59731)
const summary: Partial<Record<PlantKind, number>> = {}
function add(kind: PlantKind, x: number, z: number, scale: number, yaw = rnd() * Math.PI * 2, y = height(x, z)) {
  flora.plant(kind, x, y, z, scale, yaw, Math.floor(rnd() * 99999))
  summary[kind] = (summary[kind] ?? 0) + 1
}
add('ancient', 4.1, -2.35, 1, 0, trunkY)
const trees: PlantKind[] = ['oak', 'pine', 'palm', 'dead']
const flowers: PlantKind[] = ['daisy', 'lily', 'blue', 'reed', 'fern', 'bush']
const start = performance.now()
for (let i = 0; i < 4; i++) add(trees[i], 11 + i * 6, -8, 1, 0.2)
for (let i = 0; i < 6; i++) add(flowers[i], 12 + i, -4, 1)
if (!q.has('bare')) {
  for (let k = 0; k < 43000; k++) {
    const x = rnd() * 103 - 10,
      z = rnd() * 113 - 65
    if (coastDistance(x, z) < 3.1 || pathDistance(x, z) < 0.06 || slope(x, z) > 0.86) continue
    if (x > 9 && x < 33 && z > -14 && z < 4) continue
    const s = 0.54 + rnd() * 0.9
    if (k < 360 && x > 2 && pathDistance(x, z) > 1.24 && Math.hypot(x - 4.1, z + 2.35) > 3.4)
      add(trees[k % 4], x, z, s)
    else if (k < 1000) add('bush', x, z, s)
    else if (k < 1600) add('fern', x, z, s)
    else if (k < 5800) add(flowers[k % 3], x, z, s)
    else add('grass', x, z, s)
  }
  for (let k = 0; k < 2400; k++) {
    const x = rnd() * 10 - 4,
      z = rnd() * 14 - 11
    if (pathDistance(x, z) < 0.04) continue
    const s = 0.71 + rnd() * 0.75
    if (k % 45 === 0) add('fern', x, z, s)
    else if (k % 34 === 0) add('lily', x, z, s)
    else if (k % 19 === 0) add('daisy', x, z, s)
    else add('grass', x, z, s)
  }
}
flora.finish()
root.add(flora.root)
const init = performance.now() - start
const focus = new T.Vector3()
function view(name = 'opening', time = 2.2, night = 0, ring = 0) {
  function look(x: number, y: number, z: number, px: number, py: number, pz: number) {
    camera.position.set(x, y, z)
    camera.lookAt(px, py, pz)
    focus.set(px, py, pz)
  }
  camera.fov = +(q.get('fov') ?? 49)
  if (name === 'opening') {
    focus.set(0, heroY, 0)
    camera.position.set(0.56, heroY + 2.05, 4.27)
    camera.rotation.set(-0.109, 0.007, 0, 'YXZ')
  } else if (name === 'bell') look(3.21, trunkY + 2.82, -0.19, 3.21, trunkY + 2.81, -2.03)
  else if (name === 'bark') look(0.5, trunkY + 1.3, 1.6, 4.15, trunkY + 1.58, -2.32)
  else if (name === 'bottom') look(1.7, trunkY + 0.65, 0.28, 3.43, trunkY + 0.56, -1.69)
  else if (name === 'full') look(-0.78, 4.35, 10.06, 2.77, trunkY + 4, -2.35)
  else if (name === 'crown') look(-5.96, 9.12, -6.47, 3.89, trunkY + 5.73, -2.35)
  else if (name === 'flowers') look(12.5, height(12.5, -2.79) + 0.73, -2.79, 12.5, height(12.5, -4) + 0.31, -4)
  else if (name === 'bush') {
    const a = Number(q.get('az') ?? 0.35)
    look(
      17 + Math.sin(a) * 2.1,
      height(17, -4) + Number(q.get('h') ?? 1.07),
      -4 + Math.cos(a) * 2.1,
      17,
      height(17, -4) + 0.465,
      -4
    )
    focus.set(17 + Math.sin(a) * 3.1, height(17, -4), -4 + Math.cos(a) * 3.1)
  } else if (name === 'patch') look(14.55, height(14.55, -4) + 1.08, -0.42, 14.55, height(14.55, -4) + 0.48, -4.06)
  else if (name === 'trees') look(20, 5.75, 8.29, 20, 5.11, -8.13)
  else if (name === 'back') look(28, 6, -14, 8, 2, -11)
  else if (name === 'forest') look(53, 5.67, 6, 47, 5, -11)
  else if (name === 'over') look(42, 72, 2, 42, 0, -12)
  else if (name === 'low') look(1.68, height(1.68, -2) + 1.36, -1.85, 1.74, trunkY + 3.38, -2.08)
  camera.updateProjectionMatrix()
  sun.target.position.copy(focus)
  sun.position.copy(focus).add(new T.Vector3(-18, 26.4, 12.6))
  sun.intensity = 2.2 * (1 - night) + 0.81 * night
  sun.color.set(0xfff1d2).lerp(new T.Color(0x89aeff), night)
  hemi.intensity = 1.7 * (1 - night) + 0.68 * night
  hemi.color.set(0xfffaff).lerp(new T.Color(0x8191ef), night)
  hemi.groundColor.set(0xb6cbff).lerp(new T.Color(0x524281), night)
  ;(scene.background as T.Color).set(0x82c9fc).lerp(new T.Color(0x080f34), night)
  scene.fog!.color.set(0xafd9ed).lerp(new T.Color(0x1d234a), night)
  ;(scene.fog as T.FogExp2).density = 0.012 + night * 0.025
  flora.update(time, night, ring, focus)
  renderer.render(scene, camera)
  const cpu = renderer.info.render
  const meshCounts: Record<string, number[]> = {}
  root.traverseVisible((obj) => {
    if (obj instanceof T.Mesh) {
      const tri = (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3
      const count = obj instanceof T.InstancedMesh ? obj.count : 1
      meshCounts[obj.name] = [tri, count, tri * count]
    }
  })
  const total = Object.values(meshCounts).reduce((a, b) => a + b[2], 0)
  const stamp = new T.Vector3(2.9, trunkY + 2.94, -2.05).project(camera)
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
  ground.visible = !onlyPlants
  renderer.shadowMap.enabled = shadows
  view(name)
  const times: number[] = []
  const start = performance.now()
  let prev = start
  for (let i = 0; i < n; ++i) {
    await new Promise<void>((r) => requestAnimationFrame(() => r()))
    const t = performance.now()
    focus.x += 0.1
    sun.position.x += 0.1
    sun.target.position.x += 0.1
    camera.position.x += 0.1
    flora.update(t * 0.001, 0, 0, focus)
    renderer.render(scene, camera)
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
const data = { view, bench, init, summary }
Object.assign(window, { floraPreview: data })
view()
