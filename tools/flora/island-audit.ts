import * as T from 'three'
import { Cinema } from '../../src/engine/cinema'
import { gap, mix, smooth, type XZ } from '../../src/engine/math'
import { isStation, stations } from '../../src/story/hart'
import { fresh, type Stage } from '../../src/story/model'
import { mainGoals, extraGoals } from '../../src/story/targets'
import { locations as L, routes, type Site } from '../../src/world/atlas'
import { Island } from '../../src/world/island'
import { deerTrail } from '../../src/world/hartpath'
import { surface } from '../../src/world/terrain'

type CameraTest = {
  id: string
  at: XZ
  facing: number
  yaw?: number
  pitch?: number
  dist?: number
  speed?: number
  phase?: number
  glance?: boolean
  fishing?: boolean
  stage?: Stage
  item?: Site
  line?: number
}

const params = new URLSearchParams(location.search)
const low = params.has('low')
const started = performance.now()
const w = new Island(document.querySelector('canvas')!, low)
const { renderer, rig, player, hero, flora, trunks, collision } = w
const cine = new Cinema(w)
const saved = fresh()
w.sync(saved)
const nav = w.trail.nav
const stages: Stage[] = [
  'beach',
  'gift',
  'fish',
  'cook',
  'camp',
  'rush',
  'trust',
  'home',
  'wood',
  'sail',
  'note',
  'fork',
  'roam',
]
const radii = new Map<Site, number>()
for (const stage of stages) {
  const s = fresh()
  s.run.stage = stage
  for (const t of [...mainGoals(s), ...extraGoals(s)]) radii.set(t.site, Math.min(radii.get(t.site) ?? 99, t.radius))
}
for (const v of stations) radii.set(v, 2.65)

const heading = (a: XZ, b: XZ) => Math.atan2(b[0] - a[0], a[1] - b[1])
const f = (x: number) => Math.round(x * 1000) / 1000
const views: CameraTest[] = [
  { id: 'net-detail', at: [-5.8, 9.3], facing: -1.9, stage: 'fish', fishing: true },
  { id: 'net', at: [-5.8, 9.3], facing: -1.9, stage: 'fish', fishing: true },
  { id: 'net-overlook', at: [-6.9, 10.07], facing: -1.61, stage: 'fish', pitch: 0.17 },
  { id: 'opening', at: L.start, facing: 0.24, yaw: -0.007 },
  { id: 'opening-fall', at: L.start, facing: 0.24, yaw: -0.007, phase: 0.5 },
  { id: 'opening-night', at: L.start, facing: 0.24, yaw: -0.007, phase: 1 },
]
function trunkMargin(x: number, z: number, r = 0.273) {
  let nearest = Infinity
  for (const t of trunks) nearest = Math.min(nearest, Math.hypot(x - t.x, z - t.z) - t.radius - r)
  return nearest
}

function samples(line: XZ[], step = 0.25) {
  const path: { at: XZ; yaw: number; clearance: number; along: number }[] = []
  let length = 0
  for (let i = 1; i < line.length; ++i) {
    const a = line[i - 1],
      b = line[i],
      d = gap(a, b),
      count = Math.ceil(d / step)
    const yaw = heading(a, b)
    for (let n = i === 1 ? 0 : 1; n <= count; ++n) {
      const x = mix(a[0], b[0], n / count),
        z = mix(a[1], b[1], n / count)
      path.push({ at: [x, z], yaw, clearance: trunkMargin(x, z), along: length + (d * n) / count })
    }
    length += d
  }
  return path
}

function lanes() {
  return routes.map(({ line, width }, i) => {
    const tests = samples(line)
    const length = tests.at(-1)?.along
    tests.sort((a, b) => a.clearance - b.clearance)
    // 选最贴近树干的可站立位置，从路的两头各取一个跟随镜头。
    const spot = tests.find(({ at: [x, z] }) => {
      const y = surface(x, z)
      return !collision.inside(x, y + 0.32, z, 0.273) && !collision.inside(x, y + 1.23, z, 0.273)
    })
    if (spot) {
      const { at, yaw } = spot
      views.push(
        { id: 'lane-' + i, at, facing: yaw, speed: 3.88 },
        { id: 'lane-back-' + i, at, facing: yaw + Math.PI, pitch: 0.03, speed: 4.7, phase: 0.47 }
      )
    }
    return {
      i,
      width,
      length: f(length ?? 0),
      count: tests.length,
      at: tests[0].at.map(f),
      clearance: f(tests[0].clearance),
    }
  })
}

