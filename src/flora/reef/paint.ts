import * as T from 'three'
import type { Form } from './forms'

export const paletteRange = 1.5

/** 纹样使用绑定姿势下的厘米坐标。摆尾、张鳃时，月斑与鳞列不会相对鱼体滑动。 */
const pigment = /* glsl */ `
uniform float species;
uniform float deepNight;
uniform float sparkle;
uniform vec2 rows;
centroid varying vec4 skin;
centroid varying vec3 restPoint;

float hashSpot(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float markEdge(float d,float w){
  float aa=clamp(.65*fwidth(d),.0014,.13);
  return 1.-smoothstep(w-aa,w+aa,d);
}
float islandMark(vec2 p,vec2 origin,vec2 scale){
  vec2 q=(p-origin)/scale;
  float space=length(q)+.159*sin(q.x*4.+q.y*.61)*cos(3.*q.y)+.076*sin(7.*q.y-3.*q.x);
  return markEdge(space,.974);
}
float star(vec2 p,float width){
  vec2 q=abs(p)/width;
  return markEdge(sqrt(q.x)+sqrt(q.y),1.);
}

vec4 fishPattern(vec3 base,out float grain){
  float u=skin.y,h=skin.z;
  float side=smoothstep(-1.33,1.33,restPoint.x)*2.-1.;
  float cleared=smoothstep(.22,.31,u)*(1.-smoothstep(.88,.974,u));
  float line=h+.087*cos(u*5.)-.081;
  float glow=0.;
  float mask=1.;
  vec3 scales=vec3(.373,.767,.888);
  vec3 color=base;
  if(species<.5){
    float gold=smoothstep(.142,.33,u)*(1.-smoothstep(.068,.123,abs(line)));
    float streak=1.-smoothstep(.026,.06,abs(line+.141));
    color=mix(color,vec3(.023,.274,.374),streak*cleared*.67);
    color=mix(color,vec3(1.,.604,.076),.91*gold);
    float bars=pow(.5+.5*cos(u*79.-1.36*h),3.);
    color*=1.-bars*.32*cleared*smoothstep(.29,.83,h);
    vec2 arc=vec2(fract(15.7*u)-.5,h-.456+.081*cos(u*19.));
    float pearl=markEdge(length(arc*vec2(.65,1.)),.068)*cleared;
    color=mix(color,vec3(.847,.996,.969),pearl);
    glow+=pearl*.17+streak*cleared*.06;
    scales=vec3(.43,.88,.884);
  }else if(species<1.5){
    float wave=u+.043*h-.022*sin(4.38*h+1.39*u)+.014*side*cos(14.3*u);
    float gap=abs(fract(wave*4.81+.05)-.5);
    float width=.121+.039*sin(9.7*wave)+.026*h;
    float band=markEdge(gap,width)*smoothstep(.135,.249,u);
    float shadow=markEdge(gap,width+.045)*smoothstep(.224,.27,u);
    color=mix(color,vec3(.447,.017,.041),shadow*.76);
    color=mix(color,mix(vec3(.798,.856,.801),vec3(1.,.969,.796),.5+.5*h),band);
    vec2 spots=vec2((fract(16.73*u+.13)-.5)*.49,h-.67+.073*cos(u*35.));
    float dotLine=markEdge(length(spots),.041)*cleared*(1.-shadow);
    color=mix(color,vec3(.257,.743,.972),dotLine);
    float spot=markEdge(length(vec2((u-.865)*5.32,h-.26)),.136);
    color=mix(color,vec3(.146,.041,.093),spot);
    scales=vec3(1.,.438,.259);
    mask=.76-.39*band;
  }else if(species<2.5){
    float stripe=h-.074*sin(8.13*u+.34*side)-.101;
    float wave=sin(21.*u+.74*side);
    float lapis=smoothstep(.52,.98,wave)*cleared*smoothstep(-.46,.63,h);
    color=mix(color,vec3(.012,.153,.211),lapis*.74);
    float leaf=(1.-smoothstep(.043,.112,abs(stripe)))*(.39+.61*smoothstep(-1.,1.,wave));
    color=mix(color,vec3(.013,.069,.083),leaf*cleared*.71);
    float edge=1.-smoothstep(.012,.037,abs(stripe+.182));
    color+=vec3(.38,.196,.026)*edge*cleared;
    // 七枚金点落在弧形侧线上，最末一枚靠近逐渐收窄的尾柄。
    vec2 sideLine=restPoint.zy;
    float seven=distance(sideLine,vec2(-21.61,4.91));
    seven=min(seven,distance(sideLine,vec2(-16.46,3.21)));
    seven=min(seven,distance(sideLine,vec2(-10.74,2.31)));
    seven=min(seven,distance(sideLine,vec2(-4.42,3.04)));
    seven=min(seven,distance(sideLine,vec2(1.48,3.56)));
    seven=min(seven,distance(sideLine,vec2(7.46,2.41)));
    seven=min(seven,distance(sideLine,vec2(12.81,1.61)));
    float radius=.91-.24*smoothstep(-22.,16.,sideLine.x)+.037*sin(sideLine.x*4.);
    float jewel=markEdge(seven,radius);
    float bevel=markEdge(seven,radius+.143);
    color=mix(color,vec3(.017,.113,.113),bevel);
    color=mix(color,mix(vec3(1.,.876,.339),vec3(.941,.431,.031),smoothstep(.28,1.16,seven)),jewel);
    glow+=jewel*.273;
    vec2 crown=vec2((u-.19)*10.13,restPoint.x*.271);
    float dotted=markEdge(length(crown),.263);
    float halo=markEdge(abs(length(crown)-.57),.086)*smoothstep(-.46,.01,crown.x);
    float coin=max(dotted,halo)*smoothstep(.47,.81,h);
    color=mix(color,vec3(.996,.583,.099),coin*.81);
    scales=vec3(.921,.654,.119);
    mask=1.14*(1.-bevel);
  }else if(species<3.5){
    vec2 p=vec2(u+.011*sin(19.*u+h*8.),h+.048*sin(u*37.+side*2.7));
    float red=max(islandMark(p,vec2(.399+.014*side,.59),vec2(.103,.694)),
      islandMark(p,vec2(.606,.163+.184*side),vec2(.106,.574)));
    red=max(red,islandMark(p,vec2(.821-.037*side,.783),vec2(.087,.462)));
    float sumi=max(islandMark(p,vec2(.482,-.31+.119*side),vec2(.053,.43)),
      islandMark(p,vec2(.743,.429-.336*side),vec2(.048,.524)));
    float cap=markEdge(length(vec2(restPoint.x*.986,(restPoint.z+38.)*.77)),3.66)*smoothstep(.28,.65,h);
    color=mix(color,mix(vec3(.867,.053,.041),vec3(1.,.239,.057),clamp(.65-.42*h,0.,1.)),red);
    color=mix(color,vec3(.827,.028,.027),cap);
    color=mix(color,vec3(.027,.051,.081),sumi);
    mask=.47;
    scales=vec3(.887,.684,.44);
  }else if(species<4.5){
    float streak=line+.129*sin(u*8.13)+.112;
    float lower=(1.-smoothstep(.021,.071,abs(streak+.23)))*cleared;
    color=mix(color,vec3(.021,.127,.483),lower*.73);
    color+=vec3(.058,.339,.421)*exp(-17.*abs(streak))*cleared;
    float stripe=(1.-smoothstep(.021,.046,abs(streak)))*smoothstep(.139,.26,u);
    color=mix(color,vec3(.659,.942,1.),stripe*.93);
    float mist=.5+.5*sin(u*133.+2.34*cos(9.*h));
    color=mix(color,vec3(.113,.486,.957),mist*cleared*smoothstep(.31,.77,h)*.253);
    glow+=stripe*.47;
    scales=vec3(.164,.719,.963);
  }else{
    vec2 p=vec2(restPoint.z+11.47,restPoint.y-2.27);
    float outer=length(p)-8.71;
    float cutout=length(p-vec2(-3.92,1.82))-7.86;
    float crescent=markEdge(max(outer,-cutout),0.);
    float halo=exp(-.51*abs(outer));
    float gilded=markEdge(abs(outer-1.42),.096);
    float trail=(1.-smoothstep(.116,.431,abs(p.y-4.81*sin(p.x*.159)-2.74)))*cleared;
    color+=vec3(.043,.203,.257)*(.58*halo+.42*trail);
    float stars=star(p-vec2(-14.,3.1),1.69)+star(p-vec2(12.,-2.1),1.46)
      +star(p-vec2(16.8,1.4),.911)+star(p-vec2(-4.,-3.1),1.16);
    vec2 speck=vec2(fract(11.9*u+.34)-.5,h-.572-.091*sin(38.*u));
    stars+=markEdge(length(speck*vec2(.681,1.)),.039)*cleared;
    vec3 ivory=mix(vec3(.288,.927,.944),vec3(1.,.843,.395),smoothstep(-7.3,8.84,p.y));
    color=mix(color,ivory,clamp(crescent+stars+gilded*.61,0.,1.));
    glow+=crescent+gilded*.51+halo*.12+stars;
    scales=vec3(.318,.473,.946);
    mask=.77*(1.-crescent);
  }

  // 鳞片按半排交叠。距离太远时按像素覆盖率淡去细纹，防止飞线和远景闪烁。
  float across=(asin(clamp(h,-.991,.991))*.318309886+.5)*rows.y;
  float y=fract(across)-.5;
  float cell=u*rows.x*(.916+.084*u)+.5*mod(floor(across),2.)-.281*(1.-4.*y*y);
  float x=fract(cell);
  float ratio=max(fwidth(across),rows.x*fwidth(u));
  float visibility=cleared*mask*(1.-smoothstep(.243,.932,ratio))*(1.-smoothstep(.71,.97,abs(h)));
  float outline=1.-smoothstep(.018,.079+.43*ratio,min(x,1.-x));
  float crest=1.-smoothstep(.021,.14+.32*ratio,abs(x-.882));
  float seed=hashSpot(vec2(floor(cell),floor(across)+side*.499));
  float pearl=crest*(.21+.71*seed)*(.74+.26*cos(y*6.28));
  float shadow=outline*(.43+.23*seed);
  color*=1.+visibility*((seed-.48)*.169-shadow*.34);
  color=mix(color,scales,visibility*pearl*.31);
  grain=visibility*(pearl+.23*seed);
  return vec4(color,glow);
}
`

