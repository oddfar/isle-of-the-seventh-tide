import * as THREE from 'three'
import { Workshop, type Point, ring, pi, tau, gold, brass, iron, rim, cord, stone } from './workshop'
import { ivy, shell, lantern, lampShells, flowerPot, plankScars } from './fittings'
import { fixedLamps } from './lamplight'
import { carePlaque } from './folio'

const red = 0xc13e32
const chalk = 0xf3e6cf
const slate = 0x30475b
const verdigris = 0x356971
const n = 18
const slope = 0.076
const radius = (y: number) => 2.271 - (y - 0.86) * slope
const zFace = (y: number) => radius(y) * Math.cos(pi / n)

function wall(b: Workshop) {
  const profile: [number, number][] = [
    [-0.77, 2.518],
    [0.092, 2.573],
    [0.243, 2.542],
    [0.278, 2.457],
    [0.646, 2.369],
    [0.727, 2.425],
    [0.834, 2.411],
    [0.903, radius(0.903)],
  ]
  const colors = [0x62545b, 0x797178, 0xbeb8ac, 0x938588, 0xb4a598, 0xa59585, 0xdac6af]
  for (const [y, color] of [
    [4.239, chalk],
    [5.801, red],
    [8.085, chalk],
    [9.671, red],
    [11.235, chalk],
  ]) {
    profile.push([y, radius(y)])
    colors.push(color)
  }
  b.lathe([0, 0, 0], profile, colors, n)
  for (let k = 0; k < n; k++) {
    const t = ((k + 0.5) * tau) / n
    b.at([0, 0, 0], t - pi / 2, () => {
      // 海风把石灰灰泥吹落，露出色泽各异的老砖和褐色水渍。
      for (let j = 0; j < 5; j++) {
        const y = b.pick([1, 1, 1.42, 2.25, 3.17, 7.12, 6.32, 10.37]) + b.rand(-0.02, 0.337)
        const x = b.rand(-0.109, 0.109)
        const l = b.rand(0.108, 0.27)
        const h = b.rand(0.078, 0.148)
        const point = (u: number, v: number): Point => [x + u * l, y + v * h, zFace(y + v * h) + 0.009]
        b.quad(
          point(-0.607, 0),
          point(0.714, 0.022),
          point(0.7, 0.984),
          point(-0.733, 0.954),
          b.pick([0xbd9e87, 0xb89c86, 0xd3c2a8, 0xa9937d])
        )
        if (j === 1)
          b.quad(point(-1.06, 1.136), point(-0.083, 1.134), point(-0.14, 2.043), point(-1.07, 2.004), 0xc2a489)
      }
      const c = zFace(0.53)
      b.box([0, 0.493, c + 0.057], [0.735, 0.322, 0.134], b.pick(stone), 0.015)
      if (k % 2 === 0) {
        b.box([0, 0.798, c + 0.083], [0.221, 0.044, 0.044], 0x635c55)
      }
    })
  }
  for (const y of [4.23, 5.79, 8.08, 9.67]) {
    const r = radius(y)
    b.lathe(
      [0, y, 0],
      [
        [-0.044, r + 0.019],
        [0.056, r + 0.021],
      ],
      0xab3730,
      n,
      0,
      false
    )
  }
  for (const [r, low, high] of [
    [2.568, -0.8, 0.835],
    [2.267, 0.835, 4],
    [1.961, 4, 8],
    [1.67, 8, 11.38],
  ]) {
    for (let i = 0; i < 4; i++) b.block(0, 0, r * 1.883, r * 0.767, low, high, (pi * i) / 4)
  }
}

