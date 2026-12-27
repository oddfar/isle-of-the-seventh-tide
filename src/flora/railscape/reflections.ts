import * as T from 'three'
import { sea } from './terrain'
import type { RideWorld } from './world'

/** 真实港灯在水面上的镜像落点随观察点变化。用细碎水纹分割反光，避免额外渲染一次港口。 */
export function harborGlimmer(w: RideWorld) {
  const pos: number[] = [],
    color: number[] = [],
    corner: number[] = [],
    size: number[] = [],
    index: number[] = []
  const ink = new T.Color()
  function mark(x: number, y: number, z: number, r: number, tint: number) {
    const first = size.length
    ink.setHex(tint)
    for (let i = 0; i < 4; i++) {
      pos.push(x, y, z)
      color.push(ink.r, ink.g, ink.b)
      corner.push(i % 2 ? -1 : 1, i < 2 ? 0 : 1)
      size.push(r)
    }
    index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('warmth', new T.Float32BufferAttribute(color, 3))
    geo.setAttribute('edge', new T.Float32BufferAttribute(corner, 2))
    geo.setAttribute('width', new T.Float32BufferAttribute(size, 1))
    geo.setIndex(index)
    const mat = new T.ShaderMaterial({
      uniforms: { level: { value: sea }, clockTime: w.clock, night: w.night },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      polygonOffset: true,
      polygonOffsetFactor: -0.12,
      polygonOffsetUnits: -2,
      vertexShader: `
        uniform float level;
        uniform float night;
        attribute vec3 warmth;
        attribute vec2 edge;
        attribute float width;
        varying vec3 hue;
        varying vec2 uvLocal;
        varying vec2 sampleAt;
        varying float spark;
        void main(){
          vec3 lamp=(modelMatrix*vec4(position,1.)).xyz;
          vec2 offset=lamp.xz-cameraPosition.xz;
          float d=length(offset);
          vec2 across=vec2(offset.y,-offset.x)/max(.1,d);
          float dh=max(.01,cameraPosition.y-level);
          float height=max(.01,lamp.y-level);
          float u=dh/(dh+height);
          float span=.167+.077*smoothstep(3.,16.,height);
          float f=mix(max(.04,u-span),min(.994,u+span*.74),edge.y);
          float scale=(.33+width*.163+d*.0063)*mix(1.43,.767,edge.y);
          vec2 p=cameraPosition.xz+offset*f+across*edge.x*scale;
          gl_Position=projectionMatrix*viewMatrix*vec4(p.x,level+.012,p.y,1.);
          hue=warmth;
          uvLocal=edge;
          sampleAt=vec2(dot(p-cameraPosition.xz,normalize(offset)),position.x*.17+position.z*.273);
          spark=(1.-smoothstep(185.,367.,d))*smoothstep(.39,.93,night);
        }
      `,
      fragmentShader: `
        uniform float clockTime;
        varying vec3 hue;
        varying vec2 uvLocal;
        varying vec2 sampleAt;
        varying float spark;
        float dice(float n){
          return fract(sin(n*71.243)*4851.892);
        }
        void main(){
          float nr=sampleAt.x*2.34+.63*sin(sampleAt.y*.67-clockTime*.81)+.62*clockTime;
          float id=floor(nr);
          float pick=dice(id+sampleAt.y);
          float dx=uvLocal.x+(pick-.5)*.941+.146*sin(.73*id+clockTime*1.21);
          float streak=1.-smoothstep(.083,.32+.43*pick,abs(dx));
          float edgeFade=1.-smoothstep(.71,1.,abs(uvLocal.x));
          float a=smoothstep(.02,.36,uvLocal.y)*(1.-smoothstep(.79,.996,uvLocal.y));
          float foam=smoothstep(.04,.62,pick)*(.29+.71*sin(3.141593*fract(nr)));
          float alpha=(.037+streak*foam*.727)*edgeFade*spark*a;
          gl_FragColor=vec4(hue,alpha);
        }
      `,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = '港灯 · 破碎的倒影'
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    w.place(mesh, 948, 1266, 346)
  }
  return { mark, finish }
}

/** 岩岸、灯塔、帆船与县道桥的虚像。沿真实视线将倒置模型投到水面，再用波纹打碎。
 * 复用主体的顶点缓冲和运动，不需要再绘制一遍整个场景。
 */
export function waterMirror(w: RideWorld) {
  const mat = new T.ShaderMaterial({
    uniforms: { level: { value: sea }, clockTime: w.clock, night: w.night, travelled: w.distance },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    polygonOffset: true,
    polygonOffsetFactor: -0.12,
    polygonOffsetUnits: -2,
    vertexShader: `
      attribute vec3 color;
      uniform float level;
      uniform float night;
      varying vec3 hue;
      varying vec3 water;
      varying float shine;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        float dh=max(.01,cameraPosition.y-level);
        float h=p.y-level;
        float u=dh/(dh+max(.0,h));
        vec2 spot=mix(cameraPosition.xz,p.xz,u);
        gl_Position=projectionMatrix*viewMatrix*vec4(spot.x,level+.012,spot.y,1.);
        hue=sqrt(max(color,vec3(.001)))*mix(vec3(.64,.62,.65),vec3(.33,.39,.57),night);
        water=vec3(spot,h);
        shine=(1.-smoothstep(66.,262.,distance(cameraPosition,p)));
      }
    `,
    fragmentShader: `
      uniform float clockTime;
      uniform float travelled;
      varying vec3 hue;
      varying vec3 water;
      varying float shine;
      void main(){
        vec2 p=water.xy+vec2(travelled,0.);
        float d=distance(water.xy,cameraPosition.xz);
        float t=clockTime;
        float wave=.46*sin(11.13*d+1.84*t+.86*sin(p.x*1.61+t*1.91))
                  +.31*sin(4.82*d-1.11*t+p.y)
                  +.23*cos(2.81*p.x+9.34*p.y+.71*t);
        float thin=smoothstep(-.28,.63,wave)*(.69+.31*sin(.32*p.x+t));
        float splash=clamp(water.z*.081,.0,.81);
        float wash=1.-smoothstep(.0,18.,water.z);
        vec3 color=mix(hue*.86,vec3(.043,.112,.188),.35+.19*wash);
        float film=(.19+.078*wash)*(1.-splash*.58)*(1.-.94*thin);
        gl_FragColor=vec4(color,shine*film*step(-.1,water.z));
      }
    `,
  })
  mat.name = '海面 · 波纹中的剪影'
  return (group: T.Group) => {
    const source = group.children.find((o) => o instanceof T.Mesh && o.material === w.solid)
    if (!(source instanceof T.Mesh)) return
    const mesh = new T.Mesh(source.geometry, mat)
    mesh.name = '海面 · ' + group.name + '倒影'
    mesh.frustumCulled = false
    mesh.renderOrder = -2
    group.add(mesh)
  }
}
