import * as T from 'three'

/** 所有颜色、节拍与光源都是本景私有参数。室内不继承窗外的蓝雾。 */
export const seaLevel = -1.31
export const cape = new T.Vector2(-13.29, -70.3)
export const arch = new T.Vector2(-57, -38)
export function tideClock() {
  return {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDusk: { value: 0 },
    uBeat: { value: 0 },
    uWind: { value: 0 },
    uBoat: { value: new T.Vector2(-4, -15) },
    uBow: { value: new T.Vector2(1, 0) },
    uCape: { value: cape.clone() },
    uArch: { value: arch.clone() },
    uLight: { value: new T.Vector3(-0.44, 0.103, -1).normalize() },
  }
}
export type Clock = ReturnType<typeof tideClock>
const vertexShader = `
 varying vec3 vPoint;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   vPoint=p.xyz;
   gl_Position=projectionMatrix * viewMatrix * p;
 }
`
const daylight = `
 varying vec3 vPoint;
 uniform float uTime,uNight,uDusk,uBeat,uWind;
 uniform vec2 uBoat,uBow,uCape,uArch;
 uniform vec3 uLight;
 float hash21(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float surfNoise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
              mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
 }
 vec3 hues(vec3 day,vec3 amber,vec3 evening){
   return mix(mix(day,amber,uDusk),evening,uNight);
 }
 vec3 skyRim(){return hues(vec3(.44,.762,.974),vec3(1.,.58,.27),vec3(.03,.072,.16));}
`
const finish = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
const heavens =
  daylight +
  `
void main(){
 vec3 d=normalize(vPoint-cameraPosition);
 float h=max(.0,d.y);
 vec3 rim=skyRim();
 vec3 zen=hues(vec3(.019,.245,.759),vec3(.36,.134,.31),vec3(.004,.012,.06));
 vec3 sky=mix(rim,zen,1.-exp(-h*11.7));
 float stars=0.;
 if(uNight>.08&&d.y>.025){
   vec2 coords=d.xz/(1.+h)*144.;
   vec2 cell=floor(coords);
   float rng=hash21(cell);
   vec2 f=fract(coords)-.32-.33*vec2(hash21(cell+5.33),hash21(cell-15.81));
   float r=.025+.068*pow(rng,5.);
   stars=(1.-smoothstep(.0,r+.069,length(f)))*smoothstep(.77,1.,rng);
   stars*=.76+.24*sin(uTime*1.41+356.*rng);
   sky+=vec3(.78,.89,1.)*stars*2.7*uNight*smoothstep(.02,.13,h);
 }
 float rad=distance(d,uLight);
 vec3 glow=hues(vec3(1.,.97,.71),vec3(1.,.62,.26),vec3(.58,.89,1.));
 sky+=glow*(.53*exp(-rad*27.)+.11*exp(-rad*9.))*(1.-.41*uNight);
 float moon=1.-smoothstep(.025,.0273,rad);
 float spot=surfNoise(d.xy*195.);
 sky=mix(sky,glow*(1.16-.16*uNight*spot),moon);
 // 偏低的卷层云与窄亮边。上方的积云另有三维体积。
 vec2 p=d.xz/(h+.125)*vec2(.73,1.09);
 p.x+=uTime*.009;
 float mask=.65*surfNoise(p*2.7)+.32*surfNoise(p*6.66)+.1*surfNoise(p*15.);
 vec3 front=hues(vec3(.95,.986,1.),vec3(1.,.752,.42),vec3(.091,.136,.248));
 float cover=smoothstep(.638,.771,mask)*smoothstep(.015,.09,h)*(1.-smoothstep(.49,.85,h));
 sky=mix(sky,front,cover*(.56-.34*uNight)*(1.-.98*moon));
 if(d.y<0.) sky=mix(rim,hues(vec3(.058,.274,.565),vec3(.32,.204,.36),vec3(.014,.047,.107)),.49);
 gl_FragColor=vec4(sky,1.);
` +
  finish