const tint = /* glsl */ `
  #include <color_fragment>
  float grain=0.;
  float lightMark=skin.w;
  float style=skin.x;
  if(style>.5 && style<2.5){
    vec4 pigment=fishPattern(diffuseColor.rgb,grain);
    float cover=style>1.5?skin.w:0.;
    diffuseColor.rgb=mix(pigment.rgb,diffuseColor.rgb,cover);
    lightMark=pigment.a*(1.-cover);
    grain*=1.-cover;
  }
  if(style>6.5){
    vec2 uv=skin.yz;
    float u=uv.x,t=uv.y;
    if(species>1.5 && species<2.5 && style<8.5){
      float fanSpot=length((uv-vec2(.51,.736))*vec2(1.,1.911));
      float enamel=markEdge(fanSpot,.201);
      float brass=markEdge(abs(fanSpot-.151),.021);
      float center=markEdge(fanSpot,.061);
      float strand=markEdge(abs(u-.51),.019)*smoothstep(.362,.579,t)*(1.-smoothstep(.671,.698,t));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.131,.169),enamel*.95);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.601,.089),clamp(brass+center+strand,0.,1.));
      lightMark+=brass*.16+center*.27;
    }
    if(species>4.5&&style<11.5){
      float edge=1.-smoothstep(.031,.057,abs(t-.859));
      float dotY=.78+.031*cos(43.1*u);
      float pearls=markEdge(length(vec2(fract(8.71*u+.37)-.5,(t-dotY)*4.21)),.069);
      pearls*=smoothstep(.143,.42,u)*(1.-smoothstep(.76,.97,u));
      float seam=(1.-smoothstep(.011,.026,abs(t-.913)))*(.51+.49*sin(14.7*u));
      diffuseColor.rgb+=vec3(.074,.316,.291)*(edge*.3+seam);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.957,.859,.439),pearls);
      lightMark+=pearls*.57+edge*.089;
    }
  }
`

