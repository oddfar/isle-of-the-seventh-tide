import * as T from 'three'
import { createConductor } from '../../src/actors/conductor'
import { pane } from '../../src/actors/railway/seat'
import { createAfterStation } from '../../src/buildings/afterstation'
import { createStationTrain } from '../../src/buildings/afterstation/train'
import { createPostwoman } from '../../src/actors/postwoman'
import { createActor } from '../../src/actors'
import { createHart } from '../../src/flora/hart'
import { surface } from '../../src/world/terrain'
import { catModel } from '../../src/flora/fauna/cat-model'
import { createPost } from '../../src/buildings/post'
import { createCutter } from '../../src/buildings/cutter'
import { createBuilding } from '../../src/buildings'
import type { Kind, Expression, ActorPose } from '../../src/actors/palette'

const view = window as any
const params = new URLSearchParams(location.search)
const scene = new T.Scene()
scene.background = new T.Color(params.get('bg') || '#8fc5e1')
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = !params.has('noshadow')
renderer.shadowMap.type = T.PCFShadowMap
document.body.appendChild(renderer.domElement)
const camera = new T.PerspectiveCamera(
  Number(params.get('fov') || 21),
  window.innerWidth / window.innerHeight,
  0.03,
  100
)
const night = Number(params.get('night') || 0)
const hemi = new T.HemisphereLight('#fffaff', '#b6cbff', 1.7)
const sun = new T.DirectionalLight('#fff1d2', 2.2)
sun.position.set(-0.6, 0.88, 0.42).multiplyScalar(5)
if (night) {
  hemi.color.set(0x94bcfb)
  hemi.groundColor.set(0x61659a)
  hemi.intensity = 0.83
  sun.color.set(0x83cbff)
  sun.intensity = 1.09
  sun.position.set(-0.23, 0.43, -0.96).multiplyScalar(5)
  scene.background = new T.Color(0x12223b)
}
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.002
sun.shadow.bias = -0.0001
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 16 })
scene.add(hemi, sun)
const ground = new T.Mesh(new T.CircleGeometry(5, 72), new T.MeshLambertMaterial({ color: 0xc2dfa1 }))
ground.rotation.x = -Math.PI / 2
ground.receiveShadow = true
scene.add(ground)
const mail = params.get('kind') === 'postwoman'
const station = params.get('kind') === 'conductor'
const hall = params.has('hall') ? createAfterStation(params.has('low')) : undefined
const train = params.has('train') && !hall ? createStationTrain(false) : undefined
if (hall) {
  const carrier = new T.Group()
  carrier.add(hall.root)
  scene.add(carrier)
  if (station) {
    hall.root.position.set(7.6, 0, -10.89)
    carrier.rotation.y = Math.PI
  } else hall.root.position.set(-2.295, -0.036, 2.108)
  ground.visible = false
}
if (train) {
  const car = new T.Group()
  car.add(train.root)
  car.position.set(-2.295, -0.036, 2.108)
  scene.add(car)
  ground.visible = false
  const lamp = new T.PointLight(0xffe4bc, 2.7, 3.8)
  lamp.position.set(0.9, 2.14, -1.27)
  scene.add(lamp)
}
if (station && params.has('desk')) {
  const counter = new T.Mesh(new T.BoxGeometry(3.2, 0.94, 0.72), new T.MeshLambertMaterial({ color: 0x9a6840 }))
  counter.position.set(0, 0.47, 0.75)
  counter.receiveShadow = true
  scene.add(counter)
}
let actor = station
  ? createConductor()
  : mail
    ? createPostwoman()
    : createActor((params.get('kind') as Kind) || 'hero')
const office = mail && params.has('post') ? createPost() : undefined
if (office) {
  scene.add(office.root)
  actor.root.position.set(0, 0, -1.62)
  const deskLamp = new T.PointLight(0xffcb8b, 4.7, 4.31)
  deskLamp.position.set(1.47, 1.58, -0.82)
  const lamp = new T.PointLight(0xc9faff, 2.1, 3.8)
  lamp.position.set(-0.83, 1.81, -0.49)
  scene.add(deskLamp, lamp)
}
if (mail && params.has('desk')) {
  const counter = new T.Mesh(new T.BoxGeometry(3.82, 0.92, 0.71), new T.MeshLambertMaterial({ color: 0x9a6840 }))
  counter.position.set(0, 0.46, -0.755)
  counter.receiveShadow = true
  scene.add(counter)
}
scene.add(actor.root)
const lake = params.has('lake')
const partner = lake || params.has('pair') ? createActor('granny') : undefined
if (partner) {
  actor.root.position.x = -0.345
  partner.root.position.set(0.35, 0, 0.06)
  scene.add(partner.root)
}
const cat = params.has('cat') ? catModel(false) : undefined
const catAt = new T.Vector3(71.42, 1.95, 8.27)
if (cat) {
  scene.add(cat.mesh)
  cat.mesh.position.set(0, 0, -0.637)
  cat.mesh.rotation.y = Math.PI
}
const deer = params.has('cuddle') ? createHart() : undefined
const antler = deer?.root.getObjectByName('拾月 · 头骨')
const childY = surface(45.98, -9.03)
if (deer) {
  scene.add(deer.root)
  deer.root.position.set(-0.12, surface(45.86, -7.62) - childY, 1.41)
  deer.root.rotation.y = -0.09
  ground.position.y = -0.285
}
const ship = params.has('ship') ? createCutter() : undefined
const helm = { turn: Number(params.get('helm') ?? 0), speed: Number(params.get('sail') ?? 0) }
if (ship) {
  scene.add(ship.root)
  ship.root.add(actor.root)
  actor.root.position.copy(ship.seat)
}
const atSea = params.has('sea')
const inBoat = params.has('boat')
const skiff = inBoat ? createBuilding('boat') : undefined
if (skiff) {
  scene.add(skiff.root)
  actor.root.position.set(0.285, 0.092, 0.072)
}
if (atSea || inBoat || ship) {
  ground.position.y = atSea ? 1.05 : 0
  ground.scale.setScalar(4)
  ground.material.color.set(0x298fba)
  ground.material.transparent = true
  ground.material.opacity = params.has('sub') ? 0.35 : 0.95
}
let yaw = +(params.get('yaw') || 0),
  x = 0,
  y = +(params.get('y') || 0.84),
  pitch = +(params.get('pitch') || 0.04),
  z = +(params.get('z') || 0)
