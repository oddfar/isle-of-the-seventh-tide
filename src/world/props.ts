import * as T from 'three'
import { BeachCoconut } from './coconut'
import { rng, TAU, type XZ } from '../engine/math'
import { type Collision } from '../engine/collision'
import { has, knows, flag, type Save } from '../story/model'
import { createSilverSchool } from '../flora/fauna/silver-school'
import { locations as L, PIER_YAW, type Site } from './atlas'
import { Carving, color, type P3 } from './shapes'
import { height, surface } from './terrain'

const sand = '#e7c892',
  wood = '#875039',
  dark = '#4d3025',
  brass = '#d7a045',
  silk = '#cf2432',
  ink = '#2b2940'
const asPoint = ([x, z]: XZ, h = 0): P3 => [x, surface(x, z) + h, z]

function message(lines: string[], width: number, height: number, bg = '#ece1ba', fg = '#553c30', seal = true) {
  const img = document.createElement('canvas')
  img.width = 512
  img.height = Math.max(128, Math.round((512 * height) / width))
  const c = img.getContext('2d')!
  c.fillStyle = bg
  c.fillRect(0, 0, img.width, img.height)
  c.strokeStyle = fg + '66'
  c.lineWidth = 4
  c.strokeRect(12, 12, img.width - 24, img.height - 24)
  c.fillStyle = fg
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const step = Math.min((img.height - 32) / lines.length, (454 / Math.max(...lines.map((l) => l.length))) * 1.22)
  c.font = 'bold ' + Math.floor(step * 0.76) + 'px "Songti SC","SimSun",serif'
  lines.forEach((v, i) => c.fillText(v, 256, img.height / 2 + (i + 0.5 - lines.length / 2) * step))
  if (seal) {
    c.strokeStyle = '#ac2f27'
    c.lineWidth = 5
    c.strokeRect(414, img.height - 96, 60, 60)
    c.font = 'bold 43px "Songti SC",serif'
    c.fillStyle = '#ab2429'
    c.fillText('汐', 444, img.height - 64)
  }
  const tex = new T.CanvasTexture(img)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide })
  )
  mesh.receiveShadow = true
  return mesh
}

function fanShell(b: Carving, p: P3, r: number, tone: string, a: number) {
  const p1: P3 = [p[0] - 0.028 * r, p[1], p[2]]
  for (let j = 0; j < 7; j++) {
    const t = j * 0.36 - 1.08 + a,
      u = t + 0.38
    const radius = r * (0.86 + 0.14 * Math.sin((Math.PI * j) / 6))
    const pt = (q: number): P3 => [
      p[0] + radius * Math.sin(q),
      p[1] + r * (0.13 + 0.05 * (j % 2)),
      p[2] + radius * Math.cos(q),
    ]
    b.tri(p1, pt(t), pt(u), color(tone, 0.78), color(tone, 1.08), tone)
  }
}
export class Props {
  readonly root = new T.Group()
  private objects = new Map<Site, T.Object3D>()
  readonly coconut = new BeachCoconut()
  private fish = createSilverSchool()
  private drift: T.Mesh
  private flames: T.Mesh[] = []
  private fireOn = false
  private smallLight = new T.PointLight('#ff8c38', 0, 6.64, 1.58)
  private smoke: T.Mesh[] = []
  private staticBatch = new Carving()
  private rand = rng(616715)
  constructor(private solids: Collision) {
    this.camp()
    this.crossroads()
    this.keepsakes()
    this.landmarks()
    this.drift = this.floatingLog()
    this.root.add(this.fish.root)
    const many = this.staticBatch.mesh()
    many.name = '沿途遗物与标志'
    this.root.add(many)
    this.staticBatch = new Carving()
  }
  private put(site: Site, mesh: T.Object3D, offset = 0.025) {
    mesh.position.set(...asPoint(L[site], offset))
    this.objects.set(site, mesh)
    this.root.add(mesh)
    mesh.name = '遗物 · ' + site
  }

