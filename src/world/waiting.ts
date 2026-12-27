import * as T from 'three'
import { Sculpt, type XYZ } from '../actors/shape'
import { mix, rng, smooth, TAU } from '../engine/math'
import { atPier } from './atlas'
import type { Island } from './island'

const colors = [0x3f6573, 0x356479, 0x52506e, 0x3f6977, 0x633f5c, 0x455b70, 0x466278]
const trim = [0xa9d2cd, 0x7db0c7, 0x987b9b, 0x84b0bb, 0xcc8b82, 0xafbfcd, 0xcdab74]
const moon = 0x9fc8cc,
  shadow = 0x151f32,
  eye = 0xf2ffff,
  slip = 0xffdca2
const up = new T.Vector3(1, 0, 0)

/** 与主角共享厘米制放样。沉船上的人只剩下淡去的颜色，手中仍攥着那张亮色船票。 */
export function makeTraveler(k: number, facingUp: boolean) {
  const b = new Sculpt()
  const coat = colors[k],
    hem = trim[k]
  const long = k === 2 || k === 4 || k === 5
  const soft = k === 4 || k === 0
  const w = k === 3 ? 1.18 : k === 0 ? 0.87 : 1
  const scarf = k === 1 || k === 3 || k === 4
  b.loft(
    coat,
    [
      [long ? -88 : -60, long ? 31 : 21, 13, 0, 2, 0.48],
      [-52, 21, 13, 0, 1, 0.78],
      [-39, 16.9, 10],
      [-25, 19, 11, 0, 0, 0.92],
      [-15, 22, 10],
      [-8, 17, 8],
      [0, 6, 6],
    ],
    14,
    1,
    (a, t, p) => {
      p.x *= w
      p.z += Math.cos(a * 7 + t * 3.1) * (1 - t) * 1.34
      return 0.92 + 0.13 * Math.cos(a * 7 - t * 0.92)
    }
  )
  b.loft(
    hem,
    [
      [-48, 20.5 * w, 13.2, 0, 1],
      [-45, 19.5 * w, 12.9, 0, 1],
    ],
    14
  )
  b.stroke(
    hem,
    [
      [-10, -4, -1, 3.8, 1.3],
      [-9, -9, -8, 3, 1.3],
      [1, -28, -11, 2, 0.81],
      [8, -13, -10, 2.7, 0.75],
      [8, -6, -5, 2.4, 0.74],
    ],
    [0, 1, 0],
    6
  )
  if (scarf) {
    b.loft(
      hem,
      [
        [-10, 9, 10.6, 0, -1],
        [-7, 12.4, 11.3, 0, 0],
        [-2, 10, 9, 0, -1],
      ],
      10
    )
    b.stroke(
      hem,
      [
        [7, -6, 5, 4, 0.72],
        [23, -16, 11, 3.4, 0.6],
        [40, -18, 8, 2.9, 0.51],
        [59, -21, 18, 1.1, 0.55],
      ],
      [0, 1, 0],
      5
    )
  } else for (const y of [-27, -32, -37]) b.oval(0xc8ac78, 0, y, -11.2, 0.96, 0.96, 0.66, 6, 3)
  for (const s of [-1, 1]) {
    const axis = s * 19 * w
    const low = s < 0 && k % 3 !== 2
    const sleeve: XYZ = low ? [s * 24, -51, -7] : [s * (k === 3 ? 15 : 10), -32, -19]
    b.stroke(
      coat,
      [
        [s * 13, -11, 1, 6.8, 7.77],
        [axis, -15, 0, 7.1, 8.1],
        [axis * 1.22, -30, -3, 6.4, 6.1],
        [...sleeve, 5.23, 5.1],
      ],
      [1, 0, 0],
      8
    )
    const hand: XYZ = low ? [s * 23, -56, -10] : [s * (k === 3 ? 12 : 7), -29, -22]
    b.oval(moon, ...hand, 3.45, 5.12, 2.67, 7, 5, -s * 0.3)
    if (!low && s === 1) {
      const x = hand[0],
        y = hand[1]
      b.box(slip, x - 1, y + 5, -22, 4.21, 6.12, 0.25, 0.1, 8)
      for (let j = 0; j < 3; j++) b.box(0x865544, x - 1, y + 9 - j * 1.56, -22.3, 2.75, 0.28, 0.08, 0.04, 6)
      b.oval(0xd16042, x + 0.4, y + 2.55, -22.31, 1.34, 1.34, 0.1, 7, 4)
      b.line(
        moon,
        0.91,
        [
          [x + 2.5, y + 1, -22],
          [x + 1, y + 2, -23.6],
          [x - 1.6, y + 1.6, -23.3],
        ],
        5
      )
    }
    const a = long ? -76 : -54
    b.stroke(
      0x293d54,
      [
        [s * 10, a, 1, 9, 8],
        [s * 10.77, -99, -1, 7.31, 6.12],
        [s * 10.42, -138, 1, 4.43, 4.2],
      ],
      [1, 0, 0],
      8,
      1
    )
    b.oval(shadow, s * 10.5, -141, -4.41, 5.4, 5.3, 10.7, 8, 5)
  }
  b.oval(moon, 0, -2, 0, 5.2, 11, 5.3)
  const first = b.count
  b.loft(
    moon,
    [
      [-1, 1.68, 4.17, 0, -4],
      [2.2, 6.21, 7.47, 0, -2.14],
      [6.71, 9.12, 8.81, 0, -1],
      [13.2, 9.86, 9.1],
      [19.1, 9.67, 8.8],
      [23.25, 4, 4],
    ],
    13,
    2
  )
  b.oval(shadow, 0, 15, 2.3, 11.1, 11.66, 10.73, 15, 8)
  for (const s of [-1, 1]) {
    b.oval(shadow, s * 3.93, 9.93, -9.59, 2.92, 1.96, 0.6, 9, 5, -s * 0.148)
    b.oval(eye, s * 3.93, 10.04, -10.13, 0.77, 0.71, 0.3, 7, 4)
    b.oval(moon, s * 9.32, 8.16, -0.62, 1.86, 2.86, 1.44, 6, 4)
    b.stroke(
      shadow,
      [
        [s * 6, 21, -4, 4.76, 3.7],
        [s * 8.36, 17, -5.1, 3.42, 3.11],
        [s * 9.67, 7, -4.83, 1.91, 2.6],
        [s * 9.59, 1.31, -5.33, 0.11, 0.39],
      ],
      [1, 0, 0],
      6
    )
    if (long) {
      b.stroke(
        shadow,
        [
          [s * 7, 16, 5.43, 6, 6],
          [s * 11, 2, 7, 5.29, 5.45],
          [s * 14, -6, 11, 4.13, 3.51],
          [s * 19, -15, 16, 3.46, 2.2],
          [s * 26, -16, 21, 0.15, 0.22],
        ],
        [1, 0, 0],
        7
      )
      if (k === 2) b.oval(hem, s * 14, -6, 11, 5, 1.31, 3.91)
    }
  }
  for (let n = 0; n < 6; n++) {
    const u = -8 + n * 3.1
    b.stroke(
      shadow,
      [
        [u * 0.88, 22, -4, 3.7, 2.2],
        [u, 16.7, -8.19, 2.66, 2.38],
        [u + 1.7, 12.71 + 2.1 * Math.cos(n * 1.9 + k), -10.43, 0.17, 0.1],
      ],
      [1, 0, 0],
      6,
      1
    )
  }
  if (k === 3 || k === 6) {
    b.loft(
      hem,
      [
        [17, 11.2, 10.3, 0, -1],
        [18, k === 6 ? 24 : 14, k === 6 ? 22 : 14],
        [20, 12, 11],
        [26, 10, 9],
        [27, 0, 0],
      ],
      13
    )
    b.loft(
      coat,
      [
        [20, 12.41, 11.6],
        [22, 11.79, 10.97],
      ],
      13
    )
  } else if (k === 4 || k === 5) b.oval(shadow, 5, 24, 7, 6, 5, 6)
  if (k === 1 || k === 3)
    b.stroke(
      0x486076,
      [
        [-5, 4, -9, 2, 1.01],
        [0, 1, -10, 3.88, 2],
        [5, 4, -9, 2, 1.01],
      ],
      [0, 1, 0],
      6
    )
  b.line(
    0x44576a,
    0.46,
    [
      [-2, 4.6, -9.04],
      [0, 4.3, -9.3],
      [2, 4.6, -9.04],
    ],
    5
  )
  const pitch = facingUp ? (k === 6 ? 0.69 : soft ? 0.64 : 0.52) : -0.26
  b.transform(first, (p) => p.applyAxisAngle(up, pitch))
  return b.geometry()
}

