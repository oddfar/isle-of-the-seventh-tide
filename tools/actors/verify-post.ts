/** 联调邮差、柜台和信封的接触点。单位统一为世界坐标米。 */
import { Box3, Mesh, Vector3 } from 'three'
import { createPostwoman } from '../../src/actors/postwoman'

const post = createPostwoman()
post.root.position.set(0, 0, -1.62)
post.root.rotation.y = Math.PI
const letter = post.root.getObjectByName('候潮邮局的信')!
const point = new Vector3()
const last = new Vector3(),
  lastHand = new Vector3()
const paper = letter.getObjectByName('火漆信封与盖销邮票') as Mesh
const hand = post.root.getObjectByName('右手') as Mesh
const meshList: Mesh[] = []
post.root.traverseVisible((o) => {
  if (o instanceof Mesh && o.name !== '海洞里的浮光') meshList.push(o)
})
const values = (v: Vector3) => v.toArray().map((x) => +x.toFixed(5))
let low = 1,
  closest = 1,
  worst = 0,
  handLow = 1,
  depth = 0,
  quick = 0,
  fastest = 0
let height = 0,
  letterAt = 0.0
for (let i = 0; i < 360; i++) {
  const t = i / 120
  post.update({
    time: t,
    dt: 1 / 120,
    action: 'deliver',
    actionTime: t,
    speed: 0,
    turn: 0,
    vy: 0,
    airborne: false,
    night: 1,
  })
  post.root.updateMatrixWorld(true)
  if (i === 0) {
    const box = new Box3()
    for (const mesh of meshList) box.expandByObject(mesh, true)
    height = box.max.y
  }
  const pos = letter.getWorldPosition(point)
  if (i) quick = Math.max(quick, pos.distanceTo(last))
  last.copy(pos)
  const wrist = post.handR.getWorldPosition(point)
  if (i) fastest = Math.max(fastest, wrist.distanceTo(lastHand))
  lastHand.copy(wrist)
  let tab = 9,
    lowest = 9,
    gap = 1
  for (const mesh of [paper, hand]) {
    const a = mesh.geometry.getAttribute('position')
    for (let k = 0; k < a.count; k++) {
      point.fromBufferAttribute(a, k).applyMatrix4(mesh.matrixWorld)
      if (mesh === paper) {
        tab = Math.min(tab, point.y)
        if (point.z > -0.52 || Math.abs(point.x) > 0.35) throw new Error('信封超出预留的桌面通道')
      } else {
        if (point.z >= -1.22) lowest = Math.min(lowest, point.y)
        letter.worldToLocal(point)
        if (Math.abs(point.x) < 10.3 && Math.abs(point.y) < 5.27 && -point.z * 0.0095 < gap) gap = -point.z * 0.0095
      }
    }
  }
  if (tab < low) {
    low = tab
    letterAt = t
  }
  handLow = Math.min(handLow, lowest)
  if (t > 0.31 && t < 0.91) closest = Math.min(closest, gap)
  if (t > 0.31 && t < 0.91 && gap < 1) worst = Math.max(worst, gap)
  if (t > 0.31 && t < 0.91 && gap < 0) depth = Math.max(depth, -gap)
}
function check(ok: boolean, label: string) {
  if (!ok) throw new Error(label)
}
check(Math.abs(height - 1.6) < 0.022, '邮差身高异常')
check(low > 0.924 && low < 0.925, '信封与柜台薄垫高度不吻合')
check(Math.abs(letterAt - 0.86) < 0.05, '信封触桌时刻异常')
check(handLow > 0.924 && handLow < 0.947, '手指离桌面过远或穿过了桌垫')
check(closest >= 0.002 && worst < 0.006 && depth === 0, '指尖与信封未对齐')
check(last.distanceTo(new Vector3(0, 0.9292, -0.653)) < 0.001, '信封滑动终点异常')
check(quick < 0.018 && fastest < 0.011, '递信过程中出现跳帧')
post.update({ time: 3, dt: 1 / 60, speed: 0, turn: 0, airborne: false, vy: 0, night: 1, action: 'talk' })
check(letter.getWorldPosition(point).z < -1.32, '交谈时未收回信封')
console.log(
  '阿沅递信 360 帧通过。身高 ' +
    height.toFixed(3) +
    ' 米，信封最低点 ' +
    low.toFixed(5) +
    ' 米，落点 ' +
    values(last).join('、')
)
