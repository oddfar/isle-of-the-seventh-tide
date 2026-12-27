import * as T from 'three'
import { Player } from '../../src/engine/player'
import { FollowCamera } from '../../src/engine/camera'
import { gap, toLocal, type XZ } from '../../src/engine/math'
import { anglingSites } from '../../src/buildings/anglingSites'
import { anglingBlocks, stands } from '../../src/buildings/angeom/layout'
import { AnglingFlow } from '../../src/angling/flow'
import { berth, harbor } from '../../src/marine/chart'
import { locations, terrainSites, LAKE, district } from '../../src/world/atlas'
import { surface, waterLevel, lakeRadius, coastDistance, height } from '../../src/world/terrain'
import type { Island } from '../../src/world/island'

type Name = keyof typeof anglingSites
const names = Object.keys(anglingSites) as Name[]
const mapSpot = { bay: 'angleBay', lake: 'angleLake', east: 'angleEast' } as const
const norm = (value: number) => Math.round(value * 10000) / 10000
const marks = (id: Name): XZ => locations[mapSpot[id]]
const water = (id: Name) => (id === 'lake' ? LAKE.y : 0)
function measuredLimit() {
  const q = new AnglingFlow('east', () => 0.5)
  q.progress = 1
  return q.distance
}
const finish = measuredLimit()
const step = (id: Name, fwd: number, side = 0, offset = 0): XZ => {
  const p = anglingSites[id]
  const h = p.yaw + offset
  return [p.x + fwd * Math.sin(h) + side * Math.cos(h), p.z - fwd * Math.cos(h) + side * Math.sin(h)]
}
function vector(id: Name, fwd: number, side: number, y: number) {
  const [x, z] = step(id, fwd, side)
  return new T.Vector3(x, surface(...marks(id)) + y, z)
}
const flat = (v: T.Vector3): XZ => [v.x, v.z]
function toRack(id: Name, p: XZ) {
  const t = stands[id]
  const [x, z] = toLocal(...p, t.x, t.z, t.yaw)
  return Math.hypot(Math.max(0, Math.abs(x) - t.width / 2), Math.max(0, Math.abs(z) - t.depth / 2))
}
/** 岩石采用不规则切面。圆柱是人物的保守边界，观测鱼漂时还要用实际三角面复核。 */
function cliff(w: Island, id: Name) {
  const faces: T.Triangle[] = []
  const p = marks(id)
  const stone = w.scene.children.find(
    (o): o is T.Mesh =>
      o instanceof T.Mesh &&
      !o.name &&
      o.castShadow &&
      !o.geometry.index &&
      o.geometry.getAttribute('position').count > 150000
  )
  if (!stone) throw new Error('未找到岸边岩石的实际网格')
  const pos = stone.geometry.getAttribute('position')
  function read(i: number) {
    return new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(stone!.matrixWorld)
  }
  for (let i = 0; i < pos.count; i += 3) {
    if (Math.hypot(pos.getX(i) - p[0], pos.getZ(i) - p[1]) > 13) continue
    faces.push(new T.Triangle(read(i), read(i + 1), read(i + 2)))
  }
  const ray = new T.Ray(),
    hit = new T.Vector3()
  function occluded(eye: T.Vector3, at: T.Vector3) {
    const r2 = eye.distanceToSquared(at)
    ray.origin.copy(eye)
    ray.direction.subVectors(at, eye).normalize()
    for (const f of faces) {
      if (ray.intersectTriangle(f.a, f.b, f.c, false, hit) && eye.distanceToSquared(hit) < r2 - 0.0001) return true
    }
    return false
  }
  return { faces, occluded }
}

