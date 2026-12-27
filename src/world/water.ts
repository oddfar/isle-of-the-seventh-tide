import * as T from 'three'
import { archStones, gate, gateYaw } from '../marine/chart'
import { clamp } from '../engine/math'
import { LAKE, PIER_YAW } from './atlas'
import { field, NX, NZ, X0, Z0, STEP } from './terrain'

const waterVS = /* glsl */ `
uniform float clockTime;
uniform float lake;
varying vec3 worldPos;
varying float swell;
void main(){
  vec3 p = (modelMatrix*vec4(position,1.)).xyz;
  float t=clockTime;
  float a=sin(dot(p.xz,vec2(.72,.19))+t*1.35);
  float b=sin(dot(p.xz,vec2(-.45,1.9))-t*1.65);
  float c=sin(dot(p.xz,vec2(.16,.42))+t*.72);
  swell=.041*a+.021*b+.054*c;
  p.y+=swell*(1.-.7*lake)+.012;
  worldPos=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const waterFS = /* glsl */ `
uniform float clockTime;
uniform float lake;
uniform float night;
uniform float sunset;
uniform float haze;
uniform sampler2D echoMap;
uniform mat4 echoProject;
uniform float echoWeight;
uniform float echoHeight;
uniform sampler2D elevations;
uniform sampler2D reef;
uniform sampler2D firstFace;
uniform sampler2D laterFace;
uniform sampler2D passengers;
uniform sampler2D anglerFish;
uniform vec4 anglerWater;
uniform vec2 quay;
uniform vec3 memory;
uniform vec4 packet;
uniform vec4 bath;
uniform vec4 ripples[10];
uniform vec4 breaker;
uniform vec4 vessel;
uniform vec4 procession;
uniform vec2 pixelSize;
uniform vec3 skyEdge;
uniform vec3 shine;
varying vec3 worldPos;
varying float swell;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float valueNoise(vec2 p){
  vec2 i=floor(p); vec2 u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float facets(vec2 p){
  p.x+=p.y*.45;
  vec2 cell=floor(p),u=fract(p);
  float a=hash(cell), b=hash(cell+vec2(1,0)),c=hash(cell+vec2(0,1)),d=hash(cell+1.);
  return u.x+u.y<1.?a*(1.-u.x-u.y)+b*u.x+c*u.y:d*(u.x+u.y-1.)+b*(1.-u.y)+c*(1.-u.x);
}
float cellEdge(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  float d1=9., d2=9.;
  for(int j=-1;j<=1;++j) for(int k=-1;k<=1;++k) {
    vec2 g=vec2(float(j),float(k));
    vec2 seed=vec2(hash(i+g),hash(i+g+73.2));
    vec2 r=g+.51+.38*sin(6.283*seed+clockTime*.8)-f;
    float d=dot(r,r);d2=min(d2,max(d1,d));d1=min(d1,d);
  }
  return sqrt(d2)-sqrt(d1);
}
void main() {
  vec2 p=worldPos.xz;
  vec3 toView=cameraPosition-worldPos;
  float dist=length(toView);
  vec3 view=normalize(toView);
  float t=clockTime;
  vec2 uv=((p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${STEP.toFixed(1)}+.5)/vec2(${NX.toFixed(1)},${NZ.toFixed(1)});
  float bed=texture2D(elevations, clamp(uv,.0,1.)).r*12.-6.;
  float depth=max(.0,worldPos.y-bed);
  if(lake>.5 && (length((p-vec2(${LAKE.x.toFixed(1)},${LAKE.z.toFixed(1)}))/vec2(9.4,7.8))>1.16))discard;
  float a=facets(p*vec2(.56,1.6)+vec2(-.12*t,t*.38));
  float b=facets(p*vec2(.84,.72)+vec2(t*.3,t*.055));
  float r=valueNoise(p*vec2(1.7,5.7)+vec2(t*.35,t*.78));
  float z=a*.46+b*.34+.2*r;
  float grain=valueNoise(p*vec2(4.6,21.)+vec2(.17*t,1.11*t));
  float shore=clamp(depth*.68+z*.22,0.,1.);
  vec3 lagoon=mix(vec3(.48,.91,.85),vec3(.038,.72,.77),shore);
  vec3 blue=mix(vec3(.018,.54,.79),vec3(.036,.278,.65),smoothstep(8.,65.,dist));
  vec3 sea=mix(lagoon,blue,smoothstep(.75,4.6,depth+z*.85));
  sea=mix(sea,mix(vec3(.31,.82,.69),vec3(.025,.415,.56),smoothstep(.0,1.65,depth)),lake*.86);
  sea+=vec3(.115,.12,.1)*(z-.48)*1.95+vec3(.038,.044,.027)*swell*6.;
  float glancing=pow(1.-clamp(view.y,.0,1.),3.);
  vec3 normal=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
  normal=normalize(normal+vec3((a-.5)*.24,0.,(b-.5)*.21+(r-.5)*.13));
  float f=max(0.,dot(normal,normalize(view+shine)));
  float ray=max(.0,dot(-normalize(view.xz),normalize(shine.xz)));
  float path=pow(ray,36.)*smoothstep(.40,.81,z);
  sea=mix(sea,vec3(.67,.89,1.),glancing*(.08+.14*z));
  sea=mix(sea,vec3(.53,.43,.63)+vec3(.56,.36,.19)*path,.6*sunset);
  vec3 dark=mix(vec3(.015,.204,.28),vec3(.025,.065,.166),smoothstep(.1,3.,depth));
  sea=mix(sea,dark+vec3(.17,.43,.54)*path+vec3(.025,.055,.076)*z,night);
  if(echoWeight>.01 && abs(worldPos.y-echoHeight)<.35 && dist<126.) {
    vec4 reflected=echoProject*vec4(p.x,echoHeight,p.y,1.);
    vec2 sampleUV=reflected.xy*.5/max(.03,reflected.w)+.5;
    float shift=1.-.62*lake;
    float feather=smoothstep(.005,.048,min(min(sampleUV.x,1.-sampleUV.x),min(sampleUV.y,1.-sampleUV.y)));
    sampleUV+=vec2(.016*(a-.5)+.013*(grain-.5),.084*(b-.5)+.068*(r-.5)+.031*swell)*shift;
    vec4 pigment=texture2D(echoMap,sampleUV);
    vec3 bounced=pigment.rgb*mix(vec3(.81,.95,1.),vec3(.69,.86,.92),night);
    float amount=mix(.29,.64,smoothstep(.04,.64,glancing))*(.86+.25*r);
    amount=mix(amount,.51+.16*glancing,lake);
    amount*=smoothstep(.032,.59,depth)*feather*echoWeight*(1.-smoothstep(68.,126.,dist)*.68);
    sea=mix(sea,bounced+vec3(.004,.045,.089),pigment.a*amount);
  }
  float sparkle=smoothstep(.708,.82,.31*a+.2*b+.26*r+.23*grain)*(.27+glancing*.64);
  float streak=smoothstep(.56,.72,a)*smoothstep(.62,.74,b)*.37;
  float glint=pow(f,195.)*.91+sparkle+streak+path*.64;
  glint*=mix(.67,1.,smoothstep(.0,12.,dist));
  sea=mix(sea,mix(vec3(1.,.992,.91),vec3(.61,.91,1.),night),min(1.,glint*(1.-.68*night)));
  if(depth<2.8 && dist<64.){
    float caustic=(1.-smoothstep(.018,.094,cellEdge(p*1.18+z*.27)))*smoothstep(.07,.55,depth)*(1.-smoothstep(1.1,2.7,depth));
    sea+=vec3(.24,.27,.25)*caustic*(.55+.45*r)*(1.-night*.78);
    float crest=sin(9.6*depth+t*2.2+z*2.8);
    float wash=(1.-smoothstep(.04,.31,depth))*(.53+r*.54);
    float foam=smoothstep(.54,.91,crest+z*.48-.22)*(1.-smoothstep(.08,1.36,depth));
    float bubbles=1.-smoothstep(.05,.21,cellEdge(p*2.6+z*.62));
    float white=clamp(wash+foam*(.44+bubbles*.64)+bubbles*.48*(1.-smoothstep(.08,.51,depth)),0.,1.);
    sea=mix(sea,mix(vec3(.99,1.,1.),vec3(.33,.64,.78),night),white*(1.-.64*lake));
  }
  if(lake<.5){
    float c=cos(${PIER_YAW}),s=sin(${PIER_YAW});
    vec2 pl=mat2(c,s,-s,c)*(p+vec2(4.6,12.7));
    float jetty=max(max(-10.14-pl.x,pl.x-.1),abs(pl.y)-1.22);
    sea*=.77+.23*smoothstep(-.4,.48,jetty);
    float shadow=length((pl-vec2(-9.45,2.38))/vec2(2.42,.97));
    sea*=.71+.29*smoothstep(.86,1.3,shadow);
  }
  sea=mix(sea,skyEdge,smoothstep(42.,260.,dist)*.81+smoothstep(90.,310.,dist)*.19);
  if(lake<.5 && distance(p,vec2(${gate[0].toFixed(2)},${gate[1].toFixed(2)}))<51.){
    vec2 delta=p-vec2(${gate[0].toFixed(2)},${gate[1].toFixed(2)});
    float c=cos(${gateYaw}),s=sin(${gateYaw});
    vec2 lane=vec2(c*delta.x-s*delta.y,s*delta.x+c*delta.y);
    float edge=texture2D(reef,(lane+vec2(48.,32.))/vec2(80.,64.)).r*11.-2.;
    float roof=(1.-smoothstep(4.7,9.,abs(lane.y+.75)))*(1.-smoothstep(7.,10.,abs(lane.x-1.42)));
    sea*=1.-roof*.24;
    if(edge<7.8){
      float damp=1.-smoothstep(.0,7.8,edge);
      sea=mix(sea,mix(vec3(.019,.63,.684),vec3(.024,.156,.186),night),damp*.67);
      float rim=edge+(.45-z)*1.02+.14*sin(clockTime*2.+r*5.);
      float lather=1.-smoothstep(.19,1.52,rim);
      float fizz=(1.-smoothstep(.015,.16,cellEdge(p*2.7+z*.28)));
      float roll=smoothstep(.72,.99,.54+.46*sin(rim*4.86+clockTime*2.74))*(1.-smoothstep(.0,3.8,rim));
      sea=mix(sea,mix(vec3(.94,1.,1.),vec3(.24,.54,.67),night),clamp((lather*(.53+.67*fizz)+roll*(.2+.67*fizz))*(.51+.65*r),0.,1.));
    }
  }
  if(lake<.5 && packet.w>.003 && distance(p,packet.xy)<24.){
    vec2 d=p-packet.xy;
    d.x+=d.y*.054;
    float hull=length(d/vec2(3.21,12.41));
    float lobe=abs(d.x)-3.4-(d.y+2.)*.18;
    float wash=(1.-smoothstep(.15,.83,abs(lobe)+.43*z))*smoothstep(-2.,8.,d.y)*(1.-smoothstep(14.,21.,d.y));
    float side=(1.-smoothstep(.011,.19,abs(hull-1.+.11*(z-.5))))*.85;
    float froth=clamp(side+wash*packet.z*.39,0.,1.)*(.46+.76*sin(19.*z));
    float light=exp(-.51*abs(abs(d.x)-3.2))*smoothstep(.21,.7,z)*(1.-smoothstep(6.,10.,abs(d.y)));
    sea+=packet.w*(vec3(.11,.35,.37)*froth+vec3(.73,.41,.13)*light);
  }
  if(procession.w>0. && distance(p,procession.xy)<31.){
    vec2 delta=p-procession.xy;
    float c=cos(procession.z),s=sin(procession.z);
    vec2 lamp=vec2(c*delta.x-s*delta.y,s*delta.x+c*delta.y);
    float lengthwise=1.-smoothstep(17.,23.,abs(lamp.y));
    float lobe=abs(abs(lamp.x+.26*sin(lamp.y*1.37+t)+z*.74)-4.18);
    float sparkle=pow(clamp(.57+z*.87+sin(lamp.y*3.1+t*.7)*.4,0.,1.),2.);
    sea+=vec3(1.,.51,.115)*(.16+.48*sparkle)*lengthwise*exp(-1.61*lobe)*procession.w;
  }
  if(lake<.5 && distance(p,vessel.xy)<6.){
    vec2 delta=p-vessel.xy;
    float c=cos(vessel.z),s=sin(vessel.z);
    vec2 local=mat2(c,-s,s,c)*delta;
    float hull=length(local/vec2(1.13,2.83));
    sea*=.73+.27*smoothstep(.72,1.34,hull);
    float foam=(1.-smoothstep(.032,.19,abs(hull-.96+z*.15)))*smoothstep(.19,.62,a);
    sea=mix(sea,mix(vec3(.78,1.,1.),vec3(.24,.57,.72),night),foam*(.5+.044*vessel.w));
  }
  // 仅在垂钓时，用鱼本身的关节和颜色投影到水下，浮上水面的部分仍由场景深度决定。
  if(anglerWater.z>.001 && abs(anglerWater.w-lake)<.4 && distance(p,anglerWater.xy)<4.4){
    vec2 sampleUV=gl_FragCoord.xy/pixelSize;
    vec2 refractUV=sampleUV+vec2(z-.5,r-.5)*vec2(.0045,.003);
    vec4 swimmer=texture2D(anglerFish,refractUV);
    vec3 fishColor=pow(max(swimmer.rgb,vec3(0.)),vec3(.54))*vec3(.64,.87,.94);
    sea=mix(sea,fishColor,swimmer.a*anglerWater.z*(.78-.13*smoothstep(.03,.16,abs(z-.41))));
  }
  // 入水时的白边由划水位置和时间驱动。手离开后水环留在原处。
  if(bath.z>0. && abs(bath.w-lake)<.4 && distance(p,bath.xy)<6.8){
    float white=0.;
    float wave=0.;
    float noise=cellEdge(p*4.4+vec2(z*.36,.08*t));
    for(int i=0;i<10;i++){
      vec4 q=ripples[i];
      float age=t-q.z;
      if(age<0. || age>1.82 || q.w<.001)continue;
      float ring=distance(p,q.xy);
      float radius=(.071+age*(1.44-age*.29))*(.63+.32*q.w);
      float delta=ring-radius+(a-.41)*.089+(z-.38)*.071;
      float level=q.w*(1.-smoothstep(.0,1.8,age));
      wave+=cos(delta*32.)*exp(-abs(delta)*8.9)*level;
      float bubbles=(1.-smoothstep(.022,.24,noise));
      white+=level*((1.-smoothstep(.014,.083,abs(delta)))*(.23+.75*bubbles)+
        (1.-smoothstep(.09,.53,ring))*(1.-smoothstep(.035,.49,age))*(.44+.46*bubbles));
    }
    sea+=vec3(.039,.108,.13)*wave;
    sea=mix(sea,mix(vec3(.91,.995,1.),vec3(.29,.76,.93),night),clamp(white,0.,.94));
  }
  if(breaker.z>.001){
    vec2 d=p-breaker.xy;
    float surge=sin((length(d)-breaker.w*1.66)*8.4-z*4.);
    float breakerMask=smoothstep(.12,1.,surge)*(1.-smoothstep(.41,2.7,length(d)));
    float foam=1.-smoothstep(.11,.42,cellEdge(p*4.51+z*.44));
    sea=mix(sea,vec3(.98,1.,1.),breakerMask*breaker.z*(.68+foam*.32));
  }
  if(lake>.5 && memory.x>.5){
    vec2 screen=gl_FragCoord.xy/pixelSize;
    vec2 framed=(screen-vec2(.5,.546))*vec2(pixelSize.x/pixelSize.y,1.);
    float ring=length(framed);
    float pulse=sin(ring*68.-t*4.4);
    vec2 delta=vec2(.011*(z-.5)+.0034*sin(t*2.7+framed.y*106.),(a-.5)*.013);
    delta+=normalize(framed+vec2(.0001))*pulse*(.0015+.0081*memory.z);
    vec2 sampleUV=framed*vec2(-1.,1.)+.5+delta;
    vec4 portrait=mix(texture2D(firstFace,sampleUV),texture2D(laterFace,sampleUV),memory.y);
    float mask=portrait.a*(1.-smoothstep(.316,.511,ring));
    vec3 face=pow(max(portrait.rgb,vec3(.0)),vec3(.4545));
    vec3 wash=mix(vec3(.094,.42,.49),vec3(.045,.157,.29),night);
    vec3 tint=mix(vec3(.87,.982,1.),vec3(.69,.965,.995),memory.y);
    vec3 glass=mix(sea,wash,.65);
    glass=mix(glass,face*tint,.83*mask)+vec3(.019,.032,.046)*pulse*.55;
    glass+=vec3(.43,.73,.77)*smoothstep(.955,.997,pulse+delta.y)*(1.-smoothstep(.28,.65,ring))*(.048+.103*memory.z);
    sea=mix(sea,glass,.93);
  }
  if(lake<.5 && quay.x>.001){
    vec2 sampleUV=gl_FragCoord.xy/pixelSize;
    vec2 warp=vec2(z-.51,r-.5)*vec2(.014,.011);
    warp.x+=.0017*sin(47.*sampleUV.y+.88*t+7.13*z);
    vec2 polar=sampleUV-vec2(.5,.57);
    float width=length(polar*vec2(pixelSize.x/pixelSize.y,1.));
    float echo=sin(width*71.-t*5.+z*8.);
    warp+=normalize(polar+vec2(.0001))*(.0011+.0029*quay.y)*echo;
    vec4 portrait=texture2D(passengers,sampleUV+warp);
    vec3 tide=mix(vec3(.015,.237,.32),vec3(.012,.091,.143),night);
    float edge=length((sampleUV-vec2(.5,.52))*vec2(.9,1.));
    float opacity=quay.x*(1.-smoothstep(.41,.84,edge));
    float tideLight=pow(max(0.,.77*z+.45*r),4.);
    vec3 under=mix(sea,tide+vec3(.03,.16,.16)*tideLight,.76);
    vec3 people=pow(max(portrait.rgb,vec3(0.)),vec3(.55))*vec3(.69,.86,.92);
    under=mix(under,people+vec3(.005,.056,.069)+vec3(.049,.064,.13)*tideLight,portrait.a*.95);
    float coastLight=(1.-smoothstep(.0,.046,cellEdge(p*2.36+vec2(z,.54*r))))*(.18+.82*smoothstep(.31,.9,r));
    under+=vec3(.082,.3,.28)*coastLight*(.18+portrait.a*.2);
    under+=vec3(.13,.22,.28)*smoothstep(.54,.91,z*.72+grain*.38)*(.35+.65*max(0.,echo));
    under+=vec3(.11,.29,.26)*pow(clamp(glint,0.,1.),1.84);
    sea=mix(sea,under,opacity);
  }
  sea=mix(sea,skyEdge,haze*smoothstep(3.,68.,dist));
  gl_FragColor=vec4(sea,1.);
}`

// 岩石边缘到深水的距离只在加载时计算一次。水线与引航使用同一份礁石坐标。
function reefDistance() {
  const size = 320,
    rows = 256
  const data = new Uint8Array(size * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) * 0.25 - 48,
        v = (j + 0.5) * 0.25 - 32
      let d = Math.max(7.7 - Math.abs(u), Math.abs(v) - 5.34, Math.abs(u) - 19)
      for (const [x, z, r] of archStones) {
        if (Math.abs(x - u) > r + 11 || Math.abs(z - v) > r + 11) continue
        d = Math.min(d, Math.hypot(u - x, v - z) - r * 0.942)
      }
      data[j * size + i] = Math.round(255 * clamp((d + 2) / 11))
    }
  const tex = new T.DataTexture(data, size, rows, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

/** 通过同一份地势采样生成近岸白沫，水位升落时白线沿沙坡往返。 */
export function createWater() {
  const values = new Uint8Array(NX * NZ)
  field.ground.forEach((v, i) => {
    values[i] = Math.round(clamp((v + 6) / 12) * 255)
  })
  const tex = new T.DataTexture(values, NX, NZ, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  const root = new T.Group()
  const uniforms = {
    clockTime: { value: 0 },
    night: { value: 0 },
    sunset: { value: 0 },
    elevations: { value: tex },
    reef: { value: reefDistance() },
    skyEdge: { value: new T.Vector3() },
    shine: { value: new T.Vector3() },
    echoMap: { value: null as T.Texture | null },
    echoProject: { value: new T.Matrix4() },
    echoHeight: { value: 0 },
    echoWeight: { value: 0 },
    haze: { value: 0 },
    passengers: { value: null as T.Texture | null },
    quay: { value: new T.Vector2() },
    anglerWater: { value: new T.Vector4() },
    anglerFish: { value: null as T.Texture | null },
    firstFace: { value: null as T.Texture | null },
    laterFace: { value: null as T.Texture | null },
    packet: { value: new T.Vector4() },
    bath: { value: new T.Vector4() },
    ripples: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, -12, 0)) },
    procession: { value: new T.Vector4() },
    vessel: { value: new T.Vector4(90.86, 3.8, 0, 0) },
    breaker: { value: new T.Vector4() },
    memory: { value: new T.Vector3() },
    pixelSize: { value: new T.Vector2(1, 1) },
  }
  function sheet(lake: boolean) {
    const size = lake ? 26 : 760,
      div = lake ? 48 : 244
    const g = new T.PlaneGeometry(size, size, div, div)
    g.rotateX(-Math.PI / 2)
    if (!lake) {
      // 将顶点集中在岸边，远海只需要极少三角形。
      const a = g.getAttribute('position')
      const spread = (p: number) => {
        const d = Math.abs(p) / 380
        return Math.sign(p) * (126 * d + 254 * d ** 7)
      }
      for (let i = 0; i < a.count; ++i) a.setXYZ(i, spread(a.getX(i)), 0, spread(a.getZ(i)))
    }
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: waterVS,
        fragmentShader: waterFS,
        uniforms: { ...uniforms, lake: { value: lake ? 1 : 0 } },
      })
    )
    mesh.position.set(lake ? LAKE.x : 36, lake ? LAKE.y : 0, lake ? LAKE.z : -5)
    mesh.renderOrder = 2
    mesh.name = lake ? '停针湖' : '环岛潮水'
    root.add(mesh)
  }
  sheet(false)
  sheet(true)
  return { root, uniforms }
}
