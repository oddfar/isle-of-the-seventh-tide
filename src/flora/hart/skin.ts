import * as T from 'three'
import { Sculpt } from '../../actors/shape'

/** 鹿和人物一样在局部使用厘米。骨骼在绑定前全都沿建模方向摆放。 */
export class HartSkin {
  readonly shape = new Sculpt()
  readonly joints: T.Bone[] = []
  readonly rims = new Map<string, { id: number; angle: number }[]>()
  private readonly origin: T.Vector3[] = []
  private readonly ids: number[] = []
  private readonly weights: number[] = []
  private readonly lights: number[] = []
  readonly moon = { value: 0 }
  readonly gaze = { value: new T.Vector3() }
  private cheekStart = 0
  private orbit = new Float32Array(0)

  constructor(readonly low: boolean) {}

  bone(parent: T.Bone | null, name: string, x = 0, y = 0, z = 0) {
    const node = new T.Bone()
    node.name = name
    node.position.set(x, y, z)
    const p = node.position.clone()
    if (parent) {
      parent.add(node)
      p.add(this.origin[this.joints.indexOf(parent)])
    }
    this.joints.push(node)
    this.origin.push(p)
    return node
  }

  part(bone: T.Bone, draw: (b: Sculpt) => void, glow = 0) {
    const first = this.shape.count
    const id = this.joints.indexOf(bone)
    draw(this.shape)
    const offset = this.origin[id]
    this.shape.transform(first, (p) => p.add(offset))
    for (let i = first; i < this.shape.count; i++) {
      this.ids.push(id, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
      this.lights.push(glow)
    }
  }

  /** 毛斑和体表采用相同的双骨插值，胸腹起伏和转弯时不滑动。 */
  seam(first: number, blend: (x: number, y: number, z: number) => [T.Bone, T.Bone, number]) {
    const data = this.shape.xyz
    for (let i = first; i < this.shape.count; i++) {
      const [a, b, t] = blend(data[3 * i], data[3 * i + 1], data[3 * i + 2])
      this.ids[i * 4] = this.joints.indexOf(a)
      this.ids[i * 4 + 1] = this.joints.indexOf(b)
      this.weights[i * 4] = 1 - t
      this.weights[i * 4 + 1] = t
    }
  }

  /** 记录真实额骨表面的局部坐标。杏眼在曲面上开合，侧视时不会伸出脸颊。 */
  eyes(from: number) {
    this.cheekStart = from
    const xyz = this.shape.xyz
    this.orbit = new Float32Array((this.shape.count - from) * 3)
    for (let i = from; i < this.shape.count; i++) {
      const j = (i - from) * 3
      this.orbit[j] = (xyz[i * 3 + 2] + 13.29) / 2.65
      this.orbit[j + 1] = (xyz[i * 3 + 1] - 2.12) / 2.24
      this.orbit[j + 2] = Math.sign(xyz[i * 3])
    }
  }

  finish() {
    const g = this.shape.geometry()
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.ids, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    g.setAttribute('moonlight', new T.Float32BufferAttribute(this.lights, 1))
    const face = new Float32Array(this.shape.count * 3)
    face.set(this.orbit, 3 * this.cheekStart)
    g.setAttribute('cheek', new T.BufferAttribute(face, 3))
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    material.name = '拾月 · 浅栗毛与月白角'
    material.onBeforeCompile = (shader) => {
      shader.uniforms.moon = this.moon
      shader.uniforms.gaze = this.gaze
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float moonlight; varying float glimmer; attribute vec3 cheek; varying vec3 orbitUV;'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nglimmer=moonlight; orbitUV=cheek;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float moon; varying float glimmer; varying vec3 orbitUV; uniform vec3 gaze;'
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float eyeLight=0.;
          if(abs(orbitUV.z)>.51 && abs(orbitUV.x)<1.68 && abs(orbitUV.y)<2.06){
            float blink=gaze.y;
            float x=orbitUV.x;
            float y=orbitUV.y-.061*x;
            float span=sqrt(max(0.,1.-x*x))*(1.-.083*abs(x));
            float top=mix(1.03,-.236,blink)*span;
            float bottom=mix(-.83,-.236,blink)*span;
            float aa=clamp(.53*fwidth(y),.017,.125);
            float mask=(1.-smoothstep(.96,1.+aa,abs(x)))*smoothstep(-aa,aa,min(top-y,y-bottom));
            mask*=1.-smoothstep(.94,1.,blink);
            float ring=length(vec2(x,y*.967+.062));
            float light=smoothstep(.72,1.06,ring)*(1.-smoothstep(1.11,1.48,ring));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.823,.477),light*.68*(1.-.7*blink));
            vec2 iris=vec2(x+.101-gaze.x*orbitUV.z*.34,y-.051);
            float radius=length(iris*vec2(1.08,1.));
            vec3 amber=mix(vec3(.029,.013,.022),vec3(.785,.31,.052),smoothstep(-.31,.86,-iris.y));
            amber+=vec3(.35,.21,.066)*(1.-smoothstep(.08,.33,abs(radius-.71)))*smoothstep(.02,.58,-iris.y);
            amber=mix(amber,vec3(.019,.011,.021),smoothstep(.71,.96,radius));
            float pupil=length(iris*vec2(1.41,1.21));
            float dilation=.808+.108*gaze.z;
            amber=mix(vec3(.007,.009,.021),amber,smoothstep(dilation-aa,dilation+aa,pupil));
            float gloss=1.-smoothstep(.22,.41,length((iris-vec2(-.03,.39))*vec2(.71,2.1)));
            amber+=vec3(.034,.041,.092)*gloss;
            float glint=1.-smoothstep(.128-aa*.5,.144+aa,length(iris-vec2(.203*orbitUV.z,.286)));
            glint+=.81*(1.-smoothstep(.052,.073+aa,length(iris+vec2(.241*orbitUV.z,.126))));
            float lidY=top+max(0.,x-.89)*.74;
            float line=abs(y-lidY);
            float width=.065+.053*span;
            float lid=(1.-smoothstep(width-aa*.47,width+aa,line))*(1.-smoothstep(.926,1.27,x));
            lid*=smoothstep(-1.126,-.861,x);
            float tip=1.-smoothstep(.013,.083+aa,abs(y-.359-.43*(x-.921)));
            tip*=smoothstep(.815,.967,x)*(1.-smoothstep(1.014,1.168,x));
            lid=max(lid,tip*(1.-blink));
            float lower=(1.-smoothstep(.011,.09+aa,abs(y-bottom)))*(1.-smoothstep(.81,1.,abs(x)));
            float brow=1.-smoothstep(.024,.121+aa,abs(y-1.42+.32*x*x+.057*x));
            brow*=1.-smoothstep(.48,1.09,abs(x+.014));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.062,.025),brow*.93);
            diffuseColor.rgb=mix(diffuseColor.rgb,amber,mask);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.01,.016),max(lid,lower*.83));
            eyeLight=mask*glint;
          }
        `
        )
        .replace(
          '#include <opaque_fragment>',
          `
          float rim = 1. - abs(dot(normal,normalize(vViewPosition)));
          float level = glimmer * moon * (.76 + .31*rim);
          outgoingLight += vec3(.074,.329,.32)*level;
          outgoingLight += vec3(.117,.089,.057)*diffuseColor.rgb*rim*rim*rim*(1.-.94*moon);
          outgoingLight += vec3(1.17,1.15,1.12)*eyeLight*(1.-.741*moon);
          #include <opaque_fragment>
        `
        )
    }
    material.customProgramCacheKey = () => 'island-hart-3'
    const mesh = new T.SkinnedMesh(g, material)
    mesh.add(this.joints[0])
    mesh.bind(new T.Skeleton(this.joints))
    mesh.name = '拾月 · 白角岛鹿'
    mesh.scale.setScalar(0.01)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 91, -24), 163)
    return mesh
  }
}

export const palette = {
  russet: 0xb56636,
  coffee: 0x86412d,
  cocoa: 0x582e2b,
  coat: 0xd98b47,
  honey: 0xf1ad64,
  buff: 0xffdba0,
  cream: 0xfff0cc,
  winter: 0xfff7dc,
  soot: 0x281e28,
  bark: 0x40252a,
  bronze: 0xb66731,
  nugget: 0xf7b64f,
  dusk: 0x4d3025,
  jade: 0x129591,
  jadeDark: 0x145353,
  glass: 0x6ddbd0,
} as const
