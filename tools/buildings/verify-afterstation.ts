import * as T from 'three'
import { createAfterStation } from '../../src/buildings/afterstation'
import { type Station, type Place } from '../../src/buildings/afterstation/shared'
import { floorY, gauge, railTop, smooth } from '../../src/buildings/rail/shared'
import { Collision } from '../../src/engine/collision'
import { Player } from '../../src/engine/player'
import { FollowCamera } from '../../src/engine/camera'
import { gap } from '../../src/engine/math'
import { PlatformRoute } from '../../src/rail/navigation'
import { kinematics, stopKeys } from '../../src/rail/trip'

function check(test: unknown, why: string): asserts test {
  if (!test) throw new Error(why)
}
const almost = (a: number, b: number, eps = 0.00001) => Math.abs(a - b) < eps
const point = (p: T.Vector3) => [p.x, p.z] as const
const elevated = (x: number, z: number) =>
  Math.max(1 - smooth(1.49, 2.38, Math.abs(z + 3)), 0) * (1 - smooth(3.8, 6.7, x))
const indoor = (x: number, z: number) => Math.max(elevated(x, z), smooth(5.6, 8.5, z) * (1 - smooth(12, 15, z)))

function setup(s: Station) {
  const c = new Collision(s.ground, () => -100)
  c.structure({ x: 0, y: 0, z: 0, yaw: 0 }, s.blocks, '归乡站')
  c.circle({ x: -7.6, z: 10.89, radius: 0.28, base: 0, top: 1.7 }, '人物')
  return { c, player: new Player(c, 0.044), route: new PlatformRoute(c) }
}

function poseTest(s: Station) {
  const { c, player } = setup(s)
  const rig = new FollowCamera(c, indoor)
  const cam = rig.camera
  const at = [
    ...Object.values(s.locations),
    [0, -1.318],
    [0, -1.741],
    [-11.04, -3],
    [-0.34, -2.019],
    [3.362, -3],
    [3.066, -2.287],
    [-6.772, 9.372],
    [-12.473, 3.376],
  ] as Place[]
  let samples = 0,
    interior = 0
  for (const [w, h] of [
    [1520, 855],
    [390, 824],
  ]) {
    rig.resize(w, h)
    for (const [x, z] of at) {
      player.teleport([x, z], 0)
      for (const range of [2.41, 7.35])
        for (let i = 0; i < 36; i++)
          for (const pitch of [-0.633, -0.23, 0.113, 0.349, 0.771, 1.203]) {
            const heading = (Math.PI * i) / 18
            rig.restore({ x, z, heading, pitch, facing: heading, range })
            rig.update(player, 0, 1.215, true)
            const eye = cam.position
            if (
              player.pos.z < -1.6 &&
              (eye.distanceTo(player.pos) < 1.88 || (Math.abs(eye.z + 3) > 1.228 && Math.abs(eye.x) > 0.58))
            ) {
              eye.copy(player.pos)
              eye.y += 1.496
              interior++
            }
            check(
              !c.inside(eye.x, eye.y, eye.z, 0.086),
              '镜头落入实体 ' + JSON.stringify({ x, z, w, range, heading, pitch, eye: eye.toArray() })
            )
            check(eye.y > s.ground(eye.x, eye.z) + 0.074, '镜头低于地面 ' + [x, z, w, range, heading, pitch])
            samples++
          }
    }
  }
  console.log('横竖屏环视', samples, '个方向，车内切近景', interior, '个')
}

function free(s: Station, p: T.Vector3) {
  const { x, z } = p
  if (s.ground(x, z) < -0.002) return false
  return (
    (x >= -25.82 && x <= 3.81 && Math.abs(z + 3) < 1.32) ||
    (Math.abs(x) <= 18 && z >= -1.42 && z <= 5.74) ||
    (Math.abs(x) <= 14.9 && z >= 5.45 && z <= 23.84) ||
    (Math.abs(x) <= 0.79 && z >= -2.37 && z <= -0.82)
  )
}

