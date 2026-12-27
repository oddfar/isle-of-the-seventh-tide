import * as T from 'three'
import { clamp, rng } from '../engine/math'
import { Carving, type P3 } from './shapes'

export { seaCliffs as horizon } from './cliffs'

/** 鸥群绕岬角滑翔。翼尖的拍动与整只鸟的侧倾分别更新。 */
export function gulls() {
  const root = new T.Group(),
    rand = rng(1407)
  const birds = Array.from({ length: 11 }, (_, i) => {
    const g = new T.Group(),
      body = new Carving()
    body.gem([0, 0, 0], [0.072, 0.078, 0.28], '#fff9e8', i, 0.06, 6, 4)
    body.gem([0, 0.034, -0.2], [0.076, 0.089, 0.105], '#fffaef', i, 0.03, 6, 3)
    body.rod([0, 0.04, -0.28], [0, 0.02, -0.39], 0.035, 0.006, '#f1a732', 5)
    body.tri([0, 0, 0.15], [0.104, -0.03, 0.39], [-0.104, -0.03, 0.39], '#eeeeea')
    g.add(body.mesh(false, false))
    const wings = [-1, 1].map((s) => {
      const w = new Carving()
      const a: P3 = [0.29 * s, 0.095, -0.126],
        b: P3 = [0.315 * s, 0.102, 0.069],
        c: P3 = [0.67 * s, -0.056, 0.168]
      w.quad([0, 0, -0.116], a, b, [0.01 * s, 0, 0.131], '#fff9ef')
      w.tri(a, b, c, '#fffdf4', '#eaeff3', '#405678')
      const mesh = w.mesh(false, false)
      g.add(mesh)
      return mesh
    })
    root.add(g)
    return { g, wings, base: i * 0.64, r: 6 + rand() * 14, v: 0.11 + rand() * 0.11, y: 7 + rand() * 7 }
  })
  return {
    root,
    update(t: number, night: number) {
      root.visible = night < 0.92
      for (const { g, wings, base, r, v, y } of birds) {
        const theta = t * v + base
        g.position.set(
          -20 + r * Math.sin(theta),
          y + 1.46 * Math.sin(theta * 1.23) + night * 20,
          -25 + r * Math.cos(theta)
        )
        g.rotation.set(0.05 * Math.cos(theta), theta - Math.PI / 2, 0.27 * Math.sin(theta))
        const flap = 0.16 + 0.62 * Math.sin(t * 7.9 + base) * clamp(Math.sin(t * 0.92 + base) * 3 + 0.18)
        wings[0].rotation.z = -flap
        wings[1].rotation.z = flap
      }
    },
  }
}
