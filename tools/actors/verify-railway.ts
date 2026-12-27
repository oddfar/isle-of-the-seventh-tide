/** 归乡站专项。直接在站房和车厢世界坐标下检查演出，所有布料和指尖均取变形后的顶点。 */
import { Matrix4, Mesh, PerspectiveCamera, Quaternion, Vector3, type Object3D } from 'three'
import { createActor, type Actor, type ActorPose } from '../../src/actors'
import { createConductor } from '../../src/actors/conductor'
import { hand } from '../../src/actors/limbs'
import { colors } from '../../src/actors/palette'
import { Sculpt } from '../../src/actors/shape'

const basic: ActorPose = { dt: 1 / 60, time: 0, speed: 0, turn: 0, airborne: false, vy: 0, night: 0 }
const p = new Vector3(),
  q = new Vector3(),
  v = new Vector3()
const down = new Vector3(0, -1, 0)
const local = new Matrix4(),
  m = new Matrix4()
const deg = 180 / Math.PI

function check(pass: boolean, msg: string) {
  if (!pass) throw new Error(msg)
}
function item(actor: Actor, name: string) {
  const part = actor.root.getObjectByName(name)
  if (!part) throw new Error('角色缺少 ' + name)
  return part
}
function rig(actor: Actor) {
  const root = actor.root
  const hips = item(actor, '角色')
  const origin = root.position.clone(),
    orientation = root.quaternion.clone()
  const hands = ['左', '右'].map((side) => ({
    wrist: item(actor, side + '腕'),
    elbow: item(actor, side + '肘'),
    shoulder: item(actor, side + '肩'),
    previous: new Quaternion(),
  }))
  const measures = { frames: 0, bend: 0, twist: 0, elbow: 0, step: 0 }
  const tick = (pose: Partial<ActorPose>, checkStep = true) => {
    actor.update({ ...basic, ...pose })
    root.updateMatrixWorld(true)
    local.copy(hips.matrixWorld).invert()
    check(root.position.equals(origin) && root.quaternion.equals(orientation), '动作改写了宿主的根坐标')
    if (++measures.frames % 83 === 1) {
      root.traverseVisible((node) => {
        check(node.matrixWorld.elements.every(Number.isFinite), node.name + ' 矩阵异常')
        if (!(node instanceof Mesh)) return
        for (const value of node.geometry.getAttribute('position').array)
          check(Number.isFinite(value), node.name + ' 顶点异常')
      })
    }
    for (const { wrist, shoulder, elbow, previous } of hands) {
      const turn = wrist.quaternion
      const roll = Math.atan2(turn.y, turn.w) * deg * 2
      measures.bend = Math.max(measures.bend, p.copy(down).applyQuaternion(turn).angleTo(down) * deg)
      measures.twist = Math.max(measures.twist, Math.abs(roll > 180 ? roll - 360 : roll < -180 ? roll + 360 : roll))
      measures.elbow = Math.max(measures.elbow, Math.abs(elbow.rotation.x * deg))
      if (checkStep && measures.frames > 1)
        measures.step = Math.max(measures.step, previous.angleTo(shoulder.quaternion) * deg)
      previous.copy(shoulder.quaternion)
    }
  }
  return { tick, measures }
}
function angleReport(a: ReturnType<typeof rig>['measures']) {
  return (
    a.frames +
    ' 帧，最大腕弯 ' +
    a.bend.toFixed(2) +
    ' 度，最大前臂轴向转角 ' +
    a.twist.toFixed(2) +
    ' 度，单帧最大肩部转角 ' +
    a.step.toFixed(2) +
    ' 度'
  )
}
function gripError(socket: Object3D, part: Object3D, x: number, y: number, z: number) {
  p.set(x, y, z).applyMatrix4(part.matrixWorld)
  socket.getWorldPosition(q)
  return p.distanceTo(q) * 1000
}

