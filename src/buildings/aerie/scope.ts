import * as T from 'three'
import { Workshop, type Point, add, mix, ring, pi, tau, gold, brass, iron } from '../workshop'
import { deckY, scopeX, scopeZ, ink, jade, steel, brown, pitch, honey, chalk } from './shared'

const head = 1.405
const bronze = 0x9d602d
const honeyGold = 0xe6a651

function stand(b: Workshop) {
  b.at([scopeX, deckY, scopeZ], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.236],
        [0.038, 0.248],
        [0.077, 0.186],
        [0.142, 0.139],
        [0.533, 0.077],
        [0.73, 0.071],
        [0.811, 0.14],
        [0.923, 0.131],
        [0.953, 0.146],
        [1.113, 0.092],
        [1.144, 0.196],
        [1.168, 0.197],
      ],
      [steel, brass, ink, jade, steel, ink, brown, brass, steel, ink, brass],
      10
    )
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + pi * 0.5
      const foot = ring(a, 0.039, 0.423),
        top = ring(a, 0.954, 0.105)
      const mid = mix(foot, top, 0.447)
      b.beam(foot, mid, 0.077, 0.062, honey)
      b.beam(mid, top, 0.087, 0.089, brown)
      b.rod(foot, mix(foot, top, 0.123), 0.067, ink, 6, 0.06)
      b.rod(mix(foot, top, 0.402), mix(foot, top, 0.486), 0.065, brass, 7)
      b.lathe(
        [foot[0], 0, foot[2]],
        [
          [0.003, 0.094],
          [0.024, 0.091],
          [0.061, 0.064],
        ],
        [iron, bronze],
        8
      )
      b.detail(() => {
        b.contact([foot[0], 0.011, foot[2]], 0.169, 0.149, 0.529)
        b.rod(mid, [0, 0.316, 0], 0.022, steel, 5)
        b.rod(mid, add(mid, ring(a, 0, 0.081)), 0.025, ink, 6)
      })
    }
    b.contact([0, 0.012, 0], 0.517, 0.516, 0.417)
    for (let j = 0; j < 20; j++) {
      const a = (j * tau) / 20
      const p = ring(a, 1.171, 0.184)
      const u = ring(a, 1.171, j % 5 === 0 ? 0.139 : 0.162)
      b.beam(p, u, 0.006, 0.009, j % 5 === 0 ? chalk : bronze)
    }
  })
}

/** 铜箍双耳支架的水平转台和俯仰轴分开。目镜与物镜随俯仰同步。 */
function fork() {
  const b = new Workshop('望远镜·方位盘', 7132)
  b.lathe(
    [0, 0, 0],
    [
      [-0.243, 0.133],
      [-0.194, 0.127],
      [-0.172, 0.153],
    ],
    [ink, brass],
    12
  )
  b.box([0, -0.183, 0], [0.399, 0.047, 0.124], bronze, 0.013)
  for (const s of [-1, 1]) {
    const x = 0.169 * s
    b.beam([0.131 * s, -0.193, 0], [x, 0, 0], 0.064, 0.099, ink, 0.011)
    b.rod([0.098 * s, 0, 0], [0.201 * s, 0, 0], 0.067, steel, 8)
    b.rod([0.184 * s, 0, 0], [0.229 * s, 0, 0], 0.059, gold, 10)
    b.rod([0.224 * s, 0, 0], [0.235 * s, 0, 0], 0.036, bronze, 6)
    b.box([0.232 * s, 0.001, 0], [0.018, 0.011, 0.061], ink)
  }
  b.rod([0.196, -0.024, -0.017], [0.214, -0.284, -0.159], 0.015, brass)
  b.rod([0.214, -0.284, -0.159], [0.223, -0.404, -0.241], 0.032, brown, 7, 0.037)
  return b.finish().root
}

function objective(b: Workshop, z: number, r: number, direction: number) {
  const p = (a: number, s: number, dz: number): Point => [
    r * s * Math.sin(a),
    r * s * Math.cos(a),
    z + direction * dz,
  ]
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16,
      c = ((j + 1) * tau) / 16
    const light = 0.743 + 0.237 * Math.cos(a - 0.647)
    b.tri(p(a, 1, 0), p(c, 1, 0), p(a, 0, 0.019), 0x357590, light, light + 0.076, 1.42)
    if (j >= 9 && j <= 13)
      b.quad(p(a, 0.93, 0.005), p(c, 0.93, 0.005), p(c, 0.725, 0.01), p(a, 0.765, 0.01), 0x93d9ce, 0.789, 1.364)
  }
  b.tri(p(0.358, 0.61, 0.017), p(0.769, 0.79, 0.011), p(0.581, 0.311, 0.018), 0xe2fff8)
  b.tri(p(0.906, 0.753, 0.012), p(1.115, 0.691, 0.014), p(1.037, 0.526, 0.016), 0xc7eff4)
}

