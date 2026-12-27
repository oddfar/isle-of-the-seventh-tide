import * as T from 'three'
import { trackZ } from '../../buildings/rail/shared'
import { TAU } from '../../engine/math'
import { river, sea } from './terrain'
import type { RideWorld } from './world'

type Shore = [number, number]

/** 在真实岛岸与桥墩外沿铺一条贴水曲带。浪头顺法线往岸上推进，消散后再从外海卷来。 */
export function shoreline(w: RideWorld) {
  const pos: number[] = [],
    local: number[] = [],
    idx: number[] = []
  function band(shore: Shore[], width: number, seed: number, closed = true, side = 1, power = 1) {
    const n = shore.length
    let along = seed * 13.784
    const end = closed ? n : n - 1
    for (let i = 0; i <= end; i++) {
      const count = pos.length / 3
      const [x, z] = shore[i % n]
      const prev = shore[i === 0 && !closed ? 0 : (i + n - 1) % n],
        next = shore[i === n - 1 && !closed ? n - 1 : (i + 1) % n]
      const fx = next[1] - prev[1],
        fz = prev[0] - next[0],
        d = Math.max(0.001, Math.hypot(fx, fz))
      const q = width * (0.94 + 0.16 * Math.cos(0.38 * x + 0.526 * z))
      if (i > 0) along += Math.hypot(x - prev[0], z - prev[1])
      for (const h of [-0.24, 1]) {
        pos.push(x + (side * fx * q * h) / d, sea + 0.018, z + (side * fz * q * h) / d)
        local.push(along, h, power)
      }
      if (i !== end) idx.push(count, count + 1, count + 2, count + 1, count + 3, count + 2)
    }
  }
  function round(x: number, z: number, r: number, rz: number, width: number, seed: number) {
    const p: Shore[] = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU
      p.push([x + r * Math.cos(a), z + rz * Math.sin(a)])
    }
    band(p, width, seed)
  }
  function creek() {
    for (const s of [-1, 1]) {
      const points: Shore[] = []
      for (let z = -131; z < 137; z += w.low ? 3.7 : 1.75) {
        const c = river(z)
        let a = 0,
          b = 35
        for (let i = 0; i < 10; i++) {
          const x = (a + b) * 0.5
          if (w.soil.at(c + s * x, z) < sea) a = x
          else b = x
        }
        points.push([c + s * a, z])
      }
      band(points, 1.94, s * 67, false, -s, 0.71)
    }
    for (let i = 0; i < 23; i++) {
      const x = 418 + i * 24
      if (w.soil.at(x, trackZ) > sea - 0.12) continue
      const a = 1.69,
        b = 3.12,
        z = trackZ
      band(
        [
          [x - a, z - b],
          [x + a, z - b],
          [x + a, z + b],
          [x - a, z + b],
        ],
        1.87,
        i
      )
    }
    for (const s of [-1, 1]) {
      const x = river(68.43) + s * 10.88,
        z = 68.43
      round(x, z, 1.72, 3.16, 1.4, 11 + s)
    }
    round(1167, 96.31, 6.94, 6.94, 2.38, 34)
    const coast: Shore[] = []
    for (let x = 941; x < 1218; x += w.low ? 3.79 : 1.93) {
      let a = 3.14,
        b = 34
      if (w.soil.at(x, a) < sea || w.soil.at(x, b) > sea) continue
      for (let j = 0; j < 10; j++) {
        const mid = (a + b) * 0.5
        if (w.soil.at(x, mid) > sea) a = mid
        else b = mid
      }
      coast.push([x, b])
    }
    if (coast.length > 2) band(coast, 2.41, 73, false, -1, 0.91)
  }
  function finish() {
    creek()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('breakingWave', new T.Float32BufferAttribute(local, 3))
    g.setIndex(idx)
    const mat = new T.ShaderMaterial({
      uniforms: { time: w.clock, night: w.night },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      polygonOffset: true,
      polygonOffsetFactor: -0.12,
      polygonOffsetUnits: -2,
      vertexShader: `
        attribute vec3 breakingWave;
        varying vec3 shoreLocal;
        varying float fade;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*view;
          shoreLocal=breakingWave;
          fade=1.-smoothstep(59.,264.,length(view.xyz));
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float night;
        varying vec3 shoreLocal;
        varying float fade;
        void main(){
          float x=shoreLocal.x,y=shoreLocal.y;
          float shift=.7*sin(.39*x+time*1.14)+.26*cos(.81*x-time*.63);
          float froth=.72*sin(2.84*x+5.33*y-time)+.28*sin(5.89*x-7.3*y+time*1.38);
          float cycle=fract(y*1.21+time*.273+.21*shift);
          float crest=1.-smoothstep(.0,.18+min(.21,fwidth(y)),abs(cycle-.45+.096*froth));
          float shore=1.-smoothstep(.04,.77,y+.084*froth+.16*shift);
          float wet=(.29+.37*shore+.37*crest)*shoreLocal.z*(.81+.16*froth);
          vec3 wash=mix(vec3(.24,.57,.61),vec3(.17,.359,.51),night);
          vec3 foam=mix(vec3(.93,.88,.79),vec3(.52,.73,.92),night);
          vec3 color=mix(wash,foam,.56*shore+.44*crest);
          gl_FragColor=vec4(color,fade*wet*(1.-smoothstep(.57,1.,y)));
        }
      `,
    })
    const mesh = new T.Mesh(g, mat)
    mesh.name = '海岛 · 潮线与溪流'
    w.place(mesh, 465, 1186, 272)
  }
  return { band, round, finish }
}
