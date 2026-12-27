import * as T from 'three'
import { Workshop, type Point } from '../../buildings/workshop'
import { clamp, rng, TAU } from '../../engine/math'
import { bay, land, sea } from './terrain'
import { house } from './village'
import { buildIslets } from './islets'
import { marketRoad } from './street'
import { harborGlimmer } from './reflections'
import type { RideWorld } from './world'

const harbor = 0x8c6651,
  plank = 0x835839,
  dark = 0x29414a
const glass = 0xffdb8b,
  gold = 0xfdad4a,
  cream = 0xffe6bc
type Light = (x: number, y: number, z: number, size: number, tint: number) => void

/** 港灯采用带微弱暖晕的发光点，和窗棂、屋檐共享深度遮挡。 */
function pierLights(w: RideWorld) {
  const mirror = harborGlimmer(w)
  const vertices: number[] = [],
    tints: number[] = [],
    sizes: number[] = []
  const ink = new T.Color()
  function lamp(x: number, y: number, z: number, size: number, color: number) {
    if (z > 8 && (y < sea + 7.86 || size > 9)) mirror.mark(x, y, z, size, color)
    vertices.push(x, y, z)
    ink.setHex(color)
    tints.push(ink.r, ink.g, ink.b)
    sizes.push(size)
  }
  function finish() {
    mirror.finish()
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('tint', new T.Float32BufferAttribute(tints, 3))
    geo.setAttribute('lampSize', new T.Float32BufferAttribute(sizes, 1))
    const material = new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { time: w.clock, night: w.night },
      vertexShader: `
        uniform float time;
        uniform float night;
        attribute vec3 tint;
        attribute float lampSize;
        varying vec3 hue;
        varying float power;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          float z=max(.72,-view.z);
          float pulse=.95+.05*sin(2.61*time+dot(position.xz,vec2(.714,-1.34)));
          power=pulse*mix(.19,.91,smoothstep(.03,.81,night))*(1.-smoothstep(148.,364.,z));
          if(lampSize>14.){
            vec3 p=(modelMatrix*vec4(position,1.)).xyz;
            vec2 eye=normalize(cameraPosition.xz-p.xz);
            vec2 beam=-vec2(sin(time*.674),cos(time*.674));
            power*=.83+.94*pow(max(0.,dot(eye,beam)),8.);
          }
          hue=tint;
          gl_Position=projectionMatrix*view;
          gl_PointSize=clamp(470.*lampSize*projectionMatrix[1][1]/z,1.,86.);
        }
      `,
      fragmentShader: `
        varying vec3 hue;
        varying float power;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          float r=length(uv);
          float glow=pow(max(0.,1.-r),2.)*.32+pow(max(0.,1.-r),18.)*.73;
          gl_FragColor=vec4(hue,glow*power);
        }
      `,
    })
    const points = new T.Points(geo, material)
    points.name = '归乡湾 · 隔水灯晕'
    points.renderOrder = 1
    w.place(points, 858, 1302, 356)
  }
  return { lamp, finish }
}

