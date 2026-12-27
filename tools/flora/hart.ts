import * as T from 'three'
import { createHart, type HartPose } from '../../src/flora/hart'
import { Island } from '../../src/world/island'
import { locations } from '../../src/world/atlas'
import { surface, waterLevel } from '../../src/world/terrain'
import { smooth } from '../../src/engine/math'

const query = new URLSearchParams(location.search)
const low = query.has('low'),
  studio = query.has('studio')
const canvas = document.querySelector('canvas')!
const app = studio ? undefined : new Island(canvas, low)
const scene = app?.scene ?? new T.Scene()
const renderer = app?.renderer ?? new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
const camera = app?.camera ?? new T.PerspectiveCamera(37, innerWidth / innerHeight, 0.026, 314)
const sun = new T.DirectionalLight('#fff1d2', 2.2)
const sky = new T.HemisphereLight('#fffaff', '#b6cbff', 1.7)
if (studio) {
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.background = new T.Color('#83bcce')
  sun.position.set(-2.51, 3.54, -1.76)
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -1.74, right: 1.74, top: 1.72, bottom: -1.72, near: 0.01, far: 16 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.0011
  sun.shadow.bias = -0.00014
  sun.castShadow = true
  const floor = new T.Mesh(new T.PlaneGeometry(37, 37), new T.MeshLambertMaterial({ color: '#a9cd99' }))
  floor.rotation.x = -Math.PI * 0.5
  floor.receiveShadow = true
  scene.add(sun, sun.target, sky, floor)
}
for (const o of scene.children) if (o.name === '拾月') o.visible = false
let animal: ReturnType<typeof createHart>
function fresh() {
  if (animal) {
    scene.remove(animal.root)
    animal.root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        o.material.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
        if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
      }
    })
  }
  animal = createHart(low)
  scene.add(animal.root)
}
const start = performance.now()
fresh()
const init = performance.now() - start
const ground = studio
  ? () => 0
  : (x: number, z: number) => (road === 'bank' ? Math.max(surface(x, z), waterLevel(x, z)) : surface(x, z))
const target = new T.Vector3(),
  eye = new T.Vector3()
let lens = 37,
  actor = false
let anchorX = 0,
  anchorZ = 0,
  heading = 0,
  mode: HartPose['mode'] = 'idle',
  speed = 0,
  night = 0
let road = 'front',
  angle = 0
