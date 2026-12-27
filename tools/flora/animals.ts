import * as T from 'three'
import { Island } from '../../src/world/island'
import { surface } from '../../src/world/terrain'
import { createWildlife } from '../../src/flora/wildlife'
import { smooth } from '../../src/engine/math'

const params = new URLSearchParams(location.search)
const low = params.has('low')
const app = new Island(document.querySelector('canvas')!, low)
const { scene, camera, renderer, player } = app
app.cast.sync('gift')
const focus = player.pos
const ctr = new T.Vector3(),
  eye = new T.Vector3()
let shown = false,
  field = 49,
  petFrame = -1
let wildlife: ReturnType<typeof createWildlife>
function fresh() {
  for (const o of scene.children) if (o.name === '岛上生灵') o.visible = false
  if (wildlife) {
    scene.remove(wildlife.root)
    for (const o of wildlife.root.children)
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        o.material.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
        if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
      }
  }
  wildlife = createWildlife(low)
  wildlife.bind(app.flora, app.collision)
  scene.add(wildlife.root)
}
const start = performance.now()
fresh()
const init = performance.now() - start
const cam = () => {
  camera.position.copy(eye)
  camera.fov = field
  camera.updateProjectionMatrix()
  camera.lookAt(ctr)
}
app.framing = () => {
  cam()
  if (petFrame >= 0) app.directorPose = { action: 'pet', actionTime: petFrame, expression: 'smile' }
}
app.acting = () => {
  app.hero.root.visible = app.shadow.mesh.visible = shown
  app.air.root.visible = false
  app.trail.mesh.visible = false
}
function stand(x: number, z: number, heading = 0) {
  player.teleport([x, z], heading)
  focus.y = surface(x, z)
}
function relative(x: number, y: number, z: number, fov = 49) {
  field = fov
  eye.copy(ctr)
  eye.x += x
  eye.y += y
  eye.z += z
  cam()
}
const mx = new T.Matrix4()
function track(label: string, index = 0) {
  const mesh = wildlife.root.getObjectByName(label)
  if (!(mesh instanceof T.InstancedMesh) || mesh.count === 0) return false
  mesh.getMatrixAt(Math.min(index, mesh.count - 1), mx)
  ctr.setFromMatrixPosition(mx)
  return true
}
function orbit(radius: number, heading: number, above: number, fov = 36) {
  relative(Math.sin(heading) * radius, above, -Math.cos(heading) * radius, fov)
}
function view(name = 'opening', time = 2.2, phase = 0, choice = 0) {
  shown = false
  petFrame = -1
  app.phase = phase
  let pet = false
  fresh()
  switch (name) {
    case 'opening':
      shown = true
      stand(0, 0, 0.225)
      ctr.set(0.54, focus.y + 1.48, -0.88)
      relative(0.05, 0.567, 5.142)
      break
    case 'butterfly':
    case 'amber':
    case 'pollen':
    case 'fright':
      stand(0, 0)
      ctr.set(0, focus.y + 0.61, -1.65)
      relative(0, 3.54, 5.1, 69)
      break
    case 'dragon':
    case 'lake':
      stand(26.77, -16.13)
      ctr.set(33, 2.77, -15.86)
      relative(-7.23, 1.66, 1.43, 64)
      break
    case 'moth':
    case 'moon':
      petFrame = -1
      app.phase = phase || 1
      stand(0, 0, 0.215)
      ctr.set(2.86, focus.y + 2.34, -2.05)
      relative(-1.41, 0.7, 3.89)
      break
    case 'terrace':
      stand(68.51, 13.4, 0.46)
      ctr.set(74.5, 1.96, 9.5)
      relative(0, 6.04, 0.04, 40)
      break
    case 'stall':
    case 'nap':
      stand(72.68, 12.86, 0.46)
      ctr.set(74.13, 2.63, 7.9)
      relative(-1.38, 1.05, 5.71, 42)
      break
    case 'cat':
    case 'pet':
    case 'follow':
    case 'hand':
    case 'touch':
    case 'yawn':
      stand(71.37, 9.53, 0.036)
      ctr.copy(wildlife.catPosition)
      ctr.y += 0.21
      relative(0.56, 0.56, 1.91)
      pet = ['pet', 'follow', 'hand', 'touch'].includes(name)
      break
    case 'crab':
    case 'crabside':
    case 'burrow':
      stand(-6.48, 14.06, -0.8)
      ctr.set(-8.1, 0.29, 13.07)
      relative(3.42, 1.46, 2.1, 76)
      break
    case 'south':
      stand(-0.77, 23.08, Math.PI)
      ctr.set(-1.27, 0.28, 26.67)
      relative(-1.45, 1.43, -4.88)
      break
    case 'east':
      stand(83.1, 15.93, Math.PI * 0.5)
      ctr.set(88.31, 0.27, 15.98)
      relative(-4.39, 2.58, 2.14)
      break
    default:
      stand(-4.76, 9.63, -1.47)
      ctr.set(-8.8, 0.29, 9.8)
      relative(4.54, 0.8, 1.82, 58)
      break
  }
  const night = smooth(0.49, 0.95, app.phase)
  const advance = (t: number, dt: number) => wildlife.update(t, dt, night, focus, camera)
  advance(0, 0)
  const frames = Math.max(1, Math.round(time * 60))
  for (let i = 1; i <= frames; i++) {
    const t = (i * time) / frames
    if (pet && i === 5) {
      if (!wildlife.pet()) throw Error('靠近后未能摸到小猫')
      player.face([wildlife.catPosition.x, wildlife.catPosition.z])
    }
    if (pet && i >= 5 && i - 4 < 2.38 * 60) petFrame = ((i - 4) * time) / frames
    if (name === 'follow') stand(71.37 - Math.max(0, t - 2.46) * 1.41, 9.53 + Math.max(0, t - 2.46) * 0.8, -2.1)
    if (name === 'flight' || name === 'take' || name === 'return') stand(-7.18, 9.63, -1.47)
    if (name === 'fright') stand(1.71, 0.42)
    if (name === 'burrow') stand(-7.93, 12.59)
    advance(t, time / frames)
  }
  let target = true
  switch (name) {
    case 'bird':
    case 'take':
      target = track('金眶鸻 · 背羽', Math.floor(choice / 10))
      orbit(0.62, choice % 10 || 1.56, 0.126, 32)
      break
    case 'birds':
      relative(2.3, 0.73, 0.81, 68)
      break
    case 'flight':
      ctr.set(-12.41, 1.19, 10.38)
      relative(4.15, 1.54, 2.85, 68)
      advance(time, 0)
      if (track('金眶鸻 · 背羽')) orbit(1.47, choice || 1.72, 0.35, 41)
      break
    case 'return':
      ctr.set(-9.45, 0.68, 11.02)
      relative(3.41, 1.27, 0.78, 74)
      break
    case 'crab':
    case 'crabside':
    case 'burrow':
      target = track('潮蟹 · 甲壳', Math.floor(choice / 10))
      orbit(name === 'crab' ? 0.38 : 0.63, choice % 10 || 1.87, name === 'crab' ? 0.142 : 0.058, 35)
      break
    case 'cat':
    case 'yawn':
    case 'pet':
    case 'nap':
      ctr.copy(wildlife.catPosition)
      ctr.y += name === 'nap' ? 0.15 : 0.213
      orbit(1.04, choice || (name === 'nap' ? -2.41 : 2.86), 0.196, 34)
      break
    case 'touch':
      shown = true
      ctr.copy(wildlife.catPosition)
      ctr.y += 0.36
      ctr.z += 0.13
      orbit(0.886, choice || -1.11, 0.22, 31)
      break
    case 'follow':
    case 'hand':
      shown = true
      ctr.lerpVectors(focus, wildlife.catPosition, 0.46)
      ctr.y += name === 'hand' ? 0.51 : 0.54
      orbit(
        name === 'hand' ? 1.598 : 3.58,
        choice || (name === 'hand' ? 1.14 : -1.87),
        name === 'hand' ? 0.28 : 0.64,
        name === 'hand' ? 47 : 41
      )
      break
    case 'butterfly':
    case 'amber':
    case 'pollen':
    case 'fright':
      target = track('蝴蝶 · 触角', name === 'amber' ? 1 : 0)
      orbit(0.83, choice || 2.19, name === 'pollen' ? 0.29 : 0.61, 14)
      break
    case 'moth':
      target = track('灰月蛾 · 羽状触角')
      orbit(0.28, choice || 1.77, 0.16, 39)
      break
    case 'dragon':
      target = track('湖面 · 红蜻蜓')
      orbit(0.27, choice || 1.07, 0.162, 31)
      break
  }
  advance(time, 0)
  app.time = time
  app.update(0, true)
  const meshCounts: Record<string, number> = {}
  let extra = 0
  wildlife.root.traverseVisible((o) => {
    if (o instanceof T.Mesh) {
      const n = o instanceof T.InstancedMesh ? o.count : 1
      meshCounts[o.name] = n
      extra += (n * o.geometry.index.count) / 3
    }
  })
  const info = renderer.info.render
  return {
    name,
    target,
    cat: wildlife.catState,
    hasPrompt: !!wildlife.contact(),
    x: ctr.x,
    y: ctr.y,
    z: ctr.z,
    extra,
    draw: Object.keys(meshCounts).length,
    calls: info.calls,
    triangles: info.triangles,
    meshCounts,
  }
}

function bench(name = 'opening', n = 4800) {
  view(name, 1.2)
  const times: number[] = []
  for (let i = 0; i < n; ++i) {
    const start = performance.now()
    for (let j = 0; j < 20; j++) wildlife.update((i * 20 + j) / 60, 1 / 60, 0, focus, camera)
    times.push((performance.now() - start) / 20)
  }
  times.sort((a, b) => a - b)
  return {
    name,
    frames: n * 20,
    msMean: times.reduce((a, b) => a + b) / n,
    ms95: times[Math.floor(n * 0.95)],
    max: times[n - 1],
  }
}
Object.assign(window, { floraPreview: { view, bench, init, summary: { low, flowers: app.flora.blooms.length } } })
view()
