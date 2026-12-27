import { type Workshop, type Point, add, mix, ring, pi, tau, brass, iron, rim, cord, dark, drift } from './workshop'
import { lantern, net, plankScars } from './fittings'
import { nightLights } from './lamplight'
import { waveAt } from './swell'

const blue = 0x2b6573,
  ivory = 0xffdfa4,
  red = 0xcd5333,
  green = 0x629065,
  wood = 0x65443a
export type Stake = { x: number; z: number; h: number }

function trim(b: Workshop, posts: Stake[]) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = -8.866 + i * 1.873
      b.box([x, -0.154, s * 1.081], [1.822, 0.122, 0.079], i % 2 === 0 ? blue : 0x346978)
      b.box([x, -0.121, s * 1.118], [1.823, 0.018, 0.018], 0xcc8d54)
      b.detail(() => {
        for (const y of [-0.118, -0.184])
          for (const side of [-1, 1]) {
            b.rod([x + side * 0.724, y, s * 1.114], [x + side * 0.724, y, s * 1.137], 0.014, iron, 5)
          }
        b.at([x, -0.164, s * 1.122], s === 1 ? 0 : pi, () => plankScars(b, [0, 0, 0], 1.651, 0.078, 5))
      })
    }
  }
  for (const [i, { x, z, h }] of posts.entries()) {
    const s = Math.sign(z)
    const p: Point = [x, -0.153, z + s * 0.148]
    const q: Point = [x, -0.368, z + s * 0.149]
    b.box(p, [0.161, 0.247, 0.043], iron)
    b.rod(p, add(p, [0, 0, s * 0.044]), 0.037, brass, 6)
    b.beam(q, add(p, [0, 0.037, 0.006 * s]), 0.035, 0.053, wood)
    b.detail(() => {
      b.lathe(
        [x, h - 0.231, z],
        [
          [-0.042, 0.149],
          [0, 0.152],
          [0.023, 0.137],
        ],
        [blue, brass],
        8,
        0,
        false
      )
      b.rod(add(p, [0, 0.071, 0]), add(p, [0, 0.071, 0.036 * s]), 0.013, rim, 5)
      b.rod(add(p, [0, -0.071, 0]), add(p, [0, -0.071, 0.041 * s]), 0.013, rim, 5)
      for (let j = 0; j < 3; j++) {
        const a = i * 1.38 + j * 0.91
        const base = add([x, -0.619 + 0.048 * Math.cos(3 * i + j), z], ring(a, 0, 0.129))
        b.rod(base, add(base, ring(a, 0.038, 0.023)), 0.028, [green, 0x998356, 0x829e77][j], 5, 0.014, false)
      }
    })
  }
}

/** 救生圈挂在栏绳外侧，通向浮木和小船的一侧留给角色上船。 */
function lifering(b: Workshop) {
  const center: Point = [-3.011, -0.042, -1.198]
  b.at(center, pi, () => {
    b.at(
      [0, 0, 0],
      0,
      () => {
        b.loop([0, 0, 0], 0.237, 0.059, red, 20, 7)
        for (let j = 0; j < 4; j++) {
          const a = j * pi * 0.5 + 0.35
          b.rope([ring(a - 0.176, 0, 0.237), ring(a, 0, 0.237), ring(a + 0.176, 0, 0.237)], 0.063, ivory, 7)
        }
        b.loop([0, 0, 0], 0.319, 0.011, cord, 20, 4)
      },
      pi / 2
    )
  })
  for (const s of [-1, 1]) {
    const x = center[0] + s * 0.077
    b.rope(
      [
        [x, 0.207, -1.225],
        [x, 0.217, -1.267],
        [x, 0.278, -1.203],
        [x, 0.307, -1.069],
        [x, 0.303, -1.006],
        [x, 0.234, -1.026],
        [x, 0.116, -1.108],
      ],
      0.013,
      cord,
      4
    )
  }
}

/** 桥外悬着竹鱼笼和纱网。笼口的细绳收紧，笼身压着三圈竹箍。 */
function basket(b: Workshop) {
  const top: Point = [-1.704, 0.176, -1.296]
  b.rope([[-2.331, 0.407, -1.112], [-2.14, 0.381, -1.13], [-1.714, 0.306, -1.179], top], 0.016, cord, 5)
  b.at(top, 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [-0.595, 0.183],
        [-0.551, 0.216],
        [-0.13, 0.221],
        [-0.042, 0.101],
      ],
      [0x89633e, 0x4c4334, 0x987242],
      10,
      0,
      false
    )
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14
      b.rope(
        [
          ring(a, -0.603, 0.184),
          ring(a, -0.549, 0.224),
          ring(a + 0.257, -0.141, 0.223),
          ring(a + 0.321, -0.048, 0.101),
        ],
        0.011,
        i % 3 ? 0xc38647 : 0xe9b16b,
        3
      )
    }
    for (const y of [-0.548, -0.339, -0.146]) {
      b.lathe(
        [0, y, 0],
        [
          [0, 0.232],
          [0.029, 0.231],
        ],
        0xe2a262,
        12,
        0,
        false
      )
    }
    b.loop([0, -0.049, 0], 0.102, 0.017, 0xdda15c, 10, 4)
    for (let i = 0; i < 3; i++) b.rod([0, 0.017, 0], ring((i * tau) / 3, -0.05, 0.11), 0.009, cord, 4)
    b.rod([0, -0.182, 0], [0, -0.057, 0], 0.069, 0x392c25, 8, 0.096, false)
  })
}

