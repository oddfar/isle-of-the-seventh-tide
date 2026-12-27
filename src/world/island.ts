import * as T from 'three'
import { anglingBlocks } from '../buildings/angeom/layout'
import { createActor, type ActorPose } from '../actors'
import { waveAt } from '../buildings/swell'
import { createBuilding, type Building, type BuildingKind } from '../buildings'
import { HOUSE, PIER, PIER_YAW, atHouse, locations } from './atlas'
import { height, surface, coastDistance, waterLevel } from './terrain'
import { boulders, groundMesh, pebbles, verge, type Rock } from './ground'
import { createSky } from './sky'
import { horizon, gulls } from './horizon'
import { growIsland, type Trunk } from './forest'
import { Collision } from '../engine/collision'
import { FollowCamera } from '../engine/camera'
import { Player } from '../engine/player'
import { smooth, type XZ } from '../engine/math'
import { NightFerry } from './ferry'
import { createShoal } from '../flora/shoal'
import { createWildlife } from '../flora/wildlife'
import { hatch } from '../cavern/gate'
import { Cast, Pursuit } from './cast'
import { HartPath } from './hartpath'
import { ShellTrail } from './trail'
import { Visitor } from './visitor'
import { Footprints } from './footprints'
import type { Climate } from '../story/model'
import { ShoreMirror } from './reflection'
import { Wake } from './wake'
import { Weather } from './weather'
import { IslandAir } from './air'
import { Props } from './props'
import { flag, has, knows, type Save } from '../story/model'
import { ContactShadows, footShadow } from './occlusion'

/** 场景持有三维对象。故事状态保存在外部，切换轮回只需重置有变化的物体。 */
export class Island {
  readonly scene = new T.Scene()
  readonly collision = new Collision()
  readonly rig = new FollowCamera(this.collision)
  readonly player = new Player(this.collision)
  readonly hero = createActor('hero')
  readonly birds = gulls()
  readonly trunks: Trunk[] = []
  readonly rocks: Rock[] = []
  readonly flora: ReturnType<typeof growIsland>
  readonly sky: ReturnType<typeof createSky>
  private eastPier: Building
  private anglingProps?: { update(time: number, night: number): void }
  private swimAt = new T.Vector3()
  readonly built = new Map<BuildingKind, Building>()
  readonly trail = new ShellTrail(this.collision)
  readonly hart: HartPath
  readonly prints = new Footprints()
  readonly wake = new Wake(this)
  readonly visitor = new Visitor()
  readonly air: IslandAir
  readonly weather: Weather
  readonly mirror: ShoreMirror
  climate: Climate = 'clear'
  readonly ferry = new NightFerry(this)
  readonly shoal: ReturnType<typeof createShoal>
  readonly wildlife: ReturnType<typeof createWildlife>
  readonly shadow = footShadow()
  directorPose?: Partial<ActorPose> & { at?: T.Vector3; facing?: number; offGround?: boolean; actionTime?: number }
  heroOffset = 0
  acting?: (dt: number) => void
  alternate?: (dt: number) => boolean
  readonly cast = new Cast(this.collision)
  readonly pursuit = new Pursuit()
  readonly props = new Props(this.collision)
  readonly windowLight = new T.PointLight('#ffb965', 0, 7.3, 1.7)
  readonly lamp = new T.PointLight('#ffce8b', 0, 9.3, 1.7)
  readonly lantern = new T.PointLight('#ffb86d', 0, 5.75, 1.5)
  readonly renderer: T.WebGLRenderer
  readonly camera = this.rig.camera
  readonly steps = locations
  time = 0
  millStopped = false
  private millTime = 0
  night = 0
  phase = 0
  ring = 0
  action: string | undefined
  dprMax = 1.5

  framing?: (dt: number) => void

