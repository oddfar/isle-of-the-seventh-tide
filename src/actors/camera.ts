import { Group, Matrix4, Vector3 } from 'three'
import { metal } from './palette'
import {
  Sculpt,
  cloth,
  clothBuffer,
  cubic,
  fabricNormals,
  joint,
  mix,
  smooth,
  tau,
  type Section,
  type XYZ,
} from './shape'
import type { Rig } from './motion'
import type { armSolver } from './arms'
import type { Performance } from './scenes'

const brass = 0xcb9144,
  copper = 0x875728,
  aged = 0x61452d
const frame = 0x293037,
  dark = 0x141820,
  leather = 0x3e3130,
  hide = 0x895335,
  sea = 0x225673
const trim = 0xf5c274
const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a))

/** 同心铜环沿镜头的光轴放样。传入的是基座、半径、离机身的距离。 */
function radial(b: Sculpt, x: number, y: number, z: number, color: number, rows: [number, number][], facets = 22) {
  const first = b.count
  b.loft(
    color,
    rows.map(([d, r]) => [d, r, r] as Section),
    facets
  )
  b.transform(first, (p) => {
    const v = p.y
    p.x += x
    p.y = y + p.z
    p.z = z - v
  })
}

/** 上镜取景、下镜曝光。前片有镀膜反光，快门帘在下镜中央。 */
function lens(b: Sculpt, y: number, r: number, upper: boolean) {
  const z = -4.31
  radial(
    b,
    0,
    y,
    z,
    aged,
    [
      [0, r + 0.11],
      [0.44, r + 0.21],
      [0.82, r + 0.17],
    ],
    24
  )
  radial(
    b,
    0,
    y,
    z,
    brass,
    [
      [0.68, r + 0.18],
      [1.14, r + 0.18],
      [1.19, r],
    ],
    24
  )
  radial(
    b,
    0,
    y,
    z,
    frame,
    [
      [1.11, r],
      [1.67, r + 0.01],
      [2.12, r - 0.08],
    ],
    24
  )
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * tau,
      x = Math.sin(a) * r,
      h = Math.cos(a) * r
    b.line(
      i % 3 ? copper : trim,
      0.064,
      [
        [x, y + h, -5.61],
        [x, y + h, -6.11],
      ],
      4
    )
  }
  radial(
    b,
    0,
    y,
    z,
    metal.gold,
    [
      [1.99, r],
      [2.17, r + 0.11],
      [2.49, r + 0.07],
      [2.57, r - 0.12],
      [2.45, r - 0.26],
    ],
    24
  )
  radial(
    b,
    0,
    y,
    z,
    dark,
    [
      [2.44, r - 0.22],
      [2.47, r - 0.64],
      [2.21, r - 0.76],
      [2.04, r - 0.87],
      [1.79, 0.02],
    ],
    24
  )
  radial(
    b,
    0,
    y,
    z,
    0x29617b,
    [
      [2.115, r - 0.74],
      [2.29, r - 0.96],
      [2.33, 0.02],
    ],
    24
  )
  radial(
    b,
    0,
    y,
    z,
    0x101a2d,
    [
      [2.26, r - 0.98],
      [2.37, r - 1.11],
      [2.394, 0.02],
    ],
    22
  )
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau + 0.31
    b.line(
      i % 2 ? 0x293446 : 0x2a4663,
      0.043,
      [
        [Math.sin(a) * (r - 0.95), y + Math.cos(a) * (r - 0.95), -6.73],
        [Math.sin(a + 0.57) * 0.74, y + Math.cos(a + 0.57) * 0.74, -6.73],
      ],
      4
    )
  }
  b.oval(sea, -0.54, y + 0.59, -6.73, 0.71, 0.29, 0.094, 10, 5, 0.31)
    .oval(upper ? 0x9fe0dd : 0x6bbccc, -0.76, y + 0.74, -6.81, 0.49, 0.21, 0.062, 9, 5, 0.49)
    .oval(0xfaf9c8, -1.06, y + 0.67, -6.87, 0.17, 0.19, 0.037, 7, 5)
  b.line(
    upper ? 0x8ac6cd : 0x4994a2,
    0.073,
    Array.from({ length: 10 }, (_, i) => {
      const a = 1.94 + i * 0.124,
        rad = r - 0.86
      return [Math.sin(a) * rad, y + Math.cos(a) * rad, -6.76] as XYZ
    }),
    6
  )
}