const poses: HartPose['mode'][] = ['idle', 'gaze', 'graze', 'walk', 'run', 'bow']
const anchors: Record<string, [number, number, number]> = {
  grove: [...locations.deerGrove, -1.46],
  post: [...locations.deerPost, 1.32],
  wind: [...locations.deerWind, 1.91],
  lake: [...locations.deerLake, -0.63],
  forest: [15.42, -30, 2.95],
  trail: [15.62, -27.1, 2.82],
  bank: [26.82, -16.2, 1.59],
  slope: [34.2, -40.6, -1.08],
  woods: [31, -36, 2.84],
  mount: [53, -15, 2.22],
  together: [...locations.deerGrove, -1.46],
  lead: [...locations.deerPost, 1.63],
}
function setup(name: string, phase: number, choice: number) {
  road = name
  angle = choice
  actor = name === 'together' || name === 'lead'
  fresh()
  const [x, z, facing] = anchors[name] ?? anchors.grove
  anchorX = studio ? 0 : x
  anchorZ = studio ? 0 : z
  heading = studio ? 0 : facing
  mode = poses.includes(name as HartPose['mode'])
    ? (name as HartPose['mode'])
    : name === 'bank'
      ? 'graze'
      : name === 'lead'
        ? 'walk'
        : name === 'grove' || name === 'post' || name === 'together'
          ? 'gaze'
          : 'idle'
  if (query.has('mode')) mode = query.get('mode') as HartPose['mode']
  speed = mode === 'walk' ? 1.54 : mode === 'run' ? 5.31 : 0
  if (query.has('speed')) speed = +(query.get('speed') || 0)
  night = smooth(0.49, 0.95, phase)
  if (app) {
    app.phase = phase
    app.time = 0
    app.framing = project
    app.acting = () => {
      app.hero.root.visible = app.shadow.mesh.visible = actor
      app.air.root.visible = false
      app.trail.mesh.visible = false
    }
  } else {
    sky.intensity = 1.7 - night * 1.32
    sun.intensity = 2.2 - night * 1.87
    sky.color.set(night > 0.5 ? '#7197dd' : '#fffaff')
    sun.color.set(night > 0.5 ? '#688bcc' : '#fff1d2')
    scene.background = new T.Color(night > 0.5 ? '#13355a' : '#83bcce')
  }
}
function project() {
  camera.position.copy(eye)
  camera.fov = lens
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  camera.updateMatrixWorld()
}
function place() {
  const p = animal.root.position
  const shots: Record<string, [number, number, number, number, number, number]> = {
    front: [0.02, 3.48, 1.24, 1.04, -0.18, 37],
    side: [0.93, 3.64, 1.44, 0.994, -0.13, 36],
    profile: [1.56, 3.5, 1.16, 0.981, -0.07, 36],
    low: [0.97, 3.43, 0.49, 0.926, -0.09, 36],
    back: [2.78, 3.62, 1.22, 1.02, -0.1, 36],
    head: [0.67, 1.43, 1.49, 1.41, -0.829, 33],
    face: [0.27, 1.007, 1.34, 1.346, -0.886, 33],
    eye: [1.17, 0.761, 1.34, 1.36, -0.872, 28],
    ear: [1.03, 1.79, 1.55, 1.592, -0.68, 34],
    rack: [0.45, 1.59, 1.82, 1.71, -0.72, 32],
    hoof: [1.04, 1.26, 0.24, 0.21, -0.37, 26],
    coat: [1.51, 1.63, 1.16, 0.85, -0.03, 29],
    top: [1.08, 1.29, 4.35, 0.96, -0.11, 38],
    graze: [1.38, 3.08, 0.87, 0.642, -0.31, 33],
    bow: [0.77, 3.58, 1.37, 0.81, -0.32, 34],
    walk: [1.12, 3.96, 1.36, 0.98, -0.13, 33],
    run: [1.48, 3.93, 1.14, 0.91, -0.16, 33],
    grove: [-0.44, 3.95, 1.43, 1.015, -0.24, 36],
    post: [0.69, 4.36, 1.62, 1.02, -0.17, 37],
    wind: [-0.74, 4.87, 1.61, 1.08, -0.13, 35],
    lake: [0.53, 4.23, 1.48, 0.99, -0.11, 35],
    bank: [1.14, 4.31, 1.03, 0.674, -0.31, 32],
    slope: [1.37, 4.51, 1.24, 0.96, -0.13, 37],
    forest: [0.62, 4.32, 1.29, 1.05, -0.12, 36],
    trail: [0.03, 9.37, 1.72, 1.24, -0.17, 39],
    woods: [-0.13, 12.41, 1.89, 1.01, -0.11, 42],
    together: [0.8, 5.75, 1.63, 0.93, -1.13, 36],
    lead: [Math.PI, 7.6, 2.01, 1.13, 2.13, 47],
  }
  const [angleOff, d, lookY, h, lz, fov] = shots[road] ?? shots.front
  const a = heading + (angle || angleOff)
  target.set(p.x - lz * Math.sin(heading), p.y + h, p.z + lz * Math.cos(heading))
  eye.set(target.x + d * Math.sin(a), p.y + lookY, target.z - d * Math.cos(a))
  lens = fov
  if (road === 'medal' || road === 'reverse' || road === 'string') {
    const hook = animal.root.getObjectByName('拾月 · 青绳铜牌')!
    target.set(0, road === 'string' ? -4.6 : -9.91, 0)
    eye
      .copy(target)
      .add(
        new T.Vector3(
          road === 'reverse' ? 9.41 : 3.4,
          1.3,
          road === 'reverse' ? 12.81 : road === 'medal' ? -32.71 : -49.52
        )
      )
    hook.localToWorld(target)
    hook.localToWorld(eye)
    lens = road === 'reverse' ? 33 : 23
  }
  project()
  if (app) {
    const sign = road === 'lead' ? -1 : 1
    const dist = road === 'lead' ? 4.12 : actor ? 2.16 : 3.18
    const x = p.x + sign * Math.sin(heading) * dist,
      z = p.z - sign * Math.cos(heading) * dist
    app.player.pos.set(x, surface(x, z), z)
    app.player.facing = heading + (sign === 1 ? Math.PI : 0)
  }
}
function pose(time: number, dt: number, elapsed = 0) {
  const x = anchorX + Math.sin(heading) * speed * elapsed,
    z = anchorZ - Math.cos(heading) * speed * elapsed
  animal.root.position.set(x, ground(x, z), z)
  animal.root.rotation.y = -heading
  animal.update({ time, dt, mode, speed, night, ground })
}
function view(name = 'front', time = 2.2, phase = 0, choice = 0) {
  setup(name, phase, choice)
  const n = Math.max(1, Math.ceil(time * 60))
  for (let i = 0; i <= n; i++) pose((i * time) / n, i ? time / n : 0, ((i - n) * time) / n)
  place()
  if (app) {
    app.time = time
    app.update(0, true)
  } else renderer.render(scene, camera)
  const body = animal.root.children[0] as T.SkinnedMesh
  const bounds = new T.Box3()
  const point = new T.Vector3()
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld)
    bounds.expandByPoint(point)
  }
  return {
    name,
    mode,
    time,
    triangles: body.geometry.index!.count / 3,
    size: bounds
      .getSize(point)
      .toArray()
      .map((x) => +x.toFixed(3)),
    feet: +(bounds.min.y - animal.root.position.y).toFixed(3),
    calls: renderer.info.render.calls,
  }
}
async function bench(name = 'forest', frames = 180) {
  view(name, 1.52)
  let t = 1.52
  const times: number[] = []
  let before = performance.now(),
    errors = 0
  const start = before
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    t += 1 / 60
    pose(t, 1 / 60, (i - frames * 0.5) / 60)
    place()
    if (app) app.update(1 / 60, true)
    else renderer.render(scene, camera)
    const gl = renderer.getContext()
    if (gl.getError() !== gl.NO_ERROR) errors++
    const now = performance.now()
    times.push(now - before)
    before = now
  }
  times.sort((a, b) => a - b)
  return {
    name,
    frames,
    errors,
    median: times[Math.floor(frames * 0.5)],
    p95: times[Math.floor(frames * 0.95)],
    mean: (before - start) / frames,
  }
}
Object.assign(window, { floraPreview: { view, bench, init, summary: { studio, low } } })
view(query.get('scene') || 'front', 2.11, Number(query.get('night') || 0))
if (query.has('play')) {
  let last = performance.now(),
    time = 2.11
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000)
    last = now
    time += dt
    pose(time, dt)
    place()
    if (app) app.update(dt, true)
    else renderer.render(scene, camera)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