function door(b: Workshop) {
  b.box([0, -0.038, 2.809], [1.947, 0.209, 0.735], 0xa9907a, 0.045)
  b.box([0, -0.043, 3.312], [2.153, 0.12, 0.39], 0xbba48f, 0.039)
  b.at([0, 0.079, 2.343], 0, () => {
    b.box([0, 1.127, 0], [1.538, 2.259, 0.499], slate)
    b.box([0, 1.131, 0.24], [1.34, 2.232, 0.079], 0x233d47)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.18
      b.box([x, 1.149, 0.274], [0.167, 2.122, 0.048], b.pick([0x315e6b, 0x3f6c75, 0x416e77, 0x285765]))
      b.shade(0.72, () => plankScars(b, [x, 1.128, 0.301], 2.017, 0.164, 3, true))
    }
    for (const i of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const d = 0.261 - 0.037 * j
        b.box([i * 0.746, 0.178 + j * 0.357, d - 0.167], [0.251, 0.344, 0.584 + j * 0.076], b.pick(stone), 0.019)
      }
      b.box([0, 1.07 + 0.768 * i, 0.332], [1.311, 0.077, 0.052], iron)
      for (let j = -2; j <= 2; j++) {
        b.rod([0.252 * j, 1.07 + 0.768 * i, 0.358], [0.252 * j, 1.07 + 0.768 * i, 0.379], 0.019, brass, 5)
      }
    }
    b.box([0, 2.134, 0.107], [1.837, 0.244, 0.562], 0x917d71, 0.027)
    b.rod([0, 2.464, -0.289], [0, 2.464, 0.297], 0.517, slate, 14)
    b.rod([0, 2.464, 0.293], [0, 2.464, 0.344], 0.406, verdigris, 14)
    shell(b, [0, 2.449, 0.354], 0.523)
    b.rod([0.391, 0.967, 0.291], [0.391, 0.967, 0.342], 0.096, iron, 8)
    b.at([0.391, 0.931, 0.377], 0, () => b.loop([0, 0, 0], 0.086, 0.018, gold), pi / 2)
  })
  b.block(0, 2.358, 1.809, 0.757, -0.142, 2.853)
  b.detail(() => carePlaque(b))
  b.at([0, 1.361, 2.637], 0, () => {
    b.rod([0, 0, -0.036], [0, 0, 0.056], 0.327, 0x7d4d29, 16)
    b.rod([0, 0, 0.054], [0, 0, 0.067], 0.286, 0x162c3c, 16)
    b.at([0, 0, 0.074], 0, () => b.loop([0, 0, 0], 0.288, 0.024, gold, 16, 5), pi / 2)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const x = 0.32 * Math.sin(a),
        y = 0.32 * Math.cos(a)
      b.rod([x, y, 0.024], [x, y, 0.076], 0.016, brass, 6)
    }
    b.conditional('repaired', '修复后的透镜', () => {
      b.rod([0, 0, 0.071], [0, 0, 0.108], 0.265, 0x5ba5b6, 16, 0.203)
      b.rod([0, 0, 0.108], [0, 0, 0.135], 0.195, 0x8ddbe8, 16, 0.148)
      b.rod([0, 0, 0.135], [0, 0, 0.15], 0.146, 0xbfeae9, 16, 0.093)
      b.rod([-0.044, 0.047, 0.156], [-0.044, 0.047, 0.167], 0.031, 0xffffff, 8)
      b.rod([0.072, -0.059, 0.155], [0.072, -0.059, 0.167], 0.019, 0xffffff, 8)
    })
    const glow = b.glow([0, 0, 0.137], 0x86eef6, 2.647, 1.422)
    b.animate(() => {
      glow.visible = Boolean(b.root.userData.repaired)
    })
  })
  b.at([0, 0, 0], (-tau / n) * 2, () => {
    b.box([0, 2.307, 2.143], [0.112, 0.58, 0.192], iron)
    b.rod([0, 2.503, 2.119], [0, 2.503, 2.65], 0.027, iron)
    b.rod([0, 2.498, 2.62], [0, 2.347, 2.62], 0.021, brass)
    lantern(b, [0, 1.96, 2.62], 1.116)
    b.detail(() => lampShells(b, [0, 1.96, 2.62], 1.116))
  })
}

function portholes(b: Workshop) {
  const glass = [0x3f758c, 0x426e85, 0x305566]
  for (let i = 0; i < 9; i++) {
    const y = i < 3 ? 2.077 : i < 6 ? 6.84 : 10.336
    const a = (i * 6 * tau) / n + (i < 3 ? (3 * tau) / n : 0)
    b.at([0, 0, 0], a, () => {
      b.at(
        [0, y, zFace(y)],
        0,
        () => {
          b.rod([0, 0, -0.054], [0, 0, 0.104], 0.37, slate, 12)
          b.rod([0, 0, 0.106], [0, 0, 0.143], 0.319, brass, 12)
          b.rod([0, 0, 0.142], [0, 0, 0.148], 0.247, b.pick(glass), 12)
          for (const k of [0, pi / 2]) {
            b.at([0, 0, 0.159], 0, () => b.box([0, 0, 0], [0.53, 0.027, 0.033], slate), 0, k)
          }
          b.tri([-0.195, 0.065, 0.15], [-0.072, 0.166, 0.15], [-0.081, 0.064, 0.151], 0x88afba)
        },
        -Math.atan(slope)
      )
    })
  }
}

