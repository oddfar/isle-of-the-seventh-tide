import * as T from 'three'
import { damp, rng, smooth, toLocal } from '../engine/math'
import type { Climate } from '../story/model'
import { HOUSE } from './atlas'
import { NX, NZ, X0, Z0, STEP } from './terrain'

const vs = /* glsl */ `
attribute vec4 seed;
uniform float time;
uniform float span;
uniform float reduced;
uniform float splash;
uniform sampler2D floorMap;
varying vec2 point;
varying float opacity;
varying float growth;

float roof(vec3 p){
  float c=cos(${HOUSE.yaw}),s=sin(${HOUSE.yaw});
  vec2 local=mat2(c,s,-s,c)*(p.xz-vec2(${HOUSE.x},${HOUSE.z}));
  if(abs(local.x)<4.03&&abs(local.y)<3.54&&p.y<7.31)return .0;
  if(distance(p.xz,vec2(62.1,-17.1))<2.1&&p.y<15.)return .0;
  if(distance(p.xz,vec2(24.,-55.5))<2.6&&p.y<26.)return .0;
  if(distance(p.xz,vec2(51.,5.))<2.34&&p.y<6.2)return .0;
  if(distance(p.xz,vec2(74.,6.))<2.42&&p.y<6.1)return .0;
  if(distance(p.xz,vec2(15.3,-20.3))<2.2&&p.y<5.7)return .0;
  return 1.;
}
void main(){
  point=position.xy;
  float t=time*(1.-reduced*.44);
  vec3 p=vec3(0.);
  if(splash<.5){
    vec3 travel=vec3(1.59+seed.b*.65,-10.9-4.6*seed.a,.35+.72*seed.r);
    vec3 bound=vec3(span,14.,span);
    p=mod(seed.xyz*bound + t*travel-cameraPosition,bound)-bound*.5+cameraPosition;
    float d=distance(cameraPosition,p);
    float cutoff=1.-smoothstep(span*.37,span*.52,d);
    opacity=(.09+.47*seed.y)*cutoff*smoothstep(.71,2.4,d)*roof(p);
    p+=normalize(travel)*position.y*(.105+seed.y*.136);
    vec4 eye=viewMatrix*vec4(p,1.);
    eye.x+=position.x*(.0045+.0013*d);
    gl_Position=projectionMatrix*eye;
    growth=0.;
  }else{
    float life=.61+.34*seed.z;
    float age=fract(t*life+seed.a);
    growth=age;
    vec2 shift=vec2(13.45,7.27)*floor(t*life+seed.a);
    p.xz=mod(seed.xy*span+shift-cameraPosition.xz,span)-span*.5+cameraPosition.xz;
    vec2 coord=((p.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${STEP.toFixed(1)}+.5)/vec2(${NX.toFixed(1)},${NZ.toFixed(1)});
    float y=texture2D(floorMap,clamp(coord,0.,1.)).r*12.-6.;
    if(length((p.xz-vec2(36.5,-16.))/vec2(9.4,7.8))<1.)y=max(y,2.45);
    p.y=max(.067,y+.038);
    opacity=(1.-age)*roof(p)*(1.-smoothstep(.34*span,.53*span,distance(cameraPosition,p)));
    float r=.051+.087*seed.x;
    p.xz+=position.xy*r;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
}`
const fs = /* glsl */ `
uniform float rain;
uniform float night;
uniform float splash;
varying float opacity;
varying float growth;
varying vec2 point;
void main(){
  float a=1.;
  if(splash>.5){
    float d=length(point);
    a=(1.-smoothstep(.053,.21,abs(d-growth*.93)))*.57;
  }else{
    a=(1.-smoothstep(.13,1.,abs(point.x)))*(1.-point.y*point.y);
  }
  gl_FragColor=vec4(mix(vec3(.92,.983,1.),vec3(.48,.82,.97),night),opacity*a*rain);
}`

/** 近景雨线固定在世界坐标中循环，水洼与落地的溅环读取海岛的高程纹理。 */
export class Weather {
  readonly root = new T.Group()
  private t = { value: 0 }
  private light = { value: 0 }
  private weight = { value: 0 }
  private reduced = { value: 0 }
  rain = 0
  mist = 0
  cover = 0
  private built = false
  constructor(
    private floorMap: T.Texture,
    private low: boolean
  ) {
    this.root.name = '云下的雨'
    this.root.visible = false
  }
  private setup() {
    const gen = rng(317)
    for (const splash of [false, true]) {
      const n = splash ? (this.low ? 230 : 580) : this.low ? 1850 : 4280
      const g = new T.BufferGeometry()
      const xy = [],
        seeds = [],
        indices = []
      for (let j = 0; j < n; j++) {
        const s = [gen(), gen(), gen(), gen()]
        const i = j * 4
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
        xy.push(-1, 1, 0, 1, 1, 0, 1, -1, 0, -1, -1, 0)
        for (let k = 0; k < 4; k++) seeds.push(...s)
      }
      g.setAttribute('position', new T.Float32BufferAttribute(xy, 3))
      g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
      g.setIndex(indices)
      const m = new T.ShaderMaterial({
        uniforms: {
          floorMap: { value: this.floorMap },
          time: this.t,
          reduced: this.reduced,
          night: this.light,
          rain: this.weight,
          span: { value: splash ? 19.1 : 23.6 },
          splash: { value: splash ? 1 : 0 },
        },
        vertexShader: vs,
        fragmentShader: fs,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      })
      m.forceSinglePass = true
      const mesh = new T.Mesh(g, m)
      mesh.frustumCulled = false
      mesh.renderOrder = 12
      this.root.add(mesh)
    }
    this.built = true
  }
  update(
    time: number,
    dt: number,
    night: number,
    climate: Climate,
    camera: T.PerspectiveCamera,
    still: boolean,
    snap: boolean
  ) {
    const target = climate === 'rain' ? 1 : 0,
      haze = climate === 'mist' ? 1 : 0
    this.rain = snap ? target : damp(this.rain, target, 3.8, dt)
    this.mist = snap ? haze : damp(this.mist, haze, 3.2, dt)
    const p = camera.position
    const [x, z] = toLocal(p.x, p.z, HOUSE.x, HOUSE.z, HOUSE.yaw)
    this.cover = (1 - smooth(3.21, 4.52, Math.max(Math.abs(x), Math.abs(z) + 0.32))) * (1 - smooth(6.31, 7.8, p.y))
    this.root.visible = this.rain > 0.013
    if (!this.root.visible) return
    if (!this.built) this.setup()
    this.t.value = time
    this.light.value = night
    this.weight.value = this.rain * (still ? 0.58 : 1)
    this.reduced.value = still ? 1 : 0
  }
}