export function tryLens(w: Island, id: Name, side = 1.124, length = 2.52, up = 1.53) {
  const c = w.collision,
    rocks = cliff(w, id)
  const h = water(id) - surface(...marks(id))
  const result = { 镜头: 0, 相机硬碰: 0, 粗略视线: 0, 实景遮漂: 0, 实景遮鱼: 0, 近礁样本: [] as number[][] }
  for (let i = 0; i <= 30; i++)
    for (let j = -10; j <= 10; j++) {
      const d = finish + ((8.5 - finish) * i) / 30
      const s = (Math.min(d * 0.21, 1.18) * j) / 10
      const eye = vector(id, d - length, s + side, h + 0.096 + up)
      const focus = vector(id, d, s, h + 0.238)
      const point = vector(id, d, s, h + 0.096)
      result.镜头++
      if (c.inside(eye.x, eye.y, eye.z, 0.135)) result.相机硬碰++
      if (c.cameraLimit(focus, eye) !== 1) result.粗略视线++
      if (rocks.occluded(eye, point)) result.实景遮漂++
      if (rocks.occluded(eye, vector(id, d, s, h - 0.081))) {
        result.实景遮鱼++
        if (result.近礁样本.length < 3) result.近礁样本.push([d, s].map(norm))
      }
    }
  return result
}

function lakeOrSea(w: Island, id: Name) {
  const site = marks(id)
  const t = stands[id]
  const y = surface(...site),
    level = water(id),
    c = w.collision
  const gapMission = Math.min(...Object.values(terrainSites).map((o) => gap(site, o)))
  const gapOther = Math.min(...Object.values(terrainSites).map((o) => toRack(id, o)))
  const nearShip = (p: XZ) =>
    Math.min(
      Math.hypot(Math.max(0, Math.abs(berth[0] - p[0]) - 1.134), Math.max(0, Math.abs(berth[1] - p[1]) - 2.819)),
      gap(p, harbor) - 3
    )
  const interval = (reel: boolean) => {
    let tried = 0,
      wrong = 0,
      minDepth = 100,
      maxDepth = 0,
      blocked = 0,
      nearest = 200,
      minGround = 1e3
    for (let i = 0; i <= 100; i++)
      for (let j = -30; j <= 30; j++) {
        const d = reel ? finish + ((8.5 - finish) * i) / 100 : 3.5 + i * 0.05
        const xz = reel ? step(id, d, (Math.min(d * 0.21, 1.18) * j) / 30) : step(id, d, 0, j * 0.01)
        const depth = level - surface(...xz)
        minDepth = Math.min(minDepth, depth)
        maxDepth = Math.max(maxDepth, depth)
        minGround = Math.min(minGround, level - height(...xz))
        if (waterLevel(...xz) !== level || depth < 0 || (id === 'lake' && lakeRadius(...xz) > 1.01)) wrong++
        if (c.inside(xz[0], level + 0.074, xz[1], 0.213)) blocked++
        nearest = Math.min(nearest, nearShip(xz))
        tried++
      }
    return {
      投线: tried,
      越界: wrong,
      碰撞: blocked,
      最浅: norm(minDepth),
      最深: norm(maxDepth),
      水底: norm(minGround),
      距船: norm(nearest),
    }
  }
  let floorGap = 10,
    steepest = 0
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const p = step(id, i * 0.081, j * 0.08)
      floorGap = Math.min(floorGap, surface(...p) - level)
      steepest = Math.max(steepest, Math.abs(surface(...p) - y))
    }
  let zone = 0,
    obstacles = 0,
    rack = 0
  for (let i = -14; i <= 16; i++)
    for (let j = -5; j <= 14; j++)
      for (let k = 0; k <= 20; k++) {
        const [x, z] = step(id, i * 0.15, j * 0.125)
        const high = y + 1 + 0.125 * k
        if (c.inside(x, high, z, 0.047)) obstacles++
        if (toRack(id, [x, z]) < 0.047 && high < t.top) rack++
        zone++
      }
  return {
    水域: district(...site),
    脚面: norm(y),
    水面: level,
    站立干脚: floorGap >= 0,
    足下落差: norm(steepest),
    上岸终点: finish,
    旧目标间距: norm(gapMission),
    旧目标距架: norm(gapOther),
    架距: norm(toRack(id, site)),
    岸边可站: !c.inside(site[0], y + 0.81, site[1], 0.6),
    竿区采样: zone,
    竿区障碍: obstacles,
    竿区撞牌: rack,
    抛投: interval(false),
    收线: interval(true),
  }
}