function gallery(b: Workshop) {
  b.block(0, 0, 4.943, 4.943, 11.24, 14.849)
  b.lathe(
    [0, 0, 0],
    [
      [10.934, 1.509],
      [11.212, 1.759],
      [11.383, 1.782],
      [11.606, 2.345],
      [11.734, 2.442],
      [11.873, 2.436],
      [11.945, 2.381],
    ],
    [slate, verdigris, slate, 0x6a6360, 0x344653, 0xb67e48],
    n
  )
  // 朝南两根栏柱分开，给观测台留一段可穿过的出口。塔身承托和原碰撞盒不变。
  const edge = Math.acos(0.721 / 2.336)
  const railAngle = (i: number) => (i === 4 ? edge : i === 5 ? pi - edge : (i * tau) / n)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    b.beam(ring(a, 10.706, 1.484), ring(a, 11.692, 2.306), 0.161, 0.102, iron)
    const side = railAngle(i)
    b.rod(ring(side, 11.89, 2.336), ring(side, 12.869, 2.336), 0.038, iron, 5)
    b.rod(ring(side, 12.849, 2.336), ring(side, 12.936, 2.336), 0.053, brass, 5)
  }
  for (const y of [12.254, 12.544, 12.863]) {
    const open = Array.from({ length: n }, (_, j) => ring(railAngle((5 + j) % n), y, 2.337))
    b.rope(open, y > 12.8 ? 0.051 : 0.019, y > 12.8 ? brass : iron, 5)
  }
  b.lathe(
    [0, 0, 0],
    [
      [11.89, 1.605],
      [12.084, 1.599],
      [12.179, 1.422],
      [12.305, 1.419],
    ],
    [slate, verdigris, brass],
    12
  )
  b.lathe(
    [0, 0, 0],
    [
      [12.296, 0.521],
      [12.421, 0.556],
      [12.532, 0.417],
      [12.63, 0.427],
    ],
    [iron, brass, iron],
    12
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    b.rod(ring(a, 12.215, 1.381), ring(a, 14.124, 1.377), 0.054, slate, 6)
    b.rod(ring(a, 12.248, 1.381), ring(a, 12.411, 1.381), 0.073, verdigris, 6)
    b.rod(ring(a, 14.051, 1.381), ring(a, 14.102, 1.381), 0.073, brass, 6)
  }
  for (const y of [12.363, 13.906]) b.loop([0, y, 0], 1.382, 0.048, slate, 12, 5)
  b.lit(() => {
    for (let i = -3; i <= 3; i++) {
      const y = 13.121 + 0.157 * i
      const r = 0.665 - i * i * 0.026
      b.lathe(
        [0, y, 0],
        [
          [-0.078, r - 0.052],
          [0.021, r],
          [0.066, r - 0.04],
        ],
        [0xffe6a3, 0xffc15f],
        12
      )
    }
  })
  b.lathe(
    [0, 0, 0],
    [
      [13.656, 0.579],
      [13.749, 0.532],
      [13.809, 0.216],
      [14.143, 0.118],
    ],
    [brass, iron, brass],
    12
  )
  b.glow([0, 13.109, 0], 0xffbd4e, 10.3, 1.76)
  b.lathe(
    [0, 0, 0],
    [
      [14.079, 1.416],
      [14.147, 1.524],
      [14.2, 1.687],
      [14.306, 1.685],
      [14.351, 1.448],
      [14.695, 1.006],
      [15.026, 0.563],
      [15.192, 0.211],
      [15.321, 0.118],
    ],
    [slate, iron, brass, 0x5ca09c, 0x3c777d, verdigris, 0x427680, brass],
    12
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    b.rope([ring(a, 14.35, 1.453), ring(a, 15.024, 0.565), ring(a, 15.184, 0.206)], 0.033, 0x295469)
  }
  b.rod([0, 15.287, 0], [0, 15.933, 0], 0.043, iron)
  b.beam([-0.583, 15.674, 0], [0.605, 15.674, 0], 0.039, 0.039, brass)
  b.tri([-0.513, 15.804, 0], [-0.513, 15.521, 0], [-0.765, 15.674, 0], gold)
  b.tri([0.361, 15.67, 0], [0.691, 15.928, 0], [0.63, 15.548, 0], brass)
  b.lathe(
    [0, 15.9, 0],
    [
      [0, 0.061],
      [0.081, 0.103],
      [0.151, 0.026],
    ],
    gold,
    8
  )
}

