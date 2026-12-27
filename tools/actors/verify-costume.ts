/** 每条腿在骨盆空间作径向投影，检查高速迈步时腰部和膝盖是否穿过裙面。 */
import { Matrix4, Mesh, Vector3 } from 'three'
import { createActor } from '../../src/actors'
const hero = createActor('hero'),
  root = hero.root
const pelvis = root.getObjectByName('骨盆')!
const skirt = root.getObjectByName('海蓝百褶旅行裙') as Mesh
const index = skirt.geometry.index!.array,
  pos = skirt.geometry.getAttribute('position')
const legs = ['左', '右'].map((side) => ({
  mesh: root.getObjectByName(side + '腿与安全裤') as Mesh,
  hip: root.getObjectByName(side + '髋')!,
  knee: root.getObjectByName(side + '膝')!,
}))
const p = new Vector3(),
  inv = new Matrix4(),
  m = new Matrix4()
const points = Array.from({ length: pos.count }, () => new Vector3())
function boundary(x: number, y: number, z: number) {
  const r = Math.hypot(x, z),
    dx = x / r,
    dz = z / r
  let outer = -Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]],
      b = points[index[i + 1]],
      c = points[index[i + 2]]
    if (y < Math.min(a.y, b.y, c.y) || y > Math.max(a.y, b.y, c.y)) continue
    const u = a.x * dz - a.z * dx,
      v = b.x * dz - b.z * dx,
      w = c.x * dz - c.z * dx
    if (Math.min(u, v, w) > 0 || Math.max(u, v, w) < 0) continue
    const d = (b.y - c.y) * (u - w) + (w - v) * (a.y - c.y)
    if (Math.abs(d) < 1e-10) continue
    const first = ((b.y - c.y) * -w + (w - v) * (y - c.y)) / d
    const second = ((c.y - a.y) * -w + (u - w) * (y - c.y)) / d
    const third = 1 - first - second
    if (Math.min(first, second, third) < -0.000001) continue
    const projection =
      (a.x * first + b.x * second + c.x * third) * dx + (a.z * first + b.z * second + c.z * third) * dz
    outer = Math.max(outer, projection)
  }
  return outer > 0 ? r - outer : -100
}
let checked = 0,
  waist = Infinity,
  knees = Infinity
function details(speed: number, turn: number, jump = false, vy = 6.7) {
  let shorts = -99,
    knee = 99
  let breach: number[] = [],
    typical: number[] = []
  const values = (v: number[]) => v.map((n) => +n.toFixed(2))
  for (let i = 0; i < 180; ++i) {
    const time = i / 120
    hero.update({ dt: 1 / 120, time, speed, turn, airborne: jump, vy: jump ? vy : 0, night: 0 })
    if (i < 61 || i % 2 === 1) continue
    root.updateMatrixWorld(true)
    inv.copy(pelvis.matrixWorld).invert()
    m.multiplyMatrices(inv, skirt.matrixWorld)
    for (let j = 0; j < points.length; j++) points[j].fromBufferAttribute(pos, j).applyMatrix4(m)
    for (const leg of legs) {
      const center = leg.knee.getWorldPosition(new Vector3()).applyMatrix4(inv)
      for (let j = 0; j < points.length; j++) {
        const d = points[j].distanceTo(center)
        if (d < knee) {
          knee = d
          typical = values([i, j, leg.hip.rotation.x, ...center.toArray(), ...points[j].toArray()])
        }
      }
      const a = leg.mesh.geometry.getAttribute('position')
      m.multiplyMatrices(inv, leg.mesh.matrixWorld)
      for (let j = 0; j < a.count; ++j) {
        p.fromBufferAttribute(a, j).applyMatrix4(m)
        if (j < a.count - 144 || p.y < -11 || p.y > 8) continue
        const reach = boundary(p.x, p.y, p.z)
        if (reach > shorts) {
          shorts = reach
          breach = values([i, j, leg.hip.rotation.x, ...p.toArray()])
        }
      }
    }
  }
  if (shorts > -0.5 || shorts === -99 || knee < 4.8 || knee === 99)
    throw new Error('裙腰或膝部间隙异常 ' + [speed, turn, jump, vy, shorts, knee, ...breach, ...typical].join('、'))
  checked++
  waist = Math.min(waist, -shorts)
  knees = Math.min(knees, knee)
}
for (const speed of [0, 0.813, 1.67, 2.38, 3.34, 4.29, 4.4, 5.19, 6.72]) details(speed, 0)
details(6.72, -6)
details(6.72, 6)
details(6.72, 0, true)
details(6.72, 3, true, 0)
details(6.72, -6, true, -6.7)
details(3.34, 6, true)
details(3.34, -10, true, -5.7)
console.log(
  '服装检查通过。' +
    checked +
    ' 种动作，腰部最小径向间隙 ' +
    waist.toFixed(2) +
    ' 厘米，裙面离膝盖中心最近 ' +
    knees.toFixed(2) +
    ' 厘米'
)
