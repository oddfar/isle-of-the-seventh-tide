/** 按实际地图的树干半径检查绸带。测试角色贴树站立时的球面朝向，不替代相机遮挡检查。 */
import { Vector3, Mesh } from 'three'
import { createActor } from '../../src/actors'
import { growIsland, type Trunk } from '../../src/world/forest'
import { surface } from '../../src/world/terrain'

const trunks: Trunk[] = []
growIsland(trunks)
const hero = createActor('hero')
const p = new Vector3()
const pieces = ['长绸带', '短绸带'].map((n) => hero.root.getObjectByName(n) as Mesh)

function check(x: number, z: number, yaw: number, time: number, block = true) {
  hero.root.position.set(x, surface(x, z), z)
  hero.root.rotation.y = -yaw
  const nearby = trunks.filter((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.radius + 1.4) ** 2)
  hero.update({
    dt: 1,
    time,
    speed: 0,
    turn: 0,
    airborne: false,
    vy: 0,
    night: 0,
    ground: surface,
    blockers: block ? trunks : undefined,
  })
  hero.root.updateMatrixWorld(true)
  let low = Infinity
  for (const strip of pieces) {
    const pos = strip.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(strip.matrixWorld)
      for (const tree of nearby) {
        if (p.y < tree.base || p.y > tree.top) continue
        const d = Math.hypot(p.x - tree.x, p.z - tree.z) - tree.radius
        low = Math.min(low, d)
      }
    }
  }
  return low
}

for (const [x, z, yaw] of [
  [54.5683, -50.03, 0.62831853],
  [54, -50.6, 5.6548667],
  [57.25055, -57.43274, 0.62831853],
]) {
  const prior = check(x, z, yaw, 2.2, false)
  const after = check(x, z, yaw, 2.2, true)
  console.log(
    '复现点（' +
      x +
      '，' +
      z +
      '）的最小间隙由 ' +
      (prior * 100).toFixed(2) +
      ' 厘米变为 ' +
      (after * 100).toFixed(2) +
      ' 厘米'
  )
}

let min = Infinity,
  fail = 0,
  poses = 0
for (const tree of trunks) {
  for (let i = 0; i < 12; i++) {
    const phi = (i / 12) * Math.PI * 2
    const x = tree.x + (tree.radius + 0.273) * Math.cos(phi)
    const z = tree.z + (tree.radius + 0.273) * Math.sin(phi)
    // 角色半径取游戏碰撞半径。过滤已经位于另一根树干碰撞体内部的位置。
    if (trunks.some((q) => Math.hypot(q.x - x, q.z - z) - q.radius < 0.2729)) continue
    for (let j = 0; j < 12; j++) {
      const yaw = (j / 12) * Math.PI * 2
      const d = check(x, z, yaw, j * 0.5 + 0.71)
      min = Math.min(min, d)
      if (d < 0) fail++
      poses++
    }
  }
}
if (!poses || fail) throw new Error('有效样本 ' + poses + '，出现 ' + fail + ' 次发带穿插')
console.log('树干检查通过。有效样本 ' + poses + '，最小间隙 ' + (min * 100).toFixed(2) + ' 厘米。')
