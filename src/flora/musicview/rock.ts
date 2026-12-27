import * as T from 'three'
import { Sculpt, type XYZ } from '../../actors/shape'
import { TAU, rng } from '../../engine/math'
import { coastPaint, seaLevel, cape, arch, type Clock } from './bay'

const cream = 0xffedd3,
  iron = 0x284859,
  brick = 0xd94e2e,
  pine = 0x206758
function pillar(b: Sculpt, color: number, x: number, z: number, y: number, h: number, r: number, r2 = r, sides = 12) {
  b.loft(
    color,
    [
      [y, 0, 0, x, z],
      [y, r, r, x, z],
      [y + h, r2, r2, x, z],
      [y + h, 0.001, 0.001, x, z],
    ],
    sides
  )
}

function lightHouse(b: Sculpt, lit: Sculpt, x: number, z: number, y: number) {
  pillar(b, iron, x, z, y - 0.14, 0.54, 1.26, 1.16)
  for (let i = 0; i < 5; i++) {
    const r = 1.09 - i * 0.078
    pillar(b, i % 2 ? brick : cream, x, z, y + 0.32 + i * 0.814, 0.825, r, r - 0.078, 16)
    const lampZ = z + r * 0.98
    b.oval(iron, x, y + 0.77 + i * 0.81, lampZ, 0.157, 0.157, 0.082, 9, 4)
    lit.oval(0xffcc79, x, y + 0.77 + i * 0.81, lampZ + 0.058, 0.13, 0.13, 0.047, 8, 4)
  }
  pillar(b, iron, x, z, y + 4.37, 0.37, 0.747, 1.29, 18)
  pillar(b, 0x93633d, x, z, y + 4.74, 0.117, 1.34)
  const rail: XYZ[] = []
  for (let i = 0; i < 17; i++) {
    const v = (i * TAU) / 16,
      a = Math.sin(v),
      c = Math.cos(v)
    pillar(b, iron, x + a * 1.22, z + c * 1.22, y + 4.8, 0.47, 0.026, 0.026, 4)
    rail.push([x + a * 1.22, y + 5.25, z + c * 1.22])
    if (!(i % 2)) pillar(b, iron, x + a * 0.704, z + c * 0.704, y + 4.8, 1.14, 0.056, 0.056, 5)
  }
  b.line(iron, 0.034, rail, 5)
  pillar(lit, 0xffd272, x, z, y + 4.81, 1.12, 0.69, 0.69, 12)
  pillar(b, iron, x, z, y + 5.905, 0.16, 0.94)
  pillar(b, brick, x, z, y + 6.03, 0.69, 0.94, 0.045)
  pillar(b, iron, x, z, y + 6.63, 0.65, 0.051, 0.041, 6)
  b.oval(0xf6b345, x, y + 7.26, z, 0.11, 0.11, 0.11)
  b.box(iron, x, y + 0.714, z + 1.079, 0.226, 0.44, 0.066, 0.028, 8)
  const u = x + 2.42
  b.box(0xffde9d, u, y + 0.21, z - 0.54, 1.24, 0.68, 0.728, 0.024, 8)
  for (const s of [-1, 1]) {
    const first = b.count
    b.box(0xb34e30, u, y + 1.05, z - 0.54 + s * 0.37, 1.43, 0.116, 0.52, 0.008, 8)
    b.transform(first, (p) => {
      p.z -= z - 0.54 + s * 0.37
      p.y -= y + 1.05
      p.applyAxisAngle(new T.Vector3(1, 0, 0), s * 0.61)
      p.z += z - 0.54 + s * 0.37
      p.y += y + 1.05
    })
    lit.box(0xffad48, u + s * 0.695, y + 0.41, z + 0.2, 0.145, 0.2, 0.047, 0.012, 6)
  }
  b.box(iron, u, y + 0.214, z + 0.19, 0.163, 0.42, 0.04, 0.021, 7)
  b.box(cream, u - 0.68, y + 1.33, z - 0.43, 0.12, 0.296, 0.122, 0.021, 5)
}

