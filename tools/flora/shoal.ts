import * as T from 'three'
import { createShoal } from '../../src/flora/shoal'
import { Island } from '../../src/world/island'
import { surface, waterLevel } from '../../src/world/terrain'
import { smooth } from '../../src/engine/math'

const query = new URLSearchParams(location.search)
const low = query.has('low')
const app = new Island(document.querySelector('canvas')!, low)
const { renderer, camera, scene, player } = app
const start = performance.now()
const built = scene.children.filter((o) => o.name === '近岸 · 跃波鱼群')
let animals = createShoal(low)
const init = performance.now() - start
scene.add(animals.root)
let bodies = animals.root.children[0] as T.InstancedMesh
const matrix = new T.Matrix4(),
  target = new T.Vector3(),
  eye = new T.Vector3()
const waterAim = new T.Vector3(),
  cameraFocus = new T.Vector3()
let actor = true,
  time = 0,
  first = 0,
  night = 0,
  fov = 38,
  viewAngle = 0
let u = 0,
  v = 0,
  speed = 0,
  heading = 0,
  origin = 0,
  level = 0
let look = 'lake'
const shots: Record<string, [number, number, number, number]> = {
  fish: [-7.65, 10.1, -1.56, 0],
  cove: [82.45, 16.4, 1.67, 0],
  mirror: [27.24, -15.86, 1.55, 0],
  girl: [44.76, -10.77, -0.986, 0],
  bank: [30.31, -8.93, 1.12, 0],
  shore: [-12.14, 10.71, -1.55, 0],
  foot: [87.83, 16.71, 1.55, 0],
  swim: [-12.66, 10.29, -1.55, 1.88],
  east: [92, 15.88, 1.68, 1.97],
  lake: [30.68, -15.49, 1.55, 1.72],
  lakeface: [30.68, -15.49, 1.55, 1.72],
  seaface: [-12.66, 10.29, -1.55, 1.88],
  high: [30.68, -15.49, 1.55, 1.72],
  under: [30.68, -15.49, 1.55, 1.72],
  left: [-14.41, 12.64, -0.39, 2.1],
  right: [92.84, 16.53, 2.41, 2.2],
}
function reset() {
  scene.remove(animals.root)
  animals.root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose()
      o.material.dispose()
      if (o instanceof T.InstancedMesh) o.dispose()
    }
  })
  animals = createShoal(low)
  bodies = animals.root.children[0] as T.InstancedMesh
  scene.add(animals.root)
}
app.acting = () => {
  for (const obj of built) obj.visible = false
  if (!actor) app.hero.root.visible = app.shadow.mesh.visible = false
  app.air.root.visible = app.trail.mesh.visible = false
}
app.framing = () => {
  if (query.has('rig')) return
  camera.position.copy(eye)
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  camera.updateMatrixWorld()
}
function place() {
  const p = player.pos
  const forward = Math.sin(heading),
    toward = -Math.cos(heading)
  const close = look.endsWith('face')
  actor = !(close || look === 'high' || query.has('hide'))
  const swimming = player.swimming
  if (bodies.count) {
    waterAim.set(0, 0, 0)
    for (let i = 0; i < bodies.count; i++) {
      bodies.getMatrixAt(i, matrix)
      waterAim.add(cameraFocus.setFromMatrixPosition(matrix))
    }
    waterAim.multiplyScalar(1 / bodies.count)
  } else if (first === 0) waterAim.set(p.x + forward * 4.12, level + 0.34, p.z + toward * 4.12)
  if (close || look === 'high') {
    target.copy(waterAim)
    const a = heading + viewAngle
    if (look === 'high') eye.copy(target).add(new T.Vector3(-1.3, 4.84, 2))
    else eye.copy(target).add(new T.Vector3(-1.76 * Math.sin(a), 0.173, 1.76 * Math.cos(a)))
    fov = close ? 29 : 35
  } else {
    const range = swimming ? 3.71 : 3.34
    const a = heading + viewAngle
    eye.set(
      p.x - Math.sin(a) * range,
      level + (swimming ? 1.39 : 2.08) + Math.max(0, p.y - level),
      p.z + Math.cos(a) * range
    )
    target.set(p.x + forward * 3.16, level + 0.51, p.z + toward * 3.16)
    fov = swimming ? 42 : 40
  }
  app.framing?.(0)
}
function step(t: number, dt: number) {
  const x = u + Math.sin(heading) * t * speed,
    z = v - Math.cos(heading) * t * speed
  time = origin + t
  const swimming = speed > 0.02
  level = waterLevel(x, z)
  player.swimming = swimming
  player.pos.set(x, swimming ? level - 1.05 : surface(x, z), z)
  player.facing = heading
  player.speed = speed
  player.swimTime = t
  app.rig.center(heading + viewAngle, 0.109, true)
  animals.update({ time, dt, night, swimming, at: player.pos })
}
function view(name = 'lake', elapsed = 0.42, phase = 0, angle = 0) {
  reset()
  look = name
  viewAngle = angle
  app.phase = phase
  night = smooth(0.49, 0.95, phase)
  ;[u, v, heading, speed] = shots[name] || shots.lake
  origin = Number(query.get('epoch') || 12)
  first = 0
  step(0, 0)
  for (let i = 1; i <= 360; i++) {
    step(i / 60, 1 / 60)
    if (animals.root.visible && bodies.count > 0) {
      first = i / 60
      break
    }
  }
  const span = elapsed > 1.81 ? 0.42 : elapsed
  const n = Math.max(1, Math.ceil(span * 60))
  for (let i = 1; i <= n; i++) step(first + (i * span) / n, span / n)
  place()
  app.time = time
  app.update(0, true)
  const visible = animals.root.visible && bodies.visible
  const pos = []
  if (visible)
    for (let i = 0; i < bodies.count; i++) {
      bodies.getMatrixAt(i, matrix)
      pos.push(
        cameraFocus
          .setFromMatrixPosition(matrix)
          .toArray()
          .map((x) => +x.toFixed(3))
      )
    }
  return {
    name,
    first,
    time,
    count: pos.length,
    pos,
    triangles: bodies.geometry.index!.count / 3,
    calls: renderer.info.render.calls,
    spray: (animals.root.children[1] as T.Mesh).geometry.drawRange.count / 3,
  }
}
async function bench(name = 'lake', frames = 120) {
  view(name, 0.03)
  const ms: number[] = []
  let before = performance.now(),
    errors = 0,
    active = 0,
    seen = 0
  const gl = renderer.getContext()
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    step(first + 0.03 + i / 60, 1 / 60)
    place()
    app.time = time - 1 / 60
    app.update(1 / 60, true)
    if (gl.getError() !== gl.NO_ERROR) errors++
    if (bodies.visible && animals.root.visible) seen++
    if (animals.root.visible) active++
    const now = performance.now()
    ms.push(now - before)
    before = now
  }
  ms.sort((a, b) => a - b)
  return {
    name,
    frames,
    active,
    seen,
    errors,
    median: ms[Math.floor(frames * 0.5)],
    p95: ms[Math.floor(frames * 0.95)],
  }
}
Object.assign(window, { floraPreview: { view, bench, init, summary: { low } } })
view(query.get('view') || 'lake', Number(query.get('t') || 0.44), Number(query.get('night') || 0))
if (query.has('play')) {
  let last = performance.now(),
    t = time - origin
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000)
    t += dt
    last = now
    step(t, dt)
    place()
    app.time = time - dt
    app.update(dt, true)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
