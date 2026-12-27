import type { armSolver } from '../arms'
import { clamp, mix, smooth, type XYZ } from '../shape'
import type { LegRig, Rig } from '../motion'
import type { Performance } from '../scenes'
import type { ActorPose } from '../palette'

type Plant = (leg: LegRig, height: number, z: number, pitch: number, spread: number) => void
const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
export const onBoard = (s?: string) => s === 'trainSeat' || s === 'openWindow' || s === 'farewell'
export const pane = (t: number) => at(t, 0.56, 1.69)

/**
 * 人物根在客车地板，右侧为站台。扶手窗栓在本地 (35,106.7,-25.9) 厘米，
 * 长 29.6 厘米，沿竖直方向移动 45.7 厘米。许汐握在靠坐垫的一端。
 */
export function windowSeat(rig: Rig, solver: ReturnType<typeof armSolver>, plant: Plant) {
  const { pelvis, torso, head, arms, legs } = rig
  const guide = { space: rig.puppet, rods: [], window: 0, reach: 0 }
  const eye = { x: 0, y: 0, wink: 0, smile: 0, photo: false, weight: 0 }
  const rest: XYZ = [10.74, 71.119, -30.31]
  const fingers: XYZ = [-0.43, -0.243, -0.87],
    normal: XYZ = [0.011, -0.96, 0.147]
  function blend(a: XYZ, b: XYZ, f: number): XYZ {
    return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]
  }
  return (state: Performance, pose: ActorPose) => {
    const t = state.t,
      clock = pose.time
    const breathing = Math.sin(clock * 2.15),
      sway = Math.sin(clock * 1.173)
    const carriage = 0.32 * Math.sin(clock * 2.84) + 0.114 * Math.sin(clock * 5.31)
    const opening = state.action === 'openWindow'
    const bye = state.action === 'farewell'
    const slide = opening ? pane(t) : clamp(pose.windowOpen ?? (bye ? 1 : 0))
    const take = opening ? at(t, 0.034, 0.541) * (1 - at(t, 1.734, 2.411)) : 0
    const effort = take * slide
    const press = take * Math.sin(slide * Math.PI)
    const wave = bye ? at(t, 0.031, 0.61) * (1 - at(t, 2.11, 2.763)) : 0
    const flutter = wave * Math.sin((t - 0.53) * 8.71)
    const watch = 1 - smooth((Math.sin(clock * 0.38 + 0.7) - 0.56) / 0.42)
    const air = slide * (0.67 + 0.26 * Math.cos(clock * 3.13))
    const lean = take + wave
    // 窗外的景物先吸引眼睛，头部稍后跟上。穿堂风经过时短暂闭眼，扶窗和挥手优先。
    const tick = (clock + 0.83) % 13.71
    const gaze = (a: number, b: number) => at(tick, a, a + 0.26) * (1 - at(tick, b, b + 0.34))
    const scan = gaze(1.09, 2.77) - gaze(4.09, 5.46) + 0.68 * gaze(7.23, 7.99)
    const listen = slide * (1 - lean) * at(tick, 9.17, 9.86) * (1 - at(tick, 11.31, 12.12))
    const close = slide * (1 - lean) * at(tick, 9.59, 9.94) * (1 - at(tick, 10.96, 11.49))
    eye.x = (0.21 * scan + 0.04 * sway) * (1 - lean) + 0.13 * take + 0.086 * wave
    eye.y = (0.107 * scan + 0.052 * breathing) * (1 - lean) + take * (-0.413 + 0.72 * slide) + 0.076 * wave
    eye.smile = mix(0.206 + 0.516 * slide + 0.168 * listen, 0.18 + 0.816 * wave, lean)
    eye.weight = 0.811 * lean
    state.focus = eye
    pelvis.position.set(1.71 * lean, 55.76 + 0.06 * carriage + 2.67 * effort, -2.61 - 4.91 * effort)
    pelvis.rotation.set(0, -0.013 * sway, -0.014 * lean)
    torso.rotation.set(
      -0.017 + 0.013 * breathing - 0.172 * take - 0.084 * wave,
      -0.274 - 0.139 * watch + 0.037 * sway + 0.198 * take - 0.174 * wave,
      -0.029 - 0.073 * take - 0.082 * wave + 0.017 * carriage,
      'YXZ'
    )
    torso.position.y += 0.931 * effort
    head.rotation.set(
      -0.076 +
        0.037 * breathing -
        0.201 * (1 - watch) +
        take * (-0.19 + 0.761 * slide) +
        wave * (0.179 + 0.161 * (1 - watch) + 0.023 * flutter) +
        0.148 * listen,
      -0.746 -
        0.267 * watch -
        0.127 * sway +
        0.164 * take +
        (0.171 + 0.073 * sway) * wave -
        0.062 * scan * (1 - lean) +
        0.151 * listen,
      -0.048 + 0.039 * sway + 0.084 * lean + 0.079 * flutter + 0.064 * listen,
      'YXZ'
    )
    // 左靴跟稍微向后，右脚在车窗打开前稳稳抵住地板。
    for (const leg of legs) {
      const heel = leg.s < 0 ? -0.433 + 0.054 * Math.cos(clock * 2.17) : -0.421 + 0.019 * carriage
      plant(leg, pelvis.position.y, leg.s < 0 ? -41.63 : -44.53, heel, 0.047)
    }
    solver.prepare()
    solver.place(
      arms[0],
      [
        -10.76 + 1.19 * lean,
        71.052 + 0.039 * breathing + 4.638 * effort + 0.136 * wave + 0.161 * press,
        -31.37 + 0.24 * sway,
      ],
      [0.443, -0.245 + 0.037 * effort, -0.91],
      [0.071, -1, 0.16],
      [-1, -1, 0.16],
      0.15
    )
    arms[0].close(0.15, 0.15, 'lap', 1 - 0.771 * effort)
    const hand = arms[1]
    if (opening) {
      const ready = Math.sin(take * Math.PI)
      const reach = blend(rest, [35, 106.7 + 45.7 * slide, -22.61], take)
      const lower = at(t, 0.29, 0.444) * (1 - at(t, 0.532, 0.56))
      const release = at(t, 1.689, 1.733) * (1 - at(t, 1.868, 2.053))
      reach[0] += (-6.46 + 4.46 * lower + 13.7 * release) * ready
      reach[1] += (9.13 - 5.42 * lower - 11.4 * release) * ready
      reach[2] -= 8.13 * ready
      const angle = 0.371 + 0.927 * Math.sqrt(slide)
      const pole = 3.83 + 0.57 * slide
      const lift = at(t, 0.103, 0.513) * (1 - at(t, 1.894, 2.369))
      const palm = blend(normal, [-Math.sin(angle), Math.cos(angle), -0.018], lift)
      const tips = blend(fingers, [Math.cos(angle), Math.sin(angle), 0.02], lift)
      palm[0] -= 0.76 * ready
      tips[0] -= 0.12 * ready
      tips[1] += (0.498 - 0.239 * at(t, 0.28, 0.37)) * ready * (1 - slide) + 0.11 * ready
      tips[2] -= (0.49 - 0.413 * slide) * ready
      const grip = at(t, 0.508, 0.559) * (1 - at(t, 1.69, 1.759))
      solver.place(
        hand,
        reach,
        tips,
        palm,
        blend([0.91, -1, 0.21], [Math.cos(pole), -0.63, Math.sin(pole)], take),
        0.13
      )
      if (grip) hand.close(0.13, 0.13, 'latch', grip)
      else if (take > 0.171) hand.close(0.13, 0.13, 'unhook', at(take, 0.171, 0.712))
    } else if (bye) {
      const ready = Math.sin(wave * Math.PI)
      const reach = blend(rest, [26.77, 125.34 + 0.811 * breathing, -37.72 + 1.63 * flutter], wave)
      reach[0] -= 4.31 * ready
      reach[2] -= 7.73 * ready
      solver.place(
        hand,
        reach,
        blend(fingers, [0.197, 1, 0.441 * flutter - 0.406], wave),
        blend(normal, [0.362, -0.081, -0.926], wave),
        [0.887 - 0.746 * wave, -1 + 0.43 * wave, 0.24 - 1.29 * wave],
        0.13 - 0.096 * wave
      )
      hand.close(0.13, 0.13, 'breeze', at(wave, 0.171, 1))
    } else {
      solver.place(hand, rest, fingers, normal, [0.91, -1, 0.24], 0.13)
    }
    if (lean < 0.171) hand.close(0.13, 0.13, 'lap', 1 - at(lean, 0.037, 0.171))
    guide.window = slide
    guide.reach = lean
    state.guide = guide
    state.seat = 1
    state.cushion = 46.43
    state.wind = 0.042 + 0.24 * air + 0.113 * press
    state.expression = wave > 0.21 ? 'smile' : opening && t < 1.78 ? 'calm' : slide > 0.5 ? 'smile' : 'calm'
    state.shut = Math.max(close, 0.136 * air, wave * 0.91 * at(t, 1.03, 1.26) * (1 - at(t, 1.53, 1.87)))
    state.jaw = wave * (0.14 + 0.15 * Math.sin(t * 5.13)) + 0.13 * press
  }
}
