import * as T from 'three'
import { airGLSL } from './air'
import { paddy, sea } from './terrain'
import type { RideWorld } from './world'

const vertex = /* glsl */ `
varying vec3 here;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  here=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`

const fragment = /* glsl */ `
${airGLSL}
uniform float clockTime;
uniform float travelled;
uniform float night;
uniform float pond;
varying vec3 here;
float random2(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(random2(i),random2(i+vec2(1.,0.)),u.x),
             mix(random2(i+vec2(0.,1.)),random2(i+1.),u.x),u.y);
}
float mirroredRoof(vec2 p,vec3 ray,vec2 home,float floors,float wash) {
  float t=(home.y-p.y)/max(.02,ray.z);
  float x=abs(p.x+t*ray.x-home.x+(wash-.5)*.81);
  float y=abs(t*ray.y)+(wash-.5)*.41;
  float high=floors*3.12+2.84-.397*x;
  return step(0.,t)*(1.-smoothstep(high-.61,high+.37,y))*(1.-smoothstep(3.77,4.91,x));
}
float mirroredGuard(vec2 p,vec3 ray,float x,float wash){
  float t=(20.84-p.y)/max(.02,ray.z);
  float q=abs(p.x+t*ray.x-x+.21*(wash-.5));
  float h=-t*ray.y-.18+.17*(wash-.5);
  float arm=1.-smoothstep(.0,.21,abs(h-1.69));
  float hat=1.-smoothstep(.0,.16,abs(h-2.37));
  float width=.082+smoothstep(.68,.87,h)*.234+arm*.83+hat*.26;
  return step(0.,t)*(1.-smoothstep(width-.021,width+.091,q))*(1.-smoothstep(2.51,2.77,h));
}
float mirroredPoplar(vec2 p,vec3 ray,float x,float wash){
  float t=(x-p.x)/(abs(ray.x)>.013?ray.x:.013);
  float z=p.y+ray.z*t;
  float q=mod(z-10.9,6.6)-3.3;
  float y=t*(-ray.y);
  float r=length(vec2(q*.73,(y-6.)*.159));
  return step(0.,t)*smoothstep(9.,14.,z)*(1.-smoothstep(44.,50.,z))*
    (1.-smoothstep(.77,1.21,r+.69*(wash-.5)));
}
void main() {
  vec2 p=here.xz+vec2(travelled,0.);
  vec3 ray=here-cameraPosition;
  float distanceToEye=length(ray);
  vec3 view=ray/max(.001,distanceToEye);
  float slope=abs(view.y);
  vec2 planar=normalize(view.xz+vec2(.0001));
  float t=clockTime;
  vec2 q=vec2(p.x+.21*p.y,p.y);
  float a=grain(q*vec2(.144,1.278)+vec2(.162*t,-.47*t));
  float b=grain(q*vec2(.431,3.98)-vec2(.27*t,-.758*t));
  float c=random2(floor(q*vec2(.88,8.48)+vec2(.47*t,.21*t)));
  float bands=.47*a+.38*b+.15*c;
  float wave=.11*sin(.131*p.x+1.67*p.y-.93*t)+.09*sin(.31*p.x+1.93*p.y+1.27*t);
  float wash=clamp(bands+wave,0.,1.);
  float lift=1.-smoothstep(.0,.48,slope);
  vec3 sunset=mix(vec3(.141,.372,.398),vec3(.774,.551,.482),lift*.71);
  vec3 midnight=mix(vec3(.024,.141,.231),vec3(.121,.237,.385),lift);
  vec3 water=mix(sunset,midnight,night);
  vec3 disk=rideDisk;
  float alignment=pow(max(0.,dot(planar,normalize(disk.xz))),mix(43.,58.,night));
  float corridor=alignment*exp(-abs(slope-disk.y)*4.91);
  vec3 light=mix(vec3(1.,.691,.333),vec3(.53,.808,1.),night);
  water+=vec3(.14,.147,.152)*(wash-.49);
  water+=light*(.081*alignment+.23*corridor+.66*corridor*smoothstep(.501,.714,wash));
  water+=light*smoothstep(.765,.921,wash)*(.064+.32*alignment);
  if(pond>.5){
    vec3 sky=mix(vec3(.938,.69,.474),vec3(.093,.155,.31),night);
    vec2 local=vec2(p.x,abs(p.y+3.));
    vec3 dir=view;
    dir.z*=sign(p.y+3.);
    float shade=0.;
    if(dir.z>.023){
      shade+=mirroredGuard(local,dir,p.y>-3.?272.58:333.73,wash);
      shade+=mirroredRoof(local,dir,vec2(251.46,38.03),1.,wash);
      shade+=mirroredRoof(local,dir,vec2(287.52,54.39),1.,wash);
      shade+=mirroredRoof(local,dir,vec2(332.59,36.22),2.,wash);
      shade+=mirroredRoof(local,dir,vec2(373.14,50.37),2.,wash);
      shade+=mirroredPoplar(local,dir,234.2,wash)+mirroredPoplar(local,dir,296.2,wash)
        +mirroredPoplar(local,dir,348.2,wash)+mirroredPoplar(local,dir,389.2,wash);
    }
    water=mix(water,sky,.21+.17*lift);
    water=mix(water,vec3(.139,.177,.154),.59*min(shade,1.));
    water+=light*(.09*wash-.04);
    water+=vec3(.19,.084,.013)*alignment*smoothstep(.53,.73,wash);
  }else if(p.x>852.&&p.y>4.){
    float shore=clamp((142.-p.y)*.67+103.,39.,178.);
    float projectedX=here.x+travelled+planar.x*(shore-p.y)/max(.3,planar.y);
    float ridge=144.7+.051*(projectedX-1109.)-.0058*pow(abs(projectedX-1109.),2.)+5.22*sin(.067*projectedX+.32);
    projectedX=here.x+travelled+planar.x*(ridge-p.y)/max(.3,planar.y);
    float drift=projectedX+(wash-.5)*8.6;
    float city=smoothstep(942.,991.,drift)*(1.-smoothstep(1221.,1268.,drift))*smoothstep(.21,.62,planar.y);
    float lamps=grain(vec2(drift*.17,.42))*.58+grain(vec2(drift*.67,.737))*.42;
    float columns=smoothstep(.49,.81,lamps)*smoothstep(.38,.701,wash);
    float depth=clamp((p.y/max(16.,ridge)-.31)*1.48,0.,1.);
    vec3 fire=mix(vec3(1.,.448,.121),vec3(1.,.816,.406),lamps);
    water+=fire*city*depth*night*(.034+.31*columns);
  }
  vec3 air=railAir(view);
  float fog=1.-exp(-pow(max(.0001,distanceToEye*mix(.0038,.0048,night)),2.));
  gl_FragColor=vec4(mix(water,air,fog),1.);
}`

function surface(w: RideWorld, isPond: boolean) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      ...w.air.uniforms,
      clockTime: w.clock,
      night: w.night,
      travelled: w.distance,
      pond: { value: isPond ? 1 : 0 },
    },
  })
}

export function buildWater(w: RideWorld) {
  // 远水每帧只平移采样位置，波纹不随相机漂浮。水田平面则跟随地面，田埂把它隔成小块。
  const ocean = new T.Mesh(new T.PlaneGeometry(2150, 2150).rotateX(-Math.PI * 0.5), surface(w, false))
  ocean.position.y = sea
  ocean.name = '归途 · 暮色海峡'
  w.root.add(ocean)
  const rice = new T.Mesh(new T.PlaneGeometry(187, 110.21).rotateX(-Math.PI * 0.5), surface(w, true))
  rice.position.set(309.6, paddy, -3)
  rice.name = '归途 · 田畴霞光'
  w.place(rice, 198, 431, 276)
}
