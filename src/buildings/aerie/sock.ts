import * as T from 'three'
import { Workshop, type Point, add, pi, tau, gold, brass, iron, cord } from '../workshop'
import { deckY, poleX, poleZ, ink, jade, chalk, rose, brown } from './shared'

const head = 2.798
const radius = 0.267
const mouth = 0.381
const width = 1.644
const lengthwise = 25
const radial = 12

function mast(b: Workshop) {
  b.at([poleX, deckY, poleZ], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.241, 0.086],
        [0.129, 0.097],
        [0.245, 0.063],
        [1.021, 0.052],
        [1.097, 0.058],
        [1.71, 0.042],
        [1.859, 0.046],
        [2.114, 0.042],
        [2.289, 0.039],
        [2.512, 0.037],
        [head - 0.111, 0.031],
        [head + 0.062, 0.024],
        [head + 0.088, 0.061],
        [head + 0.151, 0.034],
      ],
      [ink, brass, brown, jade, brown, brass, chalk, rose, chalk, rose, iron, gold, brass],
      9
    )
    b.box([0, 0.086, 0], [0.212, 0.127, 0.237], ink, 0.014)
    for (const z of [-0.087, 0.087]) {
      b.rod([-0.076, 0.137, z], [-0.076, 0.164, z], 0.021, brass, 5)
      b.rod([0.076, 0.137, z], [0.076, 0.164, z], 0.021, brass, 5)
    }
    for (const z of [-0.56, 0.54]) {
      b.rod([0, 0.986, 0], [0.079, 0.163, z], 0.017, iron, 5)
    }
    for (let j = 0; j < 4; j++) b.loop([0, 0.343 + 0.034 * j, 0], 0.065, 0.017, cord, 8, 4)
    b.contact([0, 0.009, 0], 0.27, 0.283, 0.464)
  })
}

function frame() {
  const b = new Workshop('测风筒·黄铜挂架', 87152)
  b.rod([0, -0.055, 0], [0, 0.055, 0], 0.046, jade, 8)
  b.rod([0, 0, 0], [0.098, 0, 0], 0.022, brass, 6)
  b.at([mouth, 0, 0], 0, () => b.loop([0, 0, 0], radius, 0.012, brass, radial, 5), 0, pi / 2)
  for (let i = 0; i < 4; i++) {
    const a = pi * 0.25 + (i * pi) / 2
    const p: Point = [mouth, radius * Math.sin(a), radius * Math.cos(a)]
    b.rod([0.082, 0, 0], p, 0.009, cord, 4)
    b.rod(add(p, [-0.021, 0, 0]), add(p, [0.031, 0, 0]), 0.017, gold, 6)
  }
  return b.finish().root
}

function fabric() {
  const g = new T.BufferGeometry()
  // 条纹之间分开共边，保证红白两色在丝绸鼓动时仍有清楚的接缝。
  const count = lengthwise * 2 * radial
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const c = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const indices: number[] = []
  for (let i = 0; i < lengthwise; i++) {
    const stripe = Math.floor(i / 5)
    const col = new T.Color(stripe % 2 === 0 ? rose : chalk)
    for (let j = 0; j < radial; j++) {
      const a = i * 2 * radial + j,
        d = i * 2 * radial + ((j + 1) % radial)
      const k = 0.989 + 0.101 * Math.sin((tau * j) / radial)
      c.setXYZ(a, col.r * k, col.g * k, col.b * k)
      const fade = i % 5 === 4 ? 0.897 : 1.027
      c.setXYZ(a + radial, col.r * k * fade, col.g * k * fade, col.b * k * fade)
      indices.push(a, d, a + radial, d, d + radial, a + radial)
    }
  }
  g.setIndex(indices)
  g.setAttribute('position', p)
  g.setAttribute('color', c)
  g.boundingSphere = new T.Sphere(new T.Vector3(1.109, -0.241, 0), 1.713)
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, emissive: 0x120605 })
  const mesh = new T.Mesh(g, material)
  mesh.name = '测风筒·绢面'
  mesh.castShadow = mesh.receiveShadow = true
  // 沿筒轴依次推进等长小段，口环不动。阵风顺着轴传到尾端，弱风时后半段垂下。
  function update(t: number, gust: number) {
    let cx = mouth,
      cy = 0,
      cz = 0
    const segment = width / lengthwise
    for (let i = 0; i <= lengthwise; i++) {
      const u = i / lengthwise
      const a = 4.588 * t - 6.391 * u + 0.513 * Math.sin(t * 1.947)
      const wave = Math.sin(a)
      const yaw = u * (0.284 * Math.cos(0.743 * a) + 0.149 * Math.sin(2.267 * a))
      const dip = u * ((1 - gust) * 0.668 + 0.072 + 0.283 * wave + 0.111 * Math.sin(2.173 * a))
      const d = Math.sin(dip),
        r = Math.cos(dip),
        s = Math.sin(yaw),
        q = Math.cos(yaw)
      if (i) {
        cx += segment * q * r
        cy -= segment * d
        cz += segment * s * r
      }
      const section = radius * (1 - 0.559 * u) * (1 + 0.036 * u * wave)
      for (let j = 0; j < radial; j++) {
        const angle = (j * tau) / radial
        const tighten = u * (0.062 * Math.sin(angle * 3 + a) + 0.024 * Math.sin(5.1 * angle + 2 * t))
        const v = section * Math.sin(angle) * (1 + tighten - 0.212 * u * (1 - gust))
        const h = section * Math.cos(angle) * (1 + tighten)
        const x = cx + v * d * q - h * s
        const y = cy + v * r
        const z = cz + v * d * s + h * q
        const first = i * 2 * radial + j
        if (i > 0) p.setXYZ(first - radial, x, y, z)
        if (i < lengthwise) p.setXYZ(first, x, y, z)
      }
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  return { mesh, update }
}

export function windsock(b: Workshop) {
  mast(b)
  const mount = frame()
  const sock = fabric()
  mount.position.set(poleX, deckY + head, poleZ)
  mount.add(sock.mesh)
  b.root.add(mount)
  return (time: number) => {
    const gust = 0.603 + 0.218 * Math.sin(time * 0.873) + 0.151 * Math.sin(time * 1.51 - 0.42)
    mount.rotation.y = -0.599 - 0.422 * Math.sin(time * 0.454) - 0.172 * Math.sin(time * 1.384 + 0.52)
    sock.update(time, gust)
  }
}
