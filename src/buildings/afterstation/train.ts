import * as T from 'three'
import { Workshop, type Point, type Block, add, pi } from '../workshop'
import {
  left,
  right,
  paneCenters,
  jamb,
  undercarriage,
  panels,
  trimFront,
  vestibule,
  doorLeaf,
  coachLength,
  coachPivots,
} from '../rail/coach'
import { archedRoof, trackZ, brass, gold, dark, deep, teal, cream, enamel, graphite } from '../rail/shared'
import { coupling, wheels } from '../rail/rolling'
import { locomotive } from '../rail/engine'
import { type Lamp, joinHalos, fixedLamps } from '../lamplight'
import { shell } from '../fittings'
import { assemble, clamp, maple, walnut } from './shared'
import { interior, latch } from './interior'
import { plume } from './steam'

const mainPane = paneCenters[paneCenters.length - 1]

/** 所有静窗只保留一道轻微的暖色反光。车外美术由行程场景真实渲染。 */
class Panes {
  private p: number[] = []
  private c: number[] = []
  add(x: number, y: number, z: number, width: number, height: number, yaw = 0) {
    const at = (u: number, v: number, opacity: number) => {
      const l = (u - 0.5) * width
      this.p.push(x + Math.cos(yaw) * l, y + (v - 0.5) * height, z - Math.sin(yaw) * l)
      this.c.push(0.88, 0.762, 0.524, opacity)
    }
    at(0, 0, 0.027)
    at(1, 0, 0.031)
    at(1, 1, 0.117)
    at(1, 1, 0.117)
    at(0, 1, 0.138)
    at(0, 0, 0.027)
    at(0.812, 1, 0.083)
    at(0.943, 1, 0.083)
    at(0.19, 0, 0.009)
  }
  /** 车尾窗留两团浅白呼吸痕，中心细长的两条铁轨仍可一直看到地平线。 */
  breath(x: number, y: number, z: number, size: number) {
    const vertex = (u: number, v: number, opacity: number) => {
      this.p.push(x, y + size * v, z + size * u)
      this.c.push(0.914, 0.946, 0.972, opacity)
    }
    const arc = (i: number, r: number, a: number) => {
      const phi = i * 0.314159
      const u = Math.cos(phi) * r * (0.936 + 0.128 * Math.cos(5 * phi))
      const v = Math.sin(phi) * r * (0.665 + 0.105 * Math.cos(3 * phi))
      vertex(u, v, a)
    }
    for (let i = 0; i < 20; i++) {
      vertex(0, 0, 0.267)
      arc(i, 0.43, 0.173)
      arc(i + 1, 0.43, 0.173)
      arc(i, 0.43, 0.173)
      arc(i, 1, 0)
      arc(i + 1, 1, 0)
      arc(i + 1, 1, 0)
      arc(i + 1, 0.43, 0.173)
      arc(i, 0.43, 0.173)
    }
    for (let i = 0; i < 7; i++) {
      const u = 0.592 * Math.sin(5.292 * i)
      const v = -0.236 + 0.109 * Math.cos(4.127 * i)
      vertex(u, v, 0.452)
      vertex(u + 0.029, v - 0.136, 0.035)
      vertex(u + 0.044, v, 0.376)
    }
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4))
    const material = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      toneMapped: false,
    })
    const mesh = new T.Mesh(g, material)
    mesh.name = '黄铜框玻璃'
    return mesh
  }
}

/** 窗栓中心固定在可升降的下窗框，动画进度直接来自人物的右手。 */
function sash() {
  const b = new Workshop('七号窗·提手', 82043)
  b.box([mainPane, latch[1], 1.389], [1.144, 0.046, 0.054], deep)
  b.box([mainPane, latch[1] + 0.016, 1.355], [1.129, 0.017, 0.024], brass)
  for (const s of [-1, 1]) {
    const x = latch[0] + s * 0.134
    b.rod([x, latch[1], 1.386], [x, latch[1], latch[2]], 0.012, brass, 7)
    b.rod([x, latch[1], 1.364], [x, latch[1], 1.329], 0.021, walnut, 6)
  }
  b.rod(add(latch, [-0.148, 0, 0]), add(latch, [0.148, 0, 0]), 0.017, gold, 9)
  const handle = b.finish().root
  const glass = new Panes()
  glass.add(mainPane, 0.384, 1.39, 1.141, 0.767)
  const pane = glass.finish()
  handle.add(pane)
  pane.position.y = latch[1]
  function set(value: number) {
    const t = clamp(value)
    handle.position.y = 0.457 * t
    pane.scale.y = 1 - t * (0.457 / 0.767)
  }
  return { handle, set }
}

