import * as T from 'three'
import { createActor } from '../actors'
import { LAKE } from '../world/atlas'
import { TidalMirror } from '../world/mirror'
import type { Island } from '../world/island'
import type { Departure } from './departure'
import { clamp, mix, smooth } from './math'

const width = 1.77,
  height = 2.86
const gold = '#fff1ae',
  blue = '#95ffff'
const star = new T.OctahedronGeometry(0.025)
const plane = new T.PlaneGeometry(1, 1)
const vertexShader = `
varying vec2 v;
void main(){
  v=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

/** 远处的归乡站实际在另一个场景。把那里的视锥切成一扇门，再将门的色彩投到水纹上。 */
export class LakeDoor {
  private root = new T.Group()
  private arch = new T.Group()
  private elder = createActor('granny')
  private lamp = new T.PointLight('#ffcb6a', 1.8, 5.8, 1.52)
  private door = new T.Vector3(30.41, LAKE.y + 0.013, -15.65)
  private target: T.WebGLRenderTarget
  private portal: T.Mesh
  private sparkles = new T.InstancedMesh(star, new T.MeshBasicMaterial({ color: gold, toneMapped: false }), 84)
  private dummy = new T.Object3D()
  private reflection: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  private ripples: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>[] = []
  private line = ''
  private previous = -1

  constructor(private w: Island) {
    const high = w.sky.sun.shadow.mapSize.x >= 2048
    this.target = new T.WebGLRenderTarget(high ? 448 : 290, high ? 724 : 468, { samples: high ? 2 : 0 })
    this.target.texture.colorSpace = w.renderer.outputColorSpace
    this.target.texture.name = '停针湖 · 归乡站台'
    this.arch.position.copy(this.door)
    this.arch.rotation.y = -Math.PI * 0.5
    this.root.add(this.arch, this.elder.root, this.lamp, this.sparkles)
    this.root.name = '停针湖 · 一张车票'
    w.scene.add(this.root)
    this.portal = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({ map: this.target.texture, toneMapped: false, fog: false })
    )
    this.portal.scale.set(width, height, 1)
    this.portal.position.y = height / 2
    this.arch.add(this.portal)
    const thread = new T.MeshBasicMaterial({ color: gold, toneMapped: false, fog: false })
    const lace = new T.MeshBasicMaterial({ color: blue, toneMapped: false, fog: false })
    const box = new T.BoxGeometry()
    const frame = (x: number, y: number, wide: number, h: number, m = thread, angle = 0) => {
      const piece = new T.Mesh(box, m)
      piece.position.set(x, y, 0.012)
      piece.scale.set(wide, h, 0.028)
      piece.rotation.z = angle
      this.arch.add(piece)
    }
    for (const dir of [-1, 1]) {
      frame(dir * width * 0.5, height * 0.5, 0.032, height + 0.02)
      frame(dir * (width * 0.5 + 0.068), height * 0.481, 0.007, height * 1.07, lace)
      frame(dir * width * 0.5, height, 0.14, 0.14, thread, Math.PI / 4)
      frame(dir * width * 0.5, 0.117, 0.086, 0.086, lace, Math.PI / 4)
      for (let i = 0; i < 5; i++) {
        frame(
          dir * (width / 2 + 0.065),
          height - 0.28 - i * 0.07,
          0.038 - i * 0.004,
          0.038 - i * 0.004,
          thread,
          Math.PI / 4
        )
      }
    }
    frame(0, height, width + 0.24, 0.027)
    frame(0, height + 0.071, width + 0.13, 0.009, lace)
    frame(0, 0.026, width + 0.19, 0.034)
    for (let i = -3; i <= 3; i++)
      frame(i * 0.151, height + 0.074, i ? 0.054 : 0.119, i ? 0.054 : 0.119, thread, Math.PI / 4)
    this.sparkles.frustumCulled = false
    this.reflection = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        uniforms: { station: { value: this.target.texture }, shine: { value: 0 }, t: { value: 0 } },
        vertexShader,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fragmentShader: `
      uniform sampler2D station;
      uniform float shine,t;
      varying vec2 v;
      void main(){
        float line=sin(v.y*189.+sin(v.x*12.+t*2.7)*1.21+t*3.1);
        float dx=(.042+.119*v.y)*(sin(v.y*71.-t*3.)+.41*line);
        float x=v.x-.5+dx;
        vec3 painting=texture2D(station,vec2(.5+x*1.27,v.y*.72)).rgb;
        float falloff=smoothstep(.04,.51,.51-abs(x))*(1.-smoothstep(.0,.98,v.y));
        float shimmer=.21+.44*smoothstep(-.4,.94,line);
        gl_FragColor=vec4(mix(vec3(1.,.51,.19),painting,.55),shine*falloff*shimmer);
        #include <colorspace_fragment>
      }`,
      })
    )
    this.reflection.position.copy(this.door)
    this.reflection.position.x -= 1.645
    this.reflection.position.y += 0.057
    this.reflection.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
    this.reflection.scale.set(2.84, 3.32, 1)
    this.root.add(this.reflection)
    const ring = new T.RingGeometry(0.963, 1, 72)
    for (let i = 0; i < 14; i++) {
      const ripple = new T.Mesh(
        ring,
        new T.MeshBasicMaterial({
          color: i % 2 ? blue : gold,
          transparent: true,
          opacity: 0.58,
          depthWrite: false,
          blending: T.AdditiveBlending,
        })
      )
      ripple.rotation.x = -Math.PI / 2
      this.root.add(ripple)
      this.ripples.push(ripple)
    }
  }

  close() {
    this.root.visible = false
    this.w.sky.water.uniforms.memory.value.set(0, 0, 0)
    this.line = ''
    this.previous = -1
  }
  private lens(eye: number[], look: number[], angle: number) {
    const cam = this.w.camera
    cam.position.fromArray(eye)
    cam.lookAt(look[0], look[1], look[2])
    cam.fov = angle + clamp(1.34 - cam.aspect, 0, 0.98) * 21
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  private rings(t: number, opening: number) {
    const pos = this.door
    this.ripples.forEach((r, i) => {
      const step = i >> 1
      const u = clamp((t - (step === 0 ? 2.45 : 3.72 + step * 0.397) - (i % 2) * 0.18) / 1.61)
      r.visible = u > 0 && u < 1
      if (!r.visible) return
      const x = step === 0 ? pos.x : 27.15 + step * 0.527
      const z = step === 0 ? pos.z : -15.25 - 0.4 * smooth(0, 5, step) + 0.095 * (step % 2 ? 1 : -1)
      r.position.set(x, LAKE.y + 0.065, z)
      r.scale.setScalar(0.046 + (step === 0 ? 1.69 : 0.82) * Math.sqrt(u))
      r.material.opacity = 0.87 * (1 - u) ** 1.39
    })
    for (let i = 0; i < this.sparkles.count; i++) {
      const u = (i * 0.41713 + t * (0.16 + 0.044 * (i % 4))) % 1
      const angle = i * 2.4 + 0.34 * t
      const scatter = Math.sin(Math.PI * u)
      const point = this.dummy
      point.position.set(
        pos.x + Math.sin(angle) * (0.24 + 0.78 * scatter) - 0.46,
        pos.y + u * 3.52,
        pos.z + (i % 2 ? 1 : -1) * (0.78 + 0.36 * Math.cos(angle) * scatter)
      )
      const size = (0.26 + 0.26 * (i % 4)) * scatter * opening
      point.scale.set(size * 0.53, size * (1.71 + Math.sin(t * 7 + i)), size * 0.53)
      point.rotation.y = angle
      point.updateMatrix()
      this.sparkles.setMatrixAt(i, point.matrix)
    }
    this.sparkles.instanceMatrix.needsUpdate = true
  }

  frame(station: Departure, t: number, dt: number) {
    const { w } = this,
      y = LAKE.y
    const reveal = smooth(2.12, 2.77, t),
      turn = smooth(2.67, 3.77, t),
      opening = smooth(2.39, 3.85, t) * (1 - smooth(7.84, 9.25, t))
    const speed = smooth(3.75, 4.35, t) * 1.24
    const distance = t < 4.35 ? (t - 3.75) * speed * 0.5 : (t - 4.05) * 1.24
    const x = 27.09 + Math.max(0, distance),
      arrival = x - this.door.x
    const z = mix(-15.27, this.door.z, smooth(3.8, 5.52, t))
    const linked = t < 2.87
    const knot = linked ? { x: 27.168, y: y + 0.964 + 0.104 * smooth(0.0, 1.36, t), z: -15.61 } : undefined
    const chance = smooth(2.45, 3.22, t)
    w.phase = mix(0.63, 0.91, smooth(2.2, 8.35, t))
    w.rig.fadeBody = false
    w.sky.water.uniforms.memory.value.set(0, 0, 0)
    this.root.visible = t < 9.43
    this.arch.visible = opening > 0.001
    this.arch.scale.set(Math.max(0.009, smooth(0.21, 1, opening)), smooth(0, 0.51, opening), 1)
    this.lamp.position.set(28.46, y + 1.93, -15.61)
    this.lamp.intensity = 0.7 + opening * 4.29 + Math.sin(Math.PI * reveal) * 3.42
    const young = {
      at: new T.Vector3(27.092, y + 0.09, -16.025),
      facing: 2.45 - chance * 0.96,
      speed: 0,
      turn: 0,
      expression: 'sad' as const,
      handLink: knot,
      homeCape: reveal,
      action: linked ? undefined : 'wave',
      actionTime: Math.max(t - 3.23, 0),
      lookYaw: -0.14,
      speaking: t > 0.45 && t < 1.85,
    }
    w.directorPose = young
    const old = this.elder
    old.root.visible = arrival < 0.14
    old.root.position.set(x, y + mix(0.091, 0.018, smooth(3.85, 4.57, t)), z)
    old.root.rotation.y = -mix(0.31, Math.PI / 2, turn)
    const pose = {
      time: w.time,
      dt,
      night: w.night,
      speed,
      vy: 0,
      turn: 0,
      airborne: false,
      handLink: knot,
      homeCape: reveal,
      action: 'reveal',
      lookYaw: -0.19 * (1 - turn),
      expression: 'sad' as const,
    }
    if (old.root.visible) old.update(pose)
    const phone = clamp((1.02 - w.camera.aspect) * 1.78)
    if (t < 2.39) {
      this.lens(
        [29.46 - 0.2 * t + phone * 0.55, y + 1.584 + 0.046 * t, -15.43 - 0.12 * t],
        [27.04, y + 1.27 - 0.18 * phone, -15.63],
        42.5
      )
    } else if (t < 5.49) {
      const u = (t - 2.39) / 3.1
      this.lens(
        [24.34 + u * 0.26 - 0.64 * phone, y + 1.75 + 0.36 * u + 0.172 * phone, -13.69 - 0.35 * u - 0.82 * phone],
        [28.28 + 0.58 * u, y + 1.144, -15.64 - 0.15 * phone],
        46.7
      )
    } else if (t < 9.43) {
      w.rig.fadeBody = true
      const u = (t - 5.49) / 3.94
      this.lens([26.25 + 0.36 * u, y + 1.327 + 0.27 * u, -14.53 - 1.6 * u], [30.11, y + 1.407, -15.65], 51)
    } else {
      this.lens([27.06, y + 2.69, -14.84], [29.11, y, -15.29], 46.6)
      w.rig.fadeBody = true
      TidalMirror.forScene(w).render(w.time, dt, t - 9.43, 1, false, true)
    }
    if (this.arch.visible && (this.previous < 0 || t < this.previous || t - this.previous > 0.012)) {
      // 开合时缩小视锥而非挤压车门和人物。
      station.beyond(
        t,
        w.time,
        dt,
        w.camera.position,
        this.door,
        width * this.arch.scale.x,
        height * this.arch.scale.y,
        arrival,
        this.target
      )
      this.previous = t
    }
    this.reflection.visible = this.arch.visible
    this.reflection.material.uniforms.t.value = t
    this.reflection.material.uniforms.shine.value = opening
    if (this.root.visible) this.rings(t, opening)
    const line =
      t < 0.43
        ? ''
        : t < 2.54
          ? '「这一次，换我送你上车。」'
          : t < 4.82
            ? ''
            : t < 7.84
              ? '「一直走。别回头。」'
              : t < 10.55
                ? ''
                : '水面上，留下一个人的倒影。'
    if (this.line !== line) {
      const p = document.getElementById('reel-text')
      if (p) p.textContent = line
      this.line = line
    }
  }
}
