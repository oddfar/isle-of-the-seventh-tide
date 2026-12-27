import { DoubleSide, Group, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { berry, boot, metal, type ActorPose } from './palette'
import { Sculpt, clamp, cloth, clothBuffer, joint } from './shape'

const shine = new MeshBasicMaterial({ vertexColors: true })
const mist = new MeshBasicMaterial({
  vertexColors: true,
  side: DoubleSide,
  transparent: true,
  opacity: 0.19,
  depthWrite: false,
  forceSinglePass: true,
})

function lighter(parent: Group) {
  const prop = joint(parent, '黄铜打火机')
  prop.scale.setScalar(0.01)
  const b = new Sculpt()
  b.box(0x986039, 0, 0.41, 0, 1.97, 3.54, 1.03, 0.22)
    .box(metal.gold, 0, 0.44, 0, 1.91, 3.31, 1.09, 0.24)
    .box(0x365877, 0, 0.81, 0.21, 1.58, 2.52, 1.02, 0.16)
    .box(0x827971, 0, 4.78, 0, 1.54, 1.24, 0.91, 0.26)
    .box(0x38293b, 0.99, 5.75, 0, 0.57, 0.49, 0.59, 0.22)
    .box(metal.gold, 3.53, 3.96, 0, 1.61, 0.91, 1.05, 0.22)
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) b.oval(boot.soles, i * 0.77, 4.78, s * 0.91, 0.23, 0.26, 0.18, 6, 4)
  b.finish(prop, '火轮与机身')
  const fire = joint(prop, '火苗', -0.42, 5.86, 0)
  const f = new Sculpt()
  f.stroke(
    0xff9b2d,
    [
      [0, 0, 0, 0.46, 0.39],
      [-0.18, 1.24, 0, 0.97, 0.72],
      [0.08, 2.49, 0.07, 0.63, 0.54],
      [-0.61, 4.28, 0.14, 0.01, 0.01],
    ],
    [1, 0, 0],
    7
  )
  f.stroke(
    0xffee8d,
    [
      [0, 0.03, 0.53, 0.27, 0.39],
      [-0.27, 0.91, 0.39, 0.61, 0.57],
      [-0.15, 1.54, 0.59, 0.49, 0.41],
      [0.19, 2.81, 0.49, 0.01, 0.01],
    ],
    [1, 0, 0],
    6
  )
  const mesh = f.finish(fire, '火光', shine)
  mesh.castShadow = mesh.receiveShadow = false
  return { prop, fire }
}

export function bell(parent: Group) {
  const prop = joint(parent, '小铜铃')
  prop.scale.setScalar(0.01)
  const b = new Sculpt()
  b.loft(
    metal.gold,
    [
      [-7.6, 4.71, 4.71],
      [-7.23, 4.16, 4.16],
      [-6.74, 4.34, 4.34],
      [-5.37, 3.34, 3.34],
      [-3.23, 2.96, 2.96],
      [-2.15, 2.39, 2.39],
      [-1.42, 0.97, 0.97],
      [-1.31, 0, 0],
    ],
    14
  )
  b.loft(
    metal.shadow,
    [
      [-7.82, 0.1, 0.1],
      [-7.81, 4.51, 4.51],
      [-7.54, 4.73, 4.73],
    ],
    14
  )
  b.loft(
    metal.sun,
    [
      [-7.53, 4.77, 4.77],
      [-7.13, 4.45, 4.45],
    ],
    14
  )
  b.loft(
    metal.bronze,
    [
      [-5.46, 3.43, 3.43],
      [-4.92, 3.34, 3.34],
    ],
    14
  )
  b.oval(metal.gold, 0, -8.13, 0, 1.09, 1.48, 1.11, 9, 5)
  b.line(
    boot.rim,
    0.39,
    [
      [0, -2.61, 0],
      [0, 6.21, 0],
    ],
    6
  )
  b.stroke(
    berry.red,
    [
      [0, -9, 0, 0.54, 0.31],
      [-0.7, -12, 0.14, 1.34, 0.33],
      [-0.17, -16, 0.6, 1.32, 0.28],
      [0.71, -19.53, 0.1, 0.83, 0.11],
    ],
    [1, 0, 0],
    6
  )
  b.finish(prop, '铜铃与红绦', cloth).position.y = -2.31
  return prop
}