function lighthouse(w: RideWorld, light: Light) {
  const b = new Workshop('港口 · 长堤灯塔', 81381)
  const x = 1167,
    z = 96.31,
    y = sea + 2.24
  b.at([x, y, z], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-4.8, 7.88],
        [-0.42, 6.17],
        [0.12, 6.31],
        [0.43, 5.92],
      ],
      0x675f63,
      13
    )
    b.lathe(
      [0, 0, 0],
      [
        [0.4, 4.27],
        [1.27, 4.19],
        [1.61, 3.8],
        [5.74, 3.47],
        [6.06, 3.42],
        [10.1, 3.12],
        [13.41, 2.99],
        [17.71, 2.49],
        [21.21, 2.23],
        [22.09, 3.41],
        [22.81, 3.51],
      ],
      [0x837362, 0xa48d6a, cream, harbor, 0xf5dbc3, 0x35646a, 0xe5c39c, 0x448486, 0xaf8143, dark],
      16
    )
    b.box([0, 2.11, -3.69], [1.83, 3.67, 0.33], 0x384551)
    b.box([0, 4.11, -3.84], [2.19, 0.28, 0.67], 0x674735)
    for (let i = 0; i < 5; i++) {
      const window = 6.04 + i * 2.83,
        t = i * 0.66 - 0.91
      const radius = 3.56 - i * 0.268
      b.at([Math.sin(t) * radius, window, -Math.cos(t) * radius], -t, () => {
        b.box([0, 0, 0], [0.97, 1.79, 0.138], dark)
        b.lit(() => b.box([0, 0.02, -0.081], [0.66, 1.46, 0.092], gold))
      })
    }
    b.lit(() =>
      b.lathe(
        [0, 0, 0],
        [
          [22.74, 1.914],
          [26.38, 1.914],
        ],
        0xffedb5,
        12
      )
    )
    b.lathe(
      [0, 0, 0],
      [
        [26.29, 2.68],
        [26.75, 2.62],
        [28.17, 1.08],
        [28.81, 0.247],
        [29.71, 0.123],
      ],
      [dark, 0x2d7474, 0x397d78, 0xc49754],
      12
    )
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      const c = Math.cos(a),
        s = Math.sin(a)
      b.box([c * 1.94, 24.51, s * 1.94], [0.143, 3.63, 0.151], dark)
      b.box([c * 3.23, 23.44, s * 3.23], [0.121, 1.24, 0.129], dark)
      b.beam(
        [c * 3.23, 24.04, s * 3.23],
        [Math.cos(a + TAU / 12) * 3.23, 24.04, Math.sin(a + TAU / 12) * 3.23],
        0.116,
        0.122,
        dark
      )
    }
  })
  // 护港堤与灯塔相接，灯沿海面排成一条引航线。
  for (let i = 0; i < 12; i++) {
    const u = x + i * 0.81,
      v = z + 4 + i * 3.37
    b.box([u, sea - 1.42, v], [4.71, 5.82, 4.86], 0x6a6563)
    b.box([u, sea + 1.57, v], [4.83, 0.41, 4.88], 0xa18b72)
    if (i % 2 === 0) {
      b.box([u + 1.61, sea + 2.68, v], [0.19, 2.04, 0.2], dark)
      b.lit(() => b.box([u + 1.61, sea + 3.89, v], [0.58, 0.78, 0.62], gold))
      light(u + 1.61, sea + 4.18, v - 0.62, 3.57, 0xffb741)
    }
  }
  light(x, y + 24.57, z - 2.23, 15.91, 0xffda73)
  w.mirror(w.batch(b, x - 12, x + 16, 349))
  const lens = new Workshop('灯塔 · 透镜', 39534)
  lens.lit(() => lens.box([0, 0.02, -2.14], [1.67, 2.17, 0.23], 0xfff9d1))
  const cap = w.batch(lens, x - 4, x + 4, 327)
  cap.position.set(x, y + 24.57, z)
  w.animations.push(({ time }) => {
    cap.rotation.y = time * 0.674
  })
}

function tower(w: RideWorld, light: Light) {
  const b = new Workshop('故乡 · 暮钟楼', 9142)
  const x = 1102.7,
    z = 183.7,
    y = land(x, z)
  const shale = 0x315569
  b.at([x, y, z], 0, () => {
    b.box([0, 6.1, 0], [8.46, 34, 8.52], 0xd79255)
    b.box([0, 21.82, 0], [9.2, 1.26, 9.21], 0x6d5445)
    b.box([0, 24.76, 0], [7.87, 5.72, 7.93], 0xffdfae)
    for (let i = 0; i < 4; i++) {
      b.at([0, 24.78, 0], i * Math.PI * 0.5, () => {
        b.rod([0, 0, -3.92], [0, 0, -4.31], 2.42, dark, 20)
        b.lit(() => b.rod([0, 0, -4.33], [0, 0, -4.46], 1.977, 0xffcf73, 20))
        b.beam([0, 0, -4.52], [0.04, 1.71, -4.53], 0.18, 0.19, dark)
        b.beam([0, 0, -4.53], [-1.28, -0.48, -4.53], 0.171, 0.184, dark)
        for (const s of [-1, 1]) {
          b.box([3.81 * s, -9.41, -4.32], [0.56, 13.21, 0.41], 0xefd1aa)
          b.lit(() => b.box([1.62 * s, -7.39, -4.31], [1.51, 3.15, 0.22], glass))
        }
      })
    }
    b.lathe(
      [0, 0, 0],
      [
        [27.44, 6.53],
        [28.62, 6.67],
        [32.21, 4.34],
        [35.32, 2.41],
        [36.73, 2.61],
        [40.12, 0.66],
        [42.41, 0.17],
      ],
      [shale, 0x305465, 0x327172, 0xa07742, shale, 0xb08448],
      8,
      Math.PI / 8
    )
    b.lit(() =>
      b.lathe(
        [0, 42.71, 0],
        [
          [-0.47, 0.38],
          [0, 0.66],
          [0.64, 0.27],
        ],
        0xffc463,
        6
      )
    )
    b.box([0, 10.41, 0], [9.91, 0.73, 9.65], 0xa56447)
  })
  light(x, y + 24.79, z - 4.89, 12, glass)
  light(x, y + 42.74, z - 0.84, 7, 0xffb842)
  w.batch(b, x - 6, x + 6, 408)
}

