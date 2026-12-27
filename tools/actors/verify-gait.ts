/** 追踪靴底同一脚跟或前掌顶点，仅相邻两帧都在地面 5.7 毫米内时计入滑移。 */
import { Matrix4, Mesh, Vector3 } from 'three'
import { createActor } from '../../src/actors'
const dt = 1 / 120
const hero = createActor('hero'),
  root = hero.root
const sole = ['左短靴', '右短靴'].map((name) => ({
  mesh: root.getObjectByName(name) as Mesh,
  prev: new Matrix4(),
  count: 0,
  total: 0,
  dx: 0,
  dz: 0,
  max: 0,
  dist: 0,
  steps: 0,
  before: false,
}))
const a = new Vector3(),
  b = new Vector3()
function evaluate(speed: number, turn: number, gx = 0, gz = 0) {
  const n = speed > 2 ? 499 : 791
  const ground = (x: number, z: number) => gx * x + gz * z
  let yaw = 0,
    x = 0,
    z = 0
  for (const s of sole)
    Object.assign(s, { count: 0, total: 0, dx: 0, dz: 0, max: 0, dist: 0, steps: 0, before: false })
  for (let i = 0; i < n; ++i) {
    x += Math.sin(yaw + 0.5 * dt * turn) * speed * dt
    z -= Math.cos(yaw + 0.5 * dt * turn) * speed * dt
    yaw += dt * turn
    root.position.set(x, ground(x, z), z)
    root.rotation.y = -yaw
    hero.update({ dt, time: i * dt, speed, turn, vy: 0, airborne: false, night: 0, ground })
    root.updateMatrixWorld(true)
    for (const s of sole) {
      const attr = s.mesh.geometry.getAttribute('position')
      let height = Infinity,
        dx = 0,
        dz = 0
      for (let j = 0; j < 40; j++) {
        a.fromBufferAttribute(attr, j).applyMatrix4(s.prev)
        b.fromBufferAttribute(attr, j).applyMatrix4(s.mesh.matrixWorld)
        const y = Math.max(a.y - ground(a.x, a.z), b.y - ground(b.x, b.z))
        if (y < height) {
          height = y
          dx = b.x - a.x
          dz = b.z - a.z
        }
      }
      s.prev.copy(s.mesh.matrixWorld)
      if (i < 127) continue
      const contact = height < 0.0057
      if (contact) {
        const d = Math.hypot(dx, dz) * 100
        s.total += d
        s.dist += d
        s.count++
        s.max = Math.max(s.max, d)
        s.dx += Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)) * 100
        s.dz += Math.abs(dz * Math.cos(yaw) - dx * Math.sin(yaw)) * 100
      }
      if (!contact && s.before) {
        s.steps++
        s.dist = 0
      }
      s.before = contact
    }
  }
  const steps = speed > 0 ? sole.reduce((t, s) => t + s.steps + Number(s.before), 0) : 2
  if (!steps) throw new Error('没有采到支撑期')
  const d = sole.reduce((t, s) => t + s.total, 0) / steps
  const tx = sole.reduce((t, s) => t + s.dx, 0) / steps
  const tz = sole.reduce((t, s) => t + s.dz, 0) / steps
  const time = (sole.reduce((t, s) => t + s.count, 0) * dt) / steps
  const spike = Math.max(...sole.map((s) => s.max))
  const max = Math.hypot(gx, gz) > 0.1 ? 3.6 : turn || gx || gz ? 2.1 : 0.86
  if (!(time > 0 && d < max)) throw new Error('靴底滑移超标 ' + [speed, turn, gx, gz, d].join('、'))
  console.log(
    speed,
    turn,
    gx,
    gz,
    '时间',
    time.toFixed(3),
    '滑移合计',
    d.toFixed(2),
    '横向',
    tx.toFixed(2),
    '纵向',
    tz.toFixed(2),
    '峰值',
    spike.toFixed(2)
  )
}
for (const speed of [0, 1.46, 2.17, 3.34, 4.37, 6.72]) {
  evaluate(speed, 0)
  if (speed) evaluate(speed, 1.85)
}
for (const speed of [3.34, 6.72]) {
  evaluate(speed, 0, 0.03, 0.041)
  evaluate(speed, 0, 0.16, 0.22)
}