export function travelProps(root: Group, socket: Group) {
  const { prop, fire } = lighter(socket)
  const chime = bell(socket)
  const q = new Quaternion(),
    world = new Quaternion()
  prop.visible = chime.visible = false
  prop.rotation.x = -Math.PI * 0.5
  prop.scale.set(0.0086, 0.01, 0.0094)
  const upright = prop.quaternion.clone().invert()
  return (time: number, lighting: number, ringing: number) => {
    prop.visible = lighting > 0.29
    chime.visible = ringing > 0.29
    if (!prop.visible && !chime.visible) return
    root.getWorldQuaternion(world)
    socket.getWorldQuaternion(q).invert().multiply(world)
    chime.quaternion.copy(q)
    chime.rotateX(0.49 * Math.sin(time * 16))
    chime.rotateZ(0.24 * Math.cos(time * 16))
    fire.quaternion.copy(q).premultiply(upright)
    fire.rotateZ(0.16 * Math.cos(time * 22) + 0.04 * Math.sin(time * 37))
    fire.scale.y = 0.94 + 0.15 * Math.sin(time * 14) + 0.13 * Math.cos(time * 34)
  }
}

function citrus(b: Sculpt, x: number, y: number, z: number, r: number, lime: boolean) {
  const edge = lime ? 0x84b547 : 0xff9f23
  const flesh = lime ? 0xc6de52 : 0xffd237
  b.loft(
    edge,
    [
      [y - 0.27, r * 0.87, r * 0.87, x, z],
      [y - 0.09, r, r, x, z],
      [y + 0.29, r, r, x, z],
    ],
    14
  )
  b.loft(
    0xffefb4,
    [
      [y + 0.24, r * 0.96, r * 0.96, x, z],
      [y + 0.28, r * 0.92, r * 0.92, x, z],
      [y + 0.31, 0.01, 0.01, x, z],
    ],
    14
  )
  for (let i = 0; i < 7; i++) {
    b.grid(
      3,
      1,
      (u, t) => {
        const a = ((i + 0.05 + 0.9 * u) * Math.PI * 2) / 7,
          q = (0.13 + t * 0.71) * r
        b.v(x + Math.cos(a) * q, y + 0.35, z + Math.sin(a) * q, flesh, 0.91 + 0.11 * t)
      },
      false
    )
  }
}

/** 手持与盘中共用同一条烤鱼的几何，方便在切换镜头时维持连续性。 */
export function grilledFish(b: Sculpt) {
  b.stroke(
    0xd58643,
    [
      [-11.47, 2.7, 0.1, 0.76, 0.58],
      [-9.21, 2.86, 0.51, 1.98, 1.31],
      [-5.18, 3.37, 0.73, 3.68, 2.19],
      [0.98, 3.84, 0.77, 4.36, 2.89],
      [6.36, 3.82, 0.28, 4.21, 2.86],
      [10.61, 3.74, -0.08, 3.43, 2.34],
      [13.81, 3.06, -0.34, 0.18, 0.27],
    ],
    [0, 0, 1],
    14,
    2,
    (a, t) => 0.96 - 0.19 * Math.cos(a + 0.46) + 0.091 * Math.sin(t * 21)
  )
  for (const s of [-1, 1]) {
    b.stroke(
      0xad5029,
      [
        [-10.12, 2.71, 0, 0.72, 0.69],
        [-12.68, 3.04, s * 1.52, 1.61, 0.85],
        [-15.41, 3.48, s * 2.83, 1.23, 0.67],
        [-16.65, 4.14, s * 4.12, 0.025, 0.02],
      ],
      [0, 0, 1],
      7
    )
    b.line(
      0xe2963f,
      0.14,
      [
        [-10.43, 3.22, 0.04],
        [-13.06, 3.97, s * 1.53],
        [-16.08, 4.17, s * 3.48],
      ],
      5
    )
    b.stroke(
      0xb05127,
      [
        [1.83, 3.46, s * 2.19, 1.91, 0.54],
        [-0.27, 3.14, s * 3.91, 1.29, 0.42],
        [-3.64, 3.26, s * 5.38, 0.03, 0.03],
      ],
      [1, 0, 0],
      7
    )
  }
  // 近景可看清的眼圈、鳃盖、焦痕和张开的双叉尾鳍。
  b.stroke(
    0x9b4424,
    [
      [4.16, 4.18, 3.26, 0.17, 0.23],
      [-0.43, 5.51, 4.42, 0.91, 0.19],
      [-4.02, 6.49, 4.33, 1.33, 0.16],
      [-6.43, 6.33, 3.22, 0.03, 0.02],
    ],
    [0, 1, 0],
    7
  )
  b.oval(0xf1c273, 10.27, 5.6, -1.62, 1.08, 0.67, 0.91, 12, 6)
    .oval(0x3b2425, 10.27, 5.97, -1.82, 0.81, 0.54, 0.73, 11, 6)
    .oval(0x120f1c, 10.27, 6.19, -1.94, 0.52, 0.33, 0.41, 9, 5)
    .oval(0xfff0b5, 10.06, 6.44, -2.14, 0.16, 0.13, 0.14, 7, 4)
  b.line(
    0x73371e,
    0.18,
    [
      [8.68, 5.51, 2.14],
      [8.03, 6.21, 0.43],
      [8.28, 5.93, -1.72],
      [9.36, 4.31, -3.36],
      [10.44, 3.73, -3.52],
    ],
    6,
    2
  )
  b.line(
    0x6b3223,
    0.16,
    [
      [13.74, 3.16, -0.54],
      [13, 3.43, -1.57],
      [12.1, 3.59, -2.73],
    ],
    6,
    2
  )
  for (const x of [-4.6, -1.2, 2.2, 5.6]) {
    const y = 6.91 - Math.abs(x - 1.6) * 0.17
    b.stroke(
      0x69311d,
      [
        [x - 1.61, y - 1.46, -2.24, 0.14],
        [x - 0.63, y - 0.21, -0.78, 0.34],
        [x + 0.26, y, 1.75, 0.39],
        [x + 1.09, y - 1.31, 3.94, 0.11],
      ],
      [1, 0, 0],
      7
    )
    b.line(
      0xffbf65,
      0.161,
      [
        [x - 1.3, y - 1.46, -2.24],
        [x - 0.32, y - 0.22, -0.78],
        [x + 0.61, y, 1.75],
        [x + 1.35, y - 1.31, 3.94],
      ],
      5,
      2
    )
  }
}