type Passenger = { root: T.Mesh; seed: number; a: number; y: number; variant: number }

/** 乘客排在另一层海里。独立相机采用与栈桥实景一致的投影，海面逐像素折射水下角色。 */
export class WaitingLine {
  private scene = new T.Scene()
  private film = new T.WebGLRenderTarget(1024, 576, { samples: 2 })
  private figures: Passenger[] = []
  private models = Array.from({ length: 7 }, (_, i) => [makeTraveler(i, false), makeTraveler(i, true)])
  private ash: T.Points
  private previous = -1
  private ticketLight = new T.PointLight('#a2e8ff', 13, 8, 1.52)
  constructor(private w: Island) {
    const random = rng(774145)
    const key = new T.DirectionalLight('#ddfff9', 1.84)
    key.position.set(1, 8, 4)
    this.scene.add(key, new T.HemisphereLight('#dafff9', '#3f65a3', 1.76), this.ticketLight)
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x030916 })
    const slots = [3, 5, 6, 7, 8, 8]
    for (const [row, n] of slots.entries()) {
      for (let i = 0; i < n; i++) {
        const variant = row === 0 ? [3, 4, 0][i] : (row * 3 + i * 5 + 4) % 7
        const person = new T.Mesh(this.models[variant][0], material)
        const [x, z] = atPier(
          -12.2 - row * 1.36 + (random() - 0.5) * 0.24,
          -0.56 + (i - (n - 1) * 0.5) * 0.964 + (random() - 0.5) * 0.25
        )
        const h = (row === 0 ? 0.97 : 0.817) + random() * (row === 0 ? 0.077 : 0.23)
        const y = -0.72 - random() * 0.25 - row * 0.06
        person.position.set(x, y, z)
        person.scale.setScalar(0.01 * h)
        const [a, b] = atPier(-8.1, -0.38)
        const yaw = Math.atan2(a - x, z - b)
        person.rotation.set(0, -yaw, 0.08 * (random() - 0.5), 'YXZ')
        person.name = '船上乘客 ' + (this.figures.length + 1)
        this.figures.push({ root: person, a: yaw, seed: random() * TAU, y, variant })
        this.scene.add(person)
      }
    }
    const data = new T.BufferGeometry(),
      dots = []
    for (let i = 0; i < 330; i++) {
      const [x, z] = atPier(-11.98 - random() * 9.21, -0.35 + random() * 11 - 5.5)
      dots.push(x, -random() * 3, z)
    }
    data.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
    this.ash = new T.Points(
      data,
      new T.PointsMaterial({ color: '#76eeee', transparent: true, opacity: 0.58, size: 0.032, depthWrite: false })
    )
    this.scene.add(this.ash)
    w.sky.water.uniforms.passengers.value = this.film.texture
    this.film.texture.name = '三十七张没剪的票'
  }
  get count() {
    return this.figures.length
  }
  show(index: number, age: number, still: boolean) {
    const { camera, renderer, sky, time } = this.w
    const w = renderer.domElement.width,
      h = renderer.domElement.height
    const ratio = Math.min(1, 1296 / Math.max(w, h))
    const x = Math.round(w * ratio),
      y = Math.round(h * ratio)
    if (x !== this.film.width || y !== this.film.height) this.film.setSize(x, y)
    const u = sky.water.uniforms
    u.pixelSize.value.set(w, h)
    u.quay.value.set(index ? 1 : smooth(0, 0.84, age), index === 2 ? smooth(0, 0.66, age) : 0)
    if (time - this.previous < 0.014) return
    this.previous = time
    for (const [i, p] of this.figures.entries()) {
      const look = index >= 2 || i === 1 || i % 8 === 7 || (index === 1 && i % 3 === 0)
      p.root.geometry = this.models[p.variant][look ? 1 : 0]
      const tilt = still ? 0 : 0.037 * Math.cos(time * 0.94 + p.seed)
      p.root.rotation.y = -p.a + tilt
      p.root.rotation.x = mix(-0.11, 0.05, Number(look)) + 0.54 * tilt
      const lift = !still && index === 2 ? 0.32 * smooth(0, 0.71, age) * (1 - smooth(0.92, 2.81, age)) : 0
      p.root.position.y = p.y + tilt * 1.79 + lift
    }
    this.ash.position.y = 0.23 * Math.sin(time * 0.886)
    this.ticketLight.position.copy(this.figures[1].root.position)
    this.ticketLight.position.y += 1.36
    const target = renderer.getRenderTarget()
    const old = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha(),
      shade = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = false
    renderer.setClearColor(0, 0)
    try {
      renderer.setRenderTarget(this.film)
      renderer.render(this.scene, camera)
    } finally {
      renderer.setRenderTarget(target)
      renderer.setClearColor(old, alpha)
      renderer.shadowMap.enabled = shade
    }
  }
}
