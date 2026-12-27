import { Group, Vector3 } from 'three'
import { Sculpt, joint } from './shape'
import { sculptFace } from './face'
import { sculptHair } from './hair'
import { arm, leg } from './limbs'
import { blouse, leatherBag, travelCape, travelSkirt, neckHeight, waistHeight, pelvisHeight } from './outfit'
import { animateRig } from './motion'
import { createGhost } from './ghost'
import { createCitizen } from './citizens'
import { travelProps } from './props'
import { stageActions } from './scenes'
import { armSolver } from './arms'
import type { Kind, Actor } from './palette'
export type { Kind as ActorKind, Actor, ActorPose, Expression, RibbonBlocker } from './palette'

export function createActor(kind: Kind): Actor {
  if (kind === 'ghost') return createGhost()
  if (kind !== 'hero') return createCitizen(kind)
  const root = new Group()
  const puppet = joint(root, '角色')
  puppet.scale.setScalar(0.01)
  const pelvis = joint(puppet, '骨盆', 0, pelvisHeight, 0)
  const torso = joint(pelvis, '腰椎', 0, waistHeight - pelvisHeight, 0)
  const head = joint(torso, '头部', 0, neckHeight - waistHeight, -1)
  const b = new Sculpt()
  const face = sculptFace(head, b, kind)
  const hair = sculptHair(head, kind)
  b.finish(head, '面部')
  const body = new Sculpt()
  blouse(body, kind)
  body.finish(torso, '衬衣与腰带').position.y = -waistHeight
  const legs = [leg(pelvis, torso, kind, -1), leg(pelvis, torso, kind, 1)]
  const arms = [arm(torso, kind, -1), arm(torso, kind, 1)]
  const bag = leatherBag(pelvis)
  const cape = travelCape(torso, kind, bag.anchor)
  const skirt = travelSkirt(pelvis, torso, kind)
  const items = travelProps(root, arms[1].socket)
  const rig = { puppet, pelvis, torso, head, legs, arms }
  const move = animateRig(rig)
  const rodTip = joint(puppet, '竹竿尖')
  rodTip.visible = false
  const perform = stageActions(rig, rodTip)
  const linking = armSolver(rig)
  const upper = new Vector3()
  return {
    root,
    handR: arms[1].socket,
    handL: arms[0].socket,
    rodTip,
    update(p) {
      const pose = move(p)
      const scene = perform(p)
      if (p.lookYaw !== undefined) head.rotation.y += p.lookYaw
      if (p.homeCape !== undefined && p.handLink) {
        head.rotation.x -= 0.167 * (1 - p.homeCape)
        head.rotation.y -= 0.088 * (1 - p.homeCape)
      }
      if (p.parcel) {
        const { at, fingers, palm, bend, grip } = p.parcel
        puppet.worldToLocal(upper.set(at.x, at.y, at.z))
        linking.prepare()
        linking.place(arms[1], upper.toArray(), fingers, palm, bend, grip)
      } else if (p.handLink || p.homeCape !== undefined) linking.part(arms[1], puppet, p)
      for (const arm of arms) arm.bend(scene?.focus?.weight)
      for (const leg of legs) leg.bend(scene?.cushion)
      const run = scene?.wind ?? pose.moving * (0.55 + 0.45 * pose.fast)
      const gait = scene?.focus ? p.time * 1.87 : scene ? scene.t * 3.1 : pose.gait
      const air = scene ? 0 : pose.air
      const t = scene?.focus ? p.time : (scene?.t ?? p.time)
      const look = scene ? { ...p, expression: p.expression ?? scene.expression } : p
      face(look, pose.talk, scene?.shut ?? 0, scene?.jaw, scene?.focus)
      hair(p, run, air, gait, scene?.guide, scene ? 0 : pose.fish, scene ? 0 : pose.light + pose.bell)
      items(t, scene ? 0 : pose.light, scene ? 0 : pose.bell)
      const armR = arms[1].shoulder
      if (scene) upper.set(0, -1, 0).applyQuaternion(armR.quaternion)
      const reach = scene ? Math.atan2(-upper.z, Math.max(0.26, -upper.y)) : armR.rotation.x
      bag.update(t, run, gait, air, torso.rotation.x, reach, torso.rotation.z, scene)
      cape(t, run, air, gait, arms[0].shoulder, arms[1].shoulder, scene, p.homeCape)
      skirt(
        t,
        run,
        air,
        gait,
        legs[0].hip.rotation.x,
        legs[1].hip.rotation.x,
        scene?.seat ?? pose.seat,
        scene ? 0 : pose.heelL,
        scene ? 0 : pose.heelR,
        scene
      )
    },
  }
}