const paths = new Map<Site, XZ[]>()
function ways() {
  return (Object.keys(L) as Site[])
    .filter((s) => s !== 'start')
    .map((site) => {
      const route = nav.path(L.start, site)
      paths.set(site, route)
      const end = route.at(-1)
      if (!end) return { site, empty: true }
      const tests = samples(route, 0.175)
      const margin = Math.min(...tests.map((t) => t.clearance))
      const offset = gap(end, L[site]),
        r = radii.get(site)
      return {
        site,
        end: end.map(f),
        offset: f(offset),
        radius: r,
        reached: r ? offset <= r : undefined,
        clearance: f(margin),
        length: f(tests.at(-1)?.along ?? 0),
        count: tests.length,
      }
    })
}
function deerRoute() {
  return deerTrail.map(({ length, point }, i) => {
    const count = Math.ceil(length / 0.16)
    const tests = Array.from({ length: count + 1 }, (_, k) => {
      const [x, z] = point(k / count)
      return { x, z, margin: trunkMargin(x, z, 0.69) }
    }).sort((a, b) => a.margin - b.margin)
    return { i, count: tests.length, clearance: f(tests[0].margin), at: [f(tests[0].x), f(tests[0].z)] }
  })
}
function nightRun() {
  const rush = samples(nav.path(L.shore, 'meet'), 0.15)
  if (!rush.length) return { length: 0, count: 0, clearance: 0 }
  const min = rush.reduce((a, b) => (a.clearance < b.clearance ? a : b))
  for (let i = 0; i < 8; i++) {
    const { at, yaw } = rush[Math.round(((rush.length - 1) * i) / 7)]
    for (const glance of [false, true])
      views.push({
        id: 'rush-' + i + (glance ? '-back' : ''),
        at,
        facing: yaw,
        glance,
        stage: 'rush',
        phase: 1,
        speed: 5.7,
      })
  }
  for (const site of ['timber', 'plank', 'logbook'] as const) {
    const route = paths.get(site)!
    const at = route.at(-1)!
    views.push({ id: 'hunted-' + site, at, facing: heading(at, L[site]), stage: 'hunted', phase: 1, glance: true })
  }
  return { length: f(rush.at(-1)!.along), count: rush.length, clearance: f(min.clearance), at: min.at.map(f) }
}

// 距物件约 1.4 米的最后一段安全脚步最接近玩家按下互动键时的位置。
function approach(site: Site) {
  const route = paths.get(site)!
  const seg = samples(route, 0.138)
  const d = site === 'door' || site === 'shrineBell' ? 2.04 : site.startsWith('angle') ? 1.14 : 1.39
  return seg.reverse().find((v) => gap(v.at, L[site]) > d)?.at ?? seg[0]?.at ?? L.start
}
const actionSites: Site[] = [
  'granny',
  'woman',
  'trust',
  'indoor',
  'girl',
  'fisher',
  'cape',
  'desk',
  'logbook',
  'bottle',
  'grave',
  'oath',
  'token',
  'lens',
  'cove',
  'scarf',
  'stones',
  'note',
  'coconut',
  'bell',
]
function keyViews() {
  for (const item of actionSites) {
    const at = approach(item)
    const stage =
      item === 'granny'
        ? 'gift'
        : item === 'woman' || item === 'trust'
          ? 'trust'
          : item === 'indoor'
            ? 'home'
            : 'beach'
    views.push({
      id: 'see-' + item,
      at,
      facing: heading(at, L[item]),
      stage,
      item,
      phase: stage === 'trust' || stage === 'home' ? 1 : 0,
    })
  }
  for (const item of stations) {
    const at = approach(item)
    for (const line of item === 'deerLake' ? [0, 1, 2, 4] : [0, 1, 2]) {
      views.push({ id: 'see-' + item + '-' + line, at, facing: heading(at, L[item]), line, item })
    }
  }
  for (const site of [
    'door',
    'overlook',
    'mirror',
    'brush',
    'hatch',
    'fire',
    'moor',
    'shrineBell',
    'lightDoor',
    'jetty',
    'left',
    'right',
    'angleBay',
    'angleLake',
    'angleEast',
  ] as Site[]) {
    const at = approach(site),
      facing = heading(at, L[site])
    views.push({ id: 'go-' + site, at, facing, phase: site === 'door' ? 0.91 : site === 'fire' ? 0.49 : 0 })
    if (site.startsWith('angle')) {
      views.push({ id: 'go-' + site + '-back', at, facing, yaw: facing + Math.PI, phase: 0.6 })
    }
  }
}

const stats = { lanes: lanes(), ways: ways(), deer: deerRoute(), rush: nightRun() }
keyViews()
const init = performance.now() - started

