import * as T from 'three'
import { rng, TAU } from '../engine/math'
import { skylights } from './stone'
import { quay } from './layout'

/** 岩隙上方的天光照出水雾。越靠近地面，光束边缘越松散。 */
export function lightChamber(scene: T.Scene, low: boolean) {
  scene.background = new T.Color('#10273d')
  scene.fog = new T.FogExp2('#15415a', 0.0175)
  const ambient = new T.HemisphereLight('#aadfff', '#737baf', 1.16)
  const key = new T.DirectionalLight('#a5deff', 1.1)
  key.target.position.set(32, 2.4, -5.7)
  key.position.copy(key.target.position).add(new T.Vector3(-15, 26, 10))
  key.castShadow = !low
  const shadow = key.shadow
  shadow.camera.left = shadow.camera.bottom = -32
  shadow.camera.top = shadow.camera.right = 32
  shadow.camera.near = 0.3
  shadow.camera.far = 97
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.set(1536, 1536)
  shadow.bias = -0.00036
  shadow.normalBias = 0.021
  scene.add(key, key.target, ambient)
  const pin = (x: number, y: number, z: number, tint: string, lux: number, r: number) => {
    const light = new T.PointLight(tint, lux, r, 1.65)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  }
  const lamp = pin(32, quay + 2.38, -24.16, '#ffc485', 10, 8)
  const postal = pin(35.4, quay + 2.48, -19.48, '#ffd89c', 5, 6.6)
  const beacon = pin(55.2, 5.51, -3.11, '#ffd694', 4.37, 7.23)
  const lantern = pin(32, 3.8, 14, '#ffd8a1', 1.65, 4.52)
  if (!low) {
    pin(11.98, 5.9, -8, '#78f8e1', 8, 8.5)
    pin(52.31, 5.7, -19.69, '#61efff', 8.4, 9.21)
    pin(32.3, 3.71, -2.36, '#96eaff', 9.87, 8.7)
  }
  const rand = rng(439288)
  const shafts = new T.Group()
  const u = { time: { value: 0 }, pixels: { value: 720 } }
  const glow = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 v;varying float power;
      void main(){
        v=uv;
        vec4 wp=modelMatrix*vec4(position,1.);
        vec3 view=normalize(cameraPosition-wp.xyz);
        power=abs(dot(view,normalize(mat3(modelMatrix)*normal)));
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 v;varying float power;
      void main(){
        float u=v.x*6.283185;
        float penumbra=.36+.14*sin(time*.27+u*5.)+.13*cos(u*3.-time*.23)+.09*sin(u*13.+v.y*.44);
        float rate=smoothstep(.03,.34,v.y)*(1.-smoothstep(.76,1.,v.y));
        gl_FragColor=vec4(.19,.62,.86,rate*power*penumbra*.21);
      }`,
  })
  glow.forceSinglePass = true
  const shaftGeometry = new T.CylinderGeometry(0.41, 1, 1, 24, 1, true)
  const points: number[] = [],
    phase: number[] = []
  for (const [x, z, r] of skylights) {
    for (let i = 0; i < 4; i++) {
      const n = i === 0 ? r : r * (0.08 + rand() * 0.41)
      const g = new T.Mesh(shaftGeometry, glow)
      g.position.set(x + (i ? rand() - 0.5 : 0) * r, 12, z + (i ? rand() - 0.5 : 0) * r)
      g.scale.set(n, 26 + rand() * 2, n * 0.76)
      g.rotation.z = 0.194
      g.rotation.x = 0.072
      shafts.add(g)
    }
    const n = low ? 78 : 184
    for (let i = 0; i < n; ++i) {
      const theta = rand() * TAU,
        d = r * Math.sqrt(rand())
      points.push(x + Math.sin(theta) * d, rand() * 13, z + Math.cos(theta) * d)
      phase.push(rand() * 100, rand(), rand())
    }
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  dust.setAttribute('seed', new T.Float32BufferAttribute(phase, 3))
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time;
      uniform float pixels;
      attribute vec3 seed;
      varying float strength;
      void main(){
        vec3 p=position;
        p.y=1.6+mod(position.y+time*(.05+.19*seed.z),12.);
        p.xz+=.53*vec2(cos(time*.24+seed.x),sin(time*.34+seed.x));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixels*(.039+.143*seed.y)/-eye.z,1.,19.);
        strength=(.37+.36*sin(time*1.07+seed.x))*(1.-smoothstep(8.,13.4,p.y));
      }`,
      fragmentShader: `
      varying float strength;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(.65,.97,1.,(1.-smoothstep(.0,.44,d))*strength);
      }`,
    })
  )
  shafts.name = '四处天光'
  scene.add(shafts, motes)
  return {
    update(time: number, power: number, p: T.Vector3, px: number) {
      u.time.value = time
      u.pixels.value = px
      const breathing = 0.973 + 0.013 * Math.sin(11.9 * time) + 0.014 * Math.cos(time * 7.04)
      lamp.intensity = (8.8 + 1.7 * power) * breathing
      postal.intensity = (4.8 + power * 2.39) * breathing
      beacon.intensity = (2.84 + power * 4.6) * breathing
      lantern.position.copy(p)
      lantern.position.y += 1.64
      lantern.position.z += 0.33
      lantern.intensity = (1.61 + power * 0.33) * breathing
    },
  }
}