function finder(b: Sculpt) {
  // 取景窗的遮光罩三面立起，磨砂玻璃朝上，目光从腰平位置落入其中。
  b.box(aged, 0, 7.77, 0.17, 4.71, 0.41, 3.54, 0.21)
    .box(dark, 0, 8.17, 0.23, 4.34, 0.26, 3.19, 0.114)
    .box(0x5399a8, 0, 8.46, 0.24, 3.99, 0.081, 2.88, 0.054)
  for (const s of [-1, 1]) {
    b.grid(
      4,
      4,
      (u, v) => {
        const x = s * (4.24 - v * 0.41),
          y = 8.24 + v * (3.74 - u * 0.94),
          z = -2.97 + u * 6.37
        const fold = 1 - Math.abs(2 * u - 1)
        b.v(x - s * fold * (0.19 + 0.44 * v), y, z, u < 0.5 ? frame : 0x252731, 0.68 + 0.31 * v)
      },
      false,
      true
    )
    b.line(
      copper,
      0.119,
      [
        [s * 4.29, 8.14, -3.11],
        [s * 3.86, 12.02, -3.09],
        [s * 3.27, 11.67, 0.24],
        [s * 3.86, 10.96, 3.37],
        [s * 4.17, 8.19, 3.43],
      ],
      6
    )
    b.line(
      0xbde5dc,
      0.034,
      [
        [s * 1.41, 8.57, -2.5],
        [s * 1.41, 8.57, 2.97],
      ],
      4
    )
    b.line(
      0xbde5dc,
      0.034,
      [
        [-3.73, 8.58, s * 0.93 + 0.17],
        [3.73, 8.58, s * 0.93 + 0.17],
      ],
      4
    )
  }
  b.box(frame, 0, 10.16, -3.11, 4.39, 2.16, 0.19, 0.21)
    .box(brass, 0, 12.21, -3.13, 4.41, 0.181, 0.22, 0.11)
    .box(leather, 0, 10.21, -3.29, 3.59, 1.27, 0.14, 0.12)
    .box(dark, 0, 9.36, 3.36, 4.17, 1.3, 0.16, 0.13)
  for (const s of [-1, 1]) {
    b.line(
      trim,
      0.103,
      [
        [0, 9.8, -3.52],
        [s * 1.01, 10.47, -3.51],
        [s * 2.53, 10.66, -3.48],
      ],
      5,
      2
    )
    b.line(
      trim,
      0.089,
      [
        [s * 0.21, 9.67, -3.53],
        [s * 0.86, 9.88, -3.52],
        [s * 1.58, 9.98, -3.5],
      ],
      5,
      2
    )
  }
  b.oval(trim, 0, 10.66, -3.48, 0.29, 0.31, 0.16, 8, 6)
  b.line(
    0x9ad5ce,
    0.066,
    Array.from({ length: 16 }, (_, i) => {
      const a = (i / 15) * tau
      return [Math.sin(a) * 0.95, 8.59, 0.23 + Math.cos(a) * 0.95] as XYZ
    }),
    5
  )
}

