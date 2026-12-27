import * as T from 'three'
import { createActor, type Actor, type ActorPose, type ActorKind } from '../actors'
import type { Collision } from '../engine/collision'
import { angle, clamp, damp } from '../engine/math'
import type { Stage } from '../story/model'
import type { Line, SceneID } from '../story/dialogue'
import { locations as L, type Site } from './atlas'
import { surface } from './terrain'
import { footShadow } from './occlusion'

type Kind = Exclude<ActorKind, 'hero' | 'ghost'>
export type Citizen = {
  who: Kind
  actor: Actor
  site: Site
  body: ReturnType<Collision['circle']>
  shadow: ReturnType<typeof footShadow>
}
export function resident(site: Site): Kind | undefined {
  switch (site) {
    case 'granny':
    case 'trust':
    case 'indoor':
      return 'granny'
    case 'woman':
      return 'woman'
    case 'girl':
      return 'girl'
    case 'fisher':
      return 'fisher'
  }
}
export class Cast {
  readonly root = new T.Group()
  people: Citizen[] = []
  private stage: Stage | undefined
  private paused = false
  emptyPlate = false
  suppress?: Kind
  girlCue?: {
    at: T.Vector3
    facing: number
    speed: number
    reaching: boolean
    smile: boolean
    cuddle?: ActorPose['cuddle']
  }
  private speaking?: Line
  private lastReveal = false
  constructor(private solids: Collision) {}
  private place(who: Kind, site: Site, heading = 0) {
    const actor = createActor(who),
      shadow = footShadow()
    const [x, z] = L[site],
      y = surface(x, z)
    actor.root.name = who === 'granny' ? '婆婆' : who === 'woman' ? '陌生女人' : who === 'girl' ? '小满' : '老周'
    actor.root.position.set(x, y, z)
    actor.root.rotation.y = -heading
    const radius = who === 'girl' ? 0.21 : 0.276
    const body = this.solids.circle({ x, z, radius, base: y, top: y + (who === 'girl' ? 1.23 : 1.55) }, '人物')
    const entry = { who, actor, site, shadow, body }
    shadow.update(actor.root.position)
    this.root.add(actor.root, shadow.mesh)
    this.people.push(entry)
    return entry
  }
  sync(stage: Stage, onlyScenery = false) {
    if (stage === this.stage && this.paused === onlyScenery) return
    this.stage = stage
    this.paused = onlyScenery
    for (const c of this.people) c.body.enabled = false
    if (onlyScenery) {
      this.root.visible = false
      return
    }
    this.root.visible = true
    const set = (who: Kind, site: Site, heading: number) => {
      let c = this.people.find((v) => v.who === who && v.site === site)
      if (!c) c = this.place(who, site, heading)
      c.actor.root.rotation.y = -heading
      c.body.enabled = true
    }
    set('fisher', 'fisher', 3.24)
    set('girl', 'girl', -1.07)
    if (stage === 'gift') set('granny', 'granny', 3.37)
    if (stage === 'trust') {
      set('granny', 'trust', 3.55)
      set('woman', 'woman', 2.52)
    }
    if (stage === 'roam') set('woman', 'woman', 2.52)
    if (stage === 'home' || stage === 'decide' || stage === 'roam') set('granny', 'indoor', Math.PI + 1.04)
  }
  actorAt(site: Site) {
    return this.people.find((c) => c.body.enabled && c.site === site)?.actor
  }
  talk(_id?: SceneID, line?: Line) {
    this.speaking = line
    if (line?.pose === 'reveal') this.lastReveal = true
    if (!line) this.lastReveal = false
  }
  update(time: number, dt: number, night: number, player: T.Vector3) {
    if (this.paused) return
    const l = this.speaking
    for (const c of this.people) {
      const { who, actor, site, shadow } = c
      const root = actor.root,
        p = root.position
      const cue = who === 'girl' ? this.girlCue : undefined
      if (who === 'girl') {
        const [x, z] = L.girl
        if (cue) {
          if (!p.equals(cue.at)) {
            p.copy(cue.at)
            shadow.update(p)
          }
          root.rotation.y = -cue.facing
        } else if (p.x !== x || p.z !== z) {
          p.set(x, surface(x, z), z)
          shadow.update(p)
          root.rotation.y = 1.07
        }
      }
      const d = player.distanceToSquared(p)
      root.visible = c.body.enabled && d < 53 ** 2 && this.suppress !== who
      shadow.mesh.visible = root.visible && d < 26 ** 2
      if (!root.visible) continue
      const direct = d < 8 ** 2
      const facing = Math.atan2(player.x - p.x, p.z - player.z)
      if (direct && !cue) root.rotation.y += angle(-facing - root.rotation.y) * (1 - Math.exp(-dt * 5.36))
      const speak =
        (who === 'granny' && l?.who === '婆婆') ||
        (who === 'woman' && l?.who === '女人') ||
        (who === 'girl' && l?.who === '小满') ||
        (who === 'fisher' && l?.who === '老周')
      const action = cue?.reaching
        ? 'reach'
        : site === 'granny'
          ? this.emptyPlate
            ? 'emptyPlate'
            : 'offer'
          : who === 'granny' && this.lastReveal
            ? 'reveal'
            : this.stage === 'trust' && (who === 'granny' || who === 'woman')
              ? 'reach'
              : speak
                ? 'talk'
                : undefined
      if (d < 20 ** 2 || Math.floor((time - dt) * 12) !== Math.floor(time * 12)) {
        actor.update({
          time,
          dt,
          speed: cue?.speed ?? 0,
          turn: 0,
          airborne: false,
          vy: 0,
          night,
          action,
          ground: surface,
          speaking: speak,
          cuddle: cue?.cuddle,
          expression: cue?.smile ? 'smile' : this.lastReveal ? 'sad' : undefined,
        })
      }
    }
  }
}