function fishPlate(parent: Group) {
  const group = joint(parent, '木盘烤鱼')
  const b = new Sculpt()
  b.loft(
    0x75392a,
    [
      [0, 0, 0],
      [0.12, 12.41, 6.12],
      [1.21, 17.92, 9.23],
      [2.28, 19.26, 10.38],
      [2.77, 18.48, 9.98],
      [2.28, 15.68, 8.78],
      [1.42, 13.21, 6.68],
      [1.42, 0.01, 0.01],
    ],
    24
  )
  b.loft(
    0xe19752,
    [
      [2.32, 19.34, 10.44],
      [2.61, 19.04, 10.28],
    ],
    24
  )
  b.loft(
    0x3c2b30,
    [
      [1.27, 18.03, 9.36],
      [1.82, 18.76, 9.91],
    ],
    24
  )
  const fish = new Sculpt()
  grilledFish(fish)
  const cooked = fish.finish(group, '烤好的鱼', cloth)
  for (const [x, z, q] of [
    [4.13, -5, 1.11],
    [6.48, -5.22, 0.72],
    [8.09, -4.41, 0.2],
    [-9.4, 0.56, 2.08],
  ]) {
    b.stroke(
      0x6e9937,
      [
        [x, 2.42, z, 0.07, 0.07],
        [x + 1.84 * q, 2.95, z - 0.91, 1.24, 0.43],
        [x + 3.99 * q, 3.33, z - 1.57, 0.02, 0.02],
      ],
      [0, 0, 1],
      7
    )
  }
  citrus(b, -6.47, 2.86, -4.87, 2.37, false)
  citrus(b, -3.13, 3.38, -5.66, 1.94, true)
  b.finish(group, '木盘、柑橘与香草', cloth)
  // 细窄的蒸汽在鱼上方卷曲上升。三个波段共用一个半透明网格，不投影。
  const vapor = new Sculpt()
  const n = 17
  for (let i = 0; i < 3; i++) {
    vapor.grid(
      1,
      n,
      () => {
        vapor.v(0, 0, 0, 0xffefd7)
      },
      false
    )
  }
  const steam = vapor.finish(group, '余温', mist)
  steam.castShadow = steam.receiveShadow = false
  const { live, positions } = clothBuffer(steam, 28)
  group.visible = false
  return {
    group,
    update(time: number, empty: boolean) {
      cooked.visible = steam.visible = !empty
      if (empty) return
      for (let i = 0; i < 3; i++)
        for (let j = 0; j <= n; j++) {
          const t = j / n,
            k = (i * (n + 1) + j) * 6
          const f = 4.26 * time - 9.2 * t + i * 1.88
          const width = 0.31 * Math.sin(Math.PI * t) * (0.68 + 0.32 * Math.sin(f + 0.41))
          const x = (i - 1) * 5.92 + Math.sin(f) * (0.67 + 0.93 * t) + 2.18 * t
          live[k] = x - width
          live[k + 3] = x + width
          live[k + 1] = live[k + 4] = 6.26 + t * (12.67 + 2.34 * Math.sin(time * 2.44 + i))
          live[k + 2] = live[k + 5] = 0.22 + 0.83 * Math.cos(f * 0.71)
        }
      positions.needsUpdate = true
    },
  }
}

