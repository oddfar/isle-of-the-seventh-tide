import * as T from 'three'
import { AnglingFlow } from '../../src/angling/flow'
import { AnglingView } from '../../src/angling/view'
import { GripHud, catchNote, playPanel } from '../../src/angling/guide'
import { createReefFish } from '../../src/flora/reefFish'
import { anglingSites } from '../../src/buildings/anglingSites'
import { surface } from '../../src/world/terrain'
import type { Island } from '../../src/world/island'
import type { Water } from '../../src/angling/book'
import '../../src/ui/style.css'
import '../../src/ui/compact.css'
import '../../src/angling/angling.css'

/** 真实竿尖、鱼线、岸上设施和水下鱼一起采样。用确定的咬钩时刻便于前后校样。 */
type Lens = 'auto' | 'wide' | 'near'
interface Frame {
  along: number
  side: number
  y: number
  aimAlong: number
  aimSide: number
  aimY: number
  fov: number
}
type Scenario = {
  id: Water
  night: boolean
  mode: Lens
  charge: number
  stable: boolean
  seed: number
  hud: boolean
  fps: number
  inspect?: Partial<Frame>
  prize?: Partial<Frame>
  raise?: number
}
const fmt = (n: number) => Math.round(n * 10000) / 10000

export function mount(w: Island, low: boolean) {
  const viz = new AnglingView(w, low, createReefFish)
  const { player, camera } = w
  const holder = document.createElement('div')
  holder.id = 'panels'
  document.body.appendChild(holder)
  function setup(job: Scenario) {
    const { id, mode, seed, night, stable, charge, hud, inspect, prize } = job
    const site = anglingSites[id]
    const { x, z, yaw } = site
    const y = surface(x, z)
    const forward = new T.Vector3(Math.sin(yaw), 0, -Math.cos(yaw))
    const right = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw))
    const feet = new T.Vector3(x, y, z),
      tip = new T.Vector3()
    const absolute = (along: number, side: number, h: number) => {
      const v = feet.clone().addScaledVector(forward, along).addScaledVector(right, side)
      v.y += h
      return v
    }
    const here = (v: T.Vector3) => {
      const p = v.clone().sub(feet)
      return [fmt(p.dot(forward)), fmt(p.dot(right)), fmt(p.y)]
    }
    viz.end()
    player.teleport([x, z], yaw)
    w.rig.center(yaw, 0.219, true)
    w.phase = night ? 1 : 0.155
    w.time = 6.125
    const q = new AnglingFlow(id, () => seed)
    q.assist = true
    viz.bind(id, q, stable)
    while (viz.lens !== mode) viz.cycle()
    w.framing = (dt) => {
      viz.frame(dt)
      const face = q.phase === 'release' || (q.phase === 'land' && q.age > 0.54)
      const config = face ? prize : inspect
      if (face && job.raise && camera.aspect < 1) {
        const ratio = Math.min(1, Math.max(0, (740 - innerHeight) / 180))
        const w = camera.aspect * 1000
        camera.setViewOffset(w, 1000, 0, job.raise * ratio, w, 1000)
        camera.updateMatrixWorld()
      }
      if (!config || viz.close) return
      const {
        along = face ? 2.28 : -3.55,
        side = face ? 0.94 : 1.142,
        y = face ? 1.43 : 2.368,
        aimAlong = face ? 0.29 : 2.608,
        aimSide = face ? -0.044 : 0,
        aimY = face ? 1.027 : 0.898,
        fov = face ? 44 : 47,
      } = config
      camera.position.copy(absolute(along, side, y))
      camera.lookAt(absolute(aimAlong, aimSide, aimY))
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    holder.innerHTML = hud ? playPanel(id) : ''
    let ui = hud ? new GripHud('') : null
    const timeline: ReturnType<typeof read>[] = []
    let frames = 0
    const dt = 1 / job.fps
    const head = new T.Vector3()
    function present() {
      const fish = viz.record
      if (!fish || q.phase !== 'land' || q.age < 0.82) return null
      const prize = document.querySelector('#fish-prize')?.getBoundingClientRect()
      const v = new T.Vector3()
      const bounds = new T.Box2()
      const uv = new T.Vector2()
      fish.traverseVisible((o) => {
        if (!(o instanceof T.Mesh)) return
        const attribute = o.geometry.getAttribute('position')
        for (let i = 0; i < attribute.count; i++) {
          v.fromBufferAttribute(attribute, i).applyMatrix4(o.matrixWorld).project(camera)
          bounds.expandByPoint(uv.set((v.x + 1) * innerWidth * 0.5, (1 - v.y) * innerHeight * 0.5))
        }
      })
      return {
        bounds: [...bounds.min.toArray(), ...bounds.max.toArray()].map(fmt),
        space: prize ? Math.round(prize.left - bounds.max.x) : null,
        margin: prize ? Math.round(prize.top - bounds.max.y) : null,
      }
    }
    function read() {
      const eye = camera.position
      const target = absolute(0, 0, 1.228)
      const collision = w.collision.cameraLimit(target, eye)
      ;(w.hero.rodTip ?? w.hero.handR).getWorldPosition(tip)
      const ndc = tip.clone().project(camera)
      const cast = absolute(q.distance, q.flank, 0)
      cast.y = (id === 'lake' ? 2.45 : 0) + 0.071
      head.copy(feet)
      head.y += 1.29
      head.project(camera)
      const marker = viz.indicator.clone()
      const prev = absolute(0, 0.39, 1.317).project(camera)
      return {
        k: frames,
        phase: q.phase,
        t: fmt(q.time),
        age: fmt(q.age),
        q: fmt(q.charge),
        range: fmt(q.distance),
        flank: fmt(q.flank),
        close: viz.close,
        mode: viz.lens,
        fov: fmt(camera.fov),
        eye: here(eye),
        eyeLimit: fmt(collision),
        tip: here(tip),
        tipNdc: ndc.toArray().map(fmt),
        head: head.toArray().map(fmt),
        lead: fmt(((marker.x - prev.x) * innerWidth) / 2),
        projected: marker.toArray().map(fmt),
        float: cast.project(camera).toArray().map(fmt),
        gl: w.renderer.getContext().getError(),
        prize: present(),
      }
    }
    function step() {
      if (q.phase === 'ready' && q.age > 0.35) {
        if (!q.hold) q.down()
        else if (q.charge >= charge) q.up()
      }
      if (q.phase === 'hook' || q.phase === 'reel') q.down()
      if (q.phase === 'land' && q.age > 1.61) q.down()
      const last = q.phase
      q.update(dt)
      if (q.phase === 'land' && last !== 'land' && hud) ui = new GripHud(catchNote(q, true, false, false))
      w.update(dt, frames === 0)
      ui?.update(q, viz.indicator.x, viz.indicator.y, false, '')
      const result = read()
      timeline.push(result)
      frames++
      return result
    }
    function until(phase: string, at = 0) {
      for (let i = 0; i < job.fps * 20; i++) {
        const s = step()
        if (s.phase === phase && s.age >= at) return s
      }
      throw new Error('状态超时 ' + phase + ' ' + at + '，当前 ' + q.phase)
    }
    return { q, until, step, timeline, read }
  }
  return setup
}