function outerWalls(b: Workshop, primary: boolean, glaze: Panes) {
  undercarriage(b)
  for (const s of [-1, 1]) {
    panels(b, left, -jamb, s)
    panels(b, jamb, right, s)
    for (const x of paneCenters) {
      const reserved = primary && s > 0 && x === mainPane
      if (!reserved) glaze.add(x, 1.486, s * 1.391, 1.133, 0.819)
      // 七号窗的内沿收窄六厘米，给右肩和握栓的手指留出避让距离。
      const recess = reserved ? 0.063 : 0
      b.box([x, 0.988, s * (1.247 + recess * 0.5)], [1.199, 0.031, 0.184 - recess], maple)
      b.box([x, 0.989, s * (1.148 + recess)], [1.208, 0.023, 0.022], brass)
    }
  }
  trimFront(b, primary)
  vestibule(b, primary)
  archedRoof(b, left - 0.089, right + 0.087, 2.423, 0.474, 1.577, 0x69716c, 0x6b422c)
  // 站台对面的车门保持关闭，改用一块可望穿的景窗。
  b.box([0, 0.481, -1.401], [1.723, 1.017, 0.142], deep)
  b.box([0, 0.905, -1.477], [1.702, 0.157, 0.028], cream)
  b.box([0, 2.155, -1.396], [1.719, 0.527, 0.154], deep)
  b.box([0, 2.013, -1.314], [1.626, 0.214, 0.055], walnut)
  b.box([0, 0.498, -1.307], [1.631, 0.968, 0.06], 0x8c4a2d)
  b.box([0, 0.987, -1.301], [1.729, 0.065, 0.201], walnut)
  b.box([0, 0.996, -1.194], [1.724, 0.018, 0.019], brass)
  for (const x of [-0.79, 0.79]) {
    b.box([x, 1.513, -1.386], [0.141, 1.124, 0.197], enamel)
    b.box([x * 0.884, 1.491, -1.309], [0.048, 1.06, 0.049], brass)
  }
  glaze.add(0, 1.462, -1.366, 1.463, 0.929)
  b.rod([-0.791, 0.824, -1.163], [0.791, 0.824, -1.163], 0.028, brass, 7)
  b.block((left + right) * 0.5, -1.365, right - left, 0.253, -0.677, 2.504)
  if (primary) {
    for (const [a, d] of [
      [left, -0.734],
      [0.734, right],
    ])
      b.block((a + d) * 0.5, 1.342, d - a, 0.339, -0.377, 2.479)
    b.block(0, 1.371, 1.717, 0.374, 2.19, 2.416)
    for (const s of [-1, 1]) b.block(s * 1.389, 1.171, 0.847, 0.114, 0.511, 1.766)
  } else b.block((left + right) * 0.5, 1.342, right - left, 0.339, -0.377, 2.479)
}

function leafPair(b: Workshop, primary: boolean) {
  const leaves = [doorLeaf(-1), doorLeaf(1)]
  const foot = new Workshop('归乡列车·搭板', 1304)
  foot.box([0, 0, 0], [1.491, 0.041, 0.356], walnut, 0.009)
  for (let i = -1; i <= 1; i++) foot.box([0, 0.019, 0.106 * i], [1.483, 0.009, 0.031], brass)
  const plate = foot.finish().root
  b.root.add(leaves[0].root, leaves[1].root, plate)
  if (primary) {
    b.box([0, 0.021, 1.233], [1.442, 0.032, 0.222], walnut)
    b.box([0, 0.032, 1.227], [1.409, 0.014, 0.028], gold)
    b.box([0, 0.041, 0.613], [1.482, 0.007, 1.281], 0x9c4631)
  }
  return (time: number, night: number, value: number) => {
    const u = primary ? clamp(value) : 0
    const lift = clamp(u * 7.318)
    for (let i = 0; i < 2; i++) {
      const leaf = leaves[i]
      leaf.root.position.set((i ? 1 : -1) * (0.428 + 0.929 * u), 0, 1.547 + 0.084 * lift)
      leaf.update?.(time, night)
    }
    plate.position.set(0, -0.093 + 0.101 * lift, 1.24 + 0.391 * lift)
  }
}