function prepare(v: CameraTest, clock = 5.8, phase = v.phase ?? 0) {
  const { at, facing, yaw = facing, pitch = 0.109, dist = 4.29, speed = 0, glance = false, item, stage = 'beach' } = v
  const [x, z] = at
  player.teleport(at, facing)
  player.speed = speed
  rig.restore({ x, z, heading: yaw, pitch, range: dist, facing })
  rig.glance = glance
  const save = fresh()
  save.run.stage = stage
  save.run.anchor = { x, z, heading: yaw, pitch, range: dist, facing }
  if (item && isStation(item) && item !== stations[0])
    save.memory.hart = { leg: stations.indexOf(item), progress: 1, follow: false }
  w.sync(save)
  w.time = clock - 1.6
  w.phase = phase
  w.night = smooth(0.49, 0.95, phase)
  cine.set(
    v.fishing ? 'fishing' : item ? 'conversation' : 'play',
    item,
    item && isStation(item) ? item : undefined,
    undefined,
    v.line
  )
  w.time = clock
  w.framing = (dt) => {
    cine.update(dt)
    const cam = w.camera
    if (v.id === 'net-detail') {
      const obj = w.props.root.getObjectByName('银鳞月尾鱼 · 鱼群') as T.InstancedMesh
      if (!obj || !obj.count) return
      const m = new T.Matrix4()
      obj.getMatrixAt(Number(params.get('which') ?? 0), m)
      const p = new T.Vector3().setFromMatrixPosition(m)
      const dir = Number(params.get('angle') ?? 1.32)
      const yaw = Math.atan2(-m.elements[8], m.elements[10]) + dir
      cam.position.set(p.x + 0.53 * Math.sin(yaw), p.y + 0.185, p.z - 0.53 * Math.cos(yaw))
      cam.lookAt(p)
      cam.fov = 34
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
    }
  }
  w.action = v.fishing ? 'fish' : undefined
  w.pursuit.stop()
  if (stage === 'rush' || stage === 'hunted') {
    w.pursuit.start(stage, player.pos, facing)
    w.pursuit.update(player.pos, 0.15, w.time, 1)
  }
  rig.update(player, 0.5, clock, true)
}

