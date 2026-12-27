import * as T from 'three'
import { clamp, smooth } from '../engine/math'
import { LAKE } from './atlas'
import { coastDistance } from './terrain'
import type { Island } from './island'

/** 仅投射轮廓、顶点色和朝光面的明暗，保留主场景的浮动桅杆和人物动画。
 * 不绘制水、天空、粒子和草丛。倒影的细碎部分由海面本身的波纹打散。
 */
const mirrorVS = /* glsl */ `
varying vec3 pigment;
varying float level;
uniform vec3 sunlight;
uniform float waterY;
uniform float night;
uniform float dusk;
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 p=vec4(transformed,1.);
  vec3 n=objectNormal;
  vec3 ink=vec3(1.);
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    ink*=color.rgb;
  #endif
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    n=mat3(instanceMatrix)*n;
  #endif
  #ifdef USE_INSTANCING_COLOR
    ink*=instanceColor.rgb;
  #endif
  p=modelMatrix*p;
  n=normalize(mat3(modelMatrix)*n+vec3(.0001));
  float nDot=dot(n,sunlight);
  float b=.43+max(0.,nDot)*.66+n.y*.23;
  vec3 light=mix(vec3(.94,1.,1.02),vec3(1.,.72,.59),dusk);
  light=mix(light,vec3(.24,.41,.58),night);
  pigment=sqrt(max(b*ink,vec3(.0)))*light;
  level=p.y-waterY;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const mirrorFS = /* glsl */ `
varying vec3 pigment;
varying float level;
void main() {
  if(level<-.005)discard;
  gl_FragColor=vec4(pigment,1.);
}`
const reflectionLayer = 3
const waterline = new T.Vector3(0, 1, 0)

export class ShoreMirror {
  private surface = new T.WebGLRenderTarget(646, 364, { depthBuffer: true })
  private material = new T.ShaderMaterial({
    uniforms: { night: { value: 0 }, dusk: { value: 0 }, sunlight: { value: new T.Vector3() }, waterY: { value: 0 } },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: mirrorVS,
    fragmentShader: mirrorFS,
  })
  private eye = new T.PerspectiveCamera()
  private forward = new T.Vector3()
  private tinted = new T.Color()
  private last = -20
  private prev = new T.Vector3(0, -100, 0)
  private angle = new T.Quaternion()
  private height = -42
  enabled = true
  calls = 0
  triangles = 0
  constructor(
    private w: Island,
    low: boolean
  ) {
    this.enabled = !low
    this.eye.layers.set(reflectionLayer)
    this.surface.texture.name = '天门崖与停针湖的倒影'
    w.sky.water.uniforms.echoMap.value = this.surface.texture
  }

  include(root: T.Object3D) {
    root.traverse((node) => {
      const mesh = node as T.Mesh
      if (!mesh.isMesh || (!Array.isArray(mesh.material) && mesh.material.transparent)) return
      mesh.layers.enable(reflectionLayer)
    })
  }
  refresh(force = false) {
    const w = this.w,
      { camera, renderer, sky, time, scene } = w
    const u = sky.water.uniforms
    if (
      !this.enabled ||
      camera.position.y < 0.2 ||
      camera.fov < 27 ||
      u.quay.value.x > 0.001 ||
      u.memory.value.x > 0.5
    ) {
      u.echoWeight.value = 0
      return
    }
    const p = camera.position
    const d = Math.hypot(p.x - LAKE.x, p.z - LAKE.z)
    const lake = d < 21 && p.y > LAKE.y + 0.13
    const water = lake ? LAKE.y : 0
    const amount =
      (lake ? 1 - smooth(15, 21, d) : 1 - smooth(12, 21, coastDistance(p.x, p.z))) * (1 - smooth(16, 28, p.y))
    if (amount < 0.015) {
      u.echoWeight.value = 0
      return
    }
    const near = lake || coastDistance(p.x, p.z) < 1.9
    const interval = near ? 0.043 : 0.079
    const different = this.prev.distanceToSquared(p) > 0.65 || this.angle.angleTo(camera.quaternion) > 0.111
    if (
      !force &&
      !different &&
      this.height === water &&
      time >= this.last &&
      time - this.last < interval &&
      u.echoWeight.value > 0
    )
      return
    this.last = time
    this.height = water
    this.prev.copy(p)
    this.angle.copy(camera.quaternion)
    u.echoHeight.value = water
    u.echoWeight.value = amount
    const ratio = camera.aspect
    const width = Math.round(clamp(renderer.domElement.width * 0.52, 352, 886))
    const height = Math.round(clamp(width / ratio, 188, 780))
    if (this.surface.width !== width || this.surface.height !== height) this.surface.setSize(width, height)
    const eye = this.eye
    eye.aspect = ratio
    eye.fov = camera.fov * 1.09
    eye.near = 0.086
    eye.far = camera.far
    eye.position.copy(p)
    eye.position.y = 2 * water - p.y
    camera.getWorldDirection(this.forward).reflect(waterline)
    eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(waterline)
    eye.lookAt(this.forward.add(eye.position))
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld(true)
    u.echoProject.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    const v = this.material.uniforms
    v.night.value = w.night
    v.dusk.value = u.sunset.value
    v.sunlight.value.copy(u.shine.value)
    v.waterY.value = water
    const prev = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha(),
      lit = renderer.shadowMap.enabled
    const original = scene.overrideMaterial
    renderer.getClearColor(this.tinted)
    scene.overrideMaterial = this.material
    renderer.shadowMap.enabled = false
    renderer.setClearColor(0, 0)
    try {
      renderer.setRenderTarget(this.surface)
      renderer.render(scene, eye)
      this.calls = renderer.info.render.calls
      this.triangles = renderer.info.render.triangles
    } finally {
      renderer.setRenderTarget(prev)
      renderer.setClearColor(this.tinted, alpha)
      scene.overrideMaterial = original
      renderer.shadowMap.enabled = lit
    }
  }
}
