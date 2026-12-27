import * as T from 'three'
import { type Workshop, type Point } from './workshop'

/**
 * 烟囱的炊烟和炉上的水汽仅占一次绘制。每一缕由不同时间升起的轻烟叠成，
 * 先受热上升，再随海风散开。风向和细小涡旋都由绝对时间确定，读档后不积累漂移。
 */
export function vapour(b: Workshop, chimney: Point, spout: Point) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const streams: number[] = []
  for (const [which, n] of [
    [0, 23],
    [1, 11],
  ]) {
    for (let i = 0; i < n; i++)
      streams.push(which, (i + 0.023) / n, (i * 0.618034 + 0.173 * which) % 1, (i * 0.391 + 0.28) % 1)
  }
  geo.setAttribute('parcel', new T.InstancedBufferAttribute(new Float32Array(streams), 4))
  geo.instanceCount = streams.length / 4
  geo.boundingSphere = new T.Sphere(new T.Vector3(2.31, 5.057, -1.47), 6.87)
  const clock = { value: 0 },
    night = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uTime: clock,
      uNight: night,
      chimney: { value: new T.Vector3(...chimney) },
      spout: { value: new T.Vector3(...spout) },
    },
    vertexShader: `
      attribute vec4 parcel;
      uniform float uTime;
      uniform float uNight;
      uniform vec3 chimney;
      uniform vec3 spout;
      varying vec2 vPoint;
      varying vec2 vNoise;
      varying vec4 vHaze;
      void main(){
        float kettle=parcel.x;
        float age=fract(uTime*mix(.148,.716,kettle)+parcel.y);
        float seed=parcel.z*6.283185;
        float wave=.473*sin(1.17*uTime+seed*.31)+.17*sin(2.31*uTime);
        float wind=sin(1.924*uTime-9.*age+seed*.212);
        float stretch=age*age*(1.71+wave*.57);
        vec3 plume=vec3(-stretch-.19*age*wind,
                        age*(3.52+.21*sin(seed)),
                        .76*stretch+.29*age*cos(11.*age-2.013*uTime));
        plume.xz+=(.047+.137*age)*vec2(cos(seed),sin(seed));
        vec3 steam=vec3(-.052*age+.028*age*sin(12.58*age-5.7*uTime),
                         .47*age,.024*age*cos(9.2*age-4.18*uTime));
        vec3 center=mix(chimney+plume,spout+steam,kettle);
        vec4 eye=modelViewMatrix*vec4(center,1.);
        float r=mix(.245+.596*age,.034+.061*age,kettle)*(.856+.297*parcel.w);
        vec2 stretchUV=vec2(1.,mix(1.133,1.71,kettle));
        float a=seed+.67*age+.29*wave;
        vec2 uv=position.xy;
        vPoint=uv;
        vNoise=mat2(cos(a),-sin(a),sin(a),cos(a))*uv*1.717+vec2(seed+age,.73*age-.38*uTime);
        eye.xy+=uv*r*stretchUV;
        gl_Position=projectionMatrix*eye;
        float alpha=smoothstep(0.,.079,age)*(1.-smoothstep(.26,1.,age));
        alpha*=mix(.237,.204,kettle)*(1.-uNight*.41*(1.-kettle));
        float haze=(1.-smoothstep(24.,142.,-eye.z))*smoothstep(.15,.55,-eye.z);
        vec3 tint=mix(vec3(.985,.896,.737),vec3(.572,.628,.753),uNight);
        tint=mix(tint,vec3(1.,.817,.634),.72*kettle);
        vHaze=vec4(tint,alpha*haze);
      }
    `,
    fragmentShader: `
      varying vec2 vPoint;
      varying vec2 vNoise;
      varying vec4 vHaze;
      float hash(vec2 p){
        vec3 u=fract(vec3(p.x,p.y,p.x)*.1031);
        u+=dot(u,u.yzx+33.33);
        return fract((u.x+u.y)*u.z);
      }
      float grain(vec2 p){
        vec2 a=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),u.x),
                   mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),u.x),u.y);
      }
      void main(){
        float r=dot(vPoint,vPoint);
        if(r>=1.)discard;
        float wisps=grain(vNoise)*.71+grain(vNoise*2.39+vec2(.416,.722))*.29;
        float density=(1.-smoothstep(.045,.998,r))*(.063+1.342*smoothstep(.15,.84,wisps));
        gl_FragColor=vec4(vHaze.rgb,vHaze.a*density);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.name = '炉子上的炊烟'
  mesh.renderOrder = 1
  b.root.add(mesh)
  b.animate((t, n) => {
    clock.value = t
    night.value = n
  })
}
