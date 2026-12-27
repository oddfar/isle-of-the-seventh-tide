import * as T from 'three'
import { Workshop, type Point, add, pi, tau } from '../workshop'
import { gold, brass, graphite, dark, rim, red, railTop, gauge, trainOffset, type RailClock } from './shared'

type Wheel = { x: number; r: number; sign: number; phase: number }
const driverStations = [11.214, 12.64, 14.066]
const driverR = 0.66

/** 可见的轮箍、轮缘、车辐和连杆共用一套轮心及滚动角。 */
function makeWheel(low = false) {
  const b = new Workshop('蒸汽机轮组', 7374)
  b.at(
    [0, 0, 0],
    0,
    () => {
      const zero: Point = [0, 0, 0]
      b.lathe(
        zero,
        [
          [-0.134, 1.034],
          [-0.054, 1.034],
          [-0.052, 1],
          [0.129, 1],
          [0.148, 0.916],
          [0.139, 0.796],
          [-0.128, 0.789],
          [-0.134, 1.034],
        ],
        [dark, rim, 0x626e74, 0x8b8b85, 0xa6422b, graphite, graphite],
        low ? 14 : 24,
        0,
        false
      )
    },
    pi / 2
  )
  const spokes = low ? 8 : 12
  for (let i = 0; i < spokes; i++) {
    const a = (i * tau) / spokes
    b.beam([0, 0, 0], [Math.cos(a) * 0.871, Math.sin(a) * 0.871, 0], 0.093, 0.157, 0x983f2b)
  }
  b.rod([0, 0, -0.171], [0, 0, 0.215], 0.261, dark, low ? 6 : 10)
  b.rod([0, 0, 0.207], [0, 0, 0.256], 0.182, brass, low ? 6 : 8)
  b.rod([0, 0, 0.256], [0, 0, 0.278], 0.121, gold, low ? 5 : 8)
  b.box([0.405, 0, 0.117], [0.485, 0.181, 0.115], red)
  b.rod([0.493, 0, 0.139], [0.493, 0, 0.261], 0.118, ironwork, 8)
  return b.finish().root.children[0] as T.Mesh
}
const ironwork = 0x596068

export function bogie(b: Workshop, x: number, size = 1) {
  b.at([x, 0, 0], 0, () => {
    b.box([0, -0.38, 0], [2.598 * size, 0.231, 1.721], graphite)
    for (const sign of [-1, 1]) {
      b.box([0, -0.449, sign * 0.91], [2.689 * size, 0.102, 0.166], dark)
      b.box([0, -0.528, sign * 0.941], [1.435 * size, 0.138, 0.103], rim)
      for (const side of [-1, 1]) {
        const u = side * size * 0.811
        b.box([u, -0.604, sign * 0.949], [0.357, 0.296, 0.128], dark)
        b.rod([u, -0.705, sign * 0.945], [u, -0.705, sign * 1.071], 0.116, ironwork, 6, 0.112)
        b.beam([u, -0.766, sign * 1.012], [u * 0.379, -0.525, sign * 1.012], 0.084, 0.083, rim)
      }
    }
  })
}

function rods(parent: T.Group, sign: number) {
  const rail = new Workshop('联动杆', 1463)
  const [a, mid, c] = driverStations
  const spread = c - a
  rail.box([0, 0, 0], [spread + 0.138, 0.092, 0.067], 0xb9a893, 0.02)
  rail.box([0, 0, 0.046 * sign], [spread - 0.075, 0.039, 0.026], 0x714734)
  for (const x of driverStations) {
    rail.rod([x - mid, 0, -0.164 * sign], [x - mid, 0, 0.085 * sign], 0.089, dark, 8)
    rail.rod([x - mid, 0, 0.078 * sign], [x - mid, 0, 0.124 * sign], 0.059, brass, 8)
  }
  const main = rail.finish().root
  const rod = new Workshop('活塞杆', 1951)
  rod.box([0.5, 0, 0], [1, 0.091, 0.067], 0xb7af9c)
  rod.box([0.45, 0, 0.036 * sign], [0.872, 0.034, 0.024], dark)
  const arm = rod.finish().root
  parent.add(main, arm)
  const rodLength = 3.247
  return (distance: number) => {
    const a = -distance / driverR + (sign < 0 ? pi / 2 : 0)
    const dx = Math.cos(a) * 0.493 * driverR
    const dy = Math.sin(a) * 0.493 * driverR
    const y = railTop + driverR
    main.position.set(mid + dx, y + dy, 0.992 * sign)
    arm.position.set(mid + dx, y + dy, 1.117 * sign)
    // 活塞在汽缸里往复，主杆长度不随车轮角度改变。
    const height = -0.422 - (y + dy)
    arm.rotation.z = Math.asin(height / rodLength)
    arm.scale.x = rodLength
  }
}

export function wheels(root: T.Group, coachPivots: number[], travel = trainOffset, low = false): RailClock {
  const units: Wheel[] = []
  for (const sign of [-1, 1]) {
    const wheel = (x: number, r: number, phase = 0) => units.push({ x, r, sign, phase })
    for (const pivot of coachPivots) {
      wheel(pivot - 0.811, 0.422)
      wheel(pivot + 0.811, 0.422)
    }
    for (const x of [5.093, 6.536, 7.961]) wheel(x, 0.453)
    for (const x of [9.551, 15.791, 16.859]) wheel(x, 0.423)
    for (const x of driverStations) wheel(x, driverR, sign < 0 ? pi / 2 : 0)
  }
  const model = makeWheel(low)
  const fleet = new T.InstancedMesh(model.geometry, model.material, units.length)
  fleet.name = '车轮'
  fleet.castShadow = fleet.receiveShadow = true
  fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m = new T.Matrix4(),
    s = new T.Vector3()
  const mirror = new T.Matrix4().makeRotationX(pi)
  const positive = rods(root, 1),
    negative = rods(root, -1)
  root.add(fleet)
  let prev = Number.NaN
  return (elapsed) => {
    const distance = travel(elapsed)
    if (distance === prev) return
    prev = distance
    let i = 0
    for (const { x, r, sign, phase } of units) {
      m.makeRotationZ(-distance / r + phase)
      if (sign < 0) m.multiply(mirror)
      m.scale(s.setScalar(r))
      m.setPosition(x, railTop + r, gauge * 0.5 * sign)
      fleet.setMatrixAt(i++, m)
    }
    fleet.instanceMatrix.needsUpdate = true
    positive(distance)
    negative(distance)
  }
}

export function coupling(b: Workshop, x: number, len = 0.747) {
  b.box([x, -0.227, 0], [len, 0.138, 0.302], dark)
  for (const sign of [-1, 1]) {
    const p: Point = [x, -0.264, 0.883 * sign]
    b.rod(add(p, [-len * 0.5, 0, 0]), add(p, [len * 0.5, 0, 0]), 0.121, graphite, 8)
    b.rod(add(p, [-0.051, 0, 0]), add(p, [0.051, 0, 0]), 0.185, rim, 10)
    b.arc(add(p, [-0.273, -0.104, 0]), add(p, [0.281, -0.104, 0]), 0.273, 0.039, dark)
  }
}

export function underframe(b: Workshop, left: number, right: number) {
  const center = (left + right) / 2
  const len = right - left
  b.box([center, -0.093, 0], [len, 0.227, 2.781], dark)
  for (const sign of [-1, 1]) {
    b.box([center, -0.211, sign * 1.207], [len - 0.014, 0.115, 0.18], graphite)
    b.box([center, -0.137, sign * 1.373], [len - 0.009, 0.061, 0.072], rim)
  }
}
