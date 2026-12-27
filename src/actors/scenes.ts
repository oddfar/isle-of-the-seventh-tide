import { Group, Matrix4, Quaternion, Vector3 } from 'three'
import { createAngler } from './angling'
import { drinkCoconut } from './drink'
import { onBoard, windowSeat } from './railway/seat'
import { paddle } from './paddle'
import { photograph } from './camera'
import { readLetter } from './letter'
import { steerCutter } from './steer'
import { createGlider } from './kite/glide'
import { isPortrait, portraits, type FaceFocus } from './portrait'
import { droppedProp, groundDelta, standingFeet, shorePlane, wakeOnShore, collapse } from './shore'
import { armSolver } from './arms'
import { candle, carriedFish, driftwood } from './cinematicProps'
import { bell, knife } from './props'
import { thighLength, shinLength, upperLength } from './limbs'
import type { Rig, LegRig } from './motion'
import type { ActorPose, Expression } from './palette'
import type { StreamerGuide } from './streamers'
import { clamp, mix, smooth, type XYZ } from './shape'

const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const span = (t: number, a: number, b: number, c: number, d: number) => at(t, a, b) * (1 - at(t, c, d))
const take = [
  'bite',
  'poison',
  'drift',
  'swim',
  'paddle',
  'ride',
  'helm',
  'letter',
  'camera',
  'wave',
  'fear',
  'crouch',
  'pet',
  'knife',
  'candle',
  'sleep',
  'sit',
  'fall',
  'glide',
  'angling',
  'drink',
]

export interface Performance {
  t: number
  action: string
  shut: number
  jaw: number
  expression: Expression
  seat: number
  cushion?: number
  wind: number
  fold: number
  log?: Group
  knee?: Vector3
  pillow?: boolean
  pillowHeight?: number
  sand?: boolean
  flight?: number
  flightShin?: { base: Vector3; direction: Vector3 }
  guide?: StreamerGuide
  focus?: FaceFocus
}

function foot(leg: LegRig, a: number, b: number, pitch: number, spread = 0.036) {
  leg.hip.rotation.set(a, -leg.s * 0.08, leg.s * spread, 'YZX')
  leg.knee.rotation.x = b
  leg.ankle.rotation.set(pitch - a - b, -leg.s * 0.081, 0)
}

/** 以脚跟为支点放置双靴，坐姿和惊吓后退都不改变宿主的地面坐标。 */
function planted(leg: LegRig, height: number, z: number, pitch = 0, spread = 0.036) {
  const ankle = 7.43 * Math.cos(pitch) + Math.max(6.11 * Math.sin(pitch), -17.18 * Math.sin(pitch))
  const dy = height - ankle
  const d = clamp(Math.hypot(dy, z), 2, thighLength + shinLength - 0.02)
  const c = (thighLength ** 2 + d ** 2 - shinLength ** 2) / (2 * thighLength * d)
  const a = Math.atan2(-z, dy) + Math.acos(clamp(c, -1, 1))
  const b = -Math.acos(clamp((d * d - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength), -1, 1))
  foot(leg, a, b, pitch, spread)
}

