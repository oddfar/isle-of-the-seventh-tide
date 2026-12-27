import { Island } from '../../src/world/island'
import { fresh } from '../../src/story/model'
import { Cinema } from '../../src/engine/cinema'
import { coord } from '../../src/ui/hud'
import { extraGoals, mainGoals } from '../../src/story/targets'
import { locations as L, atHouse, atPier, routes, type Site } from '../../src/world/atlas'
import { gap, type XZ } from '../../src/engine/math'

const island = new Island(document.querySelector('canvas')!)
const { rig, player, renderer } = island
const cinema = new Cinema(island)
const closeups: Record<string, Site> = {
  看药方: 'desk',
  读日记: 'logbook',
  看斗篷: 'cape',
  见婆婆: 'indoor',
  老周: 'fisher',
}
island.framing = (dt) => cinema.update(dt)
const poses: Record<string, [XZ, XZ, number, number?, number?]> = {
  看药方: [atHouse(0.73, 0.41), L.desk, 0.3],
  看斗篷: [atHouse(-0.843, -0.934), L.cape, 0.366],
  读日记: [[31.2, 39.3], L.logbook, 0.357],
  见婆婆: [atHouse(0, 1.497), atHouse(0, 0), 0.22, 1],
  老周: [[72.88, 10.557], L.fisher, 0.134],
  风车垭: [[70.855, -14.923], [62.1, -17.1], -0.317],
  遥望风车: [[77.342, -10.867], [62.1, -17.1], -0.306],
  风车门: [L.overlook, [62.1, -17.1], 0.036],
  柴堆: [[17.053, -17.084], [15.3, -20.3], 0.173],
  拾木: [[18.951, -18.502], L.plank, 0.276],
  塔口: [[24.576, -50.761], L.lightDoor, 0.018],
  塔口夜: [[24.576, -50.761], L.lightDoor, 0.018, 1],
  补灯: [[24.576, -50.761], L.lightDoor, 0.018, 1],
  送果: [[72.88, 10.557], L.fisher, 0.134],
  送果后: [[72.88, 10.557], L.fisher, 0.134],
  取板: [[31.2, 39.3], L.logbook, 0.357],
  登岛: [[0, 0], [-0.1, -13], 0.109],
  红瓦台: [atHouse(4.884, 6.29), atHouse(0, 0), 0.045],
  迎客: [atHouse(0, 4.113), atHouse(0, 0), 0.123],
  迎客夜: [atHouse(0, 4.113), atHouse(0, 0), 0.123, 1],
  入屋: [atHouse(0, 1.497), atHouse(0, 0), 0.22],
  入屋夜: [atHouse(0, 1.497), atHouse(0, 0), 0.22, 1],
  旧衣: [atHouse(-0.963, -0.948), L.cape, 0.36],
  药方: [atHouse(0.671, 0.609), L.desk, 0.263],
  归船: [atPier(-5.4, 0), L.boat, 0.193],
  补丁: [atPier(-8.1, 0), L.boat, 0.49],
  栈桥回望: [atPier(-9.436, 0), L.jetty, 0.116],
  塔下: [[20.73, -48.87], L.lighthouse, -0.29],
  岬角: [[33.11, -43.37], L.lighthouse, -0.344],
  归鸟夜: [[33.11, -43.37], L.lighthouse, -0.344, 1],
  神社: [L.shrineBell, L.shrine, 0.11],
  神社夜: [L.shrineBell, L.shrine, 0.11, 1],
  旧鱼市: [L.fisher, L.stall, 0.136],
  舷外: [[33.073, 39.892], L.logbook, 0.291],
  船舱: [[31.2, 39.3], L.logbook, 0.357],
  船舱夜: [[31.2, 39.3], L.logbook, 0.357, 1],
  日记: [[30.41, 38.95], L.logbook, 0.522],
  海难: [[35.784, 37.178], L.wreck, -0.073],
  折桅湾: [[30.41, 31.72], L.wreck, -0.091],
}
function render(name: string) {
  const [p, target, pitch, phase = 0, distance = 4.29] = poses[name]
  const state = fresh()
  if (name === '补灯') state.memory.clues.push('lamp')
  if (name === '送果后') state.run.flags.push('metFisher')
  if (name === '取板') state.run.bag.push('boardWreck')
  if (name === '入屋夜' || name === '见婆婆') state.run.stage = 'home'
  island.sync(state, name === '登岛')
  const site = closeups[name]
  cinema.set(site ? 'conversation' : 'play', site, site)
  const facing = Math.atan2(target[0] - p[0], p[1] - target[1])
  player.teleport(p, facing)
  rig.center(facing, pitch, true)
  rig.range = distance
  island.phase = phase
  island.update(1 / 60, true)
  return [
    renderer.info.render.calls,
    renderer.info.render.triangles,
    ...player.pos.toArray().map((v) => +v.toFixed(2)),
    rig.fadeBody,
  ]
}
function reach(from: XZ, waypoints: XZ[], fast = true) {
  player.teleport(from, 0)
  return waypoints.map((target) => {
    let count = 0
    const here = (): XZ => [player.pos.x, player.pos.z]
    while (count++ < 960 && gap(here(), target) > 0.146) {
      player.update(1 / 60, {
        heading: Math.atan2(target[0] - player.pos.x, player.pos.z - target[1]),
        forward: 1,
        right: 0,
        jump: false,
        fast,
      })
    }
    player.stop()
    return { position: here(), steps: count, distance: gap(here(), target) }
  })
}