function station() {
  const clerk = createConductor()
  clerk.root.position.set(-7.6, 0, 10.89)
  const { tick, measures } = rig(clerk)
  const get = (name: string) => item(clerk, name)
  const paper = get('归乡站七号客票'),
    clip = get('铜铰检票钳'),
    chip = get('剪下的票角')
  const fresh = get('完整车票'),
    cut = get('带圆缺的车票')
  const checkMesh = [
    '左手',
    '右手',
    '左双道袖箍',
    '右双道袖箍',
    '左铁路制服袖',
    '右铁路制服袖',
    '完整车票',
    '带圆缺的车票',
    '半圆纸屑',
    '压杆和冲头',
    '托杆和底孔',
    '黄铜铰钉',
  ].map((name) => get(name) as Mesh)
  const landed = new Vector3()
  let pen = 0,
    card = 0,
    punch = 0,
    rest = 0,
    table = 99,
    desk = 99
  // 从未播放过动作直接跳到落票镜头，与连续播放比较纸屑落点。
  tick({ action: 'punchTicket', actionTime: 2.31, time: 4.372 })
  chip.getWorldPosition(landed)
  for (const [index, action] of ['idle', 'talk', 'wave', 'punchTicket'].entries()) {
    const runs = action === 'punchTicket' ? 8 : action === 'wave' ? 3 : 1
    const count = action === 'wave' ? 194 : action === 'idle' ? 867 : 169
    for (let i = 0; i < runs; i++)
      for (let n = 0; n < count; n++) {
        const t = n / 60,
          time = 11.15 * i + 2.94 * index + t,
          clipping = action === 'punchTicket'
        tick({ action, time, actionTime: t, ticketChecked: action === 'wave', night: i % 2 }, n > 0)
        for (const mesh of checkMesh) {
          if (!mesh.visible || !mesh.parent!.visible || !mesh.parent!.parent!.visible) continue
          const a = mesh.geometry.getAttribute('position')
          m.multiplyMatrices(local, mesh.matrixWorld)
          for (let j = 0; j < a.count; ++j) {
            p.fromBufferAttribute(a, j).applyMatrix4(m)
            if (p.z <= -39 && p.z >= -111 && Math.abs(p.x) < 160) {
              table = Math.min(table, p.y - 94)
              if (action === 'wave' && t > 0.39 && t < 2.34) desk = Math.min(desk, p.y - 94)
            }
          }
        }
        if (action === 'wave') {
          check(clip.visible && !paper.visible && !chip.visible, '挥手时还在拿票或检票钳消失')
          if (t < 0.251 || t > 2.91) pen = Math.max(pen, gripError(clerk.handR, clip, 11.04, 0.18, 0.345))
          if (t > 0.39 && t < 2.34)
            check(clip.position.distanceTo(v.set(13.36, 95.924, -45.37)) < 0.001, '告别后检票钳没有放在柜台上')
          continue
        }
        pen = Math.max(pen, gripError(clerk.handR, clip, 11.04, 0.18, 0.345))
        if (!clipping) continue
        check(
          paper.visible && fresh.visible === t < 0.893 && cut.visible === t >= 0.893 && chip.visible === cut.visible,
          '剪口或纸屑出现时间不符'
        )
        if (t <= 1.163) card = Math.max(card, gripError(clerk.handL, paper, -10.23, 1.26, 0.981))
        if (t >= 0.893 && t < 0.975) punch = Math.max(punch, gripError(clip, paper, 8.71, 0.721, 0))
        if (t >= 2.26) {
          rest = Math.max(rest, landed.distanceTo(chip.getWorldPosition(q)) * 1000)
          check(paper.position.distanceTo(p.set(-0.46, 94.211, -97.99)) < 0.001, '车票没有滑到柜台前沿')
        }
      }
  }
  tick({ ticketChecked: true, action: 'talk', time: 4.394 }, false)
  check(!paper.visible && !chip.visible, '已剪票重入时还有整票或纸屑')
  tick({ ticketChecked: false, time: 0 }, false)
  check(paper.visible && !cut.visible, '切回未剪票的存档后整票没有恢复')
  check(pen < 0.005 && card < 0.005 && punch < 0.005 && rest < 0.005, '掌心、钳口、票角锚点没有对齐')
  check(table >= 0.001, '手或车票穿过柜台')
  check(desk < 0.16, '检票钳离开桌面')
  check(
    measures.step < 11 && measures.bend < 52 && measures.twist < 87 && measures.elbow < 151,
    '乔姨肩、肘或手腕角度异常'
  )
  console.log('乔姨 ' + angleReport(measures) + '。最小桌面间隙 ' + (table * 10).toFixed(2) + ' 毫米')
  console.log(
    '持钳、夹票、钳口、纸屑落点误差依次为 ' + [pen, card, punch, rest].map((n) => n.toFixed(4)).join('、') + ' 毫米'
  )
}

