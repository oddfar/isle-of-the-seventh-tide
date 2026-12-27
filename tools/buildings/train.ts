import * as T from 'three'
import { createTerminus } from '../../src/buildings/terminus'
import { createSky } from '../../src/world/sky'
import { trainOffset, smooth } from '../../src/buildings/rail/shared'
import { createActor } from '../../src/actors'
import type { Point } from '../../src/buildings/workshop'

const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#rail')!,
  preserveDrawingBuffer: true,
  antialias: true,
})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
const sky = createSky(scene, renderer)
sky.water.root.visible = false
sky.clouds.scale.y = 0.57
sky.clouds.rotation.z = 0.026
const lantern = new T.PointLight('#ffbb78', 4, 7)
lantern.position.set(0, 2.06, -1.73)
scene.add(lantern)
const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.035, 350)
const station = createTerminus()
const hero = createActor('hero')
const granny = createActor('granny')
scene.add(station.root, hero.root, granny.root)
type Pose = [number, Point, Point, number, number?, number?]
const poses: Record<string, Pose> = {
  始发: [0.2, [1.736, 1.963, 10.214], [0, 1.486, -1.966], 46, 6],
  初见: [1.73, [6.839, 2.526, 7.199], [-2.634, 1.287, -1.927], 42, 4.939],
  进站: [3.831, [1.054, 1.694, 7.442], [-0.883, 1.117, -2.613], 44, 4.024],
  机车: [4.1, [7.9, 1.768, 4.306], [-1.268, 0.969, -3], 43],
  横行: [5.127, [-2.664, 1.53, 7.312], [0, 1.482, -1], 42, 3.346],
  制动: [6.82, [4.418, 1.628, 5.483], [0.398, 1.3, -1.662], 40, 2.175],
  停稳: [8.52, [1.427, 1.642, 6.61], [0.123, 1.486, -1.047], 43, 1.953],
  开门: [9.864, [-1.322, 1.526, 3.18], [0, 1.234, -1.714], 43, 0.795],
  归乡: [11.314, [2.662, 1.483, 3.555], [0.365, 1.232, -1.622], 45, 0.184],
  门前: [11.46, [0.027, 1.498, 2.962], [0, 1.171, -2], 36, -1.973],
  内景: [12.713, [2.683, 1.493, -3], [-4.076, 1.337, -3], 56],
  回望: [13.445, [0.072, 1.464, -3.844], [0.992, 1.369, 2.811], 58],
  全貌: [8.77, [16.963, 7.46, 21.762], [-1.655, 0.714, -1.23], 47],
  车尾: [13.765, [22.124, 0.586, -9.736], [9.772, 0.881, -3], 40],
  侧景: [6.457, [-10.747, 2.236, -10.984], [7.282, 1.348, -3.242], 41],
  钟: [0.911, [-3.96, 2.739, 5.965], [-5.756, 2.771, 0.712], 38],
  站牌: [2.251, [6.816, 1.652, 5.985], [3.525, 1.312, 0.93], 39],
}

for (const [i, t] of [2.77, 3.346, 3.94, 4.466, 5.057].entries()) {
  const x = trainOffset(t) + 17.61
  const u = (t - 2.77) / 2.29
  poses['迎车' + i] = [
    t,
    [x + 6.437 - u * 2.675, 1.817 - u * 0.614, 0.027 - u * 0.317],
    [x - 3.38, 1.442, -3.288],
    46.7,
  ]
  poses['迎霞' + i] = [
    t,
    [x + 8.217 - u * 2.744, 1.836 - u * 0.543, 0.23 - u * 0.186],
    [x - 3.904, 1.182, -3.861],
    43.887,
  ]
  poses['迎近' + i] = [
    t,
    [x + 8.717 - u * 3.771, 1.661 - u * 0.356, 0.36 - u * 0.248],
    [x - 4.531, 1.318, -3.824],
    45.45,
  ]
  poses['迎侧' + i] = [t, [x + 5.312 - 5.727 * u, 1.41 + u * 0.927, -9.202], [x - 3.814, 0.973, -3], 43.887]
  poses['迎俯' + i] = [t, [x + 6.776 - u * 3.263, 4.578 - u * 0.144, 3.157], [x - 4.41, 1.357, -3], 47.2]
}
for (const [i, t] of [0, 1.25, 2.765].entries()) {
  poses['起程' + i] = [
    t,
    [1.37 - 0.27 * t, 1.93 + 0.092 * t, 11.75 - 0.59 * t],
    [-0.821 - 0.166 * t, 1.38, -0.45],
    45.5,
    6 - 3.98 * smooth(0, 7.35, t),
    -0.345,
  ]
}
for (const [i, t] of [13.63, 14.3, 15].entries()) {
  const k = t - 13.63
  poses['同行' + i] = [
    t,
    [0.756 + 0.55 * k, 2.04 + 0.48 * k, 6.99 + 0.511 * k],
    [0.937, 1.43, -1.52],
    40.8 + 0.77 * k,
    -3,
    -0.345,
  ]
  poses['拉远' + i] = [
    t,
    [0.632 + 0.43 * k, 1.892 + 0.193 * k, 5.67 + 2.286 * k],
    [0.813 + 0.162 * k, 1.388, -1.52],
    42.8,
    -3,
    -0.345,
  ]
}
function render(name: string) {
  const [elapsed, eye, aim, fov, playerZ, playerX = 0] = poses[name]
  hero.root.visible = playerZ != null
  hero.root.position.set(playerX, (playerZ ?? 0) < -1.287 ? 0.046 : 0.009, playerZ ?? 0)
  lantern.intensity = 4 * smooth(8.43, 9.48, elapsed)
  granny.root.visible = playerX === -0.345
  if (granny.root.visible) {
    granny.root.position.set(0.35, hero.root.position.y, hero.root.position.z + 0.06)
    granny.update({
      time: elapsed + 10,
      dt: 1 / 60,
      speed: 0,
      turn: 0,
      vy: 0,
      airborne: false,
      night: 0,
      action: 'reveal',
      expression: 'smile',
    })
  }
  hero.update({ time: elapsed + 10, dt: 1 / 60, speed: 0, turn: 0, vy: 0, airborne: false, night: 0 })
  camera.position.set(...eye)
  camera.lookAt(...aim)
  camera.fov = fov
  camera.updateProjectionMatrix()
  const focus = new T.Vector3(...aim)
  sky.update(elapsed + 10, 0.454, camera, focus)
  sky.fog.color.set('#ffd2ab')
  sky.fog.density = 0.0081
  sky.sun.color.set('#ffca87')
  sky.sun.position.set(-36, 21, -24).add(focus)
  sky.sun.intensity = 2.91
  sky.ambient.intensity = 1.51
  sky.ambient.color.set('#ffe3c3')
  sky.ambient.groundColor.set('#9b91bd')
  station.update(elapsed, elapsed + 10)
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
Object.assign(window, { render, poses, station })
render('始发')
