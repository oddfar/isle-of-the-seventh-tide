import * as T from 'three'
import { Sculpt, type XYZ } from '../../actors/shape'
import { rng, TAU } from '../../engine/math'
import { meadow, type GroundKind } from '../meadow'
import { coastPaint, seaLevel, type Clock } from './bay'

/** 船首朝正 X。龙骨和船舷由五层截面放样，帆上缝两道橘边。 */
export function addCutter(root: T.Group, clock: Clock) {
  const b = new Sculpt()
  const planks = [0x3c4651, 0x6d4129, 0xc16435, 0x1d626b, 0xffcb71]
  const atHull = (t: number, s: number, band: number): XYZ => {
    const f = t * 2 - 1
    const width = Math.pow(0.025 + Math.sin(t * Math.PI), 0.628)
    const y = [-0.156, -0.023, 0.18, 0.27, 0.325][band]
    const profile = [0.37, 0.78, 0.95, 1, 1.021][band]
    return [f * (1.398 + 0.256 * profile), y + (0.146 + 0.054 * f) * f * f, width * s * 0.52 * profile]
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      b.grid(14, 1, (t, v) => b.v(...atHull(t, s, k + v), planks[k + 1], 0.78 + 0.22 * v), false)
    }
    const edge: XYZ[] = []
    for (let j = 0; j <= 14; j++) edge.push(atHull(j / 14, s, 4))
    b.line(0xe4b565, 0.026, edge, 5)
  }
  b.grid(14, 1, (t, v) => b.v(...atHull(t, v * 2 - 1, 4), 0xc98b4b), false)
  for (const p of [-0.57, 0.35, 0.75]) b.box(0xad6030, p, 0.34, 0, 0.063, 0.071, 0.42, 0.012, 7)
  const throat: XYZ = [0.16, 2.638, 0]
  b.line(
    0x71472e,
    0.034,
    [
      [0.16, 0.19, 0],
      [0.16, 2.862, 0],
    ],
    8
  )
  b.line(
    0x78442f,
    0.019,
    [
      [0.17, 2.478, 0],
      [-1.147, 2.12, 0],
    ],
    6
  )
  b.line(
    0x71432b,
    0.021,
    [
      [0.17, 0.648, 0],
      [-1.032, 0.57, 0],
    ],
    6
  )
  b.line(0x4c3a2a, 0.012, [[-1.51, 0.49, 0], throat, [1.601, 0.44, 0]], 4)
  b.grid(
    9,
    12,
    (u, v, _i, j) => {
      const x = 0.136 - u * (1.174 + 0.105 * v)
      const z = 0.39 * Math.sin(Math.PI * u) * (0.61 + 0.39 * Math.sin(v * Math.PI))
      const color = j === 1 || j === 11 ? 0xd95d2c : j === 3 ? 0xffbe53 : 0xfff1b3
      b.v(x, 0.67 + 1.754 * v - u * (0.115 + 0.149 * v), z, color, 0.85 + 0.15 * u)
    },
    false
  )
  b.grid(
    7,
    7,
    (u, v) =>
      b.v(
        0.271 + 1.144 * u * (1 - v),
        0.61 + 1.831 * v - 0.12 * u * (1 - v),
        0.23 * Math.sin(Math.PI * u) * (1 - v),
        0xfff6d5,
        0.8 + 0.21 * u
      ),
    false
  )
  b.grid(
    7,
    1,
    (u, v) =>
      b.v(0.16 - u * 0.54, 2.79 - 0.154 * v * (1 - u) + 0.043 * Math.sin(7 * u), 0.054 * Math.sin(4 * u), 0xf34c24),
    false
  )
  b.oval(0x187272, -0.438, 1.48, 0.395, 0.31, 0.327, 0.023, 13, 5)
  for (let i = 0; i < 5; i++) {
    const a = -0.91 + i * 0.45
    b.line(
      0xffcd6b,
      0.021,
      [
        [-0.446, 1.318, 0.43],
        [-0.446 + Math.sin(a) * 0.24, 1.467 + Math.cos(a) * 0.205, 0.43],
      ],
      4
    )
  }
  const boat = new T.Mesh(b.geometry(), coastPaint(clock))
  boat.name = '潮声室 · 顺流而归的白帆'
  root.add(boat)
  return (time: number) => {
    const phase = time * 0.034 - 0.58
    const x = -4.74 + 7.33 * Math.sin(phase)
    const z = -21.2 + 2.54 * Math.cos(phase)
    boat.position.set(x, seaLevel + 0.018 + 0.034 * Math.sin(time * 1.72), z)
    boat.rotation.set(
      0.037 * Math.cos(time * 1.71),
      Math.atan2(2.54 * Math.sin(phase), 7.33 * Math.cos(phase)),
      0.027 * Math.sin(time * 1.18)
    )
    clock.uBoat.value.set(x, z)
    clock.uBow.value.set(Math.cos(boat.rotation.y), -Math.sin(boat.rotation.y))
  }
}

