import * as T from 'three'
import { clamp, rng, TAU } from '../engine/math'
import { waveAt } from '../buildings/swell'
import { waterLevel } from './terrain'
import type { Island } from './island'

/** 水环留在落水点，飞溅的细滴沿抛物线落回水面。入水时由手腕骨骼触发。 */
export class Wake {
  readonly drops: T.Points
  private count = 144
  private xyz = new T.BufferAttribute(new Float32Array(this.count * 3), 3).setUsage(T.DynamicDrawUsage)
  private toss = new T.BufferAttribute(new Float32Array(this.count * 4), 4).setUsage(T.DynamicDrawUsage)
  private fx = { now: { value: 0 }, night: { value: 0 }, scale: { value: 0 } }
  private random = rng(70414)
  private index = 0
  private slot = 0
  private wet = false
  private last = -10
  private side = [0, 0]
  private touch = [0, 0]
  private level = 0
  private stroke = 0
  private trace = new T.Vector3()
  private point = new T.Vector3()
  constructor(private w: Island) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', this.xyz)
    geometry.setAttribute('toss', this.toss)
    this.drops = new T.Points(
      geometry,
      new T.ShaderMaterial({
        uniforms: this.fx,
        transparent: true,
        depthWrite: false,
        vertexShader: `
        uniform float now;
        uniform float scale;
        attribute vec4 toss;
        varying float alpha;
        void main(){
          float t=now-toss.w;
          vec3 q=position+toss.xyz*t;
          q.y-=4.95*t*t;
          float off=q.y-position.y;
          if(t<0. || t>.68 || off<-.03){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;alpha=0.;return;}
          vec4 view=modelViewMatrix*vec4(q,1.);
          gl_Position=projectionMatrix*view;
          float size=clamp(.004+.008*toss.y,.007,.024);
          gl_PointSize=clamp(scale*size/max(.25,-view.z),1.,15.);
          alpha=smoothstep(-.032,.036,off)*.78;
        }`,
        fragmentShader: `
        uniform float night;
        varying float alpha;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          float v=length(uv);
          vec3 c=mix(vec3(.82,.99,1.),vec3(.29,.82,.97),night);
          c+=.28*(1.-smoothstep(.0,.63,length(uv+vec2(.26))));
          gl_FragColor=vec4(c,alpha*(1.-smoothstep(.53,1.,v)));
        }`,
      })
    )
    this.drops.renderOrder = 5
    this.drops.frustumCulled = false
    this.drops.visible = false
    this.drops.name = '踏起的水花'
    this.toss.array.fill(-80)
  }
  private ring(x: number, z: number, weight: number, amount: number) {
    const { time, sky, player } = this.w
    const list = sky.water.uniforms.ripples.value
    list[this.index].set(x, z, time, weight)
    this.index = (this.index + 1) % list.length
    this.last = time
    this.trace.set(x, player.pos.y, z)
    const h = (this.level = waterLevel(x, z))
    const y = h + 0.014 + (waveAt(x, z, time) - 0.012) * (h > 0.1 ? 0.3 : 1)
    if (!amount) return
    for (let i = 0; i < amount; i++) {
      const a = this.random() * TAU,
        r = 0.07 + this.random() * 0.15,
        speed = (0.44 + this.random() * 0.86) * weight
      const ax = Math.cos(a),
        az = Math.sin(a)
      this.xyz.setXYZ(this.slot, x + ax * r, y, z + az * r)
      this.toss.setXYZW(
        this.slot,
        ax * speed + player.velocity.x * 0.13,
        0.47 + this.random() * weight * 1.78,
        az * speed + player.velocity.z * 0.13,
        time + this.random() * 0.089
      )
      this.slot = (this.slot + 1) % this.count
    }
    this.xyz.needsUpdate = this.toss.needsUpdate = true
  }
  /** 浮漂落水、鱼尾摆动和放生都走真实水面上的涟漪与飞沫。 */
  splash(x: number, z: number, weight = 0.75, amount = 9) {
    this.ring(x, z, weight, amount)
  }
  wade() {
    const { player } = this.w
    if (player.swimming) return
    this.ring(player.pos.x, player.pos.z, 0.64, 10)
  }
  update(dt: number) {
    const { time, hero, sky, renderer, player, night } = this.w
    const p = player.pos,
      water = sky.water.uniforms
    if (player.swimming && dt > 0) {
      const standing = player.speed < 0.18
      if (!this.wet) {
        this.wet = true
        this.stroke = time
        this.ring(p.x, p.z, 1.53, 43)
      }
      const water = waterLevel(p.x, p.z)
      const depth = water + 0.012 + (waveAt(p.x, p.z, time) - 0.012) * (water > 0.2 ? 0.3 : 1)
      for (let i = 0; i < 2; ++i) {
        const hand = (i ? hero.handR : hero.handL).getWorldPosition(this.point)
        const above = hand.y - depth
        if (above < 0.019 && this.side[i] >= 0.019 && time - this.touch[i] > 0.25) {
          const impact = clamp(((this.side[i] - above) / dt) * 0.32, 0.56, 1.08)
          this.ring(hand.x, hand.z, impact, standing ? 3 : 12)
          this.touch[i] = time
        }
        this.side[i] = above
      }
      if (time - this.stroke > (standing ? 0.78 : 0.245)) {
        this.stroke = time
        this.ring(p.x, p.z, standing ? 0.41 : 0.62, standing ? 0 : 4)
      }
    } else if (!player.swimming) this.wet = false
    const age = time - this.last
    water.bath.value.set(this.trace.x, this.trace.z, age < 1.81 ? 1 : 0, this.level > 0.01 ? 1 : 0)
    this.drops.visible = age < 0.76
    this.fx.now.value = time
    this.fx.night.value = night
    this.fx.scale.value = renderer.domElement.height
  }
}