const ocean =
  daylight +
  `
void main(){
 vec2 p=vPoint.xz;
 vec3 d=normalize(vPoint-cameraPosition);
 float r=distance(p,cameraPosition.xz);
 float t=uTime;
 vec2 flow=vec2(dot(p,vec2(.939,-.344)),dot(p,vec2(.344,.939)));
 vec2 q=flow*vec2(.83,2.19);
 float surge=surfNoise(q*.53+vec2(-.18*t,.46*t));
 float ripples=surfNoise(q+vec2(t*.3,.78*t));
 float grains=surfNoise(q*2.31+vec2(-t*.54,.86*t)+ripples);
 float undulation=.49*surge+.38*ripples+.13*grains;
 float depth=smoothstep(3.,35.,r+undulation*3.1);
 vec3 shelf=hues(vec3(.021,.534,.646),vec3(.124,.364,.454),vec3(.004,.098,.195));
 vec3 open=hues(vec3(.012,.153,.53),vec3(.14,.099,.235),vec3(.005,.017,.065));
 vec3 sea=mix(shelf,open,depth);
 sea*=.78+.31*surge+.25*step(.43,undulation)+.31*step(.69,undulation);
 vec3 rim=skyRim();
 sea=mix(sea,rim,.37*smoothstep(21.,127.,r)+.06);
 float proj=dot(normalize(d.xz),normalize(uLight.xz));
 float deviation=1.-proj;
 float shaft=exp(-deviation*(79.+360.*smoothstep(8.,75.,r)));
 float needle=exp(-deviation*592.);
 float crest=undulation+.18*(grains-.5);
 float flash=smoothstep(.757,.847,crest+.168*shaft+.028*uBeat);
 float glint=smoothstep(.809,.86,crest+.05*grains);
 vec3 gleam=hues(vec3(1.,1.,.88),vec3(1.,.55,.18),vec3(.39,.75,.98));
 sea+=gleam*((.057+uDusk*.21+.047*uNight)*shaft+.051*needle+(.31+.45*shaft)*flash+glint*.41)*(.98-.57*uNight);
 // 浅礁边有断续的亮色水线。白帆下方留下细长的暗影和两道浪。
 // 在倒影的视线上相交于船体纵剖面。两侧的帆缘被小波纹剪开，不再进行第二次场景渲染。
 vec2 forward=normalize(uBoat-cameraPosition.xz);
 vec2 across=vec2(-forward.y,forward.x);
 float along=dot(uBoat-p,forward)/max(.1,dot(d.xz,forward));
 float y=-along*d.y;
 if(y>0. && y<3.51){
   float foreshorten=dot(uBow,across);
   float wiggle=(ripples-.5)*.51+(grains-.5)*.71;
   float x=(dot(p-uBoat+d.xz*along,across)+wiggle*(.17+.59*y))/max(.24,abs(foreshorten));
   x*=sign(foreshorten);
   float h=y+.27*wiggle;
   float hull=(1.-smoothstep(1.13,1.66,abs(x)))*(1.-smoothstep(.21,.41,h));
   float width=max(0.,2.46-h)*.605+.18;
   float sails=smoothstep(-1.07,-.98,x)*(1.-smoothstep(width-.16,width,x))*smoothstep(.47,.68,h)*(1.-smoothstep(1.98,2.52,h));
   float alpha=smoothstep(.22,.62,grains);
   vec3 tint=hues(vec3(.84,.72,.44),vec3(.99,.52,.24),vec3(.2,.3,.43));
   sea*=1.-.53*hull;
   sea=mix(sea,tint,.41*sails*alpha);
 }
 if(uNight>.005){
   vec2 toLamp=normalize(uCape-cameraPosition.xz);
   float lateral=dot(d.xz,vec2(-toLamp.y,toLamp.x))+(grains-.5)*.033;
   float lamp=exp(-1894.*lateral*lateral)*smoothstep(0.,.51,undulation-.24);
   float fade=smoothstep(8.,20.,r)*(1.-smoothstep(30.,65.,r));
   sea+=vec3(.52,.22,.038)*uNight*lamp*fade*(.41+.24*sin(uTime*1.14));
 }
 vec2 local=vec2(dot(p-uBoat,uBow),dot(p-uBoat,vec2(-uBow.y,uBow.x)));
 float shadow=dot(local*vec2(.56,1.42),local*vec2(.56,1.42));
 sea*=.71+.29*smoothstep(.01,.84,shadow);
 float trail=abs(abs(local.y)-(.17+.16*abs(local.x)));
 float lather=1.-smoothstep(.03,.13,trail+.08*grains);
 lather*=smoothstep(.5,1.7,-local.x)*(1.-smoothstep(1.7,5.3,-local.x));
 float shore=length((p-uCape)*vec2(.82,1.02));
 float arch=length((p-uArch)*vec2(.71,1.02));
 float shelfGap=min(abs(shore-6.12),abs(arch-9.));
 float foam=(1.-smoothstep(0.,1.15,shelfGap+surge*.58))*smoothstep(.24,.74,undulation);
 sea=mix(sea,gleam,lather*.58+foam*.51);
 gl_FragColor=vec4(sea,1.);
` +
  finish