function town(w: RideWorld, light: Light) {
  const rand = rng(731942),
    b = new Workshop('故乡湾 · 山城千窗', 15321)
  const rows = w.low ? 5 : 7
  for (let j = 0; j < rows; j++) {
    for (let x = 970 + rand() * 6.67; x < 1247; x += 8.43 + rand() * 4.21) {
      const wall = bay(x)
      const z = wall + 6.6 + j * 11.57 + rand() * 3.24
      const y = land(x, z)
      if (y < sea + 0.2 || Math.hypot(x - 1102.7, z - 183.7) < 8.7) continue
      const slope = (bay(x + 1) - bay(x - 1)) * 0.5
      const yaw = -Math.atan(slope) * 0.69 + (rand() - 0.5) * 0.24
      const floors = (rand() < 0.52 ? 2 : 1) + (j > 0 && rand() < 0.38 ? 1 : 0)
      const width = 6.16 + 2.29 * rand(),
        depth = 5.1 + 2.44 * rand()
      house(b, { x, y, z, yaw, w: width, d: depth, floors, near: false, low: w.low })
      if (rand() < 0.74)
        light(
          x - Math.sin(yaw) * 4.34,
          y + floors * 3.12 - 1.07,
          z - Math.cos(yaw) * 4.44,
          3.2 + rand() * 2.49,
          rand() < 0.34 ? 0xffedb9 : 0xff9f40
        )
    }
  }
  for (let x = 974; x <= 1241; x += 5.76) {
    const z = bay(x),
      a = Math.atan((bay(x + 1) - bay(x - 1)) * 0.5)
    b.at([x, sea, z], -a, () => {
      b.box([0, -1.32, 0], [6.66 / Math.cos(a), 4.6, 4.71], 0x676875)
      b.box([0, 1.03, 0], [6.91 / Math.cos(a), 0.31, 4.96], 0xae9069)
      b.box([0, 2.01, -1.54], [0.134, 2.36, 0.137], dark)
      b.lit(() => b.box([0, 3.14, -1.53], [0.58, 0.84, 0.59], glass))
    })
    light(x, sea + 3.27, z - 2.24, 4.2, 0xffad48)
  }
  for (let i = 0; i < 5; i++) {
    const x = 1022 + i * 31.19
    const base = bay(x)
    const length = 11.4 + rand() * 14.31
    b.box([x, sea + 1.09, base - length * 0.5], [3.62, 0.49, length + 3], plank)
    for (let d = 0; d < length; d += 3.07) {
      for (const s of [-1, 1]) {
        b.lathe(
          [x + 1.64 * s, sea, base - d],
          [
            [-1.82, 0.169],
            [2.03, 0.169],
          ],
          harbor,
          6
        )
      }
    }
    b.box([x, sea + 1.23, base - length], [9.89, 0.492, 3.31], harbor)
    for (const s of [-1, 1]) {
      b.box([x + 4.31 * s, sea + 0.267, base - length], [0.38, 5.41, 0.38], dark)
      b.lit(() => b.box([x + 4.31 * s, sea + 3.02, base - length], [0.66, 0.86, 0.61], gold))
      light(x + 4.31 * s, sea + 3.17, base - length - 0.57, 5, 0xffb452)
    }
  }
  w.batch(b, 943, 1260, 391)
  const back = new Workshop('港北 · 路旁的暖窗', 34792)
  for (let j = 0; j < 3; j++) {
    for (let x = 901 + rand() * 5; x < 1291; x += 11 + rand() * 11) {
      const z = -19.2 - j * 13.8 - 9.17 * rand(),
        y = w.soil.at(x, z)
      w.soil.shade(x, z, 7.58, 0.72, 6.51)
      house(back, {
        x,
        y,
        z,
        yaw: Math.PI + (rand() - 0.5) * 0.53,
        w: 7.6 + rand() * 2.41,
        d: 6.16,
        floors: rand() < 0.57 ? 1 : 2,
        near: j === 0,
        low: w.low,
      })
      light(x - 0.46, y + 1.8, z + 3.37, 2.21, 0xffaa4c)
    }
  }
  w.batch(back, 879, 1292, 277)
}