// 实际头饰、绸带、服装、对白对象分别染色。这里测的是新增植被造成的遮挡，不包括建筑和人物互挡。
const marker = new T.Mesh(new T.SphereGeometry(0.115, 10, 7), new T.MeshBasicMaterial())
const itemHeight: Partial<Record<Site, number>> = {
  cape: 0.82,
  desk: 1.02,
  logbook: 0.91,
  bottle: 0.32,
  grave: 0.86,
  oath: 0.81,
  token: 0.14,
  lens: 0.22,
  cove: 0.16,
  scarf: 1.1,
  stones: 0.29,
  note: 1.34,
  coconut: 0.22,
  bell: 2.73,
}
const materials = [0xff00ff, 0xff0000, 0x0000ff, 0x00ffff, 0x00ff00].map(
  (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false })
)
const coat = new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false, vertexColors: true })
const hairCache = new WeakMap<T.BufferGeometry, T.BufferAttribute>()
const scene = new T.Scene()
scene.background = new T.Color(0x000000)
scene.add(new T.HemisphereLight(0xfffaff, 0xb6cbff, 1.7))
const gl = renderer.getContext()
function read(out: Uint8Array) {
  renderer.render(scene, w.camera)
  gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, out)
}
function test(i: number) {
  const v = views[i],
    item = v.item
  const dt = 1 / 16
  prepare(v)
  const { time, night, camera } = w
  w.directorPose = undefined
  if (v.fishing) w.props.update(time, night, player.pos)
  w.framing?.(dt)
  w.hart.frame(dt, time, night)
  w.cast.update(time, dt, night, player.pos)
  const cue = w.directorPose as Island['directorPose']
  hero.root.position.copy(cue?.at ?? player.pos)
  hero.root.rotation.y = -(cue?.facing ?? player.facing)
  hero.root.visible = !rig.fadeBody
  hero.update({
    dt,
    time,
    speed: player.speed,
    airborne: false,
    vy: 0,
    turn: 0,
    night,
    blockers: trunks,
    ground: surface,
    ...cue,
  })
  flora.update(time, night, 0, player.pos, camera)
  const undo: (() => void)[] = []
  const move = (root: T.Object3D, part?: number) => {
    const parent = root.parent,
      visible = root.visible
    if (part !== undefined) {
      root.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        let n = part
        if (o.name === '拾月 · 蹄边软影') {
          const shown = o.visible
          undo.push(() => {
            o.visible = shown
          })
          o.visible = false
          return
        }
        if (part === 2 || part === 3) {
          for (let node: T.Object3D | null = o; node; node = node.parent)
            if (node.name === '头部' || node.name === '垂首') {
              n = part === 2 ? 0 : 4
              break
            }
          if (part === 2 && o.name.includes('绸带')) n = 1
        }
        const original = o.material
        undo.push(() => {
          o.material = original
        })
        o.material = materials[n]
        if (o instanceof T.SkinnedMesh && o.name === '拾月 · 白角岛鹿') {
          const g = o.geometry,
            initial = g.attributes.color
          let colors = hairCache.get(g)
          if (!colors) {
            colors = new T.BufferAttribute(new Float32Array(3 * initial.count), 3)
            const bones = o.skeleton.bones
            for (let k = 0; k < initial.count; k++) {
              const b = bones[g.attributes.skinIndex.getX(k)]
              let head = false
              for (let m: T.Object3D | null = b; m; m = m.parent)
                if (m.name === '拾月 · 头骨') {
                  head = true
                  break
                }
              colors.setXYZ(k, 0, 1, head ? 0 : 1)
            }
            hairCache.set(g, colors)
          }
          g.setAttribute('color', colors)
          o.material = coat
          undo.push(() => g.setAttribute('color', initial))
        }
      })
    }
    root.visible = true
    scene.attach(root)
    undo.push(() => {
      if (parent) parent.attach(root)
      else scene.remove(root)
      root.visible = visible
    })
  }
  const pixels = gl.drawingBufferWidth * gl.drawingBufferHeight
  const before = new Uint8Array(4 * pixels),
    after = new Uint8Array(4 * pixels)
  let target = '无'
  const shadows = renderer.shadowMap.enabled
  try {
    renderer.shadowMap.enabled = false
    move(flora.root)
    if (!rig.fadeBody) move(hero.root, 2)
    if (item) {
      const actor = w.cast.actorAt(item)?.root
      const object =
        w.props.root.getObjectByName('遗物 · ' + item) ||
        w.props.root.children.find((o) => {
          if (item !== 'oath' && item !== 'grave' && item !== 'note') return false
          const [x, z] = L[item]
          return (
            o instanceof T.Mesh &&
            o.geometry instanceof T.PlaneGeometry &&
            Math.hypot(o.position.x - x, o.position.z - z) < 0.9
          )
        })
      if (item === 'deerLake' && v.line === 4) {
        target = '无'
      } else if (item === 'deerWind' && v.line === 1) {
        move(w.scene.getObjectByName('第零号行李票')!, 3)
        target = '行李票'
      } else if (actor) {
        move(actor, 3)
        target = '演员'
      } else if (isStation(item)) {
        move(w.hart.root, 3)
        target = '拾月'
      } else if (object) {
        move(object, 3)
        target = '实物'
      } else if (item === 'bell') {
        move(flora.root.getObjectByName('风铃 · 贝纹')!, 3)
        target = '风铃'
      } else {
        const [x, z] = L[item]
        marker.position.set(x, surface(x, z) + (itemHeight[item] ?? 0.84), z)
        move(marker, 3)
        target = '中心取样'
      }
    }
    if (v.fishing) {
      move(w.props.root.getObjectByName('银鳞月尾鱼 · 鱼群')!, 3)
      target = '银鳞鱼'
    }
    if (v.glance && w.pursuit.active) {
      move(w.pursuit.spirits[0].root, 3)
      target = '追逐者'
    }
    flora.root.visible = false
    read(before)
    flora.root.visible = true
    read(after)
  } finally {
    renderer.shadowMap.enabled = shadows
    for (const fn of undo.reverse()) fn()
  }
  const count = [0, 0, 0, 0, 0],
    loss = [0, 0, 0, 0, 0]
  for (let j = 0; j < before.length; j += 4) {
    const r = before[j],
      g = before[j + 1],
      b = before[j + 2]
    const part =
      r === 255 && g === 0
        ? b === 255
          ? 0
          : b === 0
            ? 1
            : -1
        : r === 0 && g === 255
          ? b === 0
            ? 4
            : b === 255
              ? 3
              : -1
          : r === 0 && g === 0 && b === 255
            ? 2
            : -1
    if (part < 0) continue
    count[part]++
    if (Math.abs(r - after[j]) > 36 || Math.abs(g - after[j + 1]) > 36 || Math.abs(b - after[j + 2]) > 36)
      loss[part]++
  }
  const percent = count.map((n, k) => (n > 8 ? Math.round((loss[k] * 1000) / n) / 10 : 0))
  return {
    id: v.id,
    at: v.at.map(f),
    target,
    count,
    loss,
    percent,
    hidden: rig.fadeBody,
    eye: camera.position.toArray().map(f),
  }
}
function view(id: string, clock: number, phase?: number) {
  const selected = views.find((v) => v.id === id)
  if (!selected) throw new Error('没有这个巡检镜头 ' + id)
  prepare(selected, clock, phase || selected.phase)
  if (id === 'net-detail') w.props.update(clock + 1 / 24, w.night, player.pos)
  w.update(1 / 24, true)
  return { id, selected, pos: player.pos.toArray(), eye: w.camera.position.toArray(), hidden: rig.fadeBody }
}

Object.assign(window, {
  islandAudit: { views, stats, test, world: w },
  floraPreview: { view, init, summary: { views: views.length } },
})