function twinLens(puppet: Group) {
  const root = joint(puppet, '铜壳双反相机')
  const b = new Sculpt()
  b.box(frame, 0, 0, 0.03, 5.97, 7.61, 4.18, 0.54, 24)
    .box(leather, 0, -0.17, 0.13, 6.04, 6.74, 4.29, 0.49, 24)
    .box(aged, 0, -0.074, -3.91, 5.71, 7.03, 0.54, 0.27, 20)
    .box(0x392c2b, 0, -0.04, -4.21, 5.34, 6.71, 0.26, 0.23, 20)
    .box(frame, 0, 0.06, -4.47, 3.91, 6.77, 0.27, 0.11, 22)
  for (const y of [-7.19, 7.06]) {
    b.box(brass, 0, y, 0.07, 6.16, 0.49, 4.31, 0.27, 24)
    b.box(trim, 0, y + 0.34, 0.06, 6.17, 0.12, 4.32, 0.081, 24)
  }
  for (const s of [-1, 1]) {
    b.box(copper, 5.83 * s, 0, -3.93, 0.31, 6.93, 0.36, 0.19)
    for (const y of [-6.13, 6.17]) {
      radial(
        b,
        s * 4.86,
        y,
        -4.41,
        brass,
        [
          [0, 0.31],
          [0.22, 0.31],
          [0.26, 0.21],
          [0.27, 0.01],
        ],
        10
      )
      b.line(
        aged,
        0.051,
        [
          [s * 4.71, y - 0.09, -4.71],
          [s * 4.99, y + 0.08, -4.71],
        ],
        4
      )
    }
    const first = b.count
    b.loft(
      dark,
      [
        [0, 1.42, 1.42],
        [0.44, 1.66, 1.66],
        [0.82, 1.57, 1.57],
      ],
      16
    )
    b.loft(
      brass,
      [
        [0.77, 1.61, 1.61],
        [1.14, 1.71, 1.71],
        [1.37, 1.37, 1.37],
        [1.48, 0.021, 0.021],
      ],
      16
    )
    b.loft(
      frame,
      [
        [1.41, 1.13, 1.13],
        [1.64, 0.94, 0.94],
        [1.67, 0.021, 0.021],
      ],
      16
    )
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * tau
      b.box(trim, Math.sin(a) * 1.23, 1.42, Math.cos(a) * 1.23, 0.061, 0.084, 0.093, 0.042, 8)
    }
    b.transform(first, (p) => {
      const x = p.x
      p.x = s * (5.83 + p.y)
      p.y = 3.21 - s * x
      p.z += 0.77
    })
    b.oval(brass, s * 6.21, 5.43, 1.61, 0.64, 0.78, 0.74, 10, 6)
    b.line(
      metal.gold,
      0.147,
      Array.from({ length: 15 }, (_, i) => {
        const a = (i / 14) * tau
        return [s * (6.61 + 1.06 * Math.sin(a)), 5.91 + 0.91 * Math.cos(a), 1.58] as XYZ
      }),
      6
    )
  }
  b.box(dark, 0, -0.47, 4.36, 5.36, 5.79, 0.31, 0.21, 20).box(0x513b31, 0, -0.47, 4.56, 4.88, 5.21, 0.23, 0.17, 20)
  b.oval(brass, 0, 3.14, 4.81, 0.85, 0.85, 0.23, 10, 6).oval(0x862d23, 0, 3.14, 5.01, 0.57, 0.57, 0.12, 10, 6)
  lens(b, 3.27, 2.61, true)
  lens(b, -3.14, 2.91, false)
  finder(b)
  b.finish(root, '黄铜双镜、遮光罩与磨砂玻璃', cloth)
  const shutter = joint(root, '快门顶针', 4.68, -0.84, -4.38)
  const key = new Sculpt()
  radial(
    key,
    0,
    0,
    0,
    aged,
    [
      [0, 0.72],
      [0.58, 0.81],
      [0.81, 0.73],
    ],
    13
  )
  radial(
    key,
    0,
    0,
    0,
    metal.gold,
    [
      [0.76, 0.49],
      [1.32, 0.51],
      [1.38, 0.79],
      [1.62, 0.76],
      [1.71, 0.01],
    ],
    14
  )
  radial(
    key,
    0,
    0,
    0,
    0xaa352d,
    [
      [1.68, 0.56],
      [1.81, 0.36],
      [1.84, 0.01],
    ],
    12
  )
  key.finish(shutter, '快门铜钮')
  return { root, shutter }
}