export type ThreatKind = 'rush' | 'hunted' | 'spectre'
export class Pursuit {
  readonly root = new T.Group()
  readonly spirits: Actor[] = []
  private current?: ThreatKind
  private frozen = 0
  private push = 0
  elapsed = 0
  nearest = 100
  distance = 0
  get active() {
    return this.current
  }
  constructor() {
    this.root.visible = false
  }
  private ensure() {
    if (!this.spirits.length) {
      for (let j = 0; j < 3; j++) {
        const ghost = createActor('ghost')
        ghost.root.scale.setScalar(j === 0 ? 1.09 : j === 1 ? 0.96 : 0.91)
        this.spirits.push(ghost)
        this.root.add(ghost.root)
      }
    }
  }
  start(kind: ThreatKind, player: T.Vector3, heading: number) {
    this.ensure()
    this.current = kind
    this.frozen = 0
    this.push = 0
    this.elapsed = 0
    this.nearest = 100
    this.root.visible = true
    for (let i = 0; i < 3; i++) {
      const actor = this.spirits[i]
      const a = heading + [0.04, -0.55, 0.62][i]
      const d = kind === 'rush' ? 7.6 + i * 1.41 : kind === 'hunted' ? 6.12 + i * 1.26 : 3.74
      const x = player.x - Math.sin(a) * d,
        z = player.z + Math.cos(a) * d
      actor.root.position.set(x, Math.max(0, surface(x, z)) + 0.06, z)
      actor.root.rotation.y = -a
      actor.root.visible = kind === 'rush' || i === 0
    }
  }
  repel() {
    this.frozen = 2.5
    this.push = 1
  }
  stop() {
    this.current = undefined
    this.root.visible = false
    this.nearest = 100
  }
  update(player: T.Vector3, dt: number, time: number, night: number, freeze = false) {
    if (!this.current) return
    if (!freeze) {
      this.elapsed += dt
      this.frozen = Math.max(0, this.frozen - dt)
      this.push = damp(this.push, 0, 3.8, dt)
    }
    this.nearest = 100
    for (let i = 0; i < 3; i++) {
      const actor = this.spirits[i],
        p = actor.root.position
      if (!actor.root.visible) continue
      const dx = player.x - p.x,
        dz = player.z - p.z,
        dist = Math.hypot(dx, dz) || 0.001
      const pace =
        this.current === 'rush'
          ? clamp(2.12 + this.elapsed * 0.24, 2.1, 5.75) - i * 0.27
          : this.current === 'spectre'
            ? 0.2
            : 1.28
      if (!freeze) {
        const move = this.frozen > 0 ? -this.push * 15 : pace
        const side = i === 0 ? 0.34 * Math.sin(this.elapsed * 2.7) : i === 1 ? 0.79 : -0.79
        const c = dt / dist
        p.x += (move * dx + side * dz) * c
        p.z += (move * dz - side * dx) * c
        p.y = damp(p.y, Math.max(0.06, surface(p.x, p.z)) + 0.22 * Math.sin(time * 2.63 + i) + 0.16, 7, dt)
        actor.root.rotation.y += angle(-Math.atan2(dx, -dz) - actor.root.rotation.y) * (1 - Math.exp(-dt * 9))
      }
      this.nearest = Math.min(dist, this.nearest)
      actor.update({
        time: time + i * 0.83,
        dt,
        speed: this.frozen > 0 ? 0 : pace,
        airborne: false,
        vy: 0,
        turn: 0,
        night,
        action: dist < 2 ? 'attack' : undefined,
      })
    }
  }
}
