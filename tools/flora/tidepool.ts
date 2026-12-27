import * as T from 'three'
import { TidePool } from '../../src/angling/tank'
import { species, type Kind } from '../../src/angling/book'

const q = new URLSearchParams(location.search)
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.setSize(innerWidth, innerHeight)
const low = q.has('low'),
  stable = q.has('stable')
const start = performance.now()
const pool = new TidePool(renderer, low)
const init = performance.now() - start
const found = !q.has('shadow')
function view(kind: Kind = 'silver', t = 1, angle = 0) {
  pool.show(kind, found, stable)
  if (angle) pool.rotate(angle / 0.013)
  const count = Math.max(1, Math.round(t * 30))
  for (let i = 0; i < count; i++) pool.render(1 / 30)
  return { kind, t, angle, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
}
async function bench(kind: Kind = 'silver', frames = 180) {
  const ms: number[] = []
  const gl = renderer.getContext()
  let last = performance.now(),
    errors = 0
  pool.show(kind, found, stable)
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    pool.rotate(1.69)
    pool.render(1 / 60)
    if (gl.getError() !== gl.NO_ERROR) errors++
    const now = performance.now()
    ms.push(now - last)
    last = now
  }
  ms.sort((a, b) => a - b)
  return { kind, frames, median: ms[Math.floor(0.5 * frames)], p95: ms[Math.floor(0.95 * frames)], errors }
}
const current = q.get('fish') as Kind
view(species.includes(current) ? current : 'silver', 0.04)
Object.assign(window, { floraPreview: { view, bench, init, summary: { low, stable, found } } })
if (q.has('play')) {
  let last = performance.now()
  function frame() {
    const now = performance.now()
    if (q.has('spin')) pool.rotate(0.62)
    pool.render(Math.min(0.09, (now - last) / 1000))
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
