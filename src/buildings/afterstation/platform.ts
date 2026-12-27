import { Workshop, pi } from '../workshop'
import { platform } from '../rail/platform'
import { fixedLamps, joinHalos, type Lamp } from '../lamplight'
import { type Fixture } from './shared'

/** 复用结局最后一帧的站牌、行李、雨棚、轨道和座椅，原有取景和番外的角色落脚点相同。 */
export function halt(): Fixture {
  const scenery = platform(true)
  const b = new Workshop('月台界限', 57)
  const lights: Lamp[] = []
  for (const [x, z, height, s] of [
    [-2.662, 0.851, 4.061, -1],
    [5.969, 1.365, 3.748, 1],
    [12.893, 1.482, 4.138, -1],
    [-16.824, 0.781, 4.06, 1],
  ]) {
    b.block(x, z, 0.288, 0.288, -0.084, height + 0.213)
    lights.push([x + s * 0.706, height - 0.764, z, 4.827, 1.114])
  }
  b.block(3.665, 0.917, 2.833, 0.271, -0.068, 2.56, -0.125)
  b.block(-2.674, 2.645, 0.823, 0.423, -0.07, 0.836, -0.086)
  const seats = [
    [-4.396, 2.168, pi + 0.093],
    [8.523, 3.201, pi - 0.11],
    [-12.808, 3.751, pi],
    [-9.078, 3.751, pi],
  ]
  for (const [x, z, yaw] of seats) b.block(x, z + 0.069, 2.59, 0.706, -0.06, 1.092, yaw)
  for (const x of [-14.765, -10.943, -7.121]) for (const z of [1.081, 4.533]) b.block(x, z, 0.25, 0.25, -0.041, 3.671)
  for (const x of [-12.808, -9.078]) {
    lights.push([x, 3.032, 2.843, 4.329, 1.711])
    b.block(x, 2.843, 0.63, 0.63, 2.946, 3.537)
  }
  b.block(-10.943, 2.809, 9.045, 5.064, 3.463, 4.556)
  b.block(-5.612, 1.059, 1.269, 0.495, 2.232, 3.797, 0.109)
  lights.push([-5.743, 2.678, 1.276, 1.885, 0.897])

  // 栏杆拦住角色，站台的黄色安全线以低挡边收口，越肩镜头可自由看向原野。
  for (const s of [-1, 1]) {
    b.block(s * 9.237, -1.299, 16.98, 0.123, -1.851, 0.274)
    b.block(s * 17.64, 2.149, 0.132, 7.036, -1.851, 0.274)
    b.block(s * 11.156, 5.439, 13.016, 0.134, -0.036, 0.947)
    b.block(s * 14.011, 14.217, 0.118, 17.716, -1.851, 0.898)
  }
  b.block(0, 23.022, 28.074, 0.136, -1.851, 0.898)
  const light = fixedLamps(scenery.root, lights)
  const shine = joinHalos(scenery.root)
  return {
    root: scenery.root,
    blocks: b.blocks,
    update(time, night) {
      scenery.update(15 + time, time)
      light(0.16 + 0.84 * night)
      shine()
    },
  }
}
