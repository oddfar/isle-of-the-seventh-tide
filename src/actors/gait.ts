import { clamp, smooth } from './shape'

/** 散步时交替支撑，摆腿前后脚尖在局部坐标的速度与行进速度相同。 */
export function walkSwing(phase: number, stance: number) {
  return clamp((phase - stance) / (1 - stance))
}

export function walkOffset(phase: number, stance: number) {
  if (phase <= stance) return phase - stance * 0.474
  return phase - stance * 0.474 - smooth(walkSwing(phase, stance))
}

export function soleAngle(phase: number, stance: number) {
  if (phase <= stance) {
    const t = phase / stance
    return 0.139 * (1 - smooth(t * 3.47)) - 0.324 * smooth((t - 0.615) / 0.385)
  }
  const t = walkSwing(phase, stance)
  return -0.324 + 0.463 * smooth((t - 0.15) / 0.676) - 0.214 * Math.sin(t * Math.PI) * smooth(1.81 - 2.67 * t)
}