function telescope() {
  const b = new Workshop('望远镜·单筒铜镜', 1407)
  const sections: [number, number][] = [
    [-0.619, 0.066],
    [-0.594, 0.079],
    [-0.556, 0.082],
    [-0.538, 0.065],
    [-0.513, 0.071],
    [-0.492, 0.071],
    [-0.474, 0.062],
    [-0.448, 0.064],
    [-0.434, 0.083],
    [-0.389, 0.084],
    [-0.38, 0.092],
    [-0.209, 0.09],
    [-0.197, 0.114],
    [-0.136, 0.113],
    [-0.123, 0.111],
    [0.13, 0.124],
    [0.151, 0.137],
    [0.181, 0.14],
    [0.219, 0.122],
    [0.402, 0.13],
    [0.427, 0.148],
    [0.446, 0.156],
    [0.506, 0.172],
    [0.574, 0.179],
    [0.604, 0.181],
    [0.637, 0.183],
    [0.653, 0.166],
  ]
  const colors = [
    ink,
    ink,
    steel,
    brass,
    gold,
    bronze,
    steel,
    brass,
    ink,
    gold,
    honeyGold,
    bronze,
    gold,
    bronze,
    pitch,
    brass,
    gold,
    bronze,
    honeyGold,
    brass,
    gold,
    bronze,
    jade,
    brass,
    gold,
    bronze,
  ]
  b.at([0, 0, 0], 0, () => b.lathe([0, 0, 0], sections, colors, 16, 0, false), pi / 2)
  for (const [z, r] of [
    [-0.335, 0.095],
    [-0.267, 0.094],
    [-0.05, 0.119],
    [0.065, 0.125],
    [0.293, 0.13],
    [0.342, 0.132],
  ]) {
    b.rod([0, 0, z], [0, 0, z + 0.012], r, brass, 16, r, false)
  }
  b.rod([0, 0, 0.644], [0, 0, 0.662], 0.16, ink, 16, 0.146, false)
  b.rod([0, 0, -0.596], [0, 0, -0.621], 0.06, bronze, 14, 0.059, false)
  objective(b, 0.66, 0.146, 1)
  objective(b, -0.619, 0.061, -1)
  b.rod([0, 0.076, -0.26], [0, 0.124, -0.26], 0.027, ink, 8)
  b.rod([0, 0.113, -0.26], [0, 0.143, -0.26], 0.046, brass, 12)
  b.rod([0, 0.141, -0.26], [0, 0.151, -0.26], 0.036, gold, 8)
  for (let j = 0; j < 18; j++) {
    const a = (j * tau) / 18
    const p = (r: number, z: number): Point => [r * Math.sin(a), r * Math.cos(a), z]
    b.rod(p(0.137, 0.156), p(0.143, 0.184), 0.006, bronze, 4, 0.006, false)
  }
  // 上沿的准星和遮光圈。仅外壳使用柔和金属高光，镜片由径向色片组成。
  b.box([0, 0.158, 0.514], [0.031, 0.076, 0.067], ink, 0.005)
  b.rod([0, 0.176, 0.458], [0, 0.177, 0.553], 0.017, brass, 7)
  const body = b.finish().root
  const mesh = body.children[0] as T.Mesh
  mesh.material = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    specular: 0x9a6e48,
    shininess: 37,
  })
  return body
}

export function brassScope(b: Workshop) {
  stand(b)
  const bearing = fork(),
    tube = telescope()
  bearing.add(tube)
  bearing.position.set(scopeX, deckY + head, scopeZ)
  b.root.add(bearing)
  const data = b.root.userData
  data.scopeYaw = 0
  data.scopePitch = -0.093
  return () => {
    bearing.rotation.y = Number.isFinite(data.scopeYaw) ? data.scopeYaw : 0
    const pitch = Number.isFinite(data.scopePitch) ? data.scopePitch : -0.093
    tube.rotation.x = -Math.max(-1.11, Math.min(0.295, pitch))
  }
}
