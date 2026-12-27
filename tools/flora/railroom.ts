import * as T from 'three'
import { createConductor } from '../../src/actors/conductor'
import { createAfterStation } from '../../src/buildings/afterstation'
import { smooth } from '../../src/engine/math'
import { RailRoom } from '../../src/rail/room'
import { initialStation, kinematics, type RailState } from '../../src/rail/trip'
import { defaults } from '../../src/story/storage'

const query = new URLSearchParams(location.search)
const low = query.has('low')
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  antialias: !query.has('sharp'),
  powerPreference: 'high-performance',
})
renderer.setSize(innerWidth, innerHeight)
const start = performance.now()
const room = new RailRoom(renderer, createAfterStation(low), createConductor(), low)
const init = performance.now() - start
if (query.has('clouds')) room.sky.clouds.scale.multiplyScalar(Number(query.get('clouds')))
if (query.has('flat')) renderer.shadowMap.enabled = false
const state: RailState = {
  stage: 'travel',
  anchor: initialStation(),
  checked: true,
  seen: ['gate', 'ticket', 'board', 'seat'],
  view: 0,
  open: !query.has('closed'),
  reply: 0,
  seconds: 0,
}
const options = defaults()
options.reduce = query.has('stable')
options.muted = true
room.bind(state, options)
const shots = ['auto', 'window', 'face', 'outside', 'engine', 'chase']
const stats = query.has('stats')
const costs = new Map<string, number>()
if (stats)
  room.trainRide.root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry
    const faces = (g.index?.count ?? g.attributes.position.count) / 3
    const measure = () => {
      const n = faces * (o instanceof T.InstancedMesh ? o.count : 1)
      costs.set(o.name, (costs.get(o.name) ?? 0) + n)
    }
    o.onBeforeRender = measure
    o.onBeforeShadow = measure
  })
function preview(name: string, t: number, dt: number) {
  state.seconds = t
  state.view = Math.max(0, shots.indexOf(name))
  state.stage = t >= 64 ? 'arrival' : name === 'walk' ? 'walk' : 'travel'
  if (stats) costs.clear()
  room.render(dt)
  const { distance } = kinematics(t)
  if (room.current === 5 && query.has('side')) {
    room.camera.position.z = 5.86 - Number(query.get('side')) * (1 - smooth(20, 66, distance))
    room.camera.lookAt(room.camera.aspect < 1 ? -13.86 : 9.78, 0.78, -4.92)
    renderer.render(room.scene, room.camera)
  }
  return {
    name,
    current: room.current,
    t,
    distance,
    draws: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    meshCounts: stats
      ? {
          total: [...costs.values()].reduce((a, b) => a + b, 0),
          groups: [...costs]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 14)
            .map(([k, n]) => k + '=' + n)
            .join(' '),
        }
      : undefined,
    camera: room.camera.position.toArray().map((a) => +a.toFixed(3)),
  }
}
function view(name = 'window', time = 12, theta = 0, pitch = 0) {
  room.clearLook()
  const out = preview(name, time, 1 / 60)
  if (theta !== 0 || pitch !== 0) {
    room.rotate(theta / 0.002, pitch / 0.002)
    return preview(name, time, 0)
  }
  return out
}
async function bench(name = 'auto', frames = 120) {
  const ms: number[] = []
  const sections: {
    second: number
    median: number
    p95: number
    long: number
    max: number
    triangles: number
    calls: number
  }[] = []
  let partTris = 0,
    partCalls = 0,
    partStart = 0
  const start = Number(query.get('t') || 0)
  let before = performance.now(),
    errors = 0,
    tris = 0,
    calls = 0,
    worst = 0,
    long = 0
  const gl = renderer.getContext()
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const result = preview(name, Math.min(64, start + i / 60), 1 / 60)
    if (gl.getError() !== gl.NO_ERROR) errors++
    const now = performance.now()
    const delta = now - before
    if (delta > worst) worst = delta
    if (delta > 28) long++
    ms.push(delta)
    before = now
    tris += result.triangles
    calls += result.draws
    partTris += result.triangles
    partCalls += result.draws
    if (i === frames - 1 || (i % 240 === 239 && i < frames - 60)) {
      const sample = ms.slice(partStart).sort((a, b) => a - b)
      const n = sample.length
      sections.push({
        second: start + partStart / 60,
        median: +sample[Math.floor(n * 0.5)].toFixed(2),
        p95: +sample[Math.floor(n * 0.95)].toFixed(2),
        max: +sample[n - 1].toFixed(2),
        long: sample.filter((v) => v > 28).length,
        triangles: Math.round(partTris / n),
        calls: Math.round(partCalls / n),
      })
      partStart = i + 1
      partTris = partCalls = 0
    }
  }
  ms.sort((a, b) => a - b)
  return {
    name,
    start,
    frames,
    errors,
    median: ms[Math.floor(frames * 0.5)],
    p95: ms[Math.floor(frames * 0.95)],
    long,
    worst,
    sections,
    triangles: Math.round(tris / frames),
    calls: Math.round(calls / frames),
  }
}

Object.assign(window, { floraPreview: { view, bench, init, summary: { low, open: state.open } } })
const shot = query.get('view') || 'auto'
let t = Number(query.get('t') || 0.071)
preview(shot, t, 0)
if (query.has('play')) {
  let last = performance.now()
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000)
    t = Math.min(t + dt, 64)
    last = now
    preview(shot, t, dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