function frameCheck(w: Island, id: Name) {
  const c = w.collision,
    p = new Player(c),
    rig = new FollowCamera(c)
  p.teleport(marks(id), anglingSites[id].yaw)
  let orbit = 0,
    stuck = 0,
    hidden = 0,
    game = 0,
    free = 0
  const hit: { eye: number[]; limit: number }[] = []
  for (const range of [2.4, 4.29, 7.35])
    for (const pitch of [-0.64, -0.24, 0.15, 0.46, 0.74, 1.21]) {
      for (let i = 0; i < 72; i++) {
        const yaw = (i * Math.PI) / 36
        rig.center(yaw, pitch, true)
        rig.range = range
        rig.update(p, 1 / 60, 0, true)
        const { x, y, z } = rig.camera.position
        if (c.inside(x, y, z, 0.076) || y < Math.max(c.ground(x, z), c.water(x, z)) + 0.094) stuck++
        if (rig.fadeBody) hidden++
        orbit++
      }
    }
  const stand = vector(id, 0, 0, 1.224)
  function check(eye: T.Vector3, at = stand) {
    const limit = c.cameraLimit(at, eye)
    const { x, y, z } = eye
    if (limit === 1 && !c.inside(x, y, z, 0.14)) free++
    else if (hit.length < 2) hit.push({ eye: eye.toArray().map(norm), limit })
    game++
  }
  for (const d of [0, 0.5, 1])
    for (const u of [0, 0.5, 1])
      for (const a of [-0.076, 0, 0.076])
        for (const lift of [0, 0.5, 1]) {
          check(vector(id, -3.55 + 2.207 * d - 0.536 * lift, 1.142 + 0.403 * d + a, 2.368 - 0.614 * d + 0.23 * u))
        }
  for (const direction of [0, 0.5, 1])
    for (let i = 0; i <= 12; i++) {
      const orbit = 0.106 * Math.sin((i * Math.PI) / 6)
      check(vector(id, 2.28 + 0.4 * direction, 0.94 - 0.33 * direction + orbit, 1.43))
      check(vector(id, 0.21 + (0.62 * i) / 12, 1.89 + (0.31 * i) / 12, 1.34 + (0.44 * i) / 12))
    }
  return {
    自由环视: orbit,
    进入硬障碍: stuck,
    近身隐藏: hidden,
    岸上镜头: game,
    无阻: free,
    异常: hit,
    近漂: tryLens(w, id),
  }
}

const seeds: Record<Name, Record<string, XZ>> = {
  bay: { 起点: locations.start, 木屋门: locations.door, 浅湾: [-5.111, 8.7], 火堆外: [1.84, 13.3] },
  lake: { 起点: locations.start, 湖西: [23, -17.1], 湖东: [43, -3.8], 湖北: [41, -28.8], 白沙湾: locations.angleBay },
  east: {
    栈桥脚: [80.46, 4.14],
    鱼市: [74, 9.78],
    镜片: [83.7, -7.4],
    停船: [87.33, 3.8],
    停针湖: locations.angleLake,
    白沙湾: locations.angleBay,
  },
}
function checkRoads(w: Island, id: Name) {
  const p = new Player(w.collision)
  p.swimArea = (x, z) => coastDistance(x, z) > -11.53
  function move(path: XZ[], fps: number, fast: boolean) {
    p.teleport(path[0], 0)
    let wet = false,
      swim = false,
      minGap = Infinity,
      reached = true,
      steps = 0
    const dt = 1 / fps
    for (let j = 1; j < path.length; j++) {
      const g = path[j]
      const distance = () => Math.hypot(g[0] - p.pos.x, g[1] - p.pos.z)
      const limit = Math.ceil((1.67 + distance() / (fast ? 3.16 : 2.13)) * fps)
      let n = 0
      while (distance() > 0.145 && n++ < limit) {
        p.update(dt, { heading: Math.atan2(g[0] - p.pos.x, p.pos.z - g[1]), forward: 1, right: 0, jump: false, fast })
        wet = wet || p.wet
        swim = swim || p.swimming
        minGap = Math.min(minGap, toRack(id, flat(p.pos)))
        steps++
      }
      p.stop()
      if (distance() > 0.15) {
        reached = false
        break
      }
    }
    return {
      到达: reached,
      踩水: wet,
      入泳: swim,
      帧数: steps,
      余距: norm(gap(flat(p.pos), path.at(-1)!)),
      距架: norm(minGap),
      终点: flat(p.pos).map(norm),
    }
  }
  const list = []
  for (const [label, start] of Object.entries(seeds[id]))
    for (const reverse of [false, true]) {
      const here = reverse ? marks(id) : start,
        goal = reverse ? start : marks(id)
      const route = w.trail.nav.path(here, reverse ? goal : mapSpot[id])
      const tail = route.at(-1)
      if (!tail || gap(tail, goal) > 0.41)
        throw new Error(label + ' 的引路终点偏移过大 ' + JSON.stringify([goal, tail]))
      const full = [...route, goal]
      for (const fps of [30, 60, 120])
        for (const fast of [false, true]) {
          list.push({ 路段: label, 返程: reverse, 速度: fast ? '冲刺' : '步行', 帧率: fps, ...move(full, fps, fast) })
        }
    }
  return list
}

