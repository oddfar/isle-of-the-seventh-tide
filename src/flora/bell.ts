import * as THREE from 'three'
import { clearSight } from './view'
import { Garden, type Joint, type Tint, type V, gain, random, rgb, ring, tau, v } from './model'

const aged = rgb(0x765030)
const bronze = rgb(0xae6526)
const gold = rgb(0xffc248)
const glint = rgb(0xffef94)
const dark = rgb(0x39211f)
const cord = rgb(0x48322a)
const red = rgb(0xf62027)

/** 老铜表面以不同粗糙度的亮带模仿锤纹。即使关闭环境贴图，也能分辨金属和木头。 */
function polish(color: Tint, a: number, power = 1) {
  const edge =
    Math.pow(Math.max(Math.cos(a - 2.37), 0), 52) +
    0.53 * Math.pow(Math.max(Math.cos(a - 0.26), 0), 66) +
    0.57 * Math.pow(Math.max(Math.cos(a - 4.01), 0), 31)
  const patina = 0.68 + 0.22 * Math.cos(a * 2.1 + 1.24) + 0.09 * Math.cos(a * 7.3)
  return gain(color, patina + edge * 0.82 * power).lerp(glint, edge * 0.51 * power)
}

function lathe(g: Garden, profile: [number, number, Tint][], sides: number) {
  for (let k = 1; k < profile.length; ++k) {
    const [y0, r0, c0] = profile[k - 1],
      [y1, r1, c1] = profile[k]
    for (let i = 0; i < sides; ++i) {
      const a = (i * tau) / sides,
        b = a + tau / sides
      const factor = k > 5 && k < 17 ? 0.81 : 0.39
      g.strip(
        ring(b, r0, y0),
        ring(a, r0, y0),
        ring(a, r1, y1),
        ring(b, r1, y1),
        polish(c0, a, factor),
        polish(c1, a, factor)
      )
    }
  }
}

/** 椭圆链扣，旋转半圈后与下一扣交错。 */
function link(g: Garden, center: V, angle: number, width: number, height: number, radius: number, color: Tint) {
  const seg = 16
  const p = (a: number) => center.clone().add(ring(angle, width * Math.cos(a), height * Math.sin(a)))
  const n = ring(angle + Math.PI / 2)
  const corner = (a: number, j: number) => {
    const theta = (j * tau) / 6
    return p(a)
      .addScaledVector(n, Math.cos(theta) * radius)
      .addScaledVector(ring(angle, Math.cos(a), Math.sin(a)), Math.sin(theta) * radius)
  }
  for (let i = 0; i < seg; ++i) {
    const a = (tau * i) / seg,
      b = a + tau / seg
    const base = gain(color, Math.cos(a * 2.81) * 0.48 + 1.13)
    for (let j = 0; j < 6; ++j) {
      g.strip(corner(a, j), corner(b, j), corner(b, j + 1), corner(a, j + 1), base)
    }
  }
}

function shell(g: Garden, angle: number) {
  const p = ring(angle, 0.13, -0.058)
  const tangent = ring(angle + 1.57)
  const outline = (t: number, r: number) => {
    const a = (t - 0.5) * 1.94
    return p
      .clone()
      .addScaledVector(tangent, Math.sin(a) * r)
      .addScaledVector(ring(angle, -0.277, 1), Math.cos(a) * r)
  }
  for (let i = 0; i < 7; ++i) {
    const left = outline(i / 7, 0.071),
      mid = outline((i + 0.5) / 7, 0.078),
      right = outline((i + 1) / 7, 0.071)
    g.tri(p, left, mid, gain(gold, 1.24), 0, 0.21)
    g.tri(p, mid, right, rgb(0xfaa335), 0, 0.21)
  }
}