/** 同一座港里的渔船各自晃动。帆、桅杆和细绳都是三维几何。 */
function skiff(w: RideWorld, x: number, z: number, size: number, yaw: number, sail: boolean, seed: number) {
  const b = new Workshop('港中的小艇', seed)
  const hue = b.pick([0x804332, 0x25636d, 0x844039, 0x22586c])
  const profile: Point[] = [
    [-4.96, 0.28, 0.1],
    [-3.61, 0.71, 1.21],
    [-2.1, 1.03, 1.48],
    [0.63, 1.09, 1.41],
    [3.26, 0.83, 1.48],
    [4.69, 0.13, 1.98],
  ]
  for (const s of [-1, 1])
    for (let i = 1; i < profile.length; i++) {
      const [a, u, top] = profile[i - 1],
        [d, v, end] = profile[i]
      b.quad(
        [a, -0.62, s * u * 0.41],
        [d, -0.62, s * v * 0.41],
        [d, end * 0.47, s * v],
        [a, top * 0.47, s * u],
        hue,
        0.42,
        0.93
      )
      b.quad([a, top * 0.47, s * u], [d, end * 0.47, s * v], [d, end * 0.53, s * v], [a, top * 0.53, s * u], cream)
      if (s > 0) b.quad([a, top * 0.47, -u], [d, end * 0.47, -v], [d, end * 0.47, v], [a, top * 0.47, u], plank)
    }
  b.rod([-0.46, 0.36, 0], [-0.46, 8.41, 0], 0.109, dark, 6, 0.061)
  if (sail) {
    const white = b.pick([0xffe6bd, 0xecd9b1, 0xfff2d1])
    for (let i = 0; i < 7; i++) {
      const t = i / 7,
        v = (i + 1) / 7
      const edge = (u: number, j: number): Point => [
        -0.41 + j * u * (j > 0 ? 4.3 : 3.37),
        8.06 - 6.49 * u,
        0.31 * Math.sin(u * Math.PI),
      ]
      for (const side of [-1, 1]) {
        const a = edge(t, side),
          z = edge(v, side)
        b.quad([-0.41, a[1], 0], a, z, [-0.41, z[1], 0], i === 5 ? 0xc7653e : white, 0.836, 1.08)
      }
    }
  } else {
    b.box([-0.66, 1.23, 0], [2.79, 1.41, 1.67], 0xf1be83)
    b.box([-0.66, 2.04, 0], [3.28, 0.24, 1.96], dark)
    b.lit(() => b.box([-0.66, 1.412, 0], [2.24, 0.63, 1.71], glass))
    for (const s of [-1, 1]) b.rod([-0.46, 7.41, 0], [s * 3.18, 0.74, 0], 0.041, dark, 4)
  }
  b.lit(() => b.box([-0.46, 8.42, 0], [0.23, 0.29, 0.26], glass))
  const boat = w.batch(b, x - 9, x + 9, 392)
  if (!w.low || sail) w.mirror(boat)
  boat.scale.setScalar(size)
  w.animations.push(({ time }) => {
    boat.position.set(x + Math.sin(0.19 * time + seed) * 0.52, sea + 0.127 * Math.sin(0.82 * time + seed), z)
    boat.rotation.set(
      0.064 * Math.cos(time + seed),
      yaw + 0.08 * Math.sin(time * 0.23 + seed),
      0.023 * Math.cos(time * 0.76 + seed),
      'YXZ'
    )
  })
}

export function buildPort(w: RideWorld) {
  const { lamp, finish } = pierLights(w)
  town(w, lamp)
  marketRoad(w, lamp)
  lighthouse(w, lamp)
  tower(w, lamp)
  buildIslets(w)
  const boats = [
    [724, 82, 1.01, -0.21],
    [763, 183, 1.46, 0.16],
    [824, 105, 0.93, -0.62],
    [887, 67, 1.11, 0.61],
    [937, 133, 1.06, 0.14],
    [997, 44, 0.85, 0.41],
    [1046, 76, 0.94, -0.127],
    [1076, 96, 0.86, 0.37],
    [1128, 83, 1.09, -0.46],
    [1152, 112, 0.813, 0.361],
    [1185, 83, 0.93, 0.21],
    [743, -36.7, 1.11, 0.69],
  ]
  boats.forEach(([x, z, r, a], i) => {
    if (land(x, z) > sea - 0.29) return
    skiff(w, x, z, clamp(r, 0.5, 1.52), a, i < 5 || i === 11, i + 193)
  })
  finish()
}