function swimming(w: Island, id: Name, by: '直行' | '北绕' | '南绕' = '直行') {
  const p = new Player(w.collision)
  p.swimArea = (x, z) => coastDistance(x, z) > -11.53
  const answer = []
  for (const a of [-0.107, 0, 0.107])
    for (const fps of [30, 60, 120])
      for (const fast of [false, true]) {
        const [x, z] = marks(id)
        const out = step(id, id === 'lake' ? 5.74 : 9.78, 0, a)
        p.teleport([x, z], anglingSites[id].yaw)
        let left = false,
          clear = true,
          min = 100
        // 东岸的两块旧岩石只留下约四十四厘米的间隙，保留原本绕礁上下水的路线。
        const path: XZ[] =
          by === '北绕'
            ? [
                [82.424, -2.447],
                [82.52, -5.324],
                [84.36, -5.48],
                [87.08, -5.349],
              ]
            : by === '南绕'
              ? [
                  [82.442, -1.908],
                  [82.613, 1.608],
                  [83.762, 1.874],
                  [85.23, 1.603],
                  [87.352, 0.183],
                ]
              : []
        for (const [u, v] of [...path, out, ...path.reverse(), [x, z]]) {
          const dist = () => Math.hypot(p.pos.x - u, p.pos.z - v)
          let ticks = 0
          while (dist() > 0.162 && ticks++ < fps * 10) {
            p.update(1 / fps, {
              heading: Math.atan2(u - p.pos.x, p.pos.z - v),
              forward: 1,
              right: 0,
              jump: false,
              fast,
            })
            left = left || p.swimming
            min = Math.min(min, toRack(id, flat(p.pos)))
          }
          if (dist() > 0.17) clear = false
          p.stop()
        }
        answer.push({
          走向: by,
          帧率: fps,
          冲刺: fast,
          偏角: a,
          曾入泳: left,
          往返: clear,
          距架: norm(min),
          回岸: !p.wet && !p.swimming,
          位置: flat(p.pos).map(norm),
        })
      }
  return answer
}

/** 用正式地图和引导线，逐段向 Player 提交前进输入，保留逆向、低帧率和入水后的记录。 */
export function verify(w: Island) {
  const c = w.collision
  const boxes = c.all.filter((o) => o.enabled && o.source === '钓具架')
  if (
    boxes.length !== 3 ||
    !anglingBlocks.every((b) => boxes.some((o) => o.x === b.x && o.z === b.z && o.d === b.d / 2 && o.w === b.w / 2))
  )
    throw new Error('钓具架碰撞缺失或重复')
  const normal = swimming(w, 'east')
  const enabled = boxes.map((b) => b.enabled)
  let original
  try {
    for (const b of boxes) b.enabled = false
    original = swimming(w, 'east')
  } finally {
    boxes.forEach((b, i) => (b.enabled = enabled[i]))
  }
  return names.map((id) => ({
    id,
    水域: lakeOrSea(w, id),
    机位: frameCheck(w, id),
    道路: checkRoads(w, id),
    原岩石直行:
      id === 'east'
        ? { 现状: normal, 未放架: original, 一致: JSON.stringify(normal) === JSON.stringify(original) }
        : undefined,
    游泳: id === 'east' ? [...swimming(w, 'east', '北绕'), ...swimming(w, 'east', '南绕')] : swimming(w, id),
  }))
}