/** 稀薄雾锥由两束渐隐的加色面组成。只在夜幕降临后出现，不新建光源。 */
function beacon(b: Workshop) {
  b.root.userData.repaired = false
  const positions: number[] = [],
    colors: number[] = []
  const tint = new THREE.Color(0xffdd94)
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      for (const [layer, opacity] of [
        [0.59, 0.47],
        [0.83, 0.32],
        [1, 0.179],
        [1.12, 0.078],
      ]) {
        const v = (s: number, k: number) => {
          const angle = (k * tau) / 12
          const range = 1.21 + s * 38.1
          const r = (0.431 + s * 3.288) * layer
          positions.push(Math.cos(angle) * r, Math.sin(angle) * r - 2.931 * s, side * range)
          const f = opacity * (1 - s) ** 2.5 * (side === 1 ? 1 : 0.461)
          colors.push(tint.r * f, tint.g * f, tint.b * f)
        }
        for (let j = 0; j < 7; j++) {
          const u = j / 7,
            h = (j + 1) / 7
          v(u, i)
          v(h, i)
          v(h, i + 1)
          v(u, i)
          v(h, i + 1)
          v(u, i + 1)
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    fog: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  })
  const beam = new THREE.Mesh(geo, mat)
  const count = positions.length / 3
  beam.name = '巡海灯束'
  beam.position.y = 13.121
  b.root.add(beam)
  b.animate((t, night) => {
    const fixed = b.root.userData.repaired === true
    // 修好透镜后，另一束灯光与原光束相向扫海，白昼也能看见很淡的双焦点。
    geo.setDrawRange(0, fixed ? count : count / 2)
    beam.rotation.y = t * 0.372 + 0.809 + (fixed ? 0 : 0.165 * Math.sin(t * 1.566))
    beam.visible = fixed || night > 0.03
    mat.opacity = fixed ? 0.024 + 0.113 * night : 0.109 * night
  })
}

function anchor(b: Workshop) {
  b.at([1.907, 0.004, 1.862], 0.851, () => b.contact([0, 0, 0], 0.674, 0.281, 0.575))
  b.at(
    [1.907, 0.141, 1.862],
    0.851,
    () => {
      b.rope(
        [
          [-0.558, 0.362, 0],
          [-0.426, 0.088, 0],
          [-0.189, -0.044, 0],
          [0, -0.088, 0],
          [0.25, -0.033, 0],
          [0.496, 0.123, 0],
          [0.588, 0.363, 0],
        ],
        0.064,
        iron,
        6
      )
      for (const i of [-1, 1]) {
        b.tri([i * 0.544, 0.511, 0], [i * 0.396, 0.32, -0.079], [i * 0.691, 0.231, 0.017], iron)
        b.tri([i * 0.544, 0.511, 0], [i * 0.396, 0.32, 0.081], [i * 0.691, 0.231, 0.017], rim)
      }
      b.rod([0, -0.077, 0], [0, 1.371, 0], 0.101, iron, 7, 0.062)
      b.rod([-0.434, 1.154, 0], [0.434, 1.154, 0], 0.056, iron, 7)
      b.at([0, 1.479, 0], 0, () => b.loop([0, 0, 0], 0.145, 0.036, iron), pi / 2)
      b.arc([-0.379, 1.131, 0.086], [0.44, 1.135, 0.074], 0.37, 0.027, cord)
      b.rope(
        [
          [0.414, 1.151, 0.066],
          [0.299, 0.531, 0.132],
          [0.343, 0.137, 0.122],
          [0.564, -0.071, 0.223],
          [0.618, -0.101, 0.271],
        ],
        0.029,
        cord
      )
      for (const s of [-1, 1]) {
        b.at(
          [s * 0.397, 1.154, 0],
          0,
          () => {
            for (const y of [-0.013, 0.013]) b.loop([0, y, 0], 0.064, 0.014, cord, 8, 4)
          },
          0,
          pi / 2
        )
      }
      b.rod([0, 0.374, 0], [0, 0.476, 0], 0.098, 0x5c4940, 8, 0.096, false)
      b.rod([0, 0.447, 0], [0, 0.464, 0], 0.099, 0xb87e43, 8, 0.099, false)
      b.rod([0, 0.391, 0.083], [0, 0.391, 0.109], 0.016, 0x906336, 5)
    },
    -0.228,
    -0.166
  )
  b.block(1.917, 1.862, 1.208, 0.303, 0, 1.673, 0.851)
}

export function lighthouse() {
  const b = new Workshop('远岬灯塔', 610271)
  wall(b)
  door(b)
  portholes(b)
  gallery(b)
  beacon(b)
  b.detail(() => anchor(b))
  ivy(b, [-1.671, 2.519, -1.329], 2.476, 0.739, -2.238, 0.037)
  flowerPot(b, [-1.354, 0.003, 2.45], 1.037)
  b.block(-1.354, 2.45, 0.549, 0.541, 0, 0.622)
  const model = b.finish(41)
  // 补好透镜后单独亮起的蓝色晕光仍由原机关开关，仅给门廊木石增加暖色反射。
  const power = fixedLamps(b.root, [[-1.684, 1.96, 2.007, 1.963, 0.674]])
  const original = model.update
  model.update = (time, night) => {
    original?.(time, night)
    power(night * (0.974 + 0.026 * Math.sin(time * 4.86)))
  }
  model.update(0, 0)
  return model
}
