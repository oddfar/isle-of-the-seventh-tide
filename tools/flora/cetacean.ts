import * as T from 'three'
import { Cetacean, cetaceanSkin } from '../../src/flora/pelagic/model'
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)
const low = new URLSearchParams(location.search).has('low')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.01, 24)
const models = [false, true].map((large) => new Cetacean(cetaceanSkin(large, low), large, 1, 0))
for (const body of models) scene.add(body.mesh)
const sun = new T.DirectionalLight('#fff1d2', 2.2)
sun.position.set(-0.6, 0.88, 0.42)
scene.add(sun, new T.HemisphereLight('#fffaff', '#b6cbff', 1.7))
scene.background = new T.Color('#5ab6c9')
const center = new T.Vector3()
function view(name = 'side', time = 2.2) {
  const whale = name.startsWith('whale')
  const body = models[+whale]
  models[+!whale].mesh.visible = false
  body.mesh.visible = true
  const shot: Record<string, number[]> = {
    side: [-1.57, 0.43, 2.77],
    front: [0.46, 0.74, 2.65],
    head: [-1.13, 0.089, 1.19],
    beak: [0.7, 0.28, 1.14],
    back: [2.78, 0.74, 2.92],
    top: [1.49, 3.21, 0.71],
    under: [1.59, -2.61, 1.06],
    whale: [-1.44, 0.47, 2.79],
    whaleTop: [1.48, 3.47, 0.72],
    whaleTail: [2.84, 0.93, 2.71],
    air: [-1.78, 0.28, 2.86],
    swim: [1.56, 0.54, 2.54],
    curved: [1.53, 0.39, 2.51],
  }
  const [a, y, d] = shot[name] ?? shot.side
  const z = ['head', 'beak'].includes(name) ? -0.82 : 0
  camera.position.set(Math.sin(a) * d, y, z - Math.cos(a) * d)
  camera.lookAt(0, 0, z)
  body.update(
    center,
    0,
    name === 'air' ? 0.35 : 0,
    0,
    time * 11.37,
    name === 'swim' ? 1 : 0.17,
    name === 'air' ? 0.65 : name === 'whaleTail' ? -1 : 0,
    name === 'curved' ? 1 : 0,
    0
  )
  renderer.render(scene, camera)
  return { name, triangles: renderer.info.render.triangles }
}
Object.assign(window, { floraPreview: { view } })
view()