/** 与岛上的花草共用几何。花坡在窗外独立批次里随风而动。 */
export function addBank(root: T.Group, clock: Clock) {
  const rand = rng(3653)
  const bank = new Sculpt()
  const bankTop = (x: number, z: number) =>
    -0.202 + 0.086 * Math.sin(3.13 * x + z) + 0.035 * Math.cos(x * 7) - 0.16 * (z + 1.77) ** 2
  bank.grid(
    40,
    11,
    (u, v) => {
      const x = -5.2 + 9.2 * u,
        z = -1.24 - 2.21 * v
      const y = bankTop(x, z) - (v > 0.684 ? Math.pow(3 * (v - 0.684), 2) * 1.48 : 0)
      bank.v(x, y, z, v > 0.745 ? 0x637b69 : 0x688c2e, 0.68 + 0.28 * rand())
    },
    false,
    true
  )
  const hill = new T.Mesh(bank.geometry(), coastPaint(clock))
  hill.name = '海风吹过的花坡'
  root.add(hill)
  const paint = new T.ShaderMaterial({
    uniforms: clock,
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
    attribute vec2 breeze;
    uniform float uTime,uBeat,uDusk,uNight,uWind;
    varying vec3 flower;
    void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       float t=uTime*1.92+1.8*p.x+uWind;
       float w=breeze.x*(.47+.35*uBeat);
       p.x-=w*(.74+.61*sin(t)+.36*cos(t*1.97+3.1*p.z));
       p.z+=w*.29*cos(t*.76);
       vec3 n=normalize(mat3(instanceMatrix)*normal);
       float gain=.73+.34*abs(dot(n,normalize(vec3(-.5,1.,.51))));
       vec3 key=mix(vec3(1.,.98,.93),vec3(1.16,.67,.39),uDusk);
       flower=color*gain*mix(key,vec3(.105,.18,.39),uNight);
       gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
    fragmentShader: `varying vec3 flower;void main(){gl_FragColor=vec4(flower,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
  const bunches: [GroundKind, number, number][] = [
    ['grass', 122, 1.17],
    ['fern', 17, 0.79],
    ['daisy', 22, 1.1],
    ['lily', 10, 1.04],
    ['blue', 17, 0.96],
  ]
  const q = new T.Quaternion(),
    m = new T.Matrix4(),
    axis = new T.Vector3(0, 1, 0)
  for (const [kind, count, base] of bunches) {
    const geo = meadow(kind, kind !== 'grass', false)
    const extra = kind === 'grass' ? 88 : 0
    const clump = new T.InstancedMesh(geo, paint, count + extra)
    clump.name =
      '潮声室 · ' +
      { grass: '风草', fern: '卷蕨', daisy: '白菊', lily: '金针', blue: '龙胆', bush: '青灌木', reed: '香蒲' }[kind]
    for (let i = 0; i < count; i++) {
      const x = -4.63 + rand() * 8.15
      const z = kind === 'fern' ? -2.141 - rand() * 0.365 : -1.766 - rand() * 0.715
      const s = base * (0.55 + rand() * 0.61)
      const point = new T.Vector3(x, bankTop(x, z) - 0.024, z)
      q.setFromAxisAngle(axis, rand() * TAU)
      clump.setMatrixAt(i, m.compose(point, q, new T.Vector3(s, s, s)))
    }
    if (extra) {
      const edge = rng(41322)
      for (let j = 0; j < extra; j++) {
        const x = -4.66 + (8.26 * (j + edge())) / extra,
          z = -1.52 - edge() * 0.246,
          s = 0.48 + 0.35 * edge()
        q.setFromAxisAngle(axis, edge() * TAU)
        clump.setMatrixAt(j + count, m.compose(new T.Vector3(x, bankTop(x, z) - 0.028, z), q, new T.Vector3(s, s, s)))
      }
    }
    clump.computeBoundingSphere()
    root.add(clump)
  }
}

/** 翼根平稳，腕部领拍，翼尖迟半拍起落。整群白鸟合为一次绘制。 */
export function addGulls(root: T.Group, clock: Clock) {
  const b = new Sculpt()
  const ivory = 0xfffae9,
    ash = 0x9caec5
  b.oval(ivory, 0, 0, 0, 0.093, 0.092, 0.271, 9, 5)
  b.oval(ivory, 0, 0.054, -0.215, 0.077, 0.081, 0.09, 8, 4)
  b.line(
    0xffaa23,
    0.024,
    [
      [0, 0.054, -0.25],
      [0, 0.046, -0.37],
    ],
    5
  )
  for (const side of [-1, 1]) {
    b.grid(
      13,
      3,
      (u, v) => {
        const tip = Math.pow(1 - u, 0.69)
        const x = side * (0.058 + u * 0.749)
        const y = 0.022 + 0.17 * Math.sin(u * Math.PI) - 0.051 * u + 0.032 * Math.sin(v * Math.PI)
        const z = 0.19 * tip * (v - 0.51) - 0.138 * Math.sin(Math.PI * u) + u * 0.177
        b.v(x, y, z, u > 0.81 ? 0x263345 : v > 0.84 ? ash : ivory)
      },
      false
    )
    b.line(
      ivory,
      0.039,
      [
        [0, 0, 0.127],
        [side * 0.068, 0.031, 0.358],
      ],
      4
    )
  }
  const pts = new T.InstancedMesh(
    b.geometry(),
    new T.ShaderMaterial({
      uniforms: clock,
      side: T.DoubleSide,
      vertexColors: true,
      vertexShader: `
    uniform float uTime,uNight,uDusk,uBeat;
    varying vec3 tint;
    void main(){
      float phase=uTime*1.81+float(gl_InstanceID)*1.367;
      float u=abs(position.x);
      float fly=smoothstep(.04,.62,sin(phase));
      vec3 p=position;
      p.y+=u*(.13*fly+.62*(1.-fly)*sin(phase*7.81-u*1.29));
      p.x*=1.-.087*abs(sin(phase*7.81));
      vec3 base=mix(vec3(1.23,1.17,1.09),vec3(1.21,.69,.44),uDusk);
      tint=color*mix(base,vec3(.13,.21,.36),uNight);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    }),
    7
  )
  pts.name = '归鸟 · 临海窗前'
  pts.frustumCulled = false
  const node = new T.Object3D()
  root.add(pts)
  return (time: number) => {
    for (let i = 0; i < 7; i++) {
      const t = time * (i < 4 ? 0.142 : 0.109) + i * 0.127 + (i < 4 ? -0.24 : 2.41)
      const x = (i < 4 ? -17 : 7) + 20.7 * Math.sin(t)
      const y = (i < 4 ? 1.39 : 3.64) + Math.sin(i * 12.317) * 0.64 + 0.32 * Math.sin(time * 0.97 + i * 0.53)
      const z = (i < 4 ? -28 : -39) + 6.72 * Math.cos(t) + 2.17 * Math.sin(7.84 * i)
      node.position.set(x, y, z)
      node.rotation.set(
        0.025 * Math.cos(2 * t),
        Math.atan2(-20.7 * Math.cos(t), 6.72 * Math.sin(t)),
        -0.24 * Math.cos(t + 0.43)
      )
      node.scale.setScalar(0.78 + 0.18 * Math.cos(4.63 * i))
      node.updateMatrix()
      pts.setMatrixAt(i, node.matrix)
    }
    pts.instanceMatrix.needsUpdate = true
  }
}
