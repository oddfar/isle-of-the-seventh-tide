import * as T from 'three'
import { smooth } from '../engine/math'
import { cumulus } from './cumulus'
import { createWater } from './water'

const domeVS = /* glsl */ `
varying vec3 ray;
void main(){
  ray=position;
  gl_Position=projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
  gl_Position.z=gl_Position.w*.999999;
}`
const domeFS = /* glsl */ `
varying vec3 ray;
uniform vec3 horizon;
uniform vec3 mid;
uniform vec3 high;
uniform vec3 light;
uniform float time;
uniform float night;
uniform float sunset;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float stratus(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
}
void main() {
  vec3 dir=normalize(ray);
  float h=max(0.,dir.y);
  vec3 sky=mix(horizon,mid,smoothstep(.0,.306,h));
  sky=mix(sky,high,smoothstep(.15,.83,h));
  float d=distance(dir,light);
  // 高空薄云留下大块蓝天，月光下只留一道几乎不可见的亮边。
  if(h>.06 && h<.84){
    vec2 p=dir.xz/(h+.08)*vec2(.88,3.8)+vec2(time*.004,-time*.005);
    float v=.58*stratus(p)+.29*stratus(p*2.7)+.13*stratus(p*5.7);
    float cloud=smoothstep(.57,.84,v)*smoothstep(.06,.32,h)*(1.-smoothstep(.42,.84,h));
    sky+=mix(vec3(.21,.142,.078),vec3(.029,.044,.063),night)*cloud;
  }
  if(night>.01) {
    vec2 grid=dir.xz/(dir.y+.82)*280.;
    vec2 id=floor(grid);
    float dice=hash(id);
    vec2 local=fract(grid)-vec2(.26+.48*hash(id+.73),.26+.48*hash(id+1.4));
    float speck=1.-smoothstep(.0,.18,length(local));
    float stars=step(.972,dice)*speck*(.65+.35*sin(dice*1442.+time*1.6));
    sky+=stars*vec3(.85,.96,1.)*night*smoothstep(.02,.23,h);
    sky+=vec3(.27,.53,.78)*exp(-d*10.4)*night;
  }
  vec3 halo=mix(vec3(1.,.96,.69),vec3(.78,.93,1.),night);
  sky+=halo*exp(-d*4.8)*.29*(1.-night);
  sky+=vec3(.39,.17,.025)*exp(-d*1.5)*sunset;
  float radius=mix(.035,.047,night);
  vec3 disk=mix(vec3(1.,.99,.91),vec3(.84,.96,1.),night);
  disk-=vec3(.035,.031,.023)*night*(hash(floor(dir.xy*80.))+.4);
  sky=mix(sky,disk,1.-smoothstep(radius-.0008,radius+.0008,d));
  gl_FragColor=vec4(sky,1.);
}`

function rgb(target: T.Vector3, day: number[], dusk: number[], night: number[], a: number, b: number) {
  target.set(...(day as [number, number, number]))
  target.lerp(new T.Vector3(...(dusk as [number, number, number])), a)
  target.lerp(new T.Vector3(...(night as [number, number, number])), b)
}
const blendColor = (c: T.Color, day: string, dusk: string, dark: string, a: number, b: number) =>
  c.set(day).lerp(new T.Color(dusk), a).lerp(new T.Color(dark), b)