export function stageActions(rig: Rig, rodTip: Group) {
  const { puppet, pelvis, torso, head, legs, arms } = rig
  const solver = armSolver(rig)
  const m = new Matrix4(),
    facePoint = new Vector3(),
    knee = new Vector3()
  const wake = wakeOnShore(rig, solver, planted)
  const fall = collapse(rig, solver, planted)
  const terrain = shorePlane(rig)
  const stand = standingFeet(rig, planted)
  const delta = groundDelta(puppet)
  const inverse = new Quaternion(),
    palmDir = new Vector3(),
    fingerDir = new Vector3()
  const drop = droppedProp(rig)
  const train = windowSeat(rig, solver, planted)
  const lagoon = paddle(rig, solver)
  const steer = steerCutter(rig, solver, planted)
  let previous = '',
    elapsed = 0,
    local = 0,
    waking = false
  let camera: ReturnType<typeof photograph> | undefined
  let portrait: ReturnType<typeof portraits> | undefined
  let rod: ReturnType<typeof createAngler> | undefined
  let coconut: ReturnType<typeof drinkCoconut> | undefined
  let kite: ReturnType<typeof createGlider> | undefined
  let note: ReturnType<typeof readLetter> | undefined
  let meal: ReturnType<typeof carriedFish> | undefined
  let log: Group | undefined, wick: Group | undefined, blade: Group | undefined, pillowBell: Group | undefined
  const shoulder = new Vector3(),
    upper = new Vector3(),
    elbow = new Vector3(),
    forearm = new Vector3()
  const logLocal = new Matrix4()
  const state: Performance = { t: 0, action: '', shut: 0, jaw: 0, expression: 'calm', seat: 0, wind: 0, fold: 0 }

  function chest(x: number, y: number, z: number): XYZ {
    pelvis.updateMatrix()
    torso.updateMatrix()
    m.multiplyMatrices(pelvis.matrix, torso.matrix)
    facePoint.set(x, y, z).applyMatrix4(m)
    return [facePoint.x, facePoint.y, facePoint.z]
  }

  function float(t: number) {
    log ??= driftwood(puppet)
    log.visible = true
    state.log = log
    const bob = Math.sin(t * 2.35) + 0.24 * Math.cos(t * 4.77)
    const roll = 0.032 * Math.sin(t * 1.75 + 0.16)
    const kick = Math.sin(t * 4.86 + 0.47),
      breath = Math.cos(t * 3.13)
    log.position.set(0.56 * Math.cos(t * 1.19), 105.46 + 1.54 * bob, -35.05 + 1.07 * Math.sin(t * 1.83))
    log.rotation.set(0.053 * Math.cos(t * 1.83), 0.016 * Math.sin(t * 2.21), roll)
    pelvis.position.set(1.17 * Math.sin(t * 1.92), 79.81 + 1.54 * bob, 0.94 * Math.sin(t * 1.83))
    pelvis.rotation.set(0, 0.019 * kick, roll * 0.88)
    torso.rotation.set(-0.334 + 0.022 * breath, -0.019 * kick, 0.012 * breath, 'YXZ')
    head.rotation.set(
      0.262 + 0.053 * breath - 0.14 * Math.sin(t * 1.54),
      0.37 * Math.sin(t * 1.16) + 0.14 * Math.sin(t * 2.9),
      -0.068 * Math.cos(t * 1.7),
      'YXZ'
    )
    for (const leg of legs) {
      const paddle = kick * leg.s
      foot(leg, -0.45 + 0.27 * paddle, -0.67 - 0.32 * paddle, -1.62 + 0.37 * paddle, 0.15 - 0.046 * paddle)
    }
    solver.prepare()
    // 转入浮木坐标按每一侧肩高计算前臂与浮木的切线，滚转时左右手不会离开木头。
    log.updateMatrix()
    logLocal.copy(log.matrix).invert().multiply(pelvis.matrix).multiply(torso.matrix)
    for (const arm of arms) {
      const s = arm.s
      shoulder.copy(arm.shoulder.position).applyMatrix4(logLocal)
      upper
        .set(s * (20.87 + 0.83 * breath), 22.59 + 0.24 * s * kick, -1.23)
        .sub(shoulder)
        .normalize()
      elbow.copy(shoulder).addScaledVector(upper, upperLength)
      const phi =
        Math.acos(clamp((17.39 - s * 0.51) / Math.hypot(elbow.y, elbow.z), -1, 1)) - Math.atan2(elbow.z, elbow.y)
      forearm.set(-s * 0.076, -Math.sin(phi), -Math.cos(phi)).normalize()
      upper.applyQuaternion(log.quaternion)
      forearm.applyQuaternion(log.quaternion)
      solver.direct(arm, upper.toArray(), forearm.toArray(), [-s * 0.12, -0.99, 0.031], [0, 0.034, 0.99], 0.47)
    }
    state.expression = 'fear'
    state.shut = 0.8 * Math.exp(-((Math.sin(t * 1.74 + 0.4) - 0.82) ** 2) * 72)
    state.jaw = 0.25 + 0.42 * (1 + Math.sin(t * 4.41)) * 0.5
    state.wind = 0.42 + 0.17 * bob
  }

  // 抓握松开后头部先沉入水面，随后用两只手交替向前够、向外推水。
  // 上一帧的躯干和臂部朝向保留到失手的一瞬，浮木交给场景独立移动。
  const releasePose = [
    pelvis,
    torso,
    head,
    ...arms.flatMap((arm) => [arm.shoulder, arm.elbow, arm.wrist]),
    ...legs.flatMap((leg) => [leg.hip, leg.knee, leg.ankle]),
  ].map((part) => ({
    part,
    q: part.quaternion.clone(),
    p: part.position.clone(),
  }))
  let released = false
  function saveFloat() {
    for (const { part, q, p } of releasePose) {
      q.copy(part.quaternion)
      p.copy(part.position)
    }
    released = true
  }
  function swim(t: number) {
    const panic = Math.sin(t * 7.14 + 0.24 * Math.cos(t * 3.93) - 0.82)
    const gasp = Math.sin(t * 3.74 + 0.28 * Math.sin(t * 2.15) - 2.87)
    const deep = ((1 - gasp) * 0.5) ** 2
    const sink = at(t, 0, 0.33)
    const search = at(t, 0.22, 0.79)
    const pitch = -0.39 - 0.35 * deep + 0.21 * panic
    const kick = Math.sin(t * 9.31 + 0.46 * Math.cos(t * 4.12))
    pelvis.position.set(1.81 * panic, 79.8 * (1 - sink) + sink * (66.24 - 13.08 * deep + 2.01 * panic), 4.21 * deep)
    pelvis.rotation.set(-0.03, 0.12 * panic, -0.079 * panic)
    torso.rotation.set(pitch, -0.38 * panic - 0.09 * gasp, 0.19 * panic, 'YXZ')
    head.rotation.set(
      0.61 - 0.094 * deep - 0.071 * panic,
      0.25 * panic + 0.39 * Math.sin(t * 2.17),
      -0.17 * panic,
      'YXZ'
    )
    // 每次抬头的幅度略有不同。最深时让嘴唇刚好没入水面，眼睛仍在浪头上方。
    head.updateMatrix()
    facePoint.set(0, 4.92, -9.94).applyMatrix4(head.matrix)
    const gap = 104.42 - chest(facePoint.x, facePoint.y, facePoint.z)[1]
    pelvis.position.y += 0.5 * (gap + Math.sqrt(gap * gap + 3.74))
    for (const leg of legs) {
      const paddle = leg.s * kick
      foot(leg, -0.54 + 0.47 * paddle, -0.67 - 0.41 * paddle, -1.69 + 0.41 * paddle, 0.164 + 0.047 * panic * leg.s)
    }
    solver.prepare()
    for (const arm of arms) {
      const s = arm.s
      const phase = t * 7.14 + 0.24 * Math.cos(t * 3.93) - 0.37 + (s < 0 ? Math.PI : 0)
      const reach = Math.sin(phase),
        rake = Math.cos(phase)
      const stretch = search * (0.5 + 0.5 * reach)
      const y = 102.21 + 17.51 * reach + 6.42 * rake + 3.89 * gasp
      solver.place(
        arm,
        [
          s * (36.31 - 8.12 * reach - 17.41 * rake),
          mix(100.82, y, sink),
          -37.44 - 17.51 * reach - 9.26 * rake - 7.31 * stretch,
        ],
        [s * (-0.17 - 0.5 * rake), 0.18 * reach + 0.36 * rake - 0.07, -0.92],
        [-s * 0.16, -0.95, 0.16 * reach],
        [s, 0.74 - 0.19 * rake, 1],
        0.11 + 0.18 * (1 - stretch),
        1,
        4.1
      )
    }
    if (released && t < 0.284) {
      const a = 1 - at(t, 0, 0.284)
      for (const { part, q, p } of releasePose) {
        part.quaternion.slerp(q, a)
        part.position.lerp(p, a)
      }
    }
    state.expression = 'fear'
    state.shut = 0.96 * smooth((deep - 0.47) / 0.41)
    state.jaw = 0.32 + 1.23 * (1 - deep) + 0.13 * panic
    state.wind = 0.66 + 0.16 * panic
  }

  function eat(t: number) {
    meal ??= carriedFish(puppet)
    const { prop, bite } = meal
    prop.visible = true
    const lifting = span(t, 0.13, 0.94, 1.08, 1.69)
    const lean = span(t, 0.36, 0.91, 1.13, 1.6)
    const swallow = span(t, 1.32, 1.56, 1.64, 1.94)
    const chew = span(t, 1.08, 1.24, 1.45, 1.72)
    const startle = at(t, 1.66, 1.98)
    // 保留双靴采样得到的坡面支撑点，只有上身向鱼靠近。
    pelvis.position.x *= 0.46
    torso.rotation.set(-0.066 - 0.103 * lean + 0.086 * swallow, 0.024, -0.028 * lean)
    head.rotation.set(
      -0.23 + 0.082 * lifting + 0.31 * swallow + 0.18 * startle + 0.027 * Math.sin(t * 19) * chew,
      0.028 * Math.sin(t * 3.9) - 0.11 * startle,
      0.109 * lean + 0.024 * Math.sin(t * 4.73),
      'YXZ'
    )
    solver.prepare()
    head.updateMatrix()
    facePoint.set(0, 4.81, -9.94).applyMatrix4(head.matrix)
    const mouth = chest(facePoint.x, facePoint.y, facePoint.z)
    const y = mix(108.4 + 3.1 * at(t, 0, 0.24), mouth[1] - 0.52, lifting)
    const z = mix(-33.81, mouth[2] - 3.2, lifting) - 4.21 * Math.sin(lifting * Math.PI)
    prop.position.set(mix(-0.43, mouth[0], lifting), y, z)
    prop.rotation.set(-0.21 + 0.42 * lifting, 0.036 * Math.sin(t * 2.93), 0.037 + 0.083 * lean)
    bite(t > 1.06)
    for (const arm of arms) {
      const s = arm.s
      const x = s * 8.01
      facePoint.set(x, -2.16, -0.01).applyQuaternion(prop.quaternion).add(prop.position)
      solver.place(
        arm,
        [facePoint.x, facePoint.y, facePoint.z],
        [-s * (0.23 + 0.51 * lifting), 0.24 + 0.19 * lifting, -0.89 + 0.39 * lifting],
        [-s * 0.12, 0.97 - 0.31 * lifting, 0.21 + 0.52 * lifting],
        [s * 0.68, -1, 0.19],
        0.42 + 0.21 * lifting
      )
    }
    state.expression = startle > 0.38 ? 'surprise' : 'smile'
    state.shut = 0.98 * span(t, 0.72, 0.92, 1.15, 1.36) + 0.81 * swallow
    state.jaw =
      0.13 + 1.41 * span(t, 0.53, 0.86, 0.96, 1.105) + chew * (0.18 + 0.16 * Math.sin(29 * t)) + 0.24 * startle
  }

  function poison(t: number, pose: ActorPose) {
    const gasp = span(t, 0, 0.27, 0.39, 0.73)
    const release = at(t, 0.16, 0.47)
    const down = at(t, 0.51, 1.46)
    const shock = span(t, 1.36, 1.47, 1.51, 1.71)
    const slump = at(t, 1.18, 1.93)
    const tremble = Math.sin(t * 38) * span(t, 0.06, 0.24, 0.89, 1.72)
    const fold = span(t, 0.42, 0.89, 1.04, 1.56)
    const buckle = at(t, 0.13, 0.55)
    terrain(pose, buckle)
    const height = mix(pelvis.position.y, 83.09, buckle)
    pelvis.position.set(-2.01 * down + 0.5 * tremble, height - 48.91 * down - 0.45 * shock - 1.6 * fold, 10.41 * down)
    pelvis.rotation.set(0, -0.076 * down, 0.021 * Math.sin(t * 3.82))
    torso.rotation.set(
      -0.06 + 0.21 * gasp - 0.39 * down - 0.84 * slump - 0.062 * shock + 0.019 * tremble,
      -0.09 * down,
      0.13 * down + 0.021 * tremble,
      'YXZ'
    )
    head.rotation.set(
      -0.05 + 0.19 * gasp - 0.39 * down - 0.17 * slump + 0.03 * tremble,
      -0.13 - 0.1 * down,
      0.06 + 0.21 * down,
      'YXZ'
    )
    for (const leg of legs) {
      const s = leg.s
      const g = at(t, 0.48 + s * 0.048, 1.44 + s * 0.021)
      const a = mix(0.14 + s * 0.07, 0.681 + s * 0.005, g) + 0.464 * Math.sin(Math.PI * g)
      const pitch = -2.59 * at(t, 0.66 + s * 0.047, 1.48)
      const lower = Math.max(0, -Math.sin(pitch))
      const level = 7.43 * Math.cos(pitch) + 17.5 * lower + smooth((-pitch - 1.09) / 1.62) * 4.41
      const knee = pelvis.position.y - thighLength * Math.cos(a)
      const shin = -Math.acos(clamp((knee - Math.max(7.72, level)) / shinLength, -1, 1))
      const hip = mix(leg.hip.rotation.x, a, buckle)
      const lowerLeg = mix(leg.knee.rotation.x, shin - a, buckle)
      const toes = mix(leg.hip.rotation.x + leg.knee.rotation.x + leg.ankle.rotation.x, pitch, buckle)
      foot(leg, hip, lowerLeg, toes, 0.052 + 0.041 * down)
    }
    meal ??= carriedFish(puppet)
    const falling = clamp(t - 0.2, 0, 0.47)
    const impact = clamp(t - 0.67, 0, 0.29)
    const bounce = Math.sin((impact / 0.29) * Math.PI) * (1 - impact / 0.29)
    const arc = Math.sin((falling / 0.47) * Math.PI)
    meal.prop.visible = true
    meal.bite(true)
    meal.prop.position.set(
      -0.43 + 51.19 * falling + 11.22 * impact,
      Math.max(3.77, 111.42 - 490 * falling * falling) + 8.61 * bounce,
      -33.81 - 56 * falling - 14 * impact
    )
    meal.prop.rotation.set(
      -0.21 - 1.31 * arc + 0.19 * bounce,
      0.02 + 2.6 * falling + 0.21 * bounce,
      0.04 - 1.17 * arc + 0.17 * bounce
    )
    drop(meal.prop, pose, falling / 0.47)
    solver.prepare()
    const chestPoint = chest(-0.68, 22.26, -15.71)
    const carry = (s: number): XYZ => [-s * 0.23, 0.24, -0.89]
    const hold = (s: number): XYZ => [-s * 0.12, 0.97, 0.21]
    function blend(a: XYZ, b: XYZ): XYZ {
      return [mix(a[0], b[0], release), mix(a[1], b[1], release), mix(a[2], b[2], release)]
    }
    const palm = new Vector3(0, 0, 1).applyQuaternion(torso.quaternion)
    const tips = new Vector3(-0.84, 0.39, -0.038).applyQuaternion(torso.quaternion)
    solver.place(
      arms[1],
      blend([7.6, 109.61, -33.91], chestPoint),
      blend(carry(1), tips.toArray()),
      blend(hold(1), palm.toArray()),
      blend([0.68, -1, 0.19], [0.82, -0.93, -0.33]),
      0.42 - 0.14 * release + 0.21 * slump
    )
    solver.place(
      arms[0],
      [
        mix(-8.44, -24.12, release),
        mix(109.26, 74.18, release) - down * 55.61 - slump * 11.41,
        mix(-33.81, -12.1, release) - down * 32.81 - slump * 4.74,
      ],
      blend(carry(-1), [-0.07, -0.98, -0.19]),
      blend(hold(-1), [0.94, 0.09, -0.26]),
      blend([-0.68, -1, 0.19], [-1, -0.38, 0.84]),
      0.42 - 0.15 * release - 0.18 * slump
    )
    state.shut = clamp(0.65 * fold + 0.96 * slump)
    state.expression = t < 0.53 ? 'surprise' : 'fear'
    state.jaw = 0.28 + 1.19 * gasp + 0.7 * down - 0.86 * slump
    state.fold = down
  }

  function ride(t: number) {
    const sway = Math.sin(t * 1.69),
      tide = Math.cos(t * 2.51)
    pelvis.position.set(0.42 * sway, 34.61 + 0.28 * tide, 0)
    pelvis.rotation.set(0, 0.012 * sway, -0.028 * sway)
    torso.rotation.set(-0.036 + 0.027 * tide, -0.09 + 0.1 * Math.sin(t * 0.89), 0.041 * sway, 'YXZ')
    head.rotation.set(-0.12 + 0.05 * tide, 0.17 + 0.39 * Math.sin(t * 0.93), 0.054 * sway, 'YXZ')
    for (const leg of legs) planted(leg, pelvis.position.y, leg.s < 0 ? -46.76 : -53.16, 0.037, 0.09)
    solver.prepare()
    // 左手搭在船桨的包布段，右手搁在膝上。
    solver.place(arms[0], [-37.52, 40.31, -5.61], [-0.93, -0.32, 0.19], [0.21, -0.91, -0.14], [-1, -0.46, 0.41], 0.57)
    solver.place(
      arms[1],
      [12.21, 56.86, -26.91],
      [-0.64, -0.25, -0.69],
      [0.01, -0.92, 0.17],
      [0.96, -0.97, 0.45],
      0.19
    )
    state.expression = 'calm'
    state.seat = 0.74
    state.wind = 0.13 + 0.072 * tide
  }

  function wave(t: number) {
    const raise = at(t, 0.015, 0.436)
    const motion = Math.sin((t - 0.31) * 7.91) * raise
    torso.rotation.x = 0.026 * raise * Math.cos(t * 3.61)
    torso.rotation.y = 0.076 * raise
    head.rotation.x = -0.044 + 0.061 * Math.cos(t * 4.1)
    head.rotation.z = -0.106 * raise + 0.042 * motion
    solver.prepare()
    solver.direct(
      arms[1],
      [0.87, -0.13 + 0.16 * raise, -0.47],
      [0.33 * motion, 0.97, -0.12],
      [0.56 * motion, 0.91, 0.023],
      [0, -0.01, -1],
      0.015,
      raise
    )
    state.expression = 'smile'
    state.jaw = 0.14 + 0.25 * raise * (0.56 + 0.44 * Math.sin(t * 5.97))
  }

  function fear(t: number, pose: ActorPose) {
    const flinch = at(t, 0, 0.19)
    const release = at(t, 0.69, 1.43)
    const guard = flinch * (1 - 0.38 * release)
    const shake = Math.sin(t * 31) * guard
    const recoil = span(t, 0, 0.2, 0.24, 0.78)
    const slack = guard * 0.82 + recoil * 0.18
    pelvis.position.set(-1.74 * guard, 83.11 - 8.67 * slack, 7.36 * guard)
    pelvis.rotation.set(0, -0.11 * guard, 0.064 * guard)
    stand(pose, 5.13 + guard * 14.64, -7.36 * guard, 0.047 + guard * 0.056, 0.054 + 0.08 * slack)
    torso.rotation.set(-0.03 + recoil * 0.24 - guard * 0.17, -0.12 * guard, 0.13 * guard + 0.019 * shake)
    head.rotation.set(-0.09 + 0.13 * flinch - 0.24 * guard, 0.25 * guard, 0.13 * guard + 0.031 * shake, 'YXZ')
    solver.prepare()
    const high = chest(-5.71 + 0.61 * shake, 51.61 - 12 * release, -23.61)
    const low = chest(7.14, 40.31 - 10.63 * release, -30.33)
    solver.place(arms[1], high, [-0.93, 0.36, 0.02], [0, 0, -1], [1, -0.71, -0.86], 0.11, flinch)
    solver.place(arms[0], low, [0.87, 0.45, 0.02], [0, 0.06, -1], [-1, -0.77, -0.61], 0.07, flinch)
    state.expression = 'fear'
    state.shut = 0.91 * span(t, 0.07, 0.155, 0.237, 0.448)
    state.jaw = 0.42 + 1.26 * recoil + 0.21 * guard
  }

  function crouch(t: number, pose: ActorPose) {
    const dip = span(t, 0, 0.61, 0.86, 1.56)
    const reach = span(t, 0.16, 0.7, 0.87, 1.54)
    const rise = at(t, 0.75, 1.38)
    const height = 83.11 - 47.86 * dip
    pelvis.position.set(1.56 * dip, height, 3.98 * dip)
    pelvis.rotation.set(0, 0.059 * dip, 0)
    torso.rotation.set(-0.052 - 1.21 * dip, 0.176 * dip, -0.169 * dip, 'YXZ')
    head.rotation.set(-0.09 + 0.348 * dip, -0.16 * dip, 0.074 * dip, 'YXZ')
    planted(legs[0], height, 5.13 - 25.14 * dip, 0.11 * dip, 0.031 + 0.083 * dip)
    const a = mix(0.211, 0.636, dip) + 0.38 * Math.sin(Math.PI * dip)
    const pitch = -2.57 * dip
    const ankleHeight = Math.max(
      7.83,
      7.43 * Math.cos(pitch) - 17.31 * Math.sin(pitch) + 4.38 * smooth((-pitch - 1.09) / 1.61)
    )
    const knee = height - thighLength * Math.cos(a)
    const shin = -Math.acos(clamp((knee - ankleHeight) / shinLength, -1, 1))
    foot(legs[1], a, shin - a, pitch, 0.093)
    solver.prepare()
    solver.place(
      arms[1],
      [20.71, mix(74.91, 6.42 + 14.76 * rise + delta(pose, 19, -45), reach), mix(-7.73, -43.61, reach)],
      [-0.23, -0.93, -0.26],
      [-0.73, -0.22, 0.64],
      [1, -0.44, -0.15],
      0.16 + 0.63 * rise,
      reach
    )
    solver.direct(
      arms[0],
      [-0.64, -0.31, 0.688],
      [-0.29, -0.92, 0.17],
      [-0.26, -0.97, -0.07],
      [0.88, -0.11, -0.26],
      0.15,
      dip
    )
    state.expression = 'calm'
    state.fold = dip
  }

  /** 猫在脚尖前方 63.7 厘米处仰起下巴。指尖从额心掠过两耳之间再收回。 */
  function pet(t: number, pose: ActorPose) {
    const dip = span(t, 0, 0.62, 1.81, 2.38)
    terrain(pose, dip)
    const touch = span(t, 0.082, 0.64, 1.77, 2.26)
    const phase = clamp((t - 0.64) / 1.13) * 4 * Math.PI
    const stroke = Math.cos(phase)
    const strokeTilt = Math.sin(phase)
    const rise = at(t, 1.77, 2.32)
    const height = 83.11 - 47.86 * dip
    pelvis.position.set(1.81 * dip, height, 3.98 * dip)
    pelvis.rotation.set(0, 0.063 * dip, 0)
    torso.rotation.set(-0.052 - 0.526 * dip + 0.028 * strokeTilt, 0.142 * dip, 0.11 * dip, 'YXZ')
    head.rotation.set(
      -0.098 - 0.306 * dip + 0.037 * strokeTilt,
      -0.066 * dip,
      -0.128 * dip + 0.034 * strokeTilt,
      'YXZ'
    )
    planted(legs[0], height, 5.13 - 24.93 * dip, 0.079 * dip, 0.061 + 0.17 * dip)
    legs[0].hip.rotation.y += 0.215 * dip
    const a = mix(0.211, 0.636, dip) + 0.38 * Math.sin(Math.PI * dip)
    const pitch = -2.57 * dip
    const ankleHeight = Math.max(
      7.83,
      7.43 * Math.cos(pitch) - 17.31 * Math.sin(pitch) + 4.38 * smooth((-pitch - 1.09) / 1.61)
    )
    const knee = height - thighLength * Math.cos(a)
    const shin = -Math.acos(clamp((knee - ankleHeight) / shinLength, -1, 1))
    foot(legs[1], a, shin - a, pitch, 0.095)
    solver.prepare()
    const handZ = -43 + 3 * stroke
    // 脚跟贴合坡面，猫的额心仍与主角脚下的高度同步。
    inverse.copy(puppet.quaternion).invert()
    facePoint
      .set(
        21.63 * (1 - touch),
        mix(74.91, 39.14 + 0.27 * stroke, touch) + 5.11 * Math.sin(touch * Math.PI),
        mix(-7.73, handZ, touch) - 3.36 * Math.sin(touch * Math.PI)
      )
      .applyQuaternion(inverse)
    palmDir.set(0.07, -0.99, 0.04).applyQuaternion(inverse)
    fingerDir.set(-0.31, -0.114 + 0.16 * stroke, -0.96).applyQuaternion(inverse)
    solver.place(
      arms[1],
      facePoint.toArray(),
      fingerDir.toArray(),
      palmDir.toArray(),
      [1, -0.13, 0.37],
      0.084 + 0.047 * stroke,
      touch
    )
    solver.place(
      arms[0],
      [-15.17, 54.77 + 2.01 * rise, -33.16],
      [0.29, -0.47, -0.83],
      [0.07, -0.92, 0.35],
      [-0.86, -0.14, 0.42],
      0.24,
      dip
    )
    state.expression = 'smile'
    state.fold = dip
    state.shut = 0.83 * span(t, 0.92, 1.15, 1.31, 1.54)
    state.jaw = 0.11 + 0.21 * at(t, 0.46, 0.74) * (1 - rise)
  }

  function defend(t: number, cut: boolean, pose: ActorPose) {
    const draw = at(t, 0, 0.34)
    const ready = at(t, 0.23, 0.69)
    const attack = at(t, 0.69, 1.08)
    const strike = Math.sin(attack * Math.PI)
    const recover = at(t, 1.08, 1.68)
    const raised = at(t, 0.031, 0.54)
    const shake = Math.sin(t * 21) * 0.48
    const lunge = cut ? strike : 0
    const height = 83.11 - (cut ? 2 * ready + 7.13 * strike : 1.26 * raised)
    pelvis.position.set(-1.6 * lunge, height, -7.11 * lunge)
    pelvis.rotation.set(0, cut ? -0.08 * ready + 0.35 * attack : 0, 0.03 * raised)
    stand(pose, 5.13 + 10.71 * lunge, 7.11 * lunge, 0.02, 0.049)
    if (cut) {
      blade ??= knife(arms[1].socket)
      blade.rotation.x = -Math.PI * 0.5
      blade.visible = true
      torso.rotation.set(
        -0.054 - 0.26 * strike,
        -0.44 * ready + 1.1 * attack - 0.59 * recover,
        -0.076 * strike,
        'YXZ'
      )
      head.rotation.set(-0.071 + 0.12 * strike, 0.37 * ready - 0.93 * attack + 0.49 * recover, 0.09 * strike, 'YXZ')
    } else {
      wick ??= candle(arms[1].socket)
      wick.visible = true
      torso.rotation.set(0.061 * raised, -0.11 * raised, 0.053 * raised, 'YXZ')
      head.rotation.set(-0.08 + 0.39 * raised + 0.022 * shake, -0.23 * raised, 0.12 * raised, 'YXZ')
    }
    solver.prepare()
    if (cut) {
      const target: XYZ = [
        18.33 + 20.41 * draw + 5.33 * ready - 56.33 * attack + 31.14 * recover,
        92.5 + 25.8 * draw + 20.11 * ready + 10.14 * strike - 17.24 * attack - 7.03 * recover,
        -13.1 - 9.83 * draw + 7.98 * ready - 39.47 * strike - 16.11 * attack + 7.62 * recover,
      ]
      const axis = facePoint
        .set(
          0.31 * ready - 0.71 * attack + 0.49 * recover,
          0.97 - 0.48 * strike,
          -0.14 - 0.76 * strike - 0.24 * attack
        )
        .normalize()
      const palm: XYZ = [-1, 0.04, 0.16]
      const fingers = new Vector3(...palm).cross(axis).normalize().toArray()
      solver.place(arms[1], target, fingers, palm, [0.98, -0.49, 0.14], 1)
      solver.direct(
        arms[0],
        [-0.68, -0.63, 0.32],
        [-0.56, -0.52, -0.65],
        [-0.26, -0.46, -0.83],
        [1, -0.2, 0.096],
        0.36,
        draw
      )
      state.expression = 'angry'
      state.jaw = 0.27 + 0.81 * strike
    } else {
      solver.place(
        arms[1],
        [20.7 + 5.8 * raised + shake, 107.21 + 57.71 * raised, -28.11 + 8.64 * raised],
        [-0.09, 0.12, -0.98],
        [-0.99, 0.06, 0.24],
        [1, -0.26, 0.1],
        0.97
      )
      solver.place(
        arms[0],
        [-8.26, 119.4, -20.71],
        [0.68, 0.74, -0.1],
        [0.21, 0.07, 0.87],
        [-1, -1, 0.19],
        0.24,
        raised
      )
      state.expression = 'fear'
      state.jaw = 0.47 + 0.08 * shake
    }
  }

  return (pose: ActorPose): Performance | undefined => {
    const action = pose.action ?? ''
    const last = previous
    if (action !== previous) {
      waking = previous === 'sleep' && action === 'fear'
      previous = action
      elapsed = local = 0
    }
    local += clamp(pose.dt, 0, 0.1)
    elapsed = pose.actionTime ?? local
    if (camera) camera.root.visible = camera.stash.visible = false
    if (kite) kite.root.visible = false
    if (rod) rod.close()
    if (coconut) coconut.shell.visible = false
    if (note) note.root.visible = false
    if (pillowBell) pillowBell.visible = false
    if (wick) wick.visible = false
    if (blade) blade.visible = false
    if (log) log.visible = false
    state.log = undefined
    state.cushion = undefined
    state.knee = undefined
    state.flight = undefined
    state.flightShin = undefined
    state.guide = undefined
    state.focus = undefined
    if (meal) meal.prop.visible = false
    if (action !== 'drift' && action !== 'swim') released = false
    const posing = isPortrait(action) || (action === 'idle' && pose.actionTime !== undefined)
    if (
      (!take.includes(action) && !posing && !onBoard(action)) ||
      (action === 'sit' && pose.actionTime === undefined)
    )
      return
    const t = (state.t = Math.max(0, elapsed))
    state.action = action
    state.pillow = state.sand = false
    state.shut = state.jaw = state.seat = state.wind = state.fold = 0
    state.expression = 'calm'
    if (posing) {
      portrait ??= portraits(rig, solver)
      portrait(state, pose, last)
    } else if (action === 'sleep' || action === 'sit' || waking) {
      terrain(pose)
      state.pillowHeight = delta(pose, -0.86, 67.1)
      wake(state, waking ? local : t, action !== 'sleep', waking, pose)
      if (action === 'sit' && t > 0.176) {
        // 肩膀离开背包时，枕边露出一枚小铜铃。树丛遇袭的结局没有这件物品。
        pillowBell ??= bell(puppet)
        const show = at(t, 0.176, 0.573)
        const shake = Math.sin(9 * show) * (1 - show)
        pillowBell.name = '从枕边滚出的铜铃'
        pillowBell.visible = true
        pillowBell.scale.setScalar(0.91 * show)
        pillowBell.position.set(1.11 + 5.86 * show, 4.41 * show + delta(pose, 14.4, 67.1), 67.1)
        pillowBell.rotation.set(0.04, -0.29 + 0.21 * shake, Math.PI * 0.5 + 0.15 * shake, 'YXZ')
      }
    } else if (action === 'fall') {
      terrain(pose, at(t, 0, 0.48))
      fall(state, t)
    } else if (action === 'drift') {
      float(t)
      saveFloat()
    } else if (action === 'swim') swim(t)
    else if (onBoard(action)) train(state, pose)
    else if (action === 'paddle') lagoon(state, pose, last !== action)
    else if (action === 'drink') {
      coconut ??= drinkCoconut(rig, solver)
      coconut.update(state, pose.time)
    } else if (action === 'bite') eat(t)
    else if (action === 'poison') poison(t, pose)
    else if (action === 'ride') ride(t)
    else if (action === 'helm') steer(state, pose.helm)
    else if (action === 'angling') {
      rod ??= createAngler(rig, solver, rodTip)
      rod.update(state, pose, last === action)
    } else if (action === 'glide') {
      kite ??= createGlider(rig, solver)
      kite.update(state, pose)
    } else if (action === 'camera') {
      camera ??= photograph(rig, solver)
      camera.update(state, pose.time)
    } else if (action === 'letter') {
      note ??= readLetter(rig, solver)
      note.update(state)
    } else if (action === 'wave') wave(t)
    else if (action === 'pet') pet(t, pose)
    else if (action === 'fear') fear(t, pose)
    else if (action === 'knife' || action === 'candle') defend(t, action === 'knife', pose)
    else {
      terrain(pose, span(t, 0.079, 0.54, 0.91, 1.52))
      crouch(t, pose)
    }
    if ((action === 'crouch' || action === 'pet') && state.fold > 0.08) {
      // 下蹲时左膝将裙子托起，计算膝盖在裙面局部空间的实际位置。
      const { hip } = legs[0]
      state.knee = knee.set(0, -thighLength, 0).applyQuaternion(hip.quaternion).add(hip.position)
    }
    return state
  }
}