/** 对实际道路逐段施加前进输入，定位平地与撞墙边界。末端留出交互物自身的体积。 */
function survey(fast = false, reverse = false, fps = 60) {
  const issues: object[] = []
  island.sync(fresh(), true)
  let reached = 0
  for (let k = 0; k < routes.length; k++) {
    const route = reverse ? [...routes[k].line].reverse() : routes[k].line
    player.teleport(route[0], 0)
    const current = (): XZ => [player.pos.x, player.pos.z]
    let blocked = false
    for (let j = 1; j < route.length; j++) {
      const target = route[j]
      const allowance = gap(target, route.at(-1)!) < 0.95 || gap(target, route[0]) < 0.95 ? 1.165 : 0.267
      let timeout = Math.ceil(fps * (1.3 + gap(current(), target) / (fast ? 4.26 : 2.532)))
      while (gap(current(), target) > allowance && --timeout > 0) {
        player.update(1 / fps, {
          heading: Math.atan2(target[0] - player.pos.x, player.pos.z - target[1]),
          forward: 1,
          right: 0,
          jump: false,
          fast,
        })
      }
      if (timeout === 0) {
        const { x, y, z } = player.pos
        const nearby = island.collision.all.flatMap((c) => {
          if (!c.enabled || c.cameraOnly || c.maxY < y || c.minY > y + 1.55) return []
          const dx = x - c.x,
            dz = z - c.z
          const a = Math.max(0, Math.abs(dx * c.cos - dz * c.sin) - c.w)
          const d = Math.max(0, Math.abs(dx * c.sin + dz * c.cos) - c.d)
          if (Math.hypot(a, d) > 0.313 + c.radius) return []
          return [c.source]
        })
        issues.push({
          路段: k,
          采样点: j,
          位置: current().map((v) => +v.toFixed(2)),
          目标: target.map((v) => +v.toFixed(2)),
          障碍: [...new Set(nearby)].join('、') || '地势',
        })
        blocked = true
        break
      }
    }
    if (!blocked) reached++
  }
  return { reached, issues }
}
function inspectAngles() {
  const state = fresh()
  state.run.stage = 'home'
  island.sync(state)
  const results: object[] = []
  for (const goal of [...mainGoals(state), ...extraGoals(state)]) {
    const site = goal.site
    if (!['indoor', 'cape', 'desk', 'logbook', 'fisher'].includes(site)) continue
    const q = coord(site, goal.height)
    let visible = 0,
      close = 0
    let firstMiss
    for (const distance of [0.83, 1.14, 1.496, 1.851, 2.179]) {
      for (let i = 0; i < 32; i++) {
        const yaw = (i * Math.PI) / 16
        const position: XZ = [q.x - distance * Math.sin(yaw), q.z + distance * Math.cos(yaw)]
        player.teleport(position, yaw)
        if (gap([player.pos.x, player.pos.z], position) > 0.073) continue
        const head = player.pos.clone()
        head.y += 1.23
        if (!island.collision.visible(head, q)) continue
        visible++
        rig.center(yaw, 0.135, true)
        rig.update(player, 1 / 60, 0, true)
        cinema.set('conversation', site, site)
        cinema.update(1 / 60)
        if (cinema.hideHero) close++
        else firstMiss ??= position
      }
    }
    results.push({ site, visible, close, firstMiss })
  }
  return results
}
Object.assign(window, { render, poses, reach, survey, inspectAngles })
render('登岛')
