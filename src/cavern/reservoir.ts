import * as T from 'three'
import { clamp, rng, TAU } from '../engine/math'
import { grid, gridSize, prepareFloor, waterHigh } from './layout'

const layerVS = /* glsl */ `
uniform float time;
uniform mat4 reflected;
varying vec3 worldPos;
varying vec4 proj;
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  proj=reflected*vec4(p,1.);
  p.y+=.028*sin(p.x*1.41+time*1.87)+.015*sin(p.z*2.9-time*1.1);
  worldPos=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const layerFS = /* glsl */ `
uniform float time;
uniform float height;
uniform float reflection;
uniform sampler2D hills;
uniform sampler2D reflectionMap;
varying vec3 worldPos;
varying vec4 proj;
float hash(vec2 seed){
  vec3 p=fract(vec3(seed.xyx)*.1147);
  p+=dot(p,p.yzx+31.71);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
  vec2 id=floor(p),u=fract(p);u*=u*(3.-2.*u);
  return mix(mix(hash(id),hash(id+vec2(1.,0.)),u.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),u.x),u.y);
}
void main() {
  vec2 w=worldPos.xz;
  vec3 delta=cameraPosition-worldPos;
  float dist=length(delta);
  vec3 view=normalize(delta);
  vec2 uv=((w+vec2(5.,45.))/.375+.5)/201.;
  float bed=texture2D(hills,clamp(uv,vec2(.0),vec2(1.))).r*12.-4.;
  float depth=max(.0,worldPos.y-bed);
  vec2 ripple=vec2(noise(w*vec2(.86,4.)+vec2(time*.31,time*.62))-.5,noise(w*vec2(1.1,2.4)-vec2(time*.3,time*.77))-.5);
  float caustic=noise(w*vec2(2.4,8.4)+ripple+vec2(.0,time*.89));
  float sheet=smoothstep(.15,2.6,depth+ripple.x*.19);
  vec3 color=mix(vec3(.038,.57,.53),vec3(.014,.142,.233),sheet);
  float spec=pow(max(0.,1.-view.y),2.6);
  vec2 screen=(proj.xy/proj.w)*.5+.5;
  float rim=smoothstep(.005,.04,min(min(screen.x,screen.y),min(1.-screen.x,1.-screen.y)));
  vec2 offset=ripple*vec2(.026,.07)*(.36+.62*spec);
  vec3 mir=pow(max(vec3(.0),texture2D(reflectionMap,screen+offset).rgb),vec3(.4545));
  color=mix(color,mir*vec3(.84,.9,1.02),(.38+.52*spec)*rim*reflection);
  float glimmer=smoothstep(.46,.93,caustic+ripple.y*.54);
  float through=exp(-.009*pow(distance(w,vec2(32.,-4.)),2.));
  color+=vec3(.033,.29,.34)*through*(.24+.43*glimmer+.23*ripple.x);
  float glow=exp(-.52*abs(w.x-32.+ripple.x*2.1)-.054*abs(w.y+16.9))*(.16+1.02*glimmer);
  color+=vec3(.62,.27,.078)*glow;
  color+=vec3(.033,.13,.142)*glimmer*(.31+.47*spec);
  color+=vec3(.19,.27,.25)*smoothstep(.82,.98,caustic+.32*ripple.y);
  float foam=1.-smoothstep(.01,.24,depth+.13*ripple.y);
  color=mix(color,vec3(.64,.94,.88),foam*(.18+.53*glimmer));
  float fall=length((w-vec2(53.08,-20.47))*vec2(.76,1.));
  float spray=1.-smoothstep(.04,3.8,fall+.8*ripple.x);
  color+=vec3(.37,.84,.83)*spray*(.65+glimmer);
  color=mix(color,vec3(.078,.228,.32),smoothstep(24.,63.,dist)*.77);
  gl_FragColor=vec4(color,1.);
}`

/** 通过水面反射视点绘制倒影，斜近平面把水下的栈道和岩壁裁掉。低档只计算水纹。 */
export class Reservoir {
  root = new T.Group()
  private reflection: T.WebGLRenderTarget
  private uniforms
  private mirror = new T.PerspectiveCamera()
  private flip = new T.Matrix4()
  private eye = new T.Vector3()
  private ray = new T.Vector3()
  private cut = new T.Plane()
  private section = new T.Vector4()
  private far = new T.Vector4()
  private drawn = false
  private previous = -1
  constructor(private low: boolean) {
    prepareFloor()
    this.reflection = new T.WebGLRenderTarget(low ? 4 : 640, low ? 4 : 384, { depthBuffer: true })
    const heights = new Uint8Array(grid.length)
    for (let i = 0; i < heights.length; i++) heights[i] = Math.round(255 * clamp((grid[i] + 4) / 12))
    const tex = new T.DataTexture(heights, gridSize, gridSize, T.RedFormat)
    tex.minFilter = tex.magFilter = T.LinearFilter
    tex.needsUpdate = true
    this.uniforms = {
      time: { value: 0 },
      height: { value: waterHigh },
      reflection: { value: 0 },
      reflected: { value: this.flip },
      hills: { value: tex },
      reflectionMap: { value: this.reflection.texture },
    }
    const model = new T.PlaneGeometry(90, 90, 120, 120).rotateX(-Math.PI / 2)
    const plane = new T.Mesh(
      model,
      new T.ShaderMaterial({ vertexShader: layerVS, fragmentShader: layerFS, uniforms: this.uniforms })
    )
    plane.position.set(32, 0, -7)
    plane.name = '碧水镜面'
    this.root.add(plane)
  }
  update(time: number, level: number, renderer: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera) {
    this.root.position.y = level
    const u = this.uniforms
    u.time.value = time
    u.height.value = level
    if (this.low || cam.position.y < level + 0.05) {
      u.reflection.value = 0
      return
    }
    const m = this.mirror
    // 静止镜头可以复用上一次倒影。移动时才同步更新，避免低帧率下出现两层方向差。
    cam.getWorldDirection(this.ray)
    if (
      this.drawn &&
      this.eye.distanceToSquared(cam.position) < 0.00015 &&
      Math.abs(m.rotation.y + cam.rotation.y) < 0.0001 &&
      time - this.previous < 0.055
    )
      return
    this.drawn = true
    this.previous = time
    this.eye.copy(cam.position)
    m.position.copy(cam.position)
    m.position.y = level * 2 - cam.position.y
    m.up.setFromMatrixColumn(cam.matrixWorld, 1)
    m.up.x *= -1
    m.up.z *= -1
    this.ray.y *= -1
    m.lookAt(this.ray.add(m.position))
    m.updateMatrixWorld()
    m.projectionMatrix.copy(cam.projectionMatrix)
    this.flip.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse)
    const clip = this.cut.setComponents(0, 1, 0, -level + 0.044).applyMatrix4(m.matrixWorldInverse)
    const v = this.section.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    const p = m.projectionMatrix.elements
    this.far.set((Math.sign(v.x) + p[8]) / p[0], (Math.sign(v.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
    v.multiplyScalar(2 / v.dot(this.far))
    p[2] = v.x
    p[6] = v.y
    p[10] = v.z + 1 - 0.004
    p[14] = v.w
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert()
    const before = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    this.root.visible = false
    renderer.shadowMap.autoUpdate = false
    try {
      renderer.setRenderTarget(this.reflection)
      renderer.render(scene, m)
    } finally {
      renderer.setRenderTarget(before)
      renderer.shadowMap.autoUpdate = auto
      this.root.visible = true
    }
    u.reflection.value = 1
  }
}

/** 瀑布按重力方向不断拉成长丝，落水后形成一圈小水珠。 */
export function cascade(low: boolean) {
  const rand = rng(3141),
    root = new T.Group(),
    count = low ? 170 : 378
  const uniforms = { time: { value: 0 }, low: { value: waterHigh }, px: { value: 720 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 v;
      varying float mist;
      uniform float time;
      uniform float low;
      void main(){
        v=uv;
        float fall=1.-v.y;
        vec3 p=position;
        p.y=low+v.y*(16.8-low);
        p.z+=fall*.51+sin(v.x*12.+time+fall*2.)*.064;
        p.x+=sin(fall*5.+v.x*19.+time*2.)*.052;
        p.z+=fall*fall*1.12*(v.x-.5);
        mist=.7+.3*sin(v.x*43.2+time*.41);
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying float mist;
      varying vec2 v;
      uniform float time;
      void main(){
        float x=v.x,y=sqrt(max(.0,1.-v.y));
        float a=sin(72.*x+7.86*sin(x*24.+time*.42)+y*.87);
        float b=sin(92.*y-time*13.72+sin(x*161.));
        float k=.4+.2*a+.13*sin(x*251.)+.15*a*b;
        float edge=smoothstep(.0,.13,x)*(1.-smoothstep(.88,.987,x));
        float weight=smoothstep(.01,.12,v.y)*(1.-smoothstep(.84,1.,v.y));
        gl_FragColor=vec4(.34,.79,.92,(k+.16)*edge*weight*mist*.54);
      }`,
  })
  shader.forceSinglePass = true
  for (let i = 0; i < 3; i++) {
    const drop = new T.Mesh(new T.PlaneGeometry(2.2 + i * 0.34, 16, 27, 17), shader)
    drop.position.set(53.8 + i * 0.35, 0, -20.74 - i * 0.3)
    drop.rotation.y = -1.145 + i * 0.226
    drop.frustumCulled = false
    root.add(drop)
  }
  const geo = new T.BufferGeometry(),
    grains = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    grains[i * 3] = rand()
    grains[i * 3 + 1] = rand() * TAU
    grains[i * 3 + 2] = rand()
  }
  geo.setAttribute('position', new T.BufferAttribute(grains, 3))
  const specks = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time;uniform float low;uniform float px;
      varying float brightness;
      void main(){
        float j=position.z;
        float f=fract(time*(.52+j*.62)+position.x);
        vec3 p=vec3(53.23,low+.09,-20.61);
        p.xz+=vec2(cos(position.y),sin(position.y))*(.44+f*(.65+j*1.4));
        p.y+=f*(1.-f)*(3.1+8.*j);
        if(mod(position.y,1.)>.47)p.y+=3.8*f;
        brightness=.52*sin(f*3.141592);
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(px*.14/(-eye.z),1.,21.);
      }`,
      fragmentShader: `
      varying float brightness;
      void main(){gl_FragColor=vec4(.64,.95,1.,brightness*(1.-smoothstep(.01,.48,length(gl_PointCoord-.5))));}
    `,
    })
  )
  specks.frustumCulled = false
  root.add(specks)
  return {
    root,
    update(time: number, y: number, px: number) {
      uniforms.time.value = time
      uniforms.low.value = y
      uniforms.px.value = px
    },
  }
}
