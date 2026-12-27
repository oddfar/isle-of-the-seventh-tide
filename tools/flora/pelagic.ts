import * as T from 'three'
import { Island } from '../../src/world/island'
import { Sailing } from '../../src/marine/sailing'
import { launch } from '../../src/marine/chart'
import { createCutter } from '../../src/buildings/cutter'
import { smooth } from '../../src/engine/math'
import { fresh, type Save } from '../../src/story/model'
import { defaults } from '../../src/story/storage'

const query = new URLSearchParams(location.search)
const low = query.has('low')
const app = new Island(document.querySelector('canvas')!, low)
const boat = createCutter()
const start = performance.now()
const sailing = new Sailing(
  app,
  boat,
  () => {},
  () => {}
)
const init = performance.now() - start
const { camera, renderer } = app
const sea = sailing.creatures
const hud = document.createElement('div')
const source: Record<string, Save> = {}
const aim = new T.Vector3(),
  eye = new T.Vector3()
let angle = 0,
  mode = 'sail',
  night = 0
let guided = false
const first = () => sea.root.getObjectByName('逐浪 · 金斑海豚')!
const whale = () => sea.root.getObjectByName('北辰 · 座头鲸')!
const snap = query.has('snap')
async function load() {
  if (snap) {
    source.sail = await fetch('/tests/存档/归航灯-经过-moor.json').then((r) => r.json())
    source.north = await fetch('/tests/存档/海试二-经过-north.json').then((r) => r.json())
  }
}
function begin(name: string, phase: number, orbit: number) {
  mode = name
  angle = orbit
  const north = ['north', 'whale', 'tail'].includes(name)
  const use = source[north ? 'north' : 'sail']
  const s = use ? structuredClone(use) : fresh()
  if (!s.run.sailing) s.run.sailing = north ? { x: 51.032, z: -82.288, yaw: -1.0568, seconds: 16.416 } : launch()
  if (north) s.memory.once = ['sea-east', 'sea-north']
  const v = s.run.sailing
  if (['pass', 'fast', 'wheel', 'escort', 'pair', 'glow', 'east'].includes(name))
    Object.assign(v, { x: 115, z: 35, yaw: -0.128, seconds: 0 })
  if (['horizon', 'course'].includes(name)) Object.assign(v, { x: 76, z: -67, yaw: -1.015, seconds: 0 })
  if (name === 'sunset') Object.assign(v, { x: 27, z: 75, yaw: -1.63, seconds: 0 })
  app.time = 0
  sailing.reset()
  sailing.sync(s, hud, defaults())
  guided = name === 'course'
  if (guided) sailing.select('north')
  app.sync(s)
  app.phase = phase || (name === 'glow' ? 1 : name === 'sunset' ? 0.55 : sailing.phase)
  night = app.night = smooth(0.49, 0.95, app.phase)
}
function customView() {
  const close = ['arc', 'foam', 'escort', 'whale', 'tail', 'pair', 'east'].includes(mode)
  if (!close) return
  const big = ['whale', 'tail'].includes(mode)
  const o = big ? whale() : first()
  aim.copy(o.position)
  const a = -o.rotation.y + (angle || (big ? -1.34 : 1.13))
  const d = big ? 18 : mode === 'foam' ? 6.21 : mode === 'pair' ? 9.5 : 4.83
  aim.y = big ? 1.13 : Math.max(0.26, aim.y)
  if (mode === 'pair') aim.lerp(boat.root.position, 0.47)
  eye.copy(aim)
  eye.x += d * Math.sin(a)
  eye.z -= d * Math.cos(a)
  eye.y += big ? (mode === 'tail' ? 1.68 : 3.26) : mode === 'foam' ? 2.63 : mode === 'pair' ? 2.69 : 0.72
  camera.position.copy(eye)
  camera.fov = big ? 32 : mode === 'pair' ? 48 : 33
  camera.lookAt(aim)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  sea.update(app.time, 0, night, boat.root.position, sailing.helm!.state.yaw, sailing.helm!.speed, camera)
}
app.framing = (dt) => {
  sailing.frame(dt)
  customView()
  if (query.has('hide')) sea.root.visible = false
}
function drive(dt: number, render: boolean) {
  const move = ['whale', 'north', 'tail'].includes(mode) ? 0 : 1
  const spin = mode === 'wheel' ? 0.78 * Math.sin(app.time * 0.97) : 0
  sailing.step({ forward: move, right: spin, jump: false, heading: 0, fast: mode === 'fast' }, dt)
  if (render) app.update(dt, true)
  else {
    app.time += dt
    sailing.frame(dt)
  }
}
function view(name = 'sail', time = 2.2, phase = 0, orbit = 0) {
  begin(name, phase, orbit)
  const n = Math.max(1, Math.round(time * 60))
  for (let i = 0; i < n; ++i) drive(time / n, false)
  app.update(0, true)
  const meshCounts: Record<string, number[]> = {}
  let extra = 0,
    draw = 0
  sea.root.traverseVisible((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points) {
      const amount = Math.min(
        o.geometry.index?.count ?? o.geometry.attributes.position.count,
        o.geometry.drawRange.count
      )
      if (o instanceof T.Mesh) extra += amount / 3
      meshCounts[o.name] = [...o.position.toArray().map((x) => +x.toFixed(2)), amount]
      draw++
    }
  })
  const pos = sailing.helm!.state
  return {
    name,
    time,
    x: +pos.x.toFixed(2),
    z: +pos.z.toFixed(2),
    extra,
    draw,
    photo: sea.landmark().map((a) => [a.id, +a.at.y.toFixed(2), +a.radius.toFixed(2)]),
    meshCounts,
  }
}
async function bench(name = 'pass', n = 120, shadows = true) {
  renderer.shadowMap.enabled = shadows
  begin(name, 0, 0)
  drive(1 / 60, true)
  const times: number[] = []
  let before = performance.now(),
    errors = 0,
    visible = 0,
    peak = 0
  let records = 0
  const start = before
  for (let i = 0; i < n; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    drive(1 / 60, true)
    const gl = renderer.getContext()
    if (gl.getError() !== gl.NO_ERROR) errors++
    const cur = performance.now()
    times.push(cur - before)
    before = cur
    const landmark = sea.landmark()
    if (landmark.length) records++
    if (sea.root.visible) visible++
    peak = Math.max(peak, renderer.info.render.triangles)
  }
  times.sort((a, b) => a - b)
  return {
    name,
    n,
    errors,
    visible,
    records,
    peak,
    median: times[Math.floor(n * 0.5)],
    p95: times[Math.floor(n * 0.95)],
    mean: (before - start) / n,
  }
}
void load().then(() => {
  Object.assign(window, { floraPreview: { view, bench, init, summary: { snap, low } } })
  view(query.get('scene') || 'sail', Number(query.get('t')) || 2.52)
  if (query.has('play')) {
    let last = performance.now()
    const frame = () => {
      const now = performance.now(),
        dt = Math.min(0.09, (now - last) / 1000)
      last = now
      drive(dt, true)
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
})