  constructor(canvas: HTMLCanvasElement, low = false) {
    this.flora = growIsland(this.trunks, low)
    this.air = new IslandAir(low)
    this.wildlife = createWildlife(low)
    this.shoal = createShoal(low)
    this.hart = new HartPath(this, low)
    if (low) this.dprMax = 1
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    const scene = this.scene
    this.sky = createSky(scene, this.renderer)
    this.mirror = new ShoreMirror(this, low)
    this.weather = new Weather(this.sky.water.uniforms.elevations.value, low)
    scene.add(this.weather.root, this.wake.drops, this.ferry.root, this.shoal.root)
    if (low) this.sky.sun.shadow.mapSize.set(1024, 1024)
    const oceanGate = horizon(),
      floor = groundMesh(),
      border = verge(this.collision),
      stones = boulders(this.rocks)
    scene.add(
      floor,
      border,
      pebbles(),
      stones,
      oceanGate,
      this.flora.root,
      this.hero.root,
      this.birds.root,
      this.shadow.mesh
    )
    for (const element of [floor, border, stones, oceanGate, this.hero.root]) this.mirror.include(element)
    for (const item of this.flora.root.children)
      if (/海橡|青针松|枯木|椰影/.test(item.name)) this.mirror.include(item)
    scene.add(hatch(this.collision), this.hart.root)
    this.mirror.include(this.hart.root)
    scene.add(
      this.cast.root,
      this.pursuit.root,
      this.props.root,
      this.air.root,
      this.trail.mesh,
      this.prints.mesh,
      this.visitor.root
    )
    this.build('cottage', [HOUSE.x, HOUSE.z], HOUSE.y, HOUSE.yaw)
    this.build('pier', PIER, 0.76, PIER_YAW)
    this.build('boat', locations.boat, 0, PIER_YAW + 1.63)
    const east = (this.eastPier = createBuilding('pier'))
    east.root.position.set(81.7, 0.61, 3.8)
    east.root.scale.set(0.68, 1, 1)
    east.root.rotation.y = Math.PI
    this.scene.add(east.root)
    this.mirror.include(east.root)
    this.collision.structure(
      { x: 81.7, z: 3.8, y: 0.61, yaw: Math.PI },
      east.blocks.map((b) => ({ ...b, x: b.x * 0.68, w: b.w * 0.68 })),
      '东岸栈桥'
    )
    this.build('lighthouse', locations.lighthouse)
    this.build('shrine', locations.shrine)
    this.build('stall', locations.stall, undefined, 0.15)
    this.build('wreck', locations.wreck, undefined, -0.27)
    this.build('windmill', [62.1, -17.1], undefined, Math.PI / 2)
    this.build('shed', [15.3, -20.3])
    const [wx, wz] = atHouse(1.43, 3.54),
      [lx, lz] = atHouse(0, -0.35)
    this.windowLight.position.set(wx, HOUSE.y + 2.06, wz)
    this.lamp.position.set(lx, HOUSE.y + 2.46, lz)
    scene.add(this.windowLight, this.lamp, this.lantern)
    const shade = new ContactShadows()
    for (const r of this.rocks) {
      this.collision.circle(r)
      shade.add(r.x, r.z, r.radius * 1.93, r.radius * 1.91, 0.54, 9)
    }
    for (const t of this.trunks) {
      this.collision.circle(t, '树木')
      shade.add(t.x, t.z, 1 + t.radius * 1.9, 1 + t.radius * 1.9, 0.55)
    }
    shade.add(HOUSE.x, HOUSE.z, 6.1, 6.1, 0.42, 26)
    scene.add(shade.finish(), this.wildlife.root)
    for (const block of anglingBlocks) this.collision.box(block, '钓具架')
    void import('../buildings/angling')
      .then(({ createAnglingSpots }) => {
        const huts = createAnglingSpots(low)
        this.anglingProps = huts
        this.scene.add(huts.root)
        this.mirror.include(huts.root)
      })
      .catch((error) => console.warn('岸边钓具未能载入。', error))
    this.wildlife.bind(this.flora, this.collision)
    this.resize()
  }
  private build(kind: BuildingKind, [x, z]: XZ, y = height(x, z), yaw = 0) {
    const b = createBuilding(kind)
    b.root.position.set(x, y, z)
    b.root.rotation.y = yaw
    this.built.set(kind, b)
    this.scene.add(b.root)
    this.mirror.include(b.root)
    this.collision.structure({ x, y, z, yaw }, b.blocks, kind)
    return b
  }
  sync(s: Save, onlyScenery = false) {
    this.cast.sync(s.run.stage, onlyScenery)
    this.hart.sync(s, onlyScenery)
    this.ferry.sync(s, onlyScenery)
    const { stage } = s.run
    this.player.swimArea =
      onlyScenery || stage === 'rush' || stage === 'hunted' || s.result
        ? undefined
        : (x, z) => coastDistance(x, z) > -11.53
    this.props.sync(s, !onlyScenery)
    this.built.get('lighthouse')!.root.userData.repaired = knows(s, 'lamp')
    this.built.get('stall')!.root.userData.berriesTaken = flag(s, 'metFisher')
    this.built.get('wreck')!.root.userData.boardTaken = has(s, 'boardWreck') || flag(s, 'usedWreck')
  }
  resize() {
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.dprMax, Math.sqrt(3276800 / (innerWidth * innerHeight)))
    )
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.rig.resize(innerWidth, innerHeight)
  }
  update(dt: number, snap = false) {
    const { rig, player, scene, camera, renderer } = this
    this.time += dt
    const time = this.time
    if (this.alternate?.(dt)) return
    const night = (this.night = smooth(0.49, 0.95, this.phase))
    this.directorPose = undefined
    rig.update(player, dt, time, snap)
    this.framing?.(dt)
    this.weather.update(time, dt, night, this.climate, camera, rig.stable, snap)
    this.sky.update(time, this.phase, camera, player.pos, this.weather.rain, this.weather.mist)
    this.birds.update(time, night)
    this.hart.frame(dt, time, night)
    this.cast.update(time, dt, night, player.pos)
    this.props.update(time, night, player.pos)
    this.anglingProps?.update(time, night)
    this.air.update(dt, time, night, this.phase, this.renderer.domElement.height)
    this.prints.update(time, night)
    this.trail.update(dt, time, player.pos, this.renderer.domElement.height)
    this.ring = Math.max(0, this.ring - dt * 0.72)
    this.flora.update(time, night, this.ring, player.pos, camera)
    this.wildlife.update(time, dt, night, player.pos, camera)
    this.shoal.update({ time, dt, night, swimming: player.swimming, at: player.pos })
    this.ferry.update(dt)
    this.eastPier.update?.(time, night)
    if (!this.millStopped) this.millTime += dt
    for (const [kind, b] of this.built) b.update?.(kind === 'windmill' ? this.millTime : time, night)
    const glow = 0.965 + 0.027 * Math.sin(time * 5) + 0.018 * Math.cos(time * 7.77)
    this.windowLight.intensity = (1.68 + night * 8.6) * glow
    this.lamp.intensity = (6.3 + night * 3.2) * glow
    this.poseHero(dt, glow)
    this.wake.update(dt)
    this.acting?.(dt)
    this.mirror.refresh(snap)
    renderer.render(scene, camera)
  }
  private poseHero(dt: number, glow: number) {
    const { hero, player, time, night, rig, directorPose: cue } = this
    const swims = player.swimming && !cue?.offGround
    const action = swims ? 'paddle' : cue?.action || this.action
    const p = swims ? this.swimAt.copy(player.pos) : cue?.at || player.pos
    if (swims) {
      const water = waterLevel(p.x, p.z)
      const wave = (waveAt(p.x, p.z, time) - 0.012) * (water > 0.5 ? 0.3 : 1)
      p.y = water - 1.038 + wave
    }
    this.lantern.position.set(p.x + 0.13, p.y + 1.56, p.z + 0.54)
    this.lantern.intensity = (night * 0.69 + (action === 'light' ? 1.26 : 0)) * glow
    this.lantern.color.set(action === 'light' ? '#ffab5e' : '#dadfff')
    if (this.hart.onStage && night > 0.08) {
      this.lantern.position.copy(this.hart.root.position)
      this.lantern.position.y += 1.36
      this.lantern.position.lerp(this.camera.position, 0.48)
      this.lantern.color.set('#ffdfaa')
      this.lantern.intensity = 2.56 * night * glow
    }
    hero.root.position.copy(p)
    hero.root.rotation.y = -(cue?.facing ?? player.facing)
    hero.root.visible = !rig.fadeBody
    hero.update({
      dt,
      time,
      speed: player.speed,
      airborne: !player.grounded,
      vy: player.velocity.y,
      turn: player.turn,
      night,
      action,
      ground: cue?.offGround || swims ? undefined : surface,
      blockers: this.trunks,
      ...cue,
      ...(swims
        ? {
            action: 'paddle',
            actionTime: player.swimTime,
            airborne: false,
            vy: 0,
            turn: player.turn,
            speed: player.speed,
          }
        : {}),
    })
    this.shadow.mesh.visible = !swims && !cue?.offGround && hero.root.visible
    if (this.shadow.mesh.visible) this.shadow.update(p)
    if (action === 'light') {
      hero.handR.getWorldPosition(this.lantern.position)
      this.lantern.position.y += 0.14
    }
  }
}