function walkingStick(parent: Group) {
  const pole = joint(parent, '拐杖')
  const b = new Sculpt()
  b.stroke(
    0x583430,
    [
      [0, 0, 0, 1.26, 1.24],
      [0.68, 17, 0.47, 1.61, 1.49],
      [-0.61, 38, 1.17, 1.47, 1.69],
      [-0.93, 57, -0.48, 1.76, 1.68],
      [0.14, 73, -0.84, 1.58, 1.77],
      [0, 87, 0, 1.93, 1.84],
      [0.81, 91, -1.38, 2.18, 2.01],
      [1.27, 91, -4.76, 1.71, 1.63],
      [0.69, 86.51, -5.22, 0.29, 0.26],
    ],
    [1, 0, 0],
    8
  )
  for (let i = 0; i < 5; i++) {
    const y = 76 + i * 1.01
    b.loft(
      i % 2 ? 0xa35f38 : metal.bronze,
      [
        [y, 2.08, 2.21, 0.08, -0.63],
        [y + 0.96, 2.17, 2.27, 0.06, -0.55],
      ],
      10
    )
  }
  b.loft(
    0x392432,
    [
      [0, 1.77, 1.76],
      [4.51, 1.97, 1.88],
    ],
    9
  )
  b.oval(berry.dark, -1.01, 80.52, -2.26, 1.81, 1.16, 1.47, 9, 5)
  b.stroke(
    0x99374a,
    [
      [-1.22, 80.1, -2.16, 0.71, 0.44],
      [-2.51, 76.32, -3.91, 1.21, 0.41],
      [-1.76, 70.22, -3.32, 1.31, 0.39],
      [-3.14, 64.17, -4.62, 0.84, 0.38],
    ],
    [1, 0, 0],
    6
  )
  b.finish(pole, '弯木杖与红丝结')
  return pole
}

export function grandmotherProps(puppet: Group, left: Group, right: Group) {
  const pole = walkingStick(puppet),
    meal = fishPlate(puppet),
    plate = meal.group
  const a = new Vector3(),
    b = new Vector3()
  const vertical = new Vector3(0, 1, 0)
  return (offer: number, { time, ground, handLink, action }: ActorPose, tipZ?: number, lift = 0) => {
    pole.visible = offer < 0.5
    plate.visible = !pole.visible
    const first = handLink || tipZ !== undefined ? right : left
    first.getWorldPosition(a)
    puppet.worldToLocal(a)
    if (pole.visible) {
      let foot = 0
      const x = tipZ === undefined ? a.x : 31.77
      const z = tipZ ?? a.z
      if (ground) {
        b.set(x, 0, z)
        puppet.localToWorld(b)
        const height = ground(b.x, b.z)
        if (Number.isFinite(height)) {
          b.y = height
          puppet.worldToLocal(b)
          foot = clamp(b.y, -13.7, 13.7)
        }
      }
      pole.position.set(x, foot + lift, z)
      b.subVectors(a, pole.position)
      pole.position.y += (1.84 * Math.hypot(b.x, b.z)) / Math.max(1, b.length())
      b.subVectors(a, pole.position)
      pole.scale.y = b.length() / 87
      pole.quaternion.setFromUnitVectors(vertical, b.normalize())
    } else {
      right.getWorldPosition(b)
      puppet.worldToLocal(b)
      plate.position.copy(a).lerp(b, 0.5)
      plate.position.y -= 0.945
      plate.position.z -= 1.52
      plate.rotation.x = -0.24 + 0.024 * Math.sin(time * 3.44)
      meal.update(time, action === 'emptyPlate')
    }
  }
}

export function knife(socket: Group) {
  const pivot = joint(socket, '生锈的小刀')
  pivot.scale.setScalar(0.01)
  const b = new Sculpt()
  b.loft(
    0x3c2230,
    [
      [-5.82, 0.01, 0.01],
      [-5.41, 1.44, 1.47],
      [4.4, 1.32, 1.41],
      [4.92, 0.1, 0.1],
    ],
    8
  )
  b.box(metal.bronze, 0, 4.94, 0, 1.76, 0.48, 3.41, 0.28)
  b.loft(
    0xb9c9d4,
    [
      [5.17, 0.68, 2.32],
      [14.76, 0.58, 2.01],
      [20.26, 0.36, 1.23, 0, 0.58],
      [24.6, 0.01, 0.01, 0, 1.64],
    ],
    5
  )
  b.line(
    0x795044,
    0.18,
    [
      [0.54, 7.36, -0.76],
      [0.54, 11.36, -1.11],
      [0.38, 16.98, -0.84],
    ],
    5
  )
  b.finish(pivot, '刀背与木柄')
  pivot.rotation.x = -1.87
  pivot.visible = false
  return pivot
}
