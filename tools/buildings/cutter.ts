import * as T from 'three'
import { createSky } from '../../src/world/sky'
import { createActor } from '../../src/actors'
import { createCutter } from '../../src/buildings/cutter'
import { waveAt } from '../../src/buildings/swell'
import type { Point } from '../../src/buildings/workshop'

const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#ocean')!,
  antialias: true,
  preserveDrawingBuffer: true,
})
renderer.setSize(window.innerWidth, window.innerHeight)
const scene = new T.Scene()
const sky = createSky(scene, renderer)
const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.024, 410)
const hero = createActor('hero')
const ship = createCutter()
const action = new URLSearchParams(location.search).get('action') || 'ride'
hero.root.position.copy(ship.seat)
ship.root.add(hero.root)
scene.add(ship.root)
const focus = new T.Vector3()
type Pose = [Point, Point, number, number?, number?, number?, number?, boolean?]
const poses: Record<string, Pose> = {
  寻灯: [[-5.26, 2.814, 5.745], [0, 1.777, -0.07], 39],
  寻灯正: [[-5.264, 1.845, -4.947], [0, 1.866, -0.146], 42, 0, 0],
  寻灯背: [[0, 2.91, 6.734], [0, 1.476, -0.45], 47, 0, 7.673],
  寻灯航: [[-0.321, 3.528, 7.42], [-0.36, 1.572, -1.289], 49, 0, 10.186],
  寻灯低: [[0.347, 1.745, 4.326], [0, 1.293, -0.491], 51, 0, 7.22],
  寻灯夜: [[-4.91, 2.935, 6.495], [0, 1.623, -0.151], 39, 1, 4.288],
  寻灯霞: [[3.384, 2.329, 7.19], [0, 1.858, -0.278], 39, 0.46, 9.129],
  寻灯舵: [[-1.686, 1.586, 0.251], [-0.171, 0.872, 1.131], 38, 0, 5.133, 0, 2.396],
  寻灯握: [[-0.761, 1.048, 0.808], [-0.423, 0.719, 1.155], 35, 0, 6.575, 0, 2.45],
  寻灯左: [[-1.686, 1.586, 0.251], [-0.171, 0.872, 1.131], 38, 0, 9.648, -1.35, 5.163],
  寻灯右: [[-1.686, 1.586, 0.251], [-0.171, 0.872, 1.131], 38, 0, 9.648, 1.35, 6.176],
  寻灯侧: [[-5.244, 1.263, 0.457], [0, 0.971, 0.04], 42, 0, 6.736],
  寻灯侧远: [[7.726, 2.473, 0.737], [0, 1.871, -0.091], 41, 0, 8.527, 1.31],
  寻灯顶: [[0, 6.819, 1.414], [0, 0.282, -0.28], 52, 0, 0, 0, 1.524],
  寻灯泊: [[-4.35, 2.913, 5.8], [0, 1.821, 0.093], 42, 0, 0, 0, 1.358, true],
  寻灯帆: [[-0.666, 2.926, 3.28], [0.904, 2.956, -0.083], 43, 0, 8.129, 0.372, 2.618],
  寻灯艉: [[0.784, 0.812, 4.163], [0.032, 0.712, 1.79], 36, 0, 8.463, 0, 4],
}
function draw([eye, aim, fov, phase = 0, speed = 5, turn = 0, t = 2.387, empty = false]: Pose) {
  const x = 106.424,
    z = 3.8
  const p = ship.root.position
  p.set(x, waveAt(x, z, t), z)
  ship.root.rotation.set(0.007 * speed, 0, 0.085 * turn, 'YXZ')
  const night = Math.min(1, Math.max((phase - 0.52) / 0.411, 0))
  ship.update(t, night, speed, turn)
  hero.root.visible = !empty
  const pose = {
    time: t,
    dt: 1 / 60,
    speed: 0,
    turn: 0,
    vy: 0,
    airborne: false,
    night,
    action,
    actionTime: t,
    helm: { speed, turn },
  }
  hero.update(pose)
  camera.position.set(...eye).add(p)
  focus.set(...aim).add(p)
  camera.lookAt(focus)
  camera.fov = fov
  camera.updateProjectionMatrix()
  sky.update(t, phase, camera, focus)
  sky.water.uniforms.vessel.value.set(x, z, 0, speed)
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
function render(name: string) {
  return draw(poses[name])
}
Object.assign(window, { render, draw, poses, ship, hero, renderer, scene })
render('寻灯')