/** 先沿肩颈铺皮带，再让两端垂向实际吊耳。手抬高时，长度的余量向外弯。 */
function neckStrap(rig: Rig, camera: Group) {
  const strips = [-1, 1].map((s) => {
    const b = new Sculpt()
    b.grid(
      4,
      54,
      (_u, v, i) => {
        const color = i === 0 || i === 4 ? 0x332525 : i === 1 ? hide : 0x704638
        b.v(0, 0, 0, color, 0.84 + 0.11 * Math.cos(v * 24))
      },
      false
    )
    const mesh = b.finish(rig.puppet, s < 0 ? '相机左背带' : '相机右背带', cloth)
    return { s, normals: fabricNormals(mesh), ...clothBuffer(mesh, 164) }
  })
  const matrix = new Matrix4()
  const p = new Vector3()
  const curve = Array.from({ length: 10 }, () => [0, 0, 0])
  return (lift: number) => {
    matrix.multiplyMatrices(rig.pelvis.matrix, rig.torso.matrix)
    for (const { s, normals, live, positions } of strips) {
      // 颈后两段皮带缝在一起。经过披肩立领时贴着外侧翻到锁骨，再垂到吊耳。
      p.set(0, 39.63, 6.53).applyMatrix4(matrix).toArray(curve[0])
      p.set(s * 4.84, 39.53, 5.79)
        .applyMatrix4(matrix)
        .toArray(curve[1])
      p.set(s * 7.48, 39.38, 2.84)
        .applyMatrix4(matrix)
        .toArray(curve[2])
      p.set(s * 7.96, 39.16, -2.61)
        .applyMatrix4(matrix)
        .toArray(curve[3])
      p.set(s * 8.31, 37.57, -6.68)
        .applyMatrix4(matrix)
        .toArray(curve[4])
      p.set(s * 8.76, 34.71, -9.67)
        .applyMatrix4(matrix)
        .toArray(curve[5])
      p.set(s * 9.44, 30.18, -13.21)
        .applyMatrix4(matrix)
        .toArray(curve[6])
      p.set(s * 10.31, 23.41, -18.48)
        .applyMatrix4(matrix)
        .toArray(curve[7])
      p.set(s * 6.62, 6.47, 1.59)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
      p.toArray(curve[9])
      curve[8][0] = s * (8.17 + 1.94 * lift)
      curve[8][1] = mix(curve[7][1], p.y, 0.69) - 1.51 * lift
      curve[8][2] = mix(curve[7][2], p.z, 0.48) - 0.96 * lift
      for (let j = 0; j <= 54; j++) {
        const t = j / 54,
          x = cubic(curve, t, 0),
          y = cubic(curve, t, 1),
          z = cubic(curve, t, 2)
        const collar = at(t, 0, 0.26)
        for (let i = 0; i < 5; i++) {
          const k = (j * 5 + i) * 3,
            f = (i - 2) * 0.5
          live[k] = x + f * (0.57 + 0.19 * Math.sin(Math.PI * t)) * collar
          live[k + 1] = y - s * f * mix(0.58, 0.31 * Math.cos(t * 2.71), collar)
          live[k + 2] = z + 0.16 * (1 - f * f)
        }
      }
      positions.needsUpdate = true
      normals()
    }
  }
}

export function photograph(rig: Rig, solver: ReturnType<typeof armSolver>) {
  const { root, shutter } = twinLens(rig.puppet)
  const stash = joint(rig.puppet, '相机背带')
  const strap = neckStrap({ ...rig, puppet: stash }, root)
  const grip = new Vector3(),
    palm = new Vector3(),
    tips = new Vector3()
  const { arms, head, torso } = rig
  return {
    root,
    stash,
    update(state: Performance, time: number) {
      root.visible = stash.visible = true
      const t = state.t
      const lift = at(t, 0, 0.49)
      const frame = at(t, 0.16, 0.696)
      const click = at(t, 0.916, 1.023) * (1 - at(t, 1.057, 1.184))
      const recoil = at(t, 1.003, 1.067) * (1 - at(t, 1.067, 1.19))
      const breath = Math.sin(time * 2.38)
      const steady = 0.91 - 0.86 * frame
      const wind = Math.cos(time * 3.71) * steady
      torso.rotation.set(-0.031 - 0.121 * lift + 0.011 * breath, 0.043 - 0.032 * frame, 0.017 * wind, 'YXZ')
      head.rotation.set(-0.19 - 0.5 * frame + 0.043 * recoil + 0.024 * breath, 0.052 * wind, -0.087 * frame, 'YXZ')
      root.position.set(
        0.56 * wind,
        94.11 + 14.76 * lift + 0.31 * breath - 0.19 * click,
        -25.91 - 3.54 * lift + 0.31 * wind + 0.15 * recoil
      )
      root.rotation.set(-0.163 + 0.15 * lift + 0.008 * recoil, 0.03 * wind, 0.026 * wind - 0.014 * click, 'YXZ')
      shutter.position.z = -4.38 + 0.347 * click
      solver.prepare()
      for (const arm of arms) {
        const right = arm.s > 0
        if (right) {
          grip.set(5.13, -2.59, -3.39)
          palm.set(-1, 0.03, 0.041)
          tips.set(-0.03, 0.02, -1)
        } else {
          grip.set(-2.51, -8.01, -0.42)
          palm.set(0.03, 1, -0.047)
          tips.set(0.96, 0.04, -0.26)
        }
        grip.applyQuaternion(root.quaternion).add(root.position)
        palm.applyQuaternion(root.quaternion)
        tips.applyQuaternion(root.quaternion)
        solver.place(
          arm,
          grip.toArray(),
          tips.toArray(),
          palm.toArray(),
          [arm.s * 0.81, -0.83, 0.26],
          right ? 0.72 : 0.29
        )
        if (right) arm.close(0.76, 0.589 + 0.061 * click, 'shutter')
      }
      strap(lift)
      state.expression = 'calm'
      state.shut = 0.06 + 0.126 * frame + 0.34 * click
    },
  }
}