function bellBody() {
  const g = new Garden(),
    rnd = random(72871)
  lathe(
    g,
    [
      [0.02, 0.001, dark],
      [0.036, 0.081, dark],
      [-0.113, 0.136, dark],
      [-0.122, 0.152, bronze],
      [-0.12, 0.16, gold],
      [-0.109, 0.161, glint],
      [-0.101, 0.158, gold],
      [-0.096, 0.145, aged],
      [-0.089, 0.139, dark],
      [-0.084, 0.142, gold],
      [-0.078, 0.142, glint],
      [-0.074, 0.135, bronze],
      [-0.034, 0.116, aged],
      [0.031, 0.103, bronze],
      [0.063, 0.096, gold],
      [0.067, 0.098, glint],
      [0.071, 0.097, aged],
      [0.074, 0.091, bronze],
      [0.089, 0.084, gold],
      [0.104, 0.067, gold],
      [0.116, 0.033, bronze],
      [0.123, 0.036, glint],
      [0.133, 0.031, gold],
      [0.134, 0.001, bronze],
    ],
    32
  )
  for (let i = 0; i < 5; ++i) {
    const a = (i * tau) / 5 + 0.27
    shell(g, a)
    g.crown(ring(a + Math.PI / 5, 0.111, -0.008), [0.011, 0.012, 0.011], aged, gold, rnd, 0, 0.01)
  }
  link(g, v(0, 0.15, 0), 0.11, 0.027, 0.031, 0.0087, bronze)
  link(g, v(0, 0.196, 0), 1.31, 0.022, 0.031, 0.0076, gold)
  link(g, v(0, 0.245, 0), 0.16, 0.021, 0.029, 0.0072, aged)
  g.bough(
    [
      [0, 0.26, 0, 0.01],
      [0, 0.35, 0, 0.012],
    ],
    cord,
    7,
    rnd
  )
  g.crown(v(0, 0.264, 0), [0.019, 0.023, 0.019], bronze, gold, rnd, 0, 0.033)
  return g.geometry()
}

function wrapping() {
  const g = new Garden(),
    rnd = random(889)
  for (let i = 0; i < 3; ++i) {
    const path: Joint[] = []
    for (let j = 0; j <= 17; ++j) {
      const a = (tau * j) / 17
      const x = (i - 1) * 0.031 + Math.sin(a) * 0.019
      path.push([x, 0.223 + Math.cos(a) * 0.242, Math.sin(a) * 0.21, 0.019])
    }
    g.bough(path, i === 1 ? bronze : rgb(0x8c5c37), 6, rnd, 0.11)
  }
  g.crown(v(), [0.034, 0.042, 0.034], dark, gold, rnd, 0, 0.027)
  return g.geometry()
}

function tongue() {
  const g = new Garden(),
    rnd = random(335)
  g.bough(
    [
      [0, 0.019, 0, 0.008],
      [0, -0.19, 0, 0.007],
    ],
    dark,
    6,
    rnd
  )
  g.crown(v(0, -0.104, 0), [0.032, 0.036, 0.032], bronze, gold, rnd, 0, 0.052)
  link(g, v(0, -0.194, 0), 0.34, 0.018, 0.024, 0.0065, gold)
  g.crown(v(0.001, -0.228, 0), [0.033, 0.046, 0.033], rgb(0x911124), red, rnd, 0, 0.065)
  g.crown(v(0.022, -0.241, 0.015), [0.041, 0.029, 0.031], rgb(0xc91926), rgb(0xff6241), rnd, 0, 0.062)
  return g.geometry()
}