export function addBay(root: T.Group, clock: Clock) {
  // 天幕以开窗外侧为球心，只保留负 Z 半球；水面延伸至远裁剪面下方。
  const dome = new T.Mesh(
    new T.SphereGeometry(218, 48, 22, Math.PI, Math.PI),
    new T.ShaderMaterial({
      uniforms: clock,
      vertexShader,
      fragmentShader: heavens,
      side: T.BackSide,
      depthWrite: false,
    })
  )
  dome.position.set(0, 0, -1.23)
  dome.name = '潮声室 · 沧海上空'
  dome.renderOrder = 10
  const water = new T.Mesh(
    new T.PlaneGeometry(414, 211).rotateX(-Math.PI * 0.5),
    new T.ShaderMaterial({ uniforms: clock, vertexShader, fragmentShader: ocean, side: T.DoubleSide })
  )
  water.name = '海面 · 波光与月路'
  water.position.set(0, seaLevel, -106.78)
  water.renderOrder = 7
  root.add(dome, water)
}

/** 同一套雾色用于远崖和水上飞鸟。竖直方向明暗分级，西向一侧接暖光。 */
export function coastPaint(clock: Clock, cloud = false) {
  return new T.ShaderMaterial({
    uniforms: clock,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 coastTint;
      uniform float uNight,uDusk;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vec3 n=normalize(mat3(modelMatrix)*normal);
        float key=clamp(dot(n,normalize(vec3(-.48,.9,.42)))*.5+.5,0.,1.);
        float mist=1.-exp(-.0069*max(0.,distance(p.xyz,cameraPosition)-20.));
        vec3 light=mix(vec3(1.04,1.,.91),vec3(1.19,.67,.34),uDusk);
        light=mix(light,vec3(.11,.192,.362),uNight);
        vec3 blue=mix(vec3(.27,.44,.69),vec3(.46,.252,.32),uDusk);
        blue=mix(blue,vec3(.04,.081,.177),uNight);
        vec3 haze=mix(vec3(.382,.635,.853),vec3(.92,.44,.204),uDusk);
        haze=mix(haze,vec3(.022,.056,.127),uNight);
        vec3 c=color*mix(blue,light,.17+.94*key);
        ${cloud ? 'mist=.19; c=color*mix(blue,light,.42+key*.58);' : ''}
        coastTint=mix(c,haze,mist*.84);
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:
      `
      varying vec3 coastTint;
      void main(){gl_FragColor=vec4(coastTint,1.);
    ` + finish,
  })
}