/** 三枚浮子单独取所在水面的相位，绳头始终固定在桥桩上。 */
function bobbers(b: Workshop) {
  interface Line {
    tied: Point
    at: Point
    r: number
    color: number
  }
  const items: Line[] = [
    { tied: [-7.908, 0.615, -1.137], at: [-7.456, -0.719, -1.766], r: 0.153, color: red },
    { tied: [-7.944, 0.574, -1.123], at: [-8.249, -0.738, -1.571], r: 0.137, color: blue },
    { tied: [-9.777, 0.263, -1.113], at: [-9.512, -0.728, -1.548], r: 0.117, color: 0xdf8b28 },
  ]
  const positions = items.map(() => ({ x: 0, y: 0, z: 0 }))
  b.moving(
    '搁潮栈桥·浮子',
    () => {
      for (const { tied, at, r, color } of items) {
        const near = add(at, [0, 1.13 * r, 0])
        b.rope(
          [tied, add(tied, [0, -0.061, -0.099]), add(mix(tied, near, 0.544), [0.034, -0.142, -0.043]), near],
          0.012,
          cord,
          4
        )
        b.lathe(
          at,
          [
            [-r, 0.325 * r],
            [-0.479 * r, 0.875 * r],
            [0.041 * r, r],
            [0.397 * r, 0.944 * r],
            [0.816 * r, 0.622 * r],
            [1.024 * r, 0.361 * r],
            [1.182 * r, 0.341 * r],
          ],
          [blue, color, ivory, color, color, brass],
          8
        )
        b.tri(
          add(at, [0.22 * r, 0.532 * r, -0.828 * r]),
          add(at, [0.381 * r, 0.508 * r, -0.748 * r]),
          add(at, [0.307 * r, 0.706 * r, -0.644 * r]),
          ivory
        )
      }
    },
    (time, rest, out) => {
      const { position, rotation, scale } = b.root
      const base = position.y > 0 ? -position.y / scale.y : -0.76
      const s = Math.sin(rotation.y),
        c = Math.cos(rotation.y)
      for (let i = 0; i < items.length; i++) {
        const { at } = items[i],
          p = positions[i]
        p.x = 0.047 * Math.cos(time * 0.821 + 2.46 * i)
        p.z = 0.063 * Math.sin(time * 0.667 + 3.038 * i)
        const u = (at[0] + p.x) * scale.x,
          v = (at[2] + p.z) * scale.z
        const x = position.x + c * u + s * v,
          z = position.z - s * u + c * v
        p.y = base + 0.76 + waveAt(x, z, time) / scale.y
      }
      const stride = rest.length / items.length
      for (let j = 0; j < rest.length; j += 3) {
        const x = rest[j],
          y = rest[j + 1]
        const k = Math.floor(j / stride)
        const p = positions[k]
        const a = Math.max(0, Math.min(1, (0.142 - y) / 0.603))
        // 东岸栈桥沿轴向收短，浮子仍然是圆的。
        out[j] = x + (p.x + (x - items[k].at[0]) * (1 / scale.x - 1)) * a
        out[j + 1] = y + p.y * a
        out[j + 2] = rest[j + 2] + p.z * a
      }
    }
  )
}

function jointPlates(b: Workshop) {
  for (const [x, z, r] of [
    [-8.181, -0.838, 0.061],
    [-5.832, 0.73, -0.074],
    [-2.752, 0.697, 0.023],
  ]) {
    b.at([x, 0.011, z], r, () => {
      b.box([0, 0, 0], [0.386, 0.009, 0.126], 0x725743, 0.003)
      b.box([0, 0.005, 0], [0.318, 0.003, 0.073], blue)
      for (const side of [-1, 1]) b.rod([side * 0.115, 0.003, 0], [side * 0.115, 0.013, 0], 0.016, brass, 6)
    })
  }
  for (const v of [-1, 1]) {
    const x = -6.964 + v * 0.317
    b.box([x, 0.009, 0.937], [0.053, 0.019, 0.369], iron)
    for (const z of [0.817, 1.057]) b.rod([x, 0.004, z], [x, 0.026, z], 0.016, brass, 5)
  }
  // 旧梯背面的插销和加固桩，脚踏板下保留踏空时可见的间距。
  for (const y of [0.071, -0.208, -0.489])
    for (const x of [-7.192, -6.736]) {
      b.rod([x, y, 1.31], [x, y, 1.357], 0.015, brass, 5)
    }
  b.beam([-9.818, -0.214, 1.036], [-9.818, -0.666, 0.455], 0.083, 0.113, b.pick(drift))
  b.box([-9.989, -0.141, 0], [0.059, 0.113, 2.164], dark)
}

export function pierwork(b: Workshop, posts: Stake[]) {
  trim(b, posts)
  const entry = posts.find((p) => p.x === -0.43 && p.z > 0)!
  const light: Point = [entry.x, entry.h + 0.237, entry.z]
  b.rod([entry.x, entry.h, entry.z], [entry.x, entry.h + 0.085, entry.z], 0.096, iron, 8, 0.053)
  lantern(b, light, 0.656, 0xffd379)
  b.detail(() => {
    lifering(b)
    basket(b)
    jointPlates(b)
    net(b, [-5.113, 0.328, -1.13], 1.764, 0.387, pi, 0.145)
    bobbers(b)
  })
  return nightLights(b.finish(45), [
    [-7.917, 1.026, -1.028, 2.833, 1.628],
    [...light, 2.636, 1.572],
    [-4.3, 0.416, -0.39, 2.822, 0.261],
  ])
}