function endVestibule(b: Workshop, primary: boolean, glaze: Panes) {
  const inner = primary ? left : right
  const outer = primary ? right : left
  for (const s of [-1, 1]) {
    b.box([inner, 1.153, s * 1.009], [0.143, 2.354, 0.858], deep)
    b.box([inner + (primary ? 0.081 : -0.081), 1.173, s * 1.008], [0.043, 2.261, 0.784], maple)
    b.box([inner, 1.149, s * 0.591], [0.197, 2.221, 0.056], brass)
    b.block(inner, s * 1.007, 0.191, 0.921, -0.093, 2.379)
  }
  b.box([inner, 2.218, 0], [0.207, 0.267, 1.244], deep)
  b.box([inner, 2.091, 0], [0.217, 0.034, 1.161], brass)
  b.block(inner, 0, 0.221, 1.268, 2.073, 2.529)
  if (primary) {
    b.box([outer, 1.138, 0], [0.143, 2.473, 2.852], deep)
    b.box([outer - 0.076, 1.17, 0], [0.057, 2.286, 2.677], maple)
    b.box([outer - 0.13, 1.126, 0], [0.069, 2.241, 1.044], walnut)
    b.box([outer - 0.173, 1.41, 0], [0.054, 0.817, 0.795], deep, 0.017)
    b.lit(() => b.box([outer - 0.202, 1.41, 0], [0.014, 0.69, 0.686], 0xffcc79))
    for (const z of [-0.177, 0.179]) b.box([outer - 0.216, 1.418, z], [0.026, 0.721, 0.021], brass)
    b.box([outer - 0.212, 1.519, 0], [0.029, 0.026, 0.729], brass)
    b.box([outer - 0.192, 0.882, 0.413], [0.068, 0.207, 0.047], brass)
    b.rod([outer - 0.193, 0.884, 0.413], [outer - 0.251, 0.884, 0.413], 0.031, gold, 7)
    for (const z of [-0.863, 0.863]) {
      b.box([outer - 0.117, 1.515, z], [0.064, 0.492, 0.389], walnut)
      b.box([outer - 0.154, 1.514, z], [0.043, 0.467, 0.362], teal)
      b.at([outer - 0.179, 1.491, z], -pi / 2, () => shell(b, [0, 0, 0], 0.263, gold))
    }
    b.block(outer - 0.086, 0, 0.357, 2.911, -0.141, 2.66)
  } else {
    // 六号车尾留出完整的尾窗，可在离站之后回望被轨道切开的原野。
    b.box([outer, 0.459, 0], [0.17, 0.943, 2.891], deep)
    b.box([outer, 2.128, 0], [0.162, 0.568, 2.898], teal)
    b.box([outer + 0.072, 0.466, 0], [0.044, 0.894, 2.649], maple)
    b.box([outer + 0.13, 0.936, 0], [0.237, 0.079, 2.647], walnut)
    b.box([outer + 0.244, 0.951, 0], [0.039, 0.028, 2.619], gold)
    for (const s of [-1, 1]) {
      b.box([outer, 1.426, s * 1.239], [0.151, 1.137, 0.422], teal)
      b.box([outer + 0.084, 1.428, s * 1.194], [0.064, 1.123, 0.421], walnut)
      b.box([outer + 0.107, 1.408, s * 0.981], [0.058, 0.946, 0.044], brass)
      b.box([outer - 0.113, 0.851, s * 1.157], [0.087, 0.031, 0.443], cream)
      const p: Point = [outer - 0.091, 0.639, s * 1.112]
      b.rod(p, add(p, [-0.119, 0, 0]), 0.134, dark, 10)
      b.rod(add(p, [-0.107, 0, 0]), add(p, [-0.142, 0, 0]), 0.131, brass, 10)
      b.lit(() => b.rod(add(p, [-0.141, 0, 0]), add(p, [-0.164, 0, 0]), 0.105, 0xff4631, 11))
      b.glow(add(p, [-0.19, 0, 0]), 0xff4221, 1.984, 1.068)
    }
    glaze.add(outer, 1.42, 0, 2.081, 0.972, -pi / 2)
    glaze.breath(outer + 0.027, 1.248, 0.579, 0.312)
    glaze.breath(outer + 0.021, 1.363, -0.622, 0.348)
    b.rod([outer + 0.137, 0.792, -0.899], [outer + 0.137, 0.792, 0.894], 0.024, brass, 6)
    b.block(outer + 0.041, 0, 0.251, 2.838, -0.311, 2.548)
  }
}