function walking(s: Station) {
  const { player, route } = setup(s)
  const stops = s.locations
  let trips = 0,
    door = 0,
    edges = 0
  for (const id of stopKeys) {
    const p = stops[id]
    check(!!p, '位置缺失 ' + id)
    player.teleport(p, 0)
    check(gap(point(player.pos), p) < 0.00001, '互动点挤入实体 ' + id)
    for (const dest of stopKeys)
      if (id !== dest) {
        const q = stops[dest]
        const path = route.path(p, q)
        check(path.length >= 2 && gap(path.at(-1)!, q) < 0.00001, '寻路失败 ' + [id, dest])
        check(
          path.every((v, i) => !i || route.straight(path[i - 1], v)),
          '寻路经过墙体 ' + [id, dest]
        )
        for (const fps of [30, 60, 120])
          for (const fast of [false, true]) {
            player.teleport(p, 0)
            for (let i = 1; i < path.length; i++) {
              const to = path[i]
              const tolerance = i === path.length - 1 ? 0.114 : 0.096
              let n = 0
              while (gap(point(player.pos), to) > tolerance && n++ < fps * 32) {
                const [x, z] = point(player.pos)
                const d = gap([x, z], to)
                const brisk = fast && z > -1.35 && d > 1.41
                player.update(1 / fps, {
                  heading: Math.atan2(to[0] - x, z - to[1]),
                  fast: brisk,
                  forward: Math.min(z < -1.35 ? 0.65 : 1, d * 3.189),
                  jump: false,
                  right: 0,
                })
                check(
                  free(s, player.pos) && player.grounded && !player.wet,
                  '越出站台 ' + JSON.stringify({ id, dest, path, fps, fast, pos: player.pos.toArray() })
                )
              }
              check(
                gap(point(player.pos), to) <= tolerance,
                '行走受阻 ' + JSON.stringify({ id, dest, hz: fps, fast, path, i, pos: player.pos.toArray() })
              )
              if (i !== path.length - 1) player.stop()
            }
            trips++
          }
      }
  }
  for (const fps of [30, 60, 120])
    for (const speed of [0.174, 0.363, 0.576, 1])
      for (const dx of [-0.428, -0.216, 0, 0.196, 0.428]) {
        for (const inside of [false, true]) {
          player.teleport([dx, inside ? -2.65 : 0.189], 0)
          const distance = 3.102
          const time = distance / 3.34 / speed + 0.266
          for (let j = 0; j < time * fps; j++)
            player.update(1 / fps, {
              heading: inside ? Math.PI : 0,
              fast: false,
              forward: speed,
              jump: false,
              right: 0,
            })
          check(
            inside ? player.pos.z > 0 : player.pos.z < -2.569,
            '过车门失败 ' + JSON.stringify({ fps, speed, dx, inside, pos: player.pos.toArray() })
          )
          check(almost(player.pos.y, inside ? 0 : floorY), '踏板高度错误 ' + player.pos.toArray())
          door++
        }
      }
  const limits: Place[] = [
    [0, 21.99],
    [-12.9, 19.5],
    [12.9, 19.6],
    [-15, 2],
    [15.2, 2],
    [13.62, 1.22],
    [-13.55, 1],
    [0, 6],
    [1.038, -0.377],
    [-0.896, 0.173],
    [-24.489, -3],
    [2.938, -2.75],
  ]
  for (const from of limits)
    for (let i = 0; i < 40; i++) {
      player.teleport(from, 0)
      for (let n = 0; n < 71; n++) {
        player.update(1 / 30, { heading: (Math.PI * i) / 20, fast: true, forward: 1, jump: false, right: 0 })
        check(
          free(s, player.pos) && player.grounded,
          '边缘跌落 ' + JSON.stringify({ from, i, n, position: player.pos.toArray() })
        )
      }
      edges++
    }
  console.log('寻路点对', stopKeys.length * (stopKeys.length - 1), '实际跟走', trips, '慢速跨门', door, '冲边', edges)
}

