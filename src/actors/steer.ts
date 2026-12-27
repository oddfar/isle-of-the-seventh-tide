import { Vector3 } from 'three'
import { clamp } from './shape'
import type { LegRig, Rig } from './motion'
import type { armSolver } from './arms'
import type { Performance } from './scenes'
import type { ActorPose } from './palette'

type Plant = (leg: LegRig, height: number, z: number, pitch: number, spread: number) => void

/** 舵柄转轴与寻灯号船模的艉舵一致。船体在世界里的起伏由航行系统统一控制。 */
export function steerCutter(rig: Rig, solver: ReturnType<typeof armSolver>, plant: Plant) {
  const { pelvis, torso, head, arms, legs } = rig
  const up = new Vector3(0, 1, 0)
  const pivot = new Vector3(-36, 55.2, 64)
  const target = new Vector3(),
    palm = new Vector3(),
    fingers = new Vector3()
  return (state: Performance, helm: ActorPose['helm']) => {
    const t = state.t
    const turn = clamp((helm?.turn ?? 0) / 1.35, -1, 1)
    const speed = clamp(Math.abs(helm?.speed ?? 0) / 11)
    const wake = Math.sin(t * 2.35) + 0.29 * Math.cos(t * 4.77)
    const surge = Math.sin(t * 1.82) + 0.23 * Math.cos(t * 3.14)
    const heel = Math.sin(t * 1.53)
    const cast = Math.sin(t * 0.918)
    pelvis.position.set(0.37 * heel - 0.28 * turn, 34.61 + 0.28 * wake, 0)
    pelvis.rotation.set(0, 0.01 * surge, -0.02 * heel)
    torso.rotation.set(
      -0.054 - 0.087 * speed + 0.019 * surge,
      -0.076 + 0.067 * cast + 0.04 * turn,
      0.072 + turn * 0.069 + heel * 0.037,
      'YXZ'
    )
    head.rotation.set(
      -0.039 + 0.059 * surge + 0.076 * speed,
      -0.42 * turn + 0.084 + 0.25 * cast,
      -0.062 - 0.098 * turn - 0.034 * heel,
      'YXZ'
    )
    for (const leg of legs) plant(leg, pelvis.position.y, leg.s < 0 ? -46.76 : -53.16, 0.037, 0.09)
    solver.prepare()
    const angle = 0.145 * turn
    // 把心在包布段中间。拇指朝向船头，掌根贴着绳圈上缘，四指向左舷合拢。
    palm.set(0, -1, 0.0643).normalize().applyAxisAngle(up, angle)
    fingers.set(-1, 0, 0.1071).normalize().applyAxisAngle(up, angle)
    target.set(-3.6, -17.8, -71.5).applyAxisAngle(up, angle).add(pivot).addScaledVector(palm, -1.24)
    solver.place(arms[0], target.toArray(), fingers.toArray(), palm.toArray(), [-1, -0.38, 0.69], 0.79)
    arms[0].close(0.79, 0.79, 'tiller')
    solver.place(
      arms[1],
      [12.31, 56.82, -27.14],
      [-0.64, -0.25, -0.69],
      [0.01, -0.92, 0.17],
      [0.96, -0.97, 0.45],
      0.17 + 0.24 * speed
    )
    state.seat = 0.74
    state.wind = 0.16 + 0.72 * speed + 0.068 * surge
    state.expression = 'calm'
  }
}
