import * as T from 'three'
import { waveAt } from '../../buildings/swell'
import { angle, smooth, TAU } from '../../engine/math'
import { locations } from '../../world/atlas'
import { pose } from './shared'
import { shoalModel } from './shoal-model'
import { shoalSpray } from './shoal-water'

const centerX = locations.fish[0] - 3.2,
  centerZ = locations.fish[1]
const sizes = [1.046, 0.956, 0.901, 1.027, 0.958, 0.993]

/** 绕浅滩结队游动。圈内外的鱼在划水时稍稍错开，给露头暗礁留出缺口。 */
function swim(out: T.Vector3, i: number, time: number) {
  const cycle = time * 0.878 + 0.139 * Math.sin(time * 1.72) + (i * TAU) / 6
  const p = cycle + 0.093 * Math.sin(time * 1.39 + i * 2.7) + 0.043 * Math.sin(2.83 * time + 0.17 * i)
  const side = Math.sin(p) * (0.903 + 0.06 * Math.sin(0.873 * time + i * 1.43))
  const depth = Math.cos(p) * (0.732 + 0.04 * Math.cos(time * 0.977 + i * 0.94))
  const x = centerX - 0.165 + side + 0.046 * Math.sin(0.43 * time)
  const z = centerZ - 0.29 + depth + 0.058 * Math.cos(0.58 * time) - 0.341 * smooth(0.063, -0.572, side)
  return out.set(x, 0, z)
}

/** 白沙湾原有的六尾银鱼。游动只读游戏时间，不参与捞鱼判定、对白或存档。 */
export function createSilverSchool() {
  const root = new T.Group()
  root.name = '白沙湾 · 银鳞鱼群'
  // 开启低画质时仍有六尾。鱼只占小块画面，共用精简的曲面与一批水纹。
  const fish = shoalModel(true, true)
  const spray = shoalSpray(true, 1104)
  fish.mesh.name = '银鳞月尾鱼 · 鱼群'
  fish.mesh.boundingSphere!.set(new T.Vector3(centerX, 0.1, centerZ), 2.52)
  spray.mesh.geometry.boundingSphere!.copy(fish.mesh.boundingSphere!)
  root.add(fish.mesh, spray.mesh)
  const m = new T.Matrix4(),
    point = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  function update(time: number, night: number, near?: T.Vector3) {
    const d2 = near ? (near.x - centerX) ** 2 + (near.z - centerZ) ** 2 : 0
    const fade = smooth(32 * 32, 22 * 22, d2)
    root.visible = fade > 0.002
    if (!root.visible) return
    fish.begin(false, night)
    spray.begin(time, 0, night)
    for (let i = 0; i < fish.capacity; i++) {
      const size = sizes[i]
      const { x, z } = swim(point, i, time)
      const water = waveAt(x, z, time)
      const diver = near && near.y < water + 1.57 ? smooth(1.34, 0.57, Math.hypot(near.x - x, near.z - z)) : 0
      // 保留旧剧情每条鱼离水最高点的相位。腾空时沿抛物线俯仰，落回当下浪面。
      const rate = (0.67 + i * 0.046) * 1.3
      const t = angle(time * rate + i * ((TAU / 6) * 1.3 + 2) - Math.PI / 2) / rate
      const duration = 0.203 + 0.021 * Math.sin(i * 2.48)
      const power = (1 - diver) * fade
      const waterline = 0.017 + 0.012 * Math.sin(time * 3.13 + i * 2.63)
      const flight = Math.max(0, 4.905 * (duration * duration - t * t))
      const rising = smooth(duration + 0.165, duration - 0.037, Math.abs(t))
      const h = power * (waterline + flight) - 0.151 * (1 - power)
      if (h < -0.118) continue
      swim(a, i, time - 0.024)
      swim(b, i, time + 0.024)
      const vx = (b.x - a.x) / 0.048,
        vz = (b.z - a.z) / 0.048
      const speed = Math.hypot(vx, vz)
      const beat = time * (17.92 + 0.83 * i) + 0.94 * Math.sin(time * 2.1 + i) + i * 2.14
      const yaw = Math.atan2(vx, -vz) + 0.051 * Math.sin(beat)
      const pitch = 0.057 * Math.cos(time * 2.21 + i) - rising * 0.71 * Math.atan2(9.81 * t, Math.max(0.92, speed))
      const roll = 0.071 + 0.157 * Math.sin(time * 2.34 + i * 2.4) + 0.158 * rising
      const index = fish.mesh.count++
      point.y = water + h
      fish.mesh.setMatrixAt(index, pose(m, point, yaw, pitch, roll, size))
      const dx = waveAt(x + 0.122, z, time) - waveAt(x - 0.122, z, time)
      const dz = waveAt(x, z + 0.122, time) - waveAt(x, z - 0.122, time)
      fish.water.setXYZ(index, water, dx / 0.244, dz / 0.244)
      fish.beat.setXYZW(index, beat, 3.54 + speed * 1.17, 0.0013 + 0.0041 * rising, 0.99 + 0.083 * Math.cos(i * 1.67))
      if (d2 > 15 * 15) continue
      spray.silhouette(x, z, yaw, flight, power, size)
      spray.wake(x, z, yaw, time, Math.min(1, 0.55 + speed) * power * smooth(0.094, 0.014, flight), size)
      for (let sign = -1; sign <= 1; sign += 2) {
        const age = t - duration * sign + 0.022
        if (age < 0 || age > 0.932) continue
        swim(a, i, time - age)
        spray.splash(a.x, a.z, age, i * 2.17, sign === 1, power * size * 0.61)
      }
    }
    fish.finish()
    spray.finish()
  }
  return { root, update }
}