function carriage() {
  const hero = createActor('hero')
  hero.root.position.set(2.295, 0.036, -2.108)
  hero.root.rotation.y = -Math.PI * 0.5
  const { tick, measures } = rig(hero)
  const head = item(hero, '头部')
  const camera = new PerspectiveCamera(41, 16 / 9, 0.06, 110)
  const armParts = ['右手', '右腕甲', '右手臂与灯笼袖']
  const all = [
    ...armParts,
    '左手',
    '海蓝百褶旅行裙',
    '左腿与安全裤',
    '右腿与安全裤',
    '左短靴',
    '右短靴',
    '左翻领靴筒',
    '右翻领靴筒',
    '辫梢金环',
    '海风披肩与金贝壳',
    '长绸带',
    '短绸带',
  ]
  const pieces = all.map((name) => item(hero, name) as Mesh)
  const { first, second, last } = hand(new Sculpt(), colors.hero, 1)
  const stride = second - first
  let back = 99,
    seat = 99,
    floor = 99,
    cill = 99,
    pane = 99,
    post = 99,
    rod = 99,
    tray = 99,
    anchor = 0,
    contact = 0,
    eyes = Infinity
  const digits = Array<number>(6)
  for (const action of ['trainSeat', 'openWindow', 'farewell']) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j <= 168; j++) {
        const t = j / 60,
          time = t + i * 11.34
        const open = action === 'openWindow',
          wave = action === 'farewell'
        const u = Math.max(0, Math.min(1, (t - 0.56) / 1.13))
        const windowOpen = open ? u * u * (3 - 2 * u) : i % 2
        const yGrip = 106.7 + 45.7 * windowOpen,
          hold = open && t >= 0.56 && t <= 1.69
        const look = wave && t >= 0.61 && t <= 2.11
        tick({ action, actionTime: t, time, windowOpen, night: i % 2 }, j > 0)
        if (hold) {
          const h = hero.handR.getWorldPosition(q).applyMatrix4(local)
          anchor = Math.max(anchor, h.distanceTo(p.set(35, yGrip, -22.61)))
          digits.fill(99)
        }
        if (look) {
          camera.position.set(3.302 + 0.048 * Math.sin(time), 1.354, -0.777)
          camera.lookAt(2.306, 1.224, -2.127)
          camera.updateMatrixWorld()
        }
        let edge = Infinity
        for (const mesh of pieces) {
          const pos = mesh.geometry.getAttribute('position')
          const right = armParts.includes(mesh.name)
          const palm = mesh.name === '右手'
          m.multiplyMatrices(local, mesh.matrixWorld)
          for (let k = 0; k < pos.count; k += right ? 1 : 3) {
            const { x, y, z } = p.fromBufferAttribute(pos, k).applyMatrix4(m)
            if (y < 8) floor = Math.min(floor, y)
            if (Math.abs(x) < 39.5) {
              if (y < 48) seat = Math.min(seat, Math.max(y - 46.4, -29.3 - z, z - 24.7))
              if (y > 46 && z > 13) back = Math.min(back, Math.max(46.4 - y, y - 122, 24.7 - z))
            }
            if (x > 23 && y > 84) {
              // 探访花房茶铺后，窗框上还会多出两只杨梅茶杯和一只木托盘。
              tray = Math.min(tray, Math.max(27.84 - x, x - 45.16, 95.75 - y, y - 109.7, z + 50.64, -84.97 - z))
              cill = Math.min(cill, Math.max(30.8 - x, x - 45.98, 93.4 - y, y - 96.92, z - 13.4, -89.11 - z))
              pane = Math.min(pane, 48.19 - x)
              post = Math.min(
                post,
                Math.max(Math.hypot(Math.abs(z + 25.9) - 13.4, y - yGrip) - 1.22, 35 - x, x - 46.6)
              )
              const d = Math.max(Math.hypot(x - 35, y - yGrip) - 1.7, -40.7 - z, z + 11.1)
              rod = Math.min(rod, d)
              if (hold && palm) {
                const index = k < first ? 0 : k < last ? 1 + Math.floor((k - first) / stride) : 5
                digits[index] = Math.min(digits[index], d)
              }
            }
            if (look && right && y > 110) {
              v.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld).project(camera)
              if (v.y > -0.116 && v.y < 0.136) edge = Math.min(edge, v.x)
            }
          }
        }
        if (hold) contact = Math.max(contact, ...digits)
        if (look) {
          for (const side of [-1, 1]) {
            const eye = v
              .set(6.76 * side, 11.55, -9.6)
              .applyMatrix4(head.matrixWorld)
              .project(camera)
            eyes = Math.min(eyes, (edge - eye.x) * 683)
          }
        }
      }
  }
  check(seat >= 0 && floor >= 0 && back > 0, '裙摆、鞋、腿或头发进入座椅或车厢地板')
  check(
    cill >= 0 && pane >= 0 && post >= 0 && rod > -0.01 && tray > 0.5,
    '靠窗时手臂或衣料穿过窗沿、玻璃、窗栓或茶盘'
  )
  check(contact < 0.19 && anchor < 0.0005, '握栓时掌心或手指离开黄铜柄')
  check(eyes > 2 && Number.isFinite(eyes), '车窗外镜头中招手挡住了眼睛')
  check(measures.step < 11 && measures.bend < 45 && measures.twist < 110, '座位上的肩部或腕部转角异常')
  console.log(
    '许汐乘车 ' +
      angleReport(measures) +
      '。座垫、椅背、地板、窗沿和茶盘最小间隙依次为 ' +
      [seat, back, floor, cill, tray].map((n) => (n * 10).toFixed(2)).join('、') +
      ' 毫米'
  )
  console.log(
    '抬窗栓掌心最大误差 ' +
      (anchor * 10).toFixed(4) +
      ' 毫米，握紧时六个接触区离杆最远 ' +
      (contact * 10).toFixed(2) +
      ' 毫米。窗外机位招手，按 1366 像素宽画面计算，眼角和手腕之间最窄 ' +
      eyes.toFixed(1) +
      ' 像素'
  )
}
station()
carriage()