function meshCheck(s: Station) {
  const train = s.root.getObjectByName('归乡号·停靠列车')!
  const platform = s.root.getObjectByName('归乡站·沿途地景')!
  const cars = train.getObjectByName('双厢与机车')!
  const primary = train.getObjectByName('归乡续篇·七号车厢')!
  const latch = train.getObjectByName('七号窗·提手')!
  const left = primary.getObjectByName('车门·左')!,
    right = primary.getObjectByName('车门·右')!
  const wheel = train.getObjectByName('车轮') as T.InstancedMesh
  const steam = train.getObjectByName('归乡号·出发蒸汽与麦芒') as T.Mesh<T.InstancedBufferGeometry>
  const centers = steam.geometry.getAttribute('centerSize')
  const detail = steam.geometry.getAttribute('detail')
  const data = s.root.userData
  const p = new T.Vector3(),
    v = new T.Vector3(),
    m = new T.Matrix4(),
    rot = new T.Quaternion()
  let axles = 0
  const sample = (t: number) => {
    const { distance, speed, phase } = kinematics(t)
    const pane = smooth(2.46, 3.76, t)
    Object.assign(data, {
      distance,
      speed,
      windowOpen: pane,
      doorOpen: 1 - smooth(0, 1.35, t),
      checked: true,
      seated: true,
      whistle: false,
      caseOpened: false,
      pair: false,
    })
    s.update(t, 0, smooth(0.51, 0.937, phase))
    check(
      almost(cars.position.z, -3) && almost(cars.position.x, 0) && almost(platform.position.x, -distance),
      '列车与站台失配'
    )
    check(almost(latch.position.y, pane * 0.457) && almost(left.position.x, -right.position.x), '车门或窗栓脱轨')
    for (let j = 0; j < wheel.count; j++) {
      wheel.getMatrixAt(j, m)
      m.decompose(p, rot, v)
      check(almost(p.y - v.x, railTop) && almost(2 * Math.abs(p.z), gauge), '轮缘离轨')
      axles++
    }
    return [
      distance,
      platform.position.x,
      latch.position.y,
      left.position.x,
      steam.geometry.instanceCount,
      ...centers.array.slice(0, steam.geometry.instanceCount * 4),
      ...detail.array.slice(0, steam.geometry.instanceCount * 4),
      ...wheel.instanceMatrix.array,
    ]
  }
  const times = [
    0, 0.03, 0.43, 1.02, 1.49, 2.68, 3.108, 4.259, 5.67, 9.971, 10, 11.413, 16.648, 19.418, 26.917, 34.77, 41.24,
    49.781, 53.991, 54, 55.221, 62.697, 63.997, 64,
  ]
  const forward = times.map(sample)
  for (let i = times.length - 1; i >= 0; i--) {
    const back = sample(times[i])
    check(
      back.every((v, j) => Number.isFinite(v) && v === forward[i][j]),
      '同一时刻回放失配 ' + times[i]
    )
  }
  for (let i = 0; i <= 640; i++) sample(i * 0.1)
  Object.assign(data, { distance: 0, speed: 0, checked: false, seated: false, doorOpen: 1, windowOpen: 0 })
  s.update(0, 0, 0)
  s.root.updateMatrixWorld(true)
  let calls = 0,
    total = 0
  const surfaces: T.Mesh[] = []
  s.root.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return
    const g = node.geometry as T.BufferGeometry
    for (const [attr, a] of Object.entries(g.attributes))
      check(a.array.every(Number.isFinite), node.name + attr + ' 存在非法数值')
    const n =
      node instanceof T.InstancedMesh ? node.count : g instanceof T.InstancedBufferGeometry ? g.instanceCount : 1
    total += (n * (g.index?.count ?? g.getAttribute('position').count)) / 3
    calls++
    if (!node.material.transparent && !(node instanceof T.InstancedMesh) && !(g instanceof T.InstancedBufferGeometry))
      surfaces.push(node)
  })
  const caster = new T.Raycaster()
  function hit(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) {
    caster.set(p.set(x, y, z), v.set(dx, dy, dz))
    caster.far = far
    return caster.intersectObjects(surfaces, false)[0]
  }
  let head = 0,
    floor = 0
  for (const u of [-0.393, -0.316, -0.187, 0, 0.164, 0.312, 0.393]) {
    for (const y of [0.098, 0.387, 0.756, 1.033, 1.412, 1.628, 1.864]) {
      const across = hit(u, y, 2.663, 0, 0, -1, 6.04)
      check(!across, '上车通道实物遮挡 ' + [u, y, across?.object?.name, across?.point.toArray()])
      const through = hit(3.382, y, -3 + u, -1, 0, 0, 28.831)
      check(!through, '过道实物遮挡 ' + [u, y, through?.object?.name, through?.point.toArray()])
      head += 2
    }
    for (const z of [
      -2.276, -2.03, -1.816, -1.601, -1.57, -1.417, -1.381, -1.298, -1.24, -1.172, -0.914, 0.286, 1.234, 2.462, 4.366,
      5.559, 5.723, 6.46, 7.55,
    ]) {
      const tile = hit(u, 0.176, z, 0, -1, 0, 0.259)
      check(
        tile && Math.abs(tile.point.y - s.ground(u, z)) < 0.052,
        '门槛实体与地板偏差 ' + [u, z, tile?.object.name, tile?.point.y]
      )
      floor++
    }
    for (const x of [
      -25.37, -24.12, -17.535, -15.86, -13.21, -11.497, -11.392, -11.347, -11.13, -11.01, -10.835, -10.691, -10.607,
      -5.954, -0.17, 2.345, 3.18,
    ]) {
      const deck = hit(x, 0.184, -3 + u, 0, -1, 0, 0.256)
      check(
        deck && Math.abs(deck.point.y - floorY) < 0.027,
        '连接廊高度异常 ' + [x, u, deck?.object.name, deck?.point.y]
      )
      floor++
    }
  }
  Object.assign(data, { doorOpen: 0, caseOpened: true, reply: 1, tea: true, pair: true, checked: true })
  s.update(3.19, 0, 0.37)
  s.root.updateMatrixWorld(true)
  check(hit(0.177, 0.735, 0.161, 0, 0, -1, 2.337)?.object.name.startsWith('车门'), '车门关闭无效')
  const visible = (id: string) => s.root.getObjectByName(id)?.visible
  check(visible('七号窗·手帕') && visible('七号窗·旧斗篷') && !visible('未检票的便签'), '检票与结局道具不一致')
  check(visible('寄回昨天的邮戳') && visible('花房茶铺·欠条'), '明信片或欠条缺失')
  check(s.root.getObjectByName('六月七日·皮箱盖')!.rotation.x < -1.4, '皮箱盖未打开')
  data.seated = true
  s.update(4, 1 / 60, 0.37)
  check(!visible('七号窗·手帕') && !visible('七号窗·旧斗篷') && visible('随车杨梅茶'), '坐姿穿过手帕或茶杯缺失')
  console.log(
    '蒸汽、车门、窗栓往返时刻',
    times.length,
    '轮轴',
    axles,
    '净空射线',
    head,
    '踏面射线',
    floor,
    '可见网格',
    calls,
    '三角面',
    total
  )
}