function coach(primary: boolean, low: boolean) {
  const b = new Workshop(primary ? '归乡续篇·七号车厢' : '归乡续篇·六号餐车', primary ? 4872 : 309)
  const panes = new Panes()
  const lights: Lamp[] = []
  b.shade(1.13, () => outerWalls(b, primary, panes))
  const door = leafPair(b, primary)
  endVestibule(b, primary, panes)
  interior(b, lights, primary, low)
  const window = primary ? sash() : undefined
  if (window) b.root.add(window.handle)
  b.root.add(panes.finish())
  const shell = assemble(b, lights, 61, 0.719)
  const offset = primary ? 0 : -coachLength
  shell.root.position.x = offset
  const blocks = shell.blocks.map((k) => ({ ...k, x: k.x + offset, z: k.z + trackZ }))
  return {
    root: shell.root,
    blocks,
    update(time: number, night: number, doorOpen: number, windowOpen: number) {
      shell.update(time, night)
      door(time, night, doorOpen)
      window?.set(windowOpen)
    },
  }
}

function bellows(b: Workshop) {
  const center = left - (coachLength - (right - left)) * 0.5
  const width = 0.812
  coupling(b, center)
  for (const s of [-1, 1]) {
    b.box([center, 1.167, s * 0.693], [width, 2.333, 0.084], graphite)
    b.box([center, 1.15, s * 0.628], [width, 2.21, 0.071], dark)
    for (let j = 0; j < 8; j++) {
      const x = center - 0.336 + j * 0.096
      b.box([x, 1.149, s * 0.754], [0.056, 2.229, 0.106], j % 2 ? graphite : dark)
      b.box([x, 1.175, s * 0.597], [0.046, 2.22, 0.04], j % 2 ? dark : 0x46515a)
    }
    b.block(center, trackZ + s * 0.724, width, 0.301, -0.159, 2.377)
  }
  b.box([center, 2.239, 0], [width, 0.222, 1.52], graphite)
  b.box([center, -0.019, 0], [width, 0.092, 1.528], dark)
  for (let j = 0; j < 9; j++)
    b.box([center - 0.344 + 0.086 * j, 0.031, 0], [0.062, 0.014, 1.181], j % 2 ? 0x695447 : brass)
  b.block(center, trackZ, width, 1.59, 2.093, 2.51)
}

export function createStationTrain(low = false) {
  const root = new T.Group()
  root.name = '归乡号·停靠列车'
  const train = new T.Group()
  train.position.z = trackZ
  train.name = '双厢与机车'
  root.add(train)
  const car = coach(true, low),
    diner = coach(false, low)
  const engine = locomotive()
  const bridge = new Workshop('归乡号·连接廊', 85)
  bellows(bridge)
  train.add(car.root, diner.root, engine.root, bridge.finish().root)
  const glow = joinHalos(engine.root)
  const power = fixedLamps(engine.root, [
    [17.673, 1.234, 0, 2.834, 0.915],
    [10.262, 1.661, 0, 2.177, 0.548],
  ])
  const move = wheels(
    train,
    [...coachPivots, ...coachPivots.map((x) => x - coachLength)],
    (distance: number) => distance,
    low
  )
  const blocks: Block[] = [...car.blocks, ...diner.blocks, ...bridge.blocks]
  blocks.push({ x: 10.906, z: trackZ, w: 14.114, d: 3.093, from: -1.676, to: 3.59 })
  const steam = plume(low)
  root.add(steam.root)
  function update(time: number, night: number, distance = 0, speed = 0, doorOpen = 1, windowOpen = 0) {
    car.update(time, night, doorOpen, windowOpen)
    diner.update(time, night, 0, 0)
    engine.update(15, time)
    glow()
    power(0.16 + night * 0.736)
    move(distance, time)
    steam.update(time, night, distance, speed, doorOpen, !!root.userData.whistle)
  }
  update(0, 0)
  return { root, blocks, update }
}
