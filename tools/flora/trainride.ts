import * as T from 'three'
import { createTrainRide } from '../../src/flora/trainride'
import { createSky } from '../../src/world/sky'
import { clamp, mix, smooth } from '../../src/engine/math'

const query = new URLSearchParams(location.search)
const low = query.has('low'),
  solo = query.has('solo'),
  metres = query.has('metres')
const canvas = document.querySelector('canvas')!
const scene = new T.Scene()
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
renderer.setSize(innerWidth, innerHeight)
const camera = new T.PerspectiveCamera(46, innerWidth / innerHeight, 0.048, 785)
const target = new T.Vector3(),
  eye = new T.Vector3(),
  sunset = new T.Vector3(0.73, 0.18, 0.54).normalize()
const moon = new T.Vector3(0.23, 0.303, 0.96).normalize()
const sky = createSky(scene, renderer)
sky.water.root.visible = false
sky.clouds.scale.y = 0.57
sky.clouds.rotation.z = 0.026
sky.sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048)
if (query.has('plain')) renderer.shadowMap.enabled = false
const start = performance.now()
const ride = createTrainRide(low)
const init = performance.now() - start
const station = solo ? undefined : (await import('../../src/buildings/afterstation')).createAfterStation(low)
if (station) scene.add(station.root)
scene.add(ride.root)
const dome = scene.children.find(
  (o) => o instanceof T.Mesh && o.material instanceof T.ShaderMaterial && o.material.uniforms.horizon
) as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
const info = { low, solo, metres, objects: 0, totalVertices: 0, triangles: 0 }
ride.root.traverse((o) => {
  if (!(o instanceof T.Mesh)) return
  const n = o instanceof T.InstancedMesh ? o.count : 1
  info.objects++
  info.totalVertices += o.geometry.attributes.position.count
  info.triangles += (n * (o.geometry.index?.count || o.geometry.attributes.position.count)) / 3
})
function travel(t: number) {
  t = clamp(t, 0, 64)
  const u = t / 10,
    v = (64 - t) / 10
  const speed = 20 * smooth(0, 10, t) * smooth(64, 54, t)
  const distance =
    t < 10 ? 200 * u ** 3 * (1 - 0.5 * u) : t <= 54 ? 100 + (t - 10) * 20 : 1080 - 200 * v ** 3 * (1 - 0.5 * v)
  return { distance, speed }
}
function sceneFrame(name: string, t: number, phaseOverride: number, angle: number, dt: number) {
  const route = travel(t)
  const distance = metres ? t : route.distance,
    speed = metres ? 19.9 : route.speed
  const elapsed = metres ? 5 + t / 20 : t
  const phase = phaseOverride || mix(0.457, 0.941, smooth(0, 64, elapsed))
  const night = smooth(0.49, 0.95, phase)
  const time = 13.24 + elapsed
  const shots: Record<string, [number, number, number, number, number, number, number]> = {
    window: [2.37, 1.28, -2.15, 2.72, 1.318, -1.15, 46],
    gravel: [0.01, -1.43, 6.21, 0.01, -1.8, -3.02, 36],
    toe: [3.21, -0.37, 10.36, 0.41, -2.49, -3, 44],
    trestle: [0.01, 2.73, 26, 0.1, -3.94, -3, 43],
    pane: [2.37, 1.35, -2.54, 2.63, 1.388, -1.54, 46],
    beside: [2.16, 1.51, -3.29, 2.74, 1.38, -1.48, 51],
    reverse: [2.45, 1.34, -3.85, 2.73, 1.39, -4.86, 45],
    inside: [-4.1, 1.45, -2.87, 0.91, 1.23, -2.97, 52],
    forward: [32.88, 4.52, 10.94, 8.29, 0.87, -3.09, 43],
    engine: [27.87, 2.86, -14.24, 10.23, 0.86, -3.04, 43],
    chase: [-37.1, 6.84, 5.86, 9.78, 0.78, -4.92, 47],
    wing: [-31.29, 5.58, -10.78, 4.3, 0.81, -1.08, 44],
    side: [1.71, 4.93, -33.68, 3.8, 0.383, -2.8, 45],
    span: [23.11, -9.6, 48.91, 0.54, -4.8, -2.77, 42],
    whole: [39.9, 18.3, -60.28, 5.9, -1.04, 3.14, 38],
    map: [0.01, 134, -13.93, 0, 0, -12.1, 64],
    start: [1.32, 1.93, 11.46, -0.821, 1.38, -0.45, 45.5],
    station: [4.11, 1.56, 2.61, 0.71, 2.14, 19.82, 47],
    horizon: [2.71, 2.13, 1.6, 9.01, 0.26, 40.5, 46],
    vista: [8.99, 13.04, 8.59, 14.4, -12.68, 71.6, 51],
  }
  const [x, y, z, tx, ty, tz, fov] = shots[name] || shots.window
  target.set(tx, ty, tz)
  eye.set(x, y, z)
  if (angle !== 0) {
    target
      .sub(eye)
      .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
      .add(eye)
  }
  camera.position.copy(eye)
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  camera.updateMatrixWorld()
  if (station) {
    station.root.userData.distance = distance
    station.root.userData.speed = speed
    station.root.userData.doorOpen = distance > 0.003 ? 0 : 1
    station.root.userData.windowOpen = query.has('closed') ? 0 : 1
    station.update(time, dt, night)
  }
  ride.update({ time, dt, night, distance, speed })
  sky.update(time, phase, camera, target)
  dome.material.uniforms.light.value.copy(sunset).lerp(moon, night).normalize()
  sky.fog.density = 0.0038 + 0.001 * night
  sky.fog.color.set('#ffd2ab').lerp(new T.Color('#223858'), night)
  sky.sun.color.set('#ffca87').lerp(new T.Color('#98caff'), night)
  sky.sun.position
    .set(-36, 21, -24)
    .lerp(new T.Vector3(11, 28, 40), night)
    .add(target)
  sky.sun.intensity = mix(2.91, 1.12, night)
  sky.ambient.intensity = mix(1.51, 0.91, night)
  sky.ambient.color.set('#ffe3c3').lerp(new T.Color('#9cc6ff'), night)
  sky.ambient.groundColor.set('#9b91bd').lerp(new T.Color('#6e77b3'), night)
  renderer.render(scene, camera)
  return {
    name,
    t,
    distance,
    night: +night.toFixed(3),
    speed: +speed.toFixed(2),
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
  }
}
function view(name = 'window', time = 12, phase = 0, choice = 0) {
  return sceneFrame(name, time, phase, choice, 0)
}
async function bench(name = 'window', frames = 120) {
  const ms: number[] = []
  let before = performance.now(),
    errors = 0,
    tris = 0,
    calls = 0
  const gl = renderer.getContext()
  const t = Number(query.get('t') || 8)
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const result = sceneFrame(name, t + i * (metres ? 0.332 : 1 / 60), 0, 0, 1 / 60)
    if (gl.getError() !== gl.NO_ERROR) errors++
    const now = performance.now()
    ms.push(now - before)
    before = now
    tris += result.triangles
    calls += result.calls
  }
  ms.sort((a, b) => a - b)
  return {
    name,
    t,
    frames,
    errors,
    median: ms[Math.floor(frames * 0.5)],
    p95: ms[Math.floor(frames * 0.95)],
    triangles: Math.round(tris / frames),
    calls: Math.round(calls / frames),
  }
}

Object.assign(window, { floraPreview: { view, bench, init, summary: info } })
const shot = query.get('view') || 'window'
let t = Number(query.get('t') || 1.56)
view(shot, t)
if (query.has('play')) {
  let last = performance.now()
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000)
    t += dt * (metres ? 20 : 1)
    last = now
    sceneFrame(shot, t, 0, 0, dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
