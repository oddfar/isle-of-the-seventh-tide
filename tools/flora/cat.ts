import * as T from 'three'
import { catModel } from '../../src/flora/fauna/cat-model'
import { surface } from '../../src/world/terrain'
const render = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
render.setSize(innerWidth, innerHeight)
document.body.appendChild(render.domElement)
render.shadowMap.enabled = true
const camera = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.005, 15)
const scene = new T.Scene()
scene.background = new T.Color(0x82c4d2)
const sun = new T.DirectionalLight(0xffe6c1, 2.25)
sun.position.set(-2.2, 3.54, -2.16)
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -1, right: 1, bottom: -1, top: 1, near: 0.02, far: 10 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.0011
sun.shadow.bias = -0.00014
sun.castShadow = true
scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xb6cbff, 1.93))
const floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshLambertMaterial({ color: 0x9fcbc0 }))
floor.rotation.x = -Math.PI * 0.5
floor.receiveShadow = true
scene.add(floor)
const q = new URLSearchParams(location.search)
const cat = catModel(q.has('low'))
const position = new T.Vector3(71.42, surface(71.42, 8.27), 8.27)
scene.add(cat.mesh)
function view(name = 'front', t = 1.2) {
  const shot: Record<string, [number, number, number, number]> = {
    front: [0, 0.84, 0.35, 0.21],
    profile: [1.57, 1.04, 0.36, 0.25],
    back: [3.1, 1.16, 0.52, 0.33],
    face: [0.31, 0.61, 0.41, 0.33],
    side: [0.92, 1.18, 0.52, 0.26],
    eyes: [0, 0.54, 0.35, 0.33],
    loaf: [0.52, 1.06, 0.39, 0.135],
    yawn: [0.49, 0.94, 0.33, 0.15],
    pet: [0.22, 0.96, 0.49, 0.21],
    sit: [0.86, 0.97, 0.45, 0.21],
    wash: [0.79, 0.93, 0.35, 0.21],
    clean: [0.15, 0.82, 0.38, 0.215],
    paw: [1.49, 0.81, 0.285, 0.28],
    run: [1.38, 1.16, 0.39, 0.29],
    top: [1.36, 1.08, 1.68, 0.22],
    high: [0.37, 1.98, 1.18, 0.21],
    sleep: [1.49, 0.87, 0.23, 0.112],
  }
  const [a, d, y, c] = shot[name] || shot.front
  camera.position.set(Math.sin(a) * d, y, -Math.cos(a) * d)
  camera.lookAt(0, c, ['face', 'eyes', 'yawn'].includes(name) ? -0.193 : 0)
  const grooming = ['wash', 'clean', 'paw'].includes(name)
  const pose = {
    time: t,
    phase: t * 4,
    pace: name === 'run' ? 0.98 : 0,
    sit: name === 'sit' || grooming ? 1 : 0,
    wash: grooming ? 1 : 0,
    washTime: t,
    loaf: ['loaf', 'yawn', 'sleep'].includes(name) ? 1 : 0,
    yawn: name === 'yawn' ? 1 : 0,
    pet: name === 'pet' ? 1 : 0,
    alert: name === 'high' ? 1 : 0,
    look: 0,
    focusY: 0,
    position,
    heading: Math.PI,
    night: 0,
  }
  cat.pose(pose)
  render.render(scene, camera)
  return { name, calls: render.info.render.calls, triangles: render.info.render.triangles }
}
Object.assign(window, { floraPreview: { view } })
view()