/** 同一组山石按环切面建成，外壁有海蚀凹陷，岛顶和崖缝分开覆绿。 */
export function addIslets(root: T.Group, clock: Clock) {
  const b = new Sculpt(),
    lit = new Sculpt(),
    cloud = new Sculpt(),
    rand = rng(8783)
  function tree(x: number, y: number, z: number, r: number) {
    pillar(b, 0x745337, x, z, y, r * 0.54, r * 0.081, r * 0.06, 5)
    for (let i = 0; i < 3; i++)
      pillar(
        b,
        [pine, 0x327049, 0x629442][i],
        x,
        z,
        y + r * (0.29 + 0.291 * i),
        r * 0.59,
        r * (0.42 - 0.08 * i),
        r * 0.02,
        6
      )
  }
  const crag = (x: number, z: number, rx: number, rz: number, h: number, verdant = false, sides = 9) => {
    const vein = Array.from({ length: sides }, () => 0.89 + rand() * 0.21)
    const tint = Array.from({ length: sides }, () => 0.805 + rand() * 0.31)
    const shift = (rand() - 0.5) * 0.11
    const base = seaLevel - 0.93
    const rise = h + 0.93
    const y = [0, 0.18, 0.72, 0.95, 1, 1.037]
    const radii = [1.11, 0.96, 0.93, 0.84, 0.68, 0]
    const color = [
      0x3c6171,
      0x50687b,
      0x87909b,
      0xb7b9ac,
      verdant ? 0x619343 : 0xbab698,
      verdant ? 0x96b94c : 0xaeb4a2,
    ]
    b.grid(sides, 5, (u, _v, i, j) => {
      const r = radii[j] * vein[i],
        a = TAU * (u + shift)
      b.v(
        x + Math.sin(a) * rx * r,
        base + rise * (y[j] + (j < 5 ? (rand() - 0.5) * 0.071 : 0.0)),
        z + rz * Math.cos(a) * r,
        color[j],
        tint[i]
      )
    })
    return base + rise * 1.035
  }
  const [x, z] = [cape.x, cape.y]
  const top = crag(x, z, 7.3, 5.51, 2.36, true, 19)
  // 给播放器右上方的快捷按钮留出一段天空。
  const first = b.count,
    origin = new T.Vector3(x, top - 0.08, z)
  const scaleTower = (p: T.Vector3) => {
    p.sub(origin).multiplyScalar(0.802).add(origin)
  }
  lightHouse(b, lit, x, z, top - 0.08)
  b.transform(first, scaleTower)
  lit.transform(0, scaleTower)
  for (let i = 0; i < 23; i++) {
    const a = TAU * 0.17 + i * 2.381
    const m = Math.sin(a),
      n = Math.cos(a),
      big = i % 4 === 0
    const dx = x + m * 6.2,
      dz = z + n * 4.3
    const t = crag(dx, dz, 1.31 + rand() * 1.41, 1.327 + rand() * 0.92, 0.39 + rand() * (big ? 1.73 : 0.81), big)
    if (i % 3 === 0) tree(dx, t, dz, 0.61 + rand() * 0.74)
  }
  for (const [u, w] of [
    [-2.8, -1.23],
    [-1.95, -0.5],
    [-3.62, 0.36],
    [4.13, -1.13],
    [4.62, -0.13],
  ]) {
    tree(x + u, top - 0.293, z + w, 1.11 + rand() * 0.81)
  }

  // 两侧独立岩脚，中间是真正洞穿的拱门。沿弧线给岩层建立法线截面。
  const ax = arch.x,
    az = arch.y
  function archPoint(u: number, y: number, w: number): XYZ {
    return [ax + u * 0.576 + w * 0.817, seaLevel + y, az - u * 0.817 + w * 0.576]
  }
  b.grid(11, 24, (s, t, _i, j) => {
    const a = t * Math.PI,
      v = s * TAU
    const lump = 1 + 0.09 * Math.sin(j * 2.3) + rand() * 0.092
    const width = Math.cos(v) * 2.7 * lump
    const [u, h, w] = archPoint(
      (8.54 + width) * Math.cos(a),
      -1.6 + (8.41 + width * 0.91) * Math.sin(a),
      Math.sin(v) * 3.83
    )
    const moss = width > 1.82 && t > 0.08 && t < 0.92
    b.v(u, h, w, moss ? 0x739143 : width > -0.19 ? 0x808690 : 0x43596a, 0.8 + 0.38 * rand())
  })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const [u, , w] = archPoint((9.16 + i * 0.88) * s, 0, (rand() - 0.5) * 3.01)
      const h = crag(u, w, 2.7 + rand() * 1.67, 2.69 + rand() * 0.76, (10 - i) * 0.746 * (0.73 + 0.56 * rand()), true)
      if (i < 5 && i % 2 === 0) tree(u, h, w, 0.93 + rand() * 0.74)
    }
  }
  for (const a of [0.89, 1.03, 1.71, 1.94]) {
    const [u, h, w] = archPoint(10.27 * Math.cos(a), -1.75 + 10.71 * Math.sin(a), 0.16)
    tree(u, h, w, 0.9 + rand())
  }
  for (const [x0, z0, w0, h0] of [
    [-101, -22, 14, 9],
    [-87, -65, 17, 11],
    [-53, -121, 22, 6],
    [-120, -111, 30, 8],
    [42, -83, 21, 8.5],
    [58, -52, 14, 4],
    [98, -49, 17, 17],
    [72, -141, 27, 6],
    [-149, -42, 15, 12],
    [23, -141, 14, 6],
  ]) {
    for (let j = 0; j < 7; j++) {
      const t = (j - 3) / 3
      const u = x0 + t * w0,
        y = z0 + (rand() - 0.5) * w0 * 0.61
      crag(
        u,
        y,
        w0 * (0.29 + 0.21 * rand()),
        w0 * 0.43,
        h0 * (1.17 - 0.62 * Math.abs(t)) * (0.36 + 0.69 * rand()),
        true
      )
    }
  }
  for (const [x0, z0, s, floor] of [
    [-127, -47, 0.81, 11],
    [-98, -119, 0.68, 6.4],
    [-33, -134, 0.72, 22.8],
    [-1, -143, 0.46, 8.5],
    [40, -123, 0.98, 14],
    [119, -83, 0.91, 13],
    [146, -37, 0.88, 8],
  ]) {
    for (let i = 0; i < 13; i++) {
      const t = (i - 6) / 6
      const r = s * (5.83 + rand() * 6.68) * (1.08 - 0.43 * Math.abs(t))
      cloud.oval(
        i % 3 === 0 ? 0xfff8ea : 0xf7fbff,
        x0 + t * 21 * s,
        floor + (r * 0.48 + rand() * 3.2) * s,
        z0 + rand() * 11,
        r * 1.29,
        r * (0.41 + rand() * 0.31),
        r,
        8,
        5
      )
    }
  }
  const rockMesh = new T.Mesh(b.geometry().toNonIndexed(), coastPaint(clock))
  rockMesh.geometry.computeVertexNormals()
  rockMesh.name = '天门崖 · 归鸟岬'
  const steam = new T.Mesh(cloud.geometry().toNonIndexed(), coastPaint(clock, true))
  steam.geometry.computeVertexNormals()
  steam.name = '碎云 · 风向偏东'
  const light = new T.Mesh(lit.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  light.name = '塔灯与屋内的灯'
  const glow = new T.Mesh(
    new T.PlaneGeometry(6.7, 6.7),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: clock,
      vertexShader: `varying vec2 disc;void main(){disc=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 disc;uniform float uTime,uNight;
      void main(){
        float a=smoothstep(.53,1.,sin(uTime*1.14));
        float r=length(disc);
        float light=exp(-r*9.5)*(.35+1.45*a)*(.11+.91*uNight);
        gl_FragColor=vec4(1.,.73,.34,light);
      }
    `,
    })
  )
  glow.position.set(x, top + 4.12, z + 1.02)
  glow.name = '灯塔 · 透镜折光'
  root.add(rockMesh, steam, light, glow)
  return (time: number, night: number) => {
    steam.position.x = 2.65 * Math.sin(time * 0.039)
    const strength = 0.87 + 0.23 * night + 0.14 * Math.sin(time * 1.14)
    light.material.color.setScalar(strength)
  }
}
