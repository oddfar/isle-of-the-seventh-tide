import * as T from 'three'
import { clamp, damp, smooth } from '../engine/math'
import { addBay, tideClock } from './musicview/bay'
import { addIslets } from './musicview/rock'
import { addBank, addCutter, addGulls } from './musicview/summer'

/** 潮声室只复用海岛的美术和植物几何，不接入主岛的天气、存档或碰撞。 */
export function createMusicView() {
  const root = new T.Group()
  root.name = '潮声室 · 窗外的海'
  const clock = tideClock()
  addBay(root, clock)
  const islands = addIslets(root, clock)
  const sail = addCutter(root, clock)
  const gulls = addGulls(root, clock)
  addBank(root, clock)
  let opening = true
  function update(time: number, dt: number, night: number, energy: number, track: number) {
    const dark = clamp(night)
    const nightfall = smooth(0.41, 0.9, dark)
    const dusk = smooth(0.09, 0.43, dark) * (1 - smooth(0.47, 0.85, dark))
    const breeze = 0.14 * track
    clock.uTime.value = time
    clock.uNight.value = nightfall
    clock.uDusk.value = dusk
    clock.uBeat.value = opening ? clamp(energy) : damp(clock.uBeat.value, clamp(energy), 4.6, dt)
    clock.uWind.value = opening ? breeze : damp(clock.uWind.value, breeze, 1.15, dt)
    clock.uLight.value
      .set(-0.507 + 0.031 * dusk + 0.009 * nightfall, 0.085 - 0.04 * dusk + 0.003 * nightfall, -1)
      .normalize()
    islands(time, nightfall)
    sail(time)
    gulls(time)
    opening = false
  }
  update(0, 0, 0, 0, 0)
  return { root, update }
}
