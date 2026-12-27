import * as T from 'three'
import { createPostwoman } from '../../src/actors/postwoman'
import { createActor } from '../../src/actors'
import { createPost, createLocker } from '../../src/buildings/post'
import type { Point } from '../../src/buildings/workshop'

const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#post')!,
  antialias: true,
  preserveDrawingBuffer: true,
})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
scene.background = new T.Color('#10283e')
scene.fog = new T.FogExp2('#15415a', 0.0175)
const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.026, 105)
const mail = createPost(),
  lock = createLocker()
const postwoman = createPostwoman(),
  hero = createActor('hero')
postwoman.root.position.set(0, 0, -1.62)
postwoman.root.rotation.y = Math.PI
scene.add(mail.root, lock.root, postwoman.root, hero.root)
const floor = new T.Mesh(new T.PlaneGeometry(127, 127), new T.MeshLambertMaterial({ color: '#3c535f' }))
floor.rotation.x = -Math.PI * 0.5
floor.position.y = -0.018
floor.receiveShadow = true
scene.add(floor)
const ambient = new T.HemisphereLight('#aadfff', '#737baf', 1.16)
const sun = new T.DirectionalLight('#a5deff', 1.1)
sun.position.set(-15, 26, 10)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.019
sun.shadow.bias = -0.0002
Object.assign(sun.shadow.camera, { left: -11, right: 11, bottom: -11, top: 11, near: 0.1, far: 76 })
sun.shadow.camera.updateProjectionMatrix()
scene.add(ambient, sun, sun.target)
function point(p: Point, color: number, rate: number, distance: number, decay: number) {
  const bulb = new T.PointLight(color, rate, distance, decay)
  bulb.position.set(...p)
  scene.add(bulb)
  return { bulb, rate }
}
const lights = [
  point([0, 2.38, -0.16], 0xffc485, 10, 8, 1.65),
  point([3.4, 2.48, 4.52], 0xffd89c, 5, 6, 1.6),
  point([0, 1.67, 1.623], 0xffc485, 2.694, 3.479, 1.68),
]
type Pose = [Point, Point, number, number?, number?, Point?]
const poses: Record<string, Pose> = {
  轮机背: [[-2.147, 1.824, -2.613], [0, 1.012, 0], 41],
  邮局: [[-6.327, 3.238, 15.567], [0, 2.367, 1.147], 38],
  邮局正: [[0.421, 2.374, 15.633], [0, 2.561, 0.187], 38],
  邮局顶: [[8.227, 9.673, 11.148], [0, 2.351, 0], 49],
  邮局背: [[-9.814, 4.913, -13.21], [0, 2.524, 0], 39],
  邮局侧: [[11.22, 2.336, 7.912], [2.133, 2.269, 0.324], 41],
  停电: [[-4.714, 2.716, 14.561], [0, 2.358, 1.173], 43, 0],
  邮局入口: [[0.047, 2.326, 8.739], [0, 1.821, 0.71], 52, 1, 0, [0, 0, 4.447]],
  投信: [[2.663, 1.618, 6.924], [3.4, 0.986, 3.126], 38],
  投信暗: [[2.613, 1.561, 6.687], [3.4, 0.964, 3.056], 42, 0],
  送出: [[2.76, 1.738, 6.86], [3.4, 1.077, 3.128], 39],
  推入: [[2.413, 1.591, 5.723], [3.4, 1.221, 3.45], 42],
  一封: [[2.76, 1.738, 6.86], [3.4, 1.077, 3.128], 39],
  三封: [[2.76, 1.738, 6.86], [3.4, 1.077, 3.128], 39],
  落花: [[1.25, 1.443, 5.352], [2.198, 0.803, 3.562], 42],
  回信花: [[1.993, 0.57, 4.117], [1.959, 0.047, 3.808], 40],
  值夜面: [[-0.487, 1.625, -0.226], [-0.743, 0.966, -0.993], 34],
  邮资: [[0.862, 1.651, -0.475], [0.927, 0.934, -0.801], 43],
  铜轮: [[-0.152, 1.084, 1.813], [-0.306, 0.89, 0.394], 49],
  红线: [[4.275, 1.419, 4.76], [4.61, 1.166, 3.732], 42],
  柜台: [[0.116, 1.506, 2.664], [0, 1.156, -1.371], 43],
  阿沅: [[0.621, 1.572, 0.783], [0, 1.292, -1.461], 32],
  递信: [[0.451, 1.406, 0.374], [-0.046, 1.213, -1.392], 35, 1, 0.48],
  信封: [[0.326, 1.382, -0.138], [0, 0.929, -0.698], 36, 1, 0.816],
  信架: [[-2.536, 1.756, 1.358], [-0.083, 1.556, -1.64], 52],
  邮厅左: [[0.526, 1.83, -0.124], [-3.861, 1.527, 0.813], 54],
  邮厅右: [[-0.212, 1.83, 0.306], [3.656, 0.937, -0.17], 51],
  轮机: [[1.521, 1.361, 3.644], [0, 0.866, 0], 38],
  轮机暗: [[-0.116, 1.216, 3.451], [0, 0.888, 0], 39, 0],
  轮机通电: [[-0.111, 1.285, 3.522], [0, 0.921, 0.076], 39],
}
function draw([eye, aim, fov, power = 1, delivered = 0, player]: Pose, generator = false, t = 7.325) {
  lock.root.visible = generator
  postwoman.root.visible = mail.root.visible = !generator
  hero.root.visible = !!player
  if (player) {
    hero.root.position.set(...player)
    hero.update({ time: t, dt: 1 / 60, speed: 0, turn: 0, vy: 0, airborne: false, night: 0.467 })
  }
  lights.forEach(({ bulb, rate }, i) => {
    bulb.visible = generator ? i === lights.length - 1 : i !== lights.length - 1
    bulb.intensity = rate * (0.214 + 0.786 * power)
  })
  postwoman.update({
    time: t,
    dt: 1 / 60,
    speed: 0,
    turn: 0,
    vy: 0,
    airborne: false,
    night: 0.323,
    action: delivered > 0 ? 'deliver' : 'idle',
    actionTime: delivered * 1.824,
  })
  mail.update(t, power, delivered)
  lock.update(t, power)
  camera.position.set(...eye)
  camera.lookAt(...aim)
  camera.fov = fov
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
function render(name: string) {
  const u: Record<string, number> = {
    送出: 0.304,
    推入: 0.671,
    一封: 1.885,
    三封: 2.174,
    落花: 1.537,
    回信花: 2.716,
    值夜面: 2.719,
    红线: 0.321,
  }
  mail.root.userData.received = [false, false, false]
  mail.update(4, 1, 0)
  if (name in u) {
    mail.root.userData.received =
      name === '三封'
        ? [true, true, true]
        : name.includes('花')
          ? [true, false, false]
          : name === '红线'
            ? [false, false, true]
            : [false, true, false]
    mail.update(7.325 - u[name], 1, 0)
  }
  if (name === '轮机通电') {
    lock.root.userData.starts = 0
    lock.update(6.979, 0)
    lock.root.userData.starts = 1
    lock.update(7.08, 1)
  }
  return draw(poses[name], name.startsWith('轮机') || name === '铜轮')
}
Object.assign(window, { render, draw, poses, mail, lock, postwoman, hero, camera, renderer })
render('邮局')