  private camp() {
    const b = this.staticBatch
    const [x, y, z] = asPoint(L.fire, 0.034)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU
      b.gem(
        [x + 0.625 * Math.cos(a), y + 0.041, z + 0.594 * Math.sin(a)],
        [0.163, 0.126, 0.147],
        i % 3 === 0 ? '#777477' : '#a0988a',
        i * 33,
        0.29,
        6,
        4
      )
    }
    b.rod([x, y - 0.025, z], [x, y + 0.01, z], 0.581, 0.581, '#64503f', 15)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      b.rod(
        [x + 0.432 * Math.cos(a), y + 0.068, z + 0.466 * Math.sin(a)],
        [x - 0.083 * Math.cos(a), y + 0.48, z - 0.091 * Math.sin(a)],
        0.072,
        0.043,
        wood,
        7
      )
    }
    for (const k of [-1, 1]) {
      b.rod([x + k * 0.705, y - 0.17, z - 0.03], [x + k * 0.64, y + 0.92, z], 0.046, 0.028, dark)
      b.rod([x + k * 0.65, y + 0.7, z], [x + k * 0.56, y + 0.925, z + 0.04], 0.029, 0.017, dark)
    }
    b.rod([x - 0.856, y + 0.797, z], [x + 0.83, y + 0.825, z], 0.021, 0.016, '#b97542')
    b.gem([x + 0.87, y + 0.059, z - 0.51], [0.3, 0.13, 0.27], '#b78852', 3, 0.11)
    this.smallLight.position.set(x, y + 0.67, z)
    this.root.add(this.smallLight)
    for (let i = 0; i < 7; i++) {
      const b = new Carving()
      b.gem([0, 0.3, 0], [0.124, 0.34, 0.111], i % 2 === 0 ? '#ff8b31' : '#ffce54', i * 23, 0.31, 5, 4)
      const flame = b.mesh(
        false,
        false,
        new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.91, depthWrite: false })
      )
      flame.position.set(x + Math.cos(i) * 0.138, y + 0.066, z + Math.sin(i) * 0.143)
      this.flames.push(flame)
      this.root.add(flame)
    }
    for (let i = 0; i < 6; i++) {
      const puff = new T.Mesh(
        new T.IcosahedronGeometry(0.15, 0),
        new T.MeshBasicMaterial({ color: '#ddd5ca', transparent: true, depthWrite: false, opacity: 0.18 })
      )
      this.smoke.push(puff)
      this.root.add(puff)
    }
    for (const site of ['shore', 'brush'] as const) {
      const [x, , z] = asPoint(L[site], 0.055)
      const tint = site === 'shore' ? '#789899' : '#b77a48'
      const point = (u: number, v: number, h = 0): P3 => [x + u, surface(x + u, z + v) + 0.056 + h, z + v]
      for (let j = 0; j < 14; j++) {
        const d = (j - 7) * 0.127
        b.quad(
          point(-0.475, d),
          point(-0.475, d + 0.121),
          point(0.475, d + 0.121),
          point(0.475, d),
          j === 1 || j === 12 ? '#fff1c8' : tint
        )
      }
      b.rod(point(-0.44, -0.69, 0.105), point(0.44, -0.69, 0.105), 0.116, 0.116, '#dbad7a', 9)
      b.gem(point(0.61, 0.5, 0.064), [0.213, 0.16, 0.17], '#724833', 11, 0.05)
    }
    const [cx, cz] = L.coconut
    this.put('coconut', this.coconut.root, 0.0038)
    const normal = new T.Vector3(
      surface(cx - 0.09, cz) - surface(cx + 0.09, cz),
      0.18,
      surface(cx, cz - 0.09) - surface(cx, cz + 0.09)
    ).normalize()
    this.coconut.root.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal)
    for (const site of ['plank', 'timber'] as const) {
      const o = new Carving()
      for (let k = 0; k < 3; k++) {
        o.block(
          [0, 0.036 + 0.095 * k, 0],
          [1.56 - 0.17 * k, 0.094, 0.292],
          k === 1 ? '#c99669' : '#ac754e',
          0.6 - 0.19 * k
        )
        o.block([0.42, 0.09 + 0.095 * k, -0.106], [0.055, 0.019, 0.052], '#614a36')
      }
      this.put(site, o.mesh(), 0.018)
    }
  }

  private crossroads() {
    const b = this.staticBatch
    const [x, y, z] = asPoint(L.note)
    const postX = x + 0.02,
      postZ = z - 0.41
    b.rod([postX, y - 0.16, postZ], [postX - 0.046, y + 2.53, postZ], 0.102, 0.067, '#6e4733', 7)
    this.solids.circle({ x: postX, z: postZ, radius: 0.1, base: y - 0.2, top: y + 2.53 }, '路标')
    for (const s of [-1, 1]) {
      const h = y + 2.07 + s * 0.16
      const tint = s === -1 ? '#986246' : '#b67e55'
      b.block([postX + 0.35 * s, h, postZ + 0.07], [1.22, 0.261, 0.115], tint, 0, 0.033 * s)
      for (const depth of [-0.01, 0.14]) {
        const v = postZ + depth
        b.tri(
          [postX + s * 0.89, h + 0.22, v],
          [postX + s * 1.229, h + 0.04, v],
          [postX + s * 0.89, h - 0.17, v],
          tint
        )
      }
      for (let i = 0; i < 3; ++i) {
        b.block([postX + s * (0.35 + 0.196 * i), h + 0.024, postZ + 0.136], [0.09, 0.026, 0.008], sand, 0.0, 0.08 * s)
      }
      b.block([postX + 0.82 * s, h + 0.065, postZ + 0.137], [0.17, 0.029, 0.009], sand, 0, -0.61 * s)
      b.block([postX + 0.82 * s, h - 0.011, postZ + 0.137], [0.17, 0.029, 0.009], sand, 0, 0.61 * s)
    }
    const note = message(['别想逃出去', '除非', '你选对了路'], 0.54, 0.59)
    note.position.set(postX - 0.021, y + 1.39, postZ + 0.116)
    note.rotation.z = 0.116
    this.root.add(note)
    b.gem([postX - 0.037, y + 1.62, postZ + 0.143], [0.024, 0.025, 0.02], brass)
    const red = '#9d211f'
    // 血记就涂在左岔路枯树朝向玩家的一面。路面也留有方向一致的指痕。
    const tx = 53.88,
      tz = -50.03,
      ty = surface(tx, tz)
    for (const k of [-1, 0, 1]) {
      const zz = tz + 0.21
      b.rod(
        [tx + 0.06 + k * 0.09, ty + 0.75, zz],
        [tx + 0.19 + k * 0.081, ty + 1.41, zz - 0.054],
        0.023,
        0.044,
        red,
        4
      )
    }
    b.rod([tx + 0.19, ty + 1.42, tz + 0.17], [tx + 0.02, ty + 1.26, tz + 0.22], 0.041, 0.037, red)
    for (let i = 0; i < 16; ++i) {
      const x = 55.06 + this.rand() * 1.47,
        z = -50.89 + this.rand() * 3.63
      const p = surface(x, z)
      b.gem([x, p + 0.013, z], [0.026 + this.rand() * 0.093, 0.018, 0.024 + this.rand() * 0.115], red, i, 0.36, 5, 3)
    }
    for (const [x, z] of [
      [56.22, -48.42],
      [67.84, -48.42],
    ]) {
      const y = surface(x, z)
      b.rod([x, y - 0.14, z], [x, y + 1.11, z], 0.07, 0.058, wood, 6)
      const left = x < 62
      b.block([x, y + 0.86, z], [0.38, 0.54, 0.088], left ? '#8f5a46' : '#976343', 0, left ? 0.11 : -0.11)
      if (left) {
        for (let i = 0; i < 3; i++)
          b.block([x - 0.054 + 0.051 * i, y + 0.849, z + 0.05], [0.031, 0.312, 0.014], red, 0, -0.33)
        b.block([x, y + 0.968, z + 0.054], [0.18, 0.047, 0.015], red, 0, 0.17)
      }
    }
  }

  private keepsakes() {
    const b = this.staticBatch
    const [x, y, z] = asPoint(L.grave)
    for (let i = 0; i < 4; i++) {
      const u = x + [0, -1.7, -2.62, 2.1][i],
        v = z + [0, -0.8, -1.93, -1.73][i]
      const h = surface(u, v) - 0.04
      const stone = i === 0 ? '#687580' : '#7a827d'
      b.block([u, h + 0.13, v], [1.16, 0.33, 0.693], stone)
      b.block([u, h + 0.743, v], [0.724, 0.97, 0.302], stone, 0, i === 0 ? 0 : this.rand() * 0.23)
      b.block([u, h + 1.236, v], [0.69, 0.13, 0.289], stone)
      b.block([u, h + 1.354, v], [0.55, 0.12, 0.246], stone)
      this.solids.box({ x: u, z: v, w: 0.86, d: 0.446, from: h - 0.22, to: h + 1.43 }, '墓碑')
      b.gem([u + 0.26, h + 0.38, v + 0.17], [0.24, 0.146, 0.11], '#607245', i, 0.2, 6, 3)
    }
    const tablet = message(['许  汐', '十九岁', '六月七日'], 0.47, 0.72, '#536174', '#cfceae', false)
    tablet.position.set(x, y + 0.762, z + 0.154)
    this.root.add(tablet)
    const bottle = new Carving()
    bottle.rod([0, 0.021, 0], [0, 0.32, 0], 0.083, 0.084, '#278d80', 9)
    bottle.rod([0, 0.32, 0], [0, 0.379, 0], 0.086, 0.034, '#65aa98', 9)
    bottle.rod([0, 0.38, 0], [0, 0.49, 0], 0.035, 0.037, '#1b746f', 8)
    bottle.rod([0, 0.48, 0], [0, 0.521, 0], 0.025, 0.032, wood, 7)
    bottle.rod([0, 0.091, 0], [0, 0.243, 0], 0.086, 0.086, '#fff0c2', 9)
    bottle.gem([0.025, 0.19, 0.084], [0.034, 0.046, 0.017], silk, 195)
    const jar = bottle.mesh()
    jar.rotation.z = 0.38
    this.put('bottle', jar, 0.005)
    const lens = new Carving()
    lens.rod([0, 0, 0], [0, 0.16, 0.02], 0.29, 0.257, brass, 18)
    lens.gem([0, 0.16, 0], [0.239, 0.119, 0.23], '#72dee9', 81, 0, 12, 6)
    lens.gem([-0.08, 0.25, 0.04], [0.06, 0.02, 0.031], '#ffffff', 92, 0.03, 6, 4)
    this.put('lens', lens.mesh())
    const half = new Carving()
    // 月螺汀的半枚鱼佩。尾鳍留着月牙形的缺口，和小满画的断面一致。
    half.gem([0, 0.046, -0.032], [0.158, 0.048, 0.224], '#ba722e', 123, 0.024, 18, 8)
    half.gem([0, 0.06, -0.032], [0.153, 0.048, 0.217], '#ecb342', 123, 0.018, 18, 8)
    const brassLine = (a: P3, b: P3, r = 0.005, col = '#945729') => half.rod(a, b, r, r, col, 6)
    const faceY = (x: number, z: number) =>
      0.061 + 0.048 * Math.sqrt(Math.max(0.03, 1 - (x / 0.153) ** 2 - ((z + 0.032) / 0.217) ** 2))
    for (const dir of [-1, 1]) {
      const root: P3 = [dir * 0.017, 0.066, 0.132],
        end: P3 = [dir * 0.153, 0.056, 0.286]
      const tip: P3 = [dir * 0.046, 0.049, 0.204]
      const middle: P3 = [dir * 0.086, 0.073, 0.202]
      half.quad(root, tip, end, middle, '#bf7431', '#ffd271')
      half.quad(root, middle, end, [dir * 0.151, 0.049, 0.203], '#eeaf45', '#b46d32')
      brassLine(root, middle)
      brassLine(middle, end)
      brassLine(root, [dir * 0.147, 0.062, 0.237], 0.004, '#fff0a0')
      half.tri(
        [dir * 0.107, 0.064, -0.081],
        [dir * 0.196, 0.054, 0.084],
        [dir * 0.132, 0.077, 0.025],
        '#ad6931',
        '#fbcb69',
        '#ed9b3b'
      )
      brassLine([dir * 0.122, 0.069, -0.041], [dir * 0.193, 0.055, 0.084], 0.004, '#ffde82')
    }
    for (let i = 0; i < 4; i++)
      for (let j = -1; j <= 1; j++) {
        const left = j * 0.069,
          z = i * 0.046 - 0.041
        if (i + j * j > 3) continue
        const a: P3 = [left - 0.033, faceY(left - 0.033, z), z]
        const b: P3 = [left, faceY(left, z + 0.023), z + 0.023]
        const c: P3 = [left + 0.033, faceY(left + 0.033, z), z]
        brassLine(a, b, 0.004)
        brassLine(b, c, 0.004)
        brassLine([left - 0.028, a[1] + 0.002, z - 0.008], [left, b[1] + 0.002, z + 0.013], 0.0025, '#ffdf84')
      }
    half.rod([0.034, 0.089, -0.146], [0.034, 0.11, -0.146], 0.042, 0.035, '#934b1b', 15, true, '#ffdf87')
    half.gem([0.034, 0.113, -0.146], [0.023, 0.008, 0.023], ink, 54, 0.005, 12, 5)
    half.gem([0.026, 0.121, -0.154], [0.007, 0.002, 0.007], '#fff4c4', 44, 0.03, 7, 3)
    const loop = (t: number): P3 => [-0.144 + 0.035 * Math.sin(t), 0.075, -0.087 + 0.035 * Math.cos(t)]
    for (let i = 0; i < 15; i++) brassLine(loop((i * TAU) / 15), loop(((i + 1) * TAU) / 15), 0.009, '#ce8727')
    half.rope([-0.164, 0.083, -0.081], [-0.343, 0.062, 0.168], 0.029, 0.011, silk)
    half.rope([-0.181, 0.084, -0.072], [-0.343, 0.06, 0.17], 0.018, 0.006, '#ff5631')
    half.gem([-0.346, 0.062, 0.176], [0.017, 0.015, 0.022], '#f4b745', 132, 0.08)
    for (let i = 0; i < 5; i++)
      half.rope(
        [-0.353, 0.058, 0.187],
        [-0.46 + i * 0.012, 0.057, 0.287 + i * 0.007],
        0.019,
        0.0057,
        i % 2 ? silk : '#f15139'
      )
    this.put('cove', half.mesh())
    const token = message(['回程车票', '六月七日'], 0.414, 0.232)
    token.rotation.set(-1.35, -0.056, 0.29)
    this.put('token', token, 0.126)
    const [sx, sy, sz] = asPoint(L.scarf)
    b.rod([sx, sy - 0.08, sz], [sx + 0.068, sy + 1.36, sz], 0.078, 0.06, wood)
    for (const dir of [-1, 1]) {
      const a: P3 = [sx, sy + 1.3, sz]
      let p = a
      for (let j = 1; j <= 6; j++) {
        const u: P3 = [
          sx - j * 0.081,
          sy + 1.3 - j * 0.071 + 0.115 * Math.sin(j + dir),
          sz + 0.114 * Math.cos(j + dir),
        ]
        b.quad(p, u, [u[0], u[1] - 0.08, u[2]], [p[0], p[1] - 0.08, p[2]], silk)
        p = u
      }
    }
    const [ax, ay, az] = asPoint(L.oath)
    b.gem([ax, ay + 0.27, az], [1.1, 1.27, 0.609], '#718484', 4622, 0.059, 8, 6)
    const oath = message(['我一定', '带你回去'], 0.68, 0.46, '#64797a', '#ffe8b5', false)
    oath.position.set(ax, ay + 0.757, az + 0.558)
    oath.rotation.x = -0.19
    this.root.add(oath)
    this.solids.circle({ x: ax, z: az, radius: 0.73, base: ay - 0.27, top: ay + 1.55 }, '誓石')
    const [cx, cy, cz] = asPoint(L.stones)
    b.rod([cx, cy - 0.19, cz], [cx, cy + 0.18, cz], 1.22, 1.05, '#858a87', 12)
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7
      const u = cx + 0.77 * Math.sin(a),
        v = cz + 0.77 * Math.cos(a)
      fanShell(b, [u, cy + 0.197, v], 0.27, j < 3 ? '#ffe9c4' : j < 5 ? '#ffbf6a' : '#c6f3f9', a)
      if (j === 0 || j === 3 || j === 5) {
        b.gem([cx + 0.49 * Math.sin(a), cy + 0.21, cz + 0.49 * Math.cos(a)], [0.046, 0.03, 0.046], brass)
      }
    }
    b.rod([cx, cy + 0.199, cz], [cx, cy + 0.226, cz], 0.296, 0.28, brass, 9)
    for (let j = 0; j < 12; j++) {
      const t = (TAU * j) / 12 + 0.19
      const a = cx + Math.sin(t) * 2.1,
        d = cz + Math.cos(t) * 2.1
      if (j === 2 || j === 6 || j === 8 || j === 10) continue
      const base = surface(a, d)
      b.gem([a, base + 0.09, d], [0.28, 0.47 + this.rand() * 0.69, 0.28], '#858580', 132 * j, 0.18, 6, 4)
      this.solids.circle({ x: a, z: d, radius: 0.21, base, top: base + 0.85 }, '潮音石')
    }
  }

  private landmarks() {
    const b = this.staticBatch
    // 塔前和林间的石灯把日间路网延续到深夜。
    for (const [x, z] of [
      [4.13, -11.63],
      [8.46, 1.53],
      [16.4, -12.97],
      [26.8, -22.6],
      [43.42, -27.88],
      [20.4, -46.4],
      [27.73, -49.67],
      [31.22, -37.42],
      [49.1, -40.68],
      [59.81, -37.21],
      [65.4, -38.1],
      [49.65, 8.94],
      [52.68, 9.24],
      [45.53, 6.1],
      [58.33, 1.38],
      [64.32, -6.14],
      [40.6, 11.67],
      [20.87, 24.39],
    ]) {
      const y = height(x, z)
      b.rod([x, y - 0.14, z], [x, y + 0.24, z], 0.234, 0.169, '#727f83', 6)
      b.rod([x, y + 0.24, z], [x, y + 0.94, z], 0.11, 0.12, '#858986', 6)
      b.rod([x, y + 0.94, z], [x, y + 0.99, z], 0.2, 0.23, '#606c75', 6)
      b.rod([x, y + 0.99, z], [x, y + 1.28, z], 0.146, 0.146, '#ffe196', 6)
      b.rod([x, y + 1.26, z], [x, y + 1.42, z], 0.323, 0.08, '#535f70', 6)
      b.gem([x, y + 1.44, z], [0.088, 0.116, 0.088], '#535f70')
      this.solids.circle({ x, z, radius: 0.16, base: y - 0.14, top: y + 1.45 }, '石灯')
    }
    // 湖岸有个半沉的木框，水上的倒影在此处出现。
    const [x, , z] = asPoint(L.mirror)
    for (let i = 0; i < 4; i++) {
      const u = x - 0.21 - i * 0.251
      b.block([u, height(u, z) + 0.038, z], [0.238, 0.073, 1.37], i % 2 === 0 ? '#966b4b' : '#78573e', 0.035 * i)
    }
    for (const [site, name, theta] of [
      ['overlook', '风车垭', 0.11],
      ['jetty', '旧栈桥', Math.PI * 0.27],
      ['lightDoor', '归鸟岬', 0.2],
      ['cove', '月螺汀', -0.57],
      ['shore', '眠潮滩', -0.31],
    ] as const) {
      const [x, , z] = asPoint(L[site]),
        u = x + 1.34,
        v = z + 0.42
      const base = height(u, v)
      b.rod([u, base - 0.17, v], [u, base + 1.25, v], 0.071, 0.056, wood, 6)
      b.block([u, base + 0.98, v], [1.17, 0.392, 0.106], wood, theta, 0.02)
      const board = message([name], 1.127, 0.329, '#905938', '#fff0bb', false)
      board.position.set(u + 0.058 * Math.sin(theta), base + 0.98, v + 0.058 * Math.cos(theta))
      board.rotation.y = theta
      this.root.add(board)
      this.solids.circle({ x: u, z: v, radius: 0.075, base, top: base + 1.25 }, '名牌')
    }
  }

  private floatingLog() {
    const b = new Carving()
    b.rod([-1.38, 0.05, 0], [1.51, 0.05, 0], 0.187, 0.139, '#805138', 9, true, '#ad7145')
    b.rod([-1.389, 0.05, 0], [-1.382, 0.05, 0], 0.154, 0.154, '#dfad75', 9)
    b.rod([-0.739, 0.03, 0.019], [-0.92, 0.293, 0.051], 0.067, 0.044, wood)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = s * 0.86 + i * 0.037
        b.rod([x, 0.049, 0], [x + 0.035, 0.049, 0], s === -1 ? 0.196 : 0.17, s === -1 ? 0.196 : 0.17, sand, 9)
      }
    const log = b.mesh()
    log.position.set(L.drift[0], 0.034, L.drift[1])
    log.rotation.y = PIER_YAW - 0.15
    this.root.add(log)
    return log
  }
  sync(s: Save, show = true) {
    this.root.visible = show
    const toggle = (id: Site, on: boolean) => {
      const item = this.objects.get(id)
      if (item) item.visible = on
    }
    toggle('coconut', !s.stroll && !has(s, 'coconut'))
    toggle('token', !has(s, 'letter'))
    toggle('timber', !has(s, 'timber') && !flag(s, 'usedTimber'))
    toggle('plank', !has(s, 'plank') && !flag(s, 'usedPlank'))
    toggle('cove', !has(s, 'charm') && !knows(s, 'fishCharm'))
    toggle('lens', !has(s, 'lens') && !knows(s, 'lamp'))
    this.fireOn = ['camp', 'rush', 'trust', 'home', 'decide', 'roam'].includes(s.run.stage)
  }
  update(time: number, night: number, near?: T.Vector3) {
    const [x, , z] = asPoint(L.fire)
    this.smallLight.intensity = this.fireOn ? 5.3 + 0.36 * Math.sin(time * 8.98) + 0.73 * Math.sin(time * 16.36) : 0
    this.flames.forEach((f, i) => {
      f.visible = this.fireOn
      if (f.visible) {
        f.scale.y = 0.77 + 0.28 * Math.sin(time * 7 + i * 2.7) + 0.21 * Math.sin(time * 12.7 - i)
        f.rotation.z = 0.147 + 0.15 * Math.sin(time * 5.7 + i)
      }
    })
    this.smoke.forEach((p, i) => {
      p.visible = this.fireOn
      if (!p.visible) return
      const f = (time * 0.49 + i / 6) % 1
      p.position.set(x - f * f * 0.54 + 0.083 * Math.sin(i), surface(x, z) + 0.48 + f * 1.35, z + 0.085 * Math.cos(i))
      p.scale.setScalar(0.52 + f * 1.4)
      ;(p.material as T.MeshBasicMaterial).opacity = 0.21 * Math.sin(f * Math.PI)
    })
    this.drift.position.y = 0.058 + Math.sin(time * 1.64) * 0.039
    this.drift.rotation.z = 0.065 * Math.sin(time * 1.14 + 0.7)
    this.fish.update(time, night, near)
  }
}