function visitors(s: Station) {
  const data = s.root.userData
  Object.assign(data, { distance: 0, speed: 0, checked: true, seated: false, wheat: '', windowOpen: 0 })
  const birdCams = [
    new T.PerspectiveCamera(28.2, 16 / 9, 0.048, 785),
    new T.PerspectiveCamera(64, 375 / 758, 0.048, 785),
  ]
  const deerCams = [
    new T.PerspectiveCamera(23.4, 16 / 9, 0.048, 785),
    new T.PerspectiveCamera(36.5, 375 / 758, 0.048, 785),
  ]
  for (const cam of birdCams) {
    cam.position.set(1.786, 0.387, 18.112)
    cam.lookAt(1.777, 0.124, 19.354)
    cam.updateMatrixWorld()
  }
  for (const cam of deerCams) {
    cam.position.set(-2.852, 1.158, 20.893)
    cam.lookAt(-2.978, 1.305, 24.109)
    cam.updateMatrixWorld()
  }
  let views = 0
  const point = new T.Vector3(),
    probe = new T.Vector3()
  const within = (cam: T.PerspectiveCamera) => {
    probe.copy(point).project(cam)
    check(
      Math.abs(probe.x) < 0.998 && Math.abs(probe.y) < 0.997 && Math.abs(probe.z) < 1,
      '动物离开取景 ' +
        JSON.stringify({ name: data.wheat, point: point.toArray(), probe: probe.toArray(), aspect: cam.aspect })
    )
    views++
  }
  for (const fps of [30, 60, 120]) {
    data.wheat = 'deer'
    let low = 3,
      high = 0
    for (let i = 0; i < fps * 2.7; i++) {
      const t = i / fps
      s.update(5 + t, 1 / fps, 0)
      const head = s.root.getObjectByName('拾月 · 头骨')!
      for (const side of [-1, 1]) {
        head.localToWorld(point.set(31.5 * side, 55.7, 13.43))
        low = Math.min(low, point.y)
        high = Math.max(high, point.y)
        if (t > 0.55 && t < 1.17) for (const cam of deerCams) within(cam)
      }
    }
    check(low < 0.845 && high > 1.653, '鹿角升降幅度异常 ' + [fps, low, high])
    check(!s.root.getObjectByName('拾月')!.visible, '鹿角没有隐入麦田')
    data.wheat = 'bird'
    let airborne = false,
      hops = 0
    for (let i = 0; i < fps * 2.87; i++) {
      s.update(9 + i / fps, 1 / fps, 0)
      const bird = s.root.getObjectByName('麦径·雀身')!
      if (!airborne && bird.position.y > 0.053) hops++
      airborne = bird.position.y > 0.053
      for (const cam of birdCams) {
        bird.localToWorld(point.set(0.092, 0.122, 0))
        within(cam)
        bird.localToWorld(point.set(-0.12, 0.096, 0))
        within(cam)
      }
    }
    check(hops === 2, '麻雀起跳次数异常 ' + [fps, hops])
    data.wheat = ''
    s.update(12, 0.01, 0)
    s.update(12.54, 0.1, 0)
    check(s.root.getObjectByName('麦径·雀身')!.position.y > 1.12, '麻雀未起飞')
    s.update(12.77, 0.1, 0)
    check(!s.root.getObjectByName('麦径·麻雀')!.visible, '麻雀飞走后仍在场')
  }
  console.log('鹿角、麻雀实体横竖取景采样', views)
}

for (const low of [false, true]) {
  const station = createAfterStation(low)
  console.log(low ? '轻量模式' : '完整模式', '碰撞盒', station.blocks.length)
  walking(station)
  poseTest(station)
  meshCheck(station)
  visitors(station)
}