let dist = +(params.get('dist') || 5.07),
  turn = +(params.get('turn') || 0),
  speed = +(params.get('speed') || 0)
let time = +(params.get('time') || 0),
  action = params.get('act') || '',
  playing = params.has('go')
let expression = (params.get('expression') as Expression) || undefined
let vy = Number(params.get('vy') || 0)
let speaking = params.has('speak') ? true : undefined
let ticketChecked = params.has('checked') ? true : undefined
const angling: NonNullable<ActorPose['angling']> = {
  phase: (params.get('phase') ?? 'ready') as NonNullable<ActorPose['angling']>['phase'],
  charge: Number(params.get('charge') || 0),
  tension: Number(params.get('tension') || 0),
  lean: Number(params.get('lean') || 0),
}
let actionTime = params.has('at') ? Number(params.get('at')) : undefined
const link = partner ? { x: 0.0025, y: 0.802, z: 0.015 } : undefined
let homeCape = params.has('home') ? Number(params.get('home')) : undefined
let look = +(params.get('look') || 0)
let windowOpen = +(params.get('window') || 0)
const flatGround = params.has('flat') ? () => 0 : undefined
const glide = {
  open: Number(params.get('open') ?? 1),
  bank: Number(params.get('bank') ?? 0),
  dive: Number(params.get('dive') ?? 0),
  lift: Number(params.get('lift') ?? 0),
}
if (params.has('sky')) {
  ground.visible = false
  Object.assign(sun.shadow.camera, { left: -3.3, right: 3.3, top: 3.6, bottom: -2.7 })
}
function pose(t: number, dt: number) {
  if (hall) {
    hall.root.userData.windowOpen =
      action === 'openWindow' ? pane(actionTime ?? t) : action === 'farewell' ? 1 : windowOpen
    hall.update(t, dt, night)
  }
  if (train)
    train.update(
      t,
      night,
      0,
      0,
      1,
      action === 'openWindow' ? pane(actionTime ?? t) : action === 'farewell' ? 1 : windowOpen
    )
  if (office) office.update(t, 1, action === 'deliver' ? (actionTime ?? 0) / 1.44 : 0)
  if (ship) ship.update(t, night, helm.speed, helm.turn)
  if (cat)
    cat.pose({
      time: actionTime ?? t,
      phase: 0,
      pace: 0,
      sit: 0,
      loaf: 0,
      pet: 1,
      alert: 1,
      yawn: 0,
      look: 0,
      focusY: 0.093,
      position: catAt,
      handHeight: catAt.y,
      heading: Math.PI,
      night: 0,
    })
  if (params.has('fold')) glide.open = Math.min(1, Math.max(0, 1.63 * Math.sin(t * 1.71) - 0.09))
  if (deer)
    deer.update({
      time: t,
      dt,
      speed: 0,
      night,
      mode: 'bow',
      ground: (x, z) => surface(x + 45.98, z - 9.03) - childY,
    })
  const cuddle = antler
    ? ([
        antler.localToWorld(new T.Vector3(11.07, 24.27, -3.18)),
        antler.localToWorld(new T.Vector3(-11.37, 23.71, -2.87)),
      ] as [T.Vector3, T.Vector3])
    : undefined
  if (lake && partner) {
    const sec = actionTime ?? 0
    const reveal = T.MathUtils.smoothstep(sec, 2.12, 2.77),
      turn = T.MathUtils.smoothstep(sec, 2.67, 3.77)
    const handLink =
      sec < 2.87 ? { x: 0.078, y: 0.964 + 0.104 * T.MathUtils.smoothstep(sec, 0, 1.36), z: -0.34 } : undefined
    const shared = {
      speed: 0,
      turn: 0,
      vy: 0,
      airborne: false,
      dt,
      time: t,
      night,
      expression: 'sad' as const,
      homeCape: reveal,
      handLink,
    }
    actor.root.position.set(0.002, 0.09, -0.755)
    actor.root.rotation.y = -(2.45 - T.MathUtils.smoothstep(sec, 2.45, 3.22) * 0.96)
    partner.root.position.set(0, 0.091, 0)
    partner.root.rotation.y = -T.MathUtils.lerp(0.31, Math.PI / 2, turn)
    actor.update({
      ...shared,
      action: handLink ? undefined : 'wave',
      actionTime: Math.max(sec - 3.23, 0),
      lookYaw: -0.14,
    })
    partner.update({ ...shared, action: 'reveal', lookYaw: -0.19 * (1 - turn) })
    return
  }
  actor.update({
    time: t,
    dt,
    speed,
    airborne: action === 'jump' || action === 'glide',
    vy,
    turn: Number(params.get('rotate') ?? 0),
    night,
    homeCape,
    ground: flatGround,
    helm,
    glide,
    angling,
    action,
    expression,
    speaking,
    ticketChecked,
    actionTime,
    handLink: link,
    lookYaw: -look,
    cuddle,
    windowOpen,
  })
  if (partner)
    partner.update({
      time: t,
      dt,
      speed,
      airborne: false,
      vy: 0,
      turn: 0,
      night,
      action: 'reveal',
      homeCape,
      handLink: link,
      lookYaw: look,
      expression: 'smile',
    })
}
const update = (t: number, dt: number) => {
  camera.position.set(
    x + Math.sin(yaw) * Math.cos(pitch) * dist,
    y + Math.sin(pitch) * dist,
    z + Math.cos(yaw) * Math.cos(pitch) * dist
  )
  camera.lookAt(x, y, z)
  actor.root.rotation.y = turn
  pose(t, dt)
  renderer.render(scene, camera)
}
view.frame = (p: any) => {
  actionTime = p.at ?? actionTime
  windowOpen = p.window ?? windowOpen
  ticketChecked = p.checked ?? ticketChecked
  angling.phase = p.phase ?? angling.phase
  angling.charge = p.charge ?? angling.charge
  angling.tension = p.tension ?? angling.tension
  angling.lean = p.lean ?? angling.lean
  homeCape = p.home ?? homeCape
  look = p.look ?? look
  helm.turn = p.helm ?? helm.turn
  helm.speed = p.sail ?? helm.speed
  glide.open = p.open ?? glide.open
  glide.bank = p.bank ?? glide.bank
  glide.dive = p.dive ?? glide.dive
  glide.lift = p.lift ?? glide.lift
  if (link && p.linkY !== undefined) link.y = p.linkY
  expression = p.expression ?? expression
  yaw = p.yaw ?? yaw
  z = p.z ?? z
  y = p.y ?? y
  x = p.x ?? x
  pitch = p.pitch ?? pitch
  turn = p.turn ?? turn
  dist = p.dist ?? dist
  speed = p.speed ?? speed
  action = p.act ?? action
  vy = p.vy ?? vy
  speaking = p.speaking ?? speaking
  if (p.kind) {
    scene.remove(actor.root)
    actor = createActor(p.kind)
    scene.add(actor.root)
  }
  actor.root.rotation.y = turn
  for (let i = 0; i < (p.frames ?? 1); i++) {
    time += p.dt ?? 1 / 60
    pose(time, p.dt ?? 1 / 60)
  }
  update(time, 0)
  const { calls, triangles } = renderer.info.render
  const box = new T.Box3().setFromObject(actor.root, true)
  if (params.has('bones')) {
    const parts = ['左髋', '右髋', '左膝', '右膝', '左肩', '右肩', '左肘', '右肘']
    return {
      t: +time.toFixed(2),
      旋转: parts.map((n) => Number(actor.root.getObjectByName(n)?.rotation.x.toFixed(3))),
    }
  }
  const tip = actor.rodTip?.visible ? actor.rodTip.getWorldPosition(new T.Vector3()).toArray() : undefined
  return { calls, triangles, tip, min: box.min.toArray(), max: box.max.toArray() }
}
let last = performance.now()
function play(now: number) {
  const dt = Math.min(0.035, (now - last) / 1000)
  last = now
  if (playing) {
    time += dt
    if (actionTime !== undefined) actionTime += dt
    update(time, dt)
  }
  requestAnimationFrame(play)
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') playing = !playing
  if (e.code === 'KeyW') speed = speed === 0 ? 3.3 : speed < 4 ? 6.7 : 0
  if (e.code === 'KeyJ') action = action === 'jump' ? '' : 'jump'
})
document.addEventListener('mousemove', (e) => {
  if (!e.buttons) return
  if (e.shiftKey) {
    y += e.movementY * 0.001 * dist
    x -= e.movementX * 0.001 * dist
  } else {
    yaw -= e.movementX * 0.009
    pitch += e.movementY * 0.009
  }
  update(time, 0)
})
document.addEventListener('wheel', (e) => {
  dist *= Math.exp(e.deltaY * 0.001)
  update(time, 0)
})
update(time, 0)
requestAnimationFrame(play)
view.ready = true
