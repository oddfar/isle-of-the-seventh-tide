import * as T from 'three'
import { clamp, mix } from '../../src/engine/math'
import { createReefFish, type ReefKind } from '../../src/flora/reefFish'
import { forms } from '../../src/flora/reef/forms'

const query = new URLSearchParams(location.search)
const low = query.has('low'),
  rest = query.has('still')
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.setSize(innerWidth, innerHeight)
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(33, innerWidth / innerHeight, 0.008, 36)
const ambient = new T.HemisphereLight('#fffaff', '#b6cbff', 1.7)
const sun = new T.DirectionalLight('#fff1d2', 2.2)
const fill = new T.DirectionalLight('#bdefff', 0.54)
const top = new T.Vector3(),
  target = new T.Vector3(),
  eye = new T.Vector3()
const time = { value: 0 },
  night = { value: 0 }
const screen = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { clockTime: time, night },
    vertexShader: `
    varying vec2 plane;
    void main(){plane=uv;gl_Position=vec4(position.xy,.99999,1.);}
  `,
    fragmentShader: `
    varying vec2 plane;
    uniform float night;
    uniform float clockTime;
    void main(){
      vec2 uv=plane;
      float radius=length((uv-vec2(.51,.61))*vec2(.83,1.));
      vec3 a=mix(vec3(.067,.157,.217),vec3(.016,.039,.096),night);
      vec3 b=mix(vec3(.173,.534,.601),vec3(.056,.179,.257),night);
      float shaft=sin(7.7*uv.x+2.63*uv.y+clockTime*.031);
      float glow=.24+.57*uv.y+.21*(1.-radius)+.059*shaft;
      vec3 color=mix(a,b,glow)-.09*radius;
      gl_FragColor=vec4(color,1.);
    }
  `,
    depthWrite: false,
    depthTest: false,
  })
)
screen.frustumCulled = false
screen.renderOrder = -10
scene.add(ambient, sun, sun.target, fill, screen)
sun.position.set(-0.6, 0.88, 0.42).multiplyScalar(5)
fill.position.set(0.56, 0.74, -0.59).multiplyScalar(5)
if (query.has('shadows')) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.1, far: 16 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.003
}
const kinds = Object.keys(forms) as ReefKind[]
const start = performance.now()
const fish = kinds.map((k) => createReefFish(k, low))
const init = performance.now() - start
fish.forEach((model) => scene.add(model.root))
const fixed = fish.map((model) => {
  const parts: { bone: T.Bone; position: T.Vector3 }[] = []
  if (rest)
    model.root.traverse((o) => {
      if (o instanceof T.Bone) parts.push({ bone: o, position: o.position.clone() })
    })
  return parts
})
const dot = new T.Mesh(new T.SphereGeometry(0.005, 12, 8), new T.MeshBasicMaterial({ color: 0xff1515 }))
scene.add(dot)
const mode = query.get('pose') || 'profile'
const yaw = Number(query.get('yaw') || 0),
  pitch = Number(query.get('tilt') || 0)
