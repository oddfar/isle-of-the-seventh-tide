import * as T from 'three'
import { createActor } from '../../src/actors'
import { Collision } from '../../src/engine/collision'
import { FollowCamera } from '../../src/engine/camera'
import { Player } from '../../src/engine/player'
import { growIsland, type Trunk } from '../../src/world/forest'
import { boulders, type Rock } from '../../src/world/ground'
import { surface } from '../../src/world/terrain'

const params = new URLSearchParams(location.search)
const render = new T.WebGLRenderer({
  antialias: !params.has('noaa'),
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
})
render.setSize(innerWidth, innerHeight)
document.body.appendChild(render.domElement)
const scene = new T.Scene()
const collision = new Collision(),
  rig = new FollowCamera(collision),
  player = new Player(collision)
const hero = createActor('hero'),
  trunks: Trunk[] = [],
  rocks: Rock[] = []
const flora = growIsland(trunks, params.has('low'))
boulders(rocks)
for (const r of rocks) collision.circle(r)
for (const t of trunks) collision.circle(t, '树木')
rig.resize(innerWidth, innerHeight)
// 将同一主角分成三色，比较有无植被时的实色像素。腿部进入草丛允许自然遮挡。
const head = new T.MeshBasicMaterial({ color: 0xff00ff, side: T.DoubleSide })
const ribbon = new T.MeshBasicMaterial({ color: 0xff0000, side: T.DoubleSide })
const body = new T.MeshBasicMaterial({ color: 0x0000ff, side: T.DoubleSide })
hero.root.traverse((obj) => {
  if (!(obj instanceof T.Mesh)) return
  let node: T.Object3D | null = obj,
    hasHead = false
  while (node) {
    if (node.name === '头部') hasHead = true
    node = node.parent
  }
  obj.material = obj.name.includes('绸带') ? ribbon : hasHead ? head : body
})
const light = new T.HemisphereLight(0xfffaff, 0xb6cbff, 1.8)
scene.add(flora.root, hero.root, light)
const gl = render.getContext()
const width = gl.drawingBufferWidth,
  height = gl.drawingBufferHeight
const before = new Uint8Array(width * height * 4),
  after = before.slice()
const mask = (arr: Uint8Array) => {
  render.render(scene, rig.camera)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, arr)
}
type View = [number, number, number, number, number, number]
function setup([x, z, yaw, pitch, distance, jump]: View) {
  player.teleport([x, z], yaw)
  player.pos.y += jump
  rig.restore({ x, z, heading: yaw, pitch, range: distance, facing: yaw })
  rig.update(player, 1 / 60, 1.5, true)
  hero.root.position.copy(player.pos)
  hero.root.rotation.y = -yaw
  hero.update({ blockers: trunks, dt: 1, time: 2.2, speed: 0, turn: 0, airborne: jump > 0, vy: 0, night: 0 })
  flora.update(2.2, 0, 0, player.pos, rig.camera)
}
function test(v: View) {
  setup(v)
  if (rig.fadeBody) return null
  flora.root.visible = false
  mask(before)
  flora.root.visible = true
  mask(after)
  const count = [0, 0, 0],
    loss = [0, 0, 0]
  for (let i = 0; i < before.length; i += 4) {
    if (before[i + 1] !== 0) continue
    const part =
      before[i] === 255
        ? before[i + 2] === 255
          ? 0
          : before[i + 2] === 0
            ? 1
            : -1
        : before[i + 2] === 255 && before[i] === 0
          ? 2
          : -1
    if (part < 0) continue
    ++count[part]
    if (Math.abs(before[i] - after[i]) > 36 || after[i + 1] > 36 || Math.abs(before[i + 2] - after[i + 2]) > 36)
      ++loss[part]
  }
  const ratio = count.map((n, i) => (n > 8 ? Math.round((loss[i] * 1000) / n) / 10 : 0))
  return { v, count, loss, ratio }
}
function views() {
  const bases: [[number, number], ...[number, number][]] = [
    [0, 0],
    [2.7, -2.05],
    [2.9, -4.74],
    [1.7, -3.86],
    [3, -2.25],
    [3.1, -0.76],
    [1.43, -3.17],
    [-4.5, 4.76],
    [40, -36],
    [27, -16],
    [54, -50.6],
    [69, -51],
  ]
  const extra = trunks.filter((t, i) => i % 8 === 1 && t.z < -21 && t.x > 10).slice(0, 8)
  for (const t of extra) {
    for (const a of [0, 2.1]) {
      const px = t.x + Math.cos(a) * (t.radius + 0.41),
        pz = t.z + Math.sin(a) * (t.radius + 0.41)
      if (surface(px, pz) > 0) bases.push([px, pz])
    }
  }
  const probes: View[] = []
  for (const [x, z] of bases) {
    for (let i = 0; i < 10; ++i) {
      const a = (i * Math.PI) / 5
      probes.push(
        [x, z, a, 0.109, 4.29, 0],
        [x, z, a, 0.94, 4.29, 0],
        [x, z, a, -0.31, 2.53, 0],
        [x, z, a, 0.24, 4.29, 0.94]
      )
    }
  }
  return probes
}
const probes = views()
Object.assign(window, { floraProbe: { test, probes } })
test([0, 0, 0, 0.109, 4.29, 0])