/** 两尾布条在同一股逆风中有不同相位。横切面有折痕，尾端剪出燕尾。 */
function ribbon(second: boolean) {
  const g = new THREE.BufferGeometry()
  const count = 23,
    rows = 5
  const position = new THREE.BufferAttribute(new Float32Array((count + 1) * rows * 3), 3)
  position.setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position', position)
  const tint: number[] = [],
    indices: number[] = []
  const palette = second
    ? [0xd20025, 0xa60822, 0xf3212c, 0xe50a22, 0xff753d]
    : [0xff713b, 0xfa0d27, 0xff3429, 0xe00621, 0xff623e]
  for (let i = 0; i <= count; ++i) {
    for (let j = 0; j < rows; ++j) {
      const base = gain(rgb(palette[j]), (0.7 + 0.31 * Math.sin(0.014 + i * 0.53) ** 2) * (i < 3 ? 0.76 : 1))
      tint.push(base.r, base.g, base.b)
      if (i !== count && j !== rows - 1) {
        const k = i * rows + j
        indices.push(k, k + rows, k + 1, k + 1, k + rows, k + rows + 1)
      }
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  g.setIndex(indices)
  g.boundingSphere = new THREE.Sphere(v(0.49, -0.31, 0), 1.21)
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    emissive: second ? 0x580313 : 0x72000b,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ntotalEmissiveRadiance *= .28 + diffuseColor.rgb;'
    )
  }
  const mesh = new THREE.Mesh(g, material)
  mesh.name = second ? '旧铃 · 里衬' : '旧铃 · 朱红绸'
  mesh.castShadow = true
  mesh.receiveShadow = true
  const center = v(),
    next = v(),
    tangent = v(),
    side = v(),
    normal = v(),
    out = v()
  function update(time: number, power: number, night: number) {
    const t = time * 3.14 + (second ? 1.37 : 0)
    const curve = (s: number, point: V) => {
      const arc = Math.sin(s * 7.16 - t)
      const wave = Math.sin(s * 11.46 - t * 1.32)
      const up = Math.sin(s * 5.3 - t * 0.27)
      const flow = s * (1.13 - 0.13 * s)
      const x = flow * (0.78 + arc * 0.022 + 0.033 * up + 0.071 * power) * (second ? 0.75 : 1)
      const y =
        -(1 - Math.exp(-s * 6.8)) * (second ? 0.19 : 0.127) -
        s * (second ? 0.372 : 0.33) +
        (arc * 0.075 + wave * 0.023 + up * 0.074 + 0.16 * power) * flow
      const z = (second ? -0.085 : 0.066) * flow + s * (0.08 * Math.cos(s * 6.29 - t * 0.62) + 0.035 * wave)
      return point.set(x, y, z)
    }
    for (let i = 0; i <= count; ++i) {
      const q = i / count
      const cut = THREE.MathUtils.smoothstep(q, 0.82, 1) * 0.075
      for (let j = 0; j < rows; ++j) {
        const k = j * 0.5 - 1
        const s = q - (1 - Math.abs(k)) * cut
        const roll = 0.52 * Math.sin(s * 6.7 - t * 1.04) + Math.sin(s * 11.46 - t * 1.32) * 0.28
        const w = (0.016 + 0.034 * Math.min(1, s * 5.4) + 0.016 * s) * (second ? 0.68 : 1)
        // 以局部切向量构建布条的正交截面，防止连续波峰挤压后把末端翻成三角折片。
        curve(s, center)
        curve(s + 0.001, next)
        tangent.subVectors(next, center).normalize()
        side.set(-tangent.y, tangent.x, 0).normalize().applyAxisAngle(tangent, roll)
        normal.crossVectors(tangent, side)
        out
          .copy(center)
          .addScaledVector(side, k * w)
          .addScaledVector(normal, w * (1 - k * k) * 0.37)
        position.setXYZ(i * rows + j, out.x, out.y, out.z)
      }
    }
    position.needsUpdate = true
    g.computeVertexNormals()
    material.emissiveIntensity = 1.14 + 0.86 * night + power * 0.29
  }
  update(0, 0, 0)
  return { mesh, update }
}

export function bronzeBell(focus: THREE.IUniform<V>) {
  const root = new THREE.Group()
  root.name = '海橡 · 逆风铃'
  root.position.set(-1.2, 3.286, 0.3)
  const anchor = { value: v() }
  const metal = new THREE.MeshPhongMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    specular: 0xffce6c,
    shininess: 28,
    emissive: 0xffe6bc,
    emissiveIntensity: 0.13,
  })
  // 夜间的暖光随浮雕固有色变化，避免被统一的自发光抹平铜面的高光和暗纹。
  metal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;'
    )
  }
  clearSight(metal, focus, 2, 'isle-bell-metal-2', anchor)
  const hanger = new THREE.Mesh(wrapping(), metal)
  hanger.name = '风铃 · 盘绕'
  const joint = new THREE.Group()
  const bell = new THREE.Mesh(bellBody(), metal)
  bell.position.y = -0.346
  bell.name = '风铃 · 贝纹'
  const clapper = new THREE.Mesh(tongue(), metal)
  clapper.name = '风铃 · 铃舌'
  for (const mesh of [hanger, bell, clapper]) {
    mesh.castShadow = true
    mesh.receiveShadow = true
  }
  const tails = [ribbon(false), ribbon(true)]
  for (const tail of tails) {
    clearSight(tail.mesh.material, focus, 2, 'isle-bell-ribbon-2', anchor)
    tail.mesh.position.y = -0.233
    clapper.add(tail.mesh)
  }
  root.add(hanger, joint)
  joint.add(bell)
  bell.add(clapper)

  function update(time: number, night: number, ring: number) {
    // 钟体只轻摆；真正敲响时，铜舌和布条先后追上。
    const power = THREE.MathUtils.clamp(ring, 0, 1)
    root.localToWorld(anchor.value.set(0.13, -0.51, 0))
    joint.rotation.z = 0.011 + 0.041 * Math.sin(time * 2.73) + power * 0.38 * Math.sin(time * 10.1)
    joint.rotation.x = 0.021 * Math.cos(time * 2.66) + power * 0.211 * Math.cos(time * 8.86)
    joint.rotation.y = Math.sin(time) * 0.055
    clapper.rotation.z = 0.094 + 0.088 * Math.sin(time * 3.27) - power * 0.514 * Math.cos(time * 10.1)
    metal.emissiveIntensity = 0.21 + night * 0.34 + power * 0.61
    for (const tail of tails) tail.update(time, power, night)
  }
  return { root, update }
}