/** 天色从 0 的晴日经 0.5 的夕照走到 1 的深夜。云与天空跟随视点，岛石固定在世界里。 */
export function createSky(scene: T.Scene, renderer: T.WebGLRenderer) {
  const water = createWater()
  scene.add(water.root)
  const fog = new T.FogExp2('#b1dafa', 0.006)
  scene.fog = fog
  const uniforms = {
    horizon: { value: new T.Vector3() },
    mid: { value: new T.Vector3() },
    high: { value: new T.Vector3() },
    light: { value: new T.Vector3() },
    time: { value: 0 },
    night: { value: 0 },
    sunset: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(180, 32, 20),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: domeVS,
      fragmentShader: domeFS,
      side: T.BackSide,
      depthWrite: false,
    })
  )
  dome.frustumCulled = false
  dome.renderOrder = -5
  const veil = cumulus()
  scene.add(dome, veil)
  const ambient = new T.HemisphereLight('#fffaff', '#b6cbff', 1.7)
  const sun = new T.DirectionalLight('#fff1d2', 2.2)
  sun.castShadow = true
  const s = sun.shadow
  s.mapSize.set(2048, 2048)
  s.camera.left = -21
  s.camera.right = 21
  s.camera.top = 21
  s.camera.bottom = -21
  s.camera.near = 0.7
  s.camera.far = 108
  s.camera.updateProjectionMatrix()
  s.bias = -0.00032
  s.normalBias = 0.023
  s.radius = 2
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(sun, sun.target, ambient)
  const dir = new T.Vector3(),
    focus = new T.Vector3(),
    sunPos = new T.Vector3()
  let prev = -1,
    lastRain = -1,
    lastMist = -1
  const overcast = new T.Vector3(),
    stormTone = new T.Color()
  function update(time: number, phase: number, camera: T.PerspectiveCamera, target: T.Vector3, rain = 0, mist = 0) {
    const night = smooth(0.49, 0.95, phase),
      dusk = smooth(0.04, 0.5, phase) * (1 - smooth(0.5, 0.8, phase))
    const u = uniforms
    if (
      Math.abs(prev - phase) > 0.00008 ||
      Math.abs(rain - lastRain) > 0.00028 ||
      Math.abs(mist - lastMist) > 0.00028
    ) {
      prev = phase
      lastMist = mist
      lastRain = rain
      u.night.value = night
      u.sunset.value = dusk
      rgb(u.horizon.value, [0.74, 0.884, 0.996], [1, 0.762, 0.544], [0.116, 0.181, 0.314], dusk, night)
      rgb(u.mid.value, [0.29, 0.666, 0.975], [0.791, 0.506, 0.578], [0.04, 0.074, 0.166], dusk, night)
      rgb(u.high.value, [0.076, 0.36, 0.83], [0.217, 0.264, 0.51], [0.008, 0.016, 0.06], dusk, night)
      u.light.value
        .set(-0.6, 0.88, 0.42)
        .lerp(new T.Vector3(-0.84, 0.182, -0.46), dusk)
        .lerp(new T.Vector3(-0.23, 0.363, -0.96), night)
        .normalize()
      water.uniforms.night.value = night
      water.uniforms.sunset.value = dusk
      water.uniforms.skyEdge.value.copy(u.horizon.value)
      water.uniforms.shine.value.copy(u.light.value)
      blendColor(veil.material.color, '#ffffff', '#ffbf9e', '#1a2c4a', dusk, night)
      blendColor(fog.color, '#b3dafe', '#ffc595', '#223858', dusk, night)
      fog.density = 0.00595 + dusk * 0.00285 + night * 0.018
      blendColor(ambient.color, '#fffaff', '#ffdfd4', '#94bcfb', dusk, night)
      blendColor(ambient.groundColor, '#b6cbff', '#8391d1', '#61659a', dusk, night)
      ambient.intensity = 1.7 - 0.39 * dusk - 0.87 * night
      blendColor(sun.color, '#fff1d2', '#ffad69', '#83cbff', dusk, night)
      sun.intensity = 2.2 + 0.22 * dusk - 1.11 * night
      const veilWeight = 0.45 * rain + 0.7 * mist
      water.uniforms.haze.value = mist + 0.21 * rain
      if (veilWeight > 0.0001) {
        rgb(overcast, [0.66, 0.787, 0.855], [0.842, 0.685, 0.619], [0.104, 0.198, 0.268], dusk, night)
        blendColor(stormTone, '#a5c4d4', '#d2a99e', '#1b3544', dusk, night)
        u.horizon.value.lerp(overcast, veilWeight)
        u.mid.value.lerp(overcast, veilWeight)
        u.high.value.lerp(overcast, veilWeight * 0.92)
        water.uniforms.skyEdge.value.copy(u.horizon.value)
        fog.density += 0.0073 * rain + 0.028 * mist
        fog.color.lerp(stormTone, veilWeight)
        veil.material.color.lerp(stormTone, veilWeight)
        ambient.intensity *= 1 - 0.098 * mist
        sun.intensity *= 1 - 0.45 * rain - 0.61 * mist
      }
      dir.copy(u.light.value).setY(Math.max(0.43, u.light.value.y)).normalize()
    }
    u.time.value = water.uniforms.clockTime.value = time
    veil.position.copy(camera.position)
    veil.rotation.y = 0.00092 * time
    // 将阴影投影范围吸附到纹素，平移镜头时减少细小树叶闪烁。
    const step = 42 / s.mapSize.width
    focus
      .copy(target)
      .multiplyScalar(1 / step)
      .round()
      .multiplyScalar(step)
    sunPos.copy(focus).addScaledVector(dir, 51)
    sun.position.copy(sunPos)
    sun.target.position.copy(focus)
  }
  return { update, sun, ambient, water, fog, clouds: veil, skyLight: uniforms.light.value }
}