const clock = Number(query.get('t') || 0.61)
function show(name: string, t: number, light: number, effort: number, dt: number) {
  const all = name === 'all'
  const index = Math.max(0, kinds.indexOf(name as ReefKind))
  const form = forms[kinds[index]]
  const hero = fish[index]
  time.value = t
  night.value = light
  ambient.color.set('#fffaff').lerp(new T.Color('#94bcfb'), light)
  ambient.groundColor.set('#b6cbff').lerp(new T.Color('#61659a'), light)
  ambient.intensity = mix(1.7, 0.83, light)
  sun.color.set('#fff1d2').lerp(new T.Color('#83cbff'), light)
  sun.intensity = mix(2.2, 1.09, light)
  fill.intensity = query.has('unlit') ? 0 : 0.31 + 0.19 * light
  for (let i = 0; i < fish.length; i++) {
    const model = fish[i],
      body = model.root
    body.visible = all || i === index
    if (!body.visible) continue
    body.position.set(0, all ? (1 - Math.floor(i / 2)) * 0.617 : 0, all ? ((i % 2) - 0.5) * 1.149 : 0)
    body.rotation.y = yaw + (query.has('spin') ? 0.54 * t : 0)
    body.rotation.x = Number(query.get('roll') || 0)
    model.update(dt, t, effort, light)
    for (const { bone, position } of fixed[i]) {
      bone.position.copy(position)
      bone.quaternion.identity()
      bone.scale.setScalar(1)
    }
  }
  top.set(0, 1, 0)
  target.set(0, 0.026, -0.001)
  let d = Math.max(1.12 / (camera.aspect * 0.591), 1.081)
  if (all) {
    d = Math.max(2.43 / (camera.aspect * 0.591), 3.21)
    target.set(0, 0.021, 0)
  }
  eye.set(-d, 0.136 * d, -0.173 * d)
  if (mode === 'top') {
    d = Math.max(d, 2.067)
    eye.set(0.016, d, 0)
    top.set(1, 0, 0)
  }
  if (mode === 'front') eye.set(0.03, 0.07, -1.477)
  if (mode === 'face') {
    target.set(0, form.eye[1] * 0.01, form.eye[0] * 0.01 + 0.041)
    eye.set(-0.428, 0.121, -0.644)
  }
  if (mode === 'side') eye.set(-d, 0.061, 0)
  if (mode === 'reverse') eye.set(d, 0.231 * d, -0.29 * d)
  if (mode === 'quarter') eye.set(-d * 0.74, d * 0.296, -d * 0.92)
  if (mode === 'rays') {
    target.set(0, 0.014, 0.261)
    eye.set(-0.694, 0.176, 0.436)
  }
  if (pitch) eye.y += pitch * d
  eye
    .sub(target)
    .multiplyScalar(Number(query.get('distance') || 1))
    .add(target)
  camera.position.copy(eye)
  camera.up.copy(top)
  camera.lookAt(target)
  dot.visible = query.has('mouth')
  if (dot.visible) hero.mouth.getWorldPosition(dot.position)
  renderer.render(scene, camera)
  return { name, t, light, effort, draws: renderer.info.render.calls, triangles: renderer.info.render.triangles }
}
function view(name = 'all', t = clock, light = 0, effort = 0) {
  return show(name, t, clamp(light), clamp(effort), 0.043)
}
async function bench(name = 'all', frames = 240) {
  const samples: number[] = [],
    cpu: number[] = []
  const gl = renderer.getContext()
  let errors = 0,
    last = performance.now(),
    triangles = 0,
    draws = 0
  for (let i = 0; i < frames; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const pre = performance.now()
    const result = show(name, i / 60, 0.5 - 0.5 * Math.cos(i * 0.019), 0.5 + 0.5 * Math.sin(i * 0.057), 1 / 60)
    const now = performance.now()
    if (gl.getError() !== gl.NO_ERROR) errors++
    samples.push(now - last)
    cpu.push(now - pre)
    last = now
    triangles += result.triangles
    draws += result.draws
  }
  samples.sort((a, b) => a - b)
  cpu.sort((a, b) => a - b)
  return {
    name,
    frames,
    median: samples[Math.floor(0.5 * frames)],
    p95: samples[Math.floor(0.95 * frames)],
    submit: cpu[Math.floor(0.5 * frames)],
    submit95: cpu[Math.floor(0.95 * frames)],
    triangles: triangles / frames,
    draws: draws / frames,
    errors,
  }
}
Object.assign(window, { floraPreview: { view, bench, init, summary: { low, rest, mode } } })
const kind = query.get('fish') || 'all'
const light = Number(query.get('night') || 0),
  effort = Number(query.get('power') || 0)
show(kind, clock, light, effort, 0)
if (query.has('play')) {
  let last = performance.now(),
    t = clock
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000)
    t += dt
    last = now
    show(kind, t, light, effort, dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