const finish = /* glsl */ `
  vec3 eyeLine=normalize(vViewPosition);
  vec3 n=normalize(normal);
  vec3 reflected=reflect(-eyeLine,n)*mat3(viewMatrix);
  float rim=max(.0,1.-abs(dot(n,eyeLine)));
  float slip=pow(rim,2.4);
  float gloss=pow(max(0.,dot(n,normalize(vec3(.317,.583,.748)+eyeLine))),39.);
  float sky=pow(max(.0,reflected.y),9.);
  float lid=step(2.5,style)*(1.-step(4.5,style));
  float wet=mix(.26,.64,lid);
  float edge=style>6.5?.163:.084;
  vec3 blue=mix(vec3(.852,.973,.959),vec3(.439,.758,1.),deepNight);
  float flash=(gloss*.43+sky*.162)*wet+slip*edge;
  outgoingLight+=blue*(flash*(.82+.37*grain)+grain*(.034+.179*sky))*(1.-deepNight*.57);
  if(style>4.5 && style<5.5)outgoingLight+=vec3(.99,1.,1.)*(1.-deepNight*.63);
  if(style>6.5){
    outgoingLight+=diffuseColor.rgb*vec3(.169,.173,.169)*(1.-.53*deepNight);
    outgoingLight+=vec3(.036,.073,.079)*slip;
  }
  if(style>.5 && style<2.5){
    float glaze=exp(-19.*abs(reflected.y-.51))*(.21+.79*smoothstep(-.23,.57,skin.z));
    float luster=pow(max(0.,dot(reflected,normalize(vec3(.163,.717,.453)))),12.);
    vec3 silk=mix(vec3(.61,.859,.944),vec3(.963,.639,.342),.5+.5*reflected.x);
    outgoingLight+=silk*(glaze*.073+luster*.061)*(.57+.74*grain)*(1.-.86*deepNight);
  }
  float luminous=lightMark*(.067+.947*deepNight)*sparkle;
  vec3 aurora=mix(vec3(.381,.841,.951),diffuseColor.rgb,.37);
  outgoingLight+=aurora*luminous;
  #include <opaque_fragment>
`

export function fishMaterial(form: Form, fin: boolean, night: { value: number }, pulse: { value: number }) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: fin,
    depthWrite: !fin,
    forceSinglePass: true,
  })
  mat.color.setScalar(paletteRange)
  mat.name = form.name + (fin ? ' · 薄鳍' : ' · 珠光鳞')
  mat.customProgramCacheKey = () => (fin ? 'reef-film-1' : 'reef-skin-1')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.species = { value: form.code }
    shader.uniforms.rows = { value: new T.Vector2(...form.scale) }
    shader.uniforms.deepNight = night
    shader.uniforms.sparkle = pulse
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 coatMark;
        centroid varying vec4 skin;
        centroid varying vec3 restPoint;
      `
      )
      .replace(
        '#include <color_pars_vertex>',
        T.ShaderChunk.color_pars_vertex.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        skin=coatMark;
        restPoint=position;
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + pigment)
      .replace(
        '#include <color_pars_fragment>',
        T.ShaderChunk.color_pars_fragment.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
      )
      .replace('#include <color_fragment>', tint)
      .replace('#include <opaque_fragment>', finish)
  }
  return mat
}
