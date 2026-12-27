import { Float32BufferAttribute, Group, Mesh, Quaternion, Vector3 } from 'three'
import { Sculpt, clothBuffer, joint, smooth, type Strand } from './shape'
import { boot, colors, metal, sea, type Kind, type Palette } from './palette'
import { waistHeight } from './outfit'
import { poleFinger, poleThumb } from './angling/hands'
import { workingPalm, fingernail, palmSides } from './railway/hands'
import { clipFinger, clipThumb, lapFinger, lapThumb, latchFinger, latchThumb } from './railway/grasp'
import { posingFinger, posingThumb, type PortraitHand } from './portraitHand'

export const thighLength = 38.7
export const shinLength = 37.95
export const upperLength = 26.23
export const foreLength = 23.54

/**
 * 皮肤从上肢连续延伸到护腕或靴口。关节两侧的截面沿骨骼弯曲，并同步旋转法线，
 * 保持肘、膝在近景和急弯时的体积，消除两截刚体相接的圆形接缝。
 */
export function bendSurface(mesh: Mesh, joint: Group, length: number, count: number, reach: number) {
  const { live, rest, positions } = clothBuffer(mesh, length)
  const normal = mesh.geometry.getAttribute('normal') as Float32BufferAttribute
  const basis = normal.array.slice(0, count * 3)
  const weights = new Float32Array(count)
  for (let i = 0; i < count; i++) weights[i] = smooth(0.5 - (rest[3 * i + 1] + length) / (reach * 2))
  let last = Infinity,
    lastZ = Infinity,
    lastTuck = 0
  return (wristTuck = 0) => {
    const ax = joint.rotation.x,
      az = joint.rotation.z
    if (Math.abs(last - ax) < 0.0003 && Math.abs(lastZ - az) < 0.0003 && lastTuck === wristTuck) return
    lastTuck = wristTuck
    last = ax
    lastZ = az
    const baseC = Math.cos(ax),
      baseS = Math.sin(ax),
      baseZ = Math.cos(az),
      baseT = Math.sin(az)
    let w = -1,
      c = 1,
      s = 0,
      cz = 1,
      sz = 0
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      if (weights[i] === 0) break
      if (weights[i] !== w) {
        w = weights[i]
        c = Math.cos(ax * w)
        s = Math.sin(ax * w)
        cz = Math.cos(az * w)
        sz = Math.sin(az * w)
      }
      // 抬手拍照时，前臂末端的两圈皮肤收进护腕，掌根接管外侧轮廓。
      const fold = wristTuck * (i < 14 ? 1 : i < 28 ? 0.36 : 0)
      const x = rest[k] * (1 - 0.47 * fold),
        y = rest[k + 1] + length + 1.49 * fold,
        z = rest[k + 2] * (1 - 0.47 * fold)
      const lower = Math.min(y, 0),
        upper = Math.max(y, 0)
      live[k] = x * cz - lower * baseT
      live[k + 1] = upper + lower * baseZ * baseC - length + x * sz * c - z * s
      live[k + 2] = lower * baseZ * baseS + x * sz * s + z * c
      const nx = basis[k],
        ny = basis[k + 1],
        nz = basis[k + 2],
        radial = nx * sz + ny * cz
      normal.array[k] = nx * cz - ny * sz
      normal.array[k + 1] = radial * c - nz * s
      normal.array[k + 2] = radial * s + nz * c
    }
    positions.needsUpdate = normal.needsUpdate = true
  }
}

function shoe(b: Sculpt, s: number) {
  // 脚踝是局部原点，鞋跟与前掌在同一平面上着地。
  b.loft(
    boot.soles,
    [
      [-7.43, 0, 0, 0, -5.43],
      [-7.43, 5.07, 11.44, 0, -5.43],
      [-7.05, 5.29, 11.87, 0, -5.43],
      [-5.48, 5.39, 11.93, 0, -5.43],
      [-5.12, 5.18, 11.61, 0, -5.43],
    ],
    20,
    1,
    (a, t, p) => {
      p.x *= 1 - 0.15 * Math.cos(a)
      p.y += Math.exp(-((p.z + 0.86) ** 2) * 0.079) * 0.82
      return 0.82 + 0.21 * t
    }
  )
  b.box(boot.soles, 0, -6.32, 2.31, 3.41, 1.14, 2.89, 0.71, 16)
  b.loft(
    boot.seam,
    [
      [-5.37, 5.28, 11.84, 0, -5.36],
      [-4.97, 5.25, 11.78, 0, -5.36],
    ],
    20,
    1,
    (a, _t, p) => {
      p.x *= 1 - 0.15 * Math.cos(a)
      return 1
    }
  )
  b.loft(
    boot.leather,
    [
      [-5.12, 5.24, 11.72, 0, -5.42],
      [-3.4, 5.21, 11.6, 0, -5.32],
      [-1.42, 5, 10.36, 0, -4.32],
      [0.57, 4.52, 7.89, 0, -2.36],
      [3.14, 4.03, 5.14, 0, -0.35],
      [5.49, 3.98, 4.48],
      [6.22, 3.81, 4.14],
    ],
    20,
    1,
    (a, t, p) => {
      p.x *= 1 - 0.15 * Math.cos(a) * (1 - t)
      return 0.8 + 0.24 * t + 0.09 * Math.cos(a * 2)
    }
  )
  b.loft(
    0x754334,
    [
      [-4.87, 5.09, 4, 0, -12.35],
      [-3.53, 5.13, 4, 0, -12.2],
      [-1.58, 4.4, 3.52, 0, -11.72],
      [0.05, 2.16, 1.91, 0, -10.26],
    ],
    16
  )
  b.line(
    boot.rim,
    0.23,
    [
      [-4.11, -4.59, -12.45],
      [-4.56, -2.11, -12.36],
      [-2.51, -0.47, -12.26],
      [0, -0.04, -12.23],
      [2.51, -0.47, -12.26],
      [4.56, -2.11, -12.36],
      [4.11, -4.59, -12.45],
    ],
    6
  )
  b.line(
    boot.seam,
    0.19,
    [
      [-3.01, -4.14, 3.33],
      [-2.32, -2.44, 4.62],
      [0, -1.23, 5.59],
      [2.32, -2.44, 4.62],
      [3.01, -4.14, 3.33],
    ],
    6
  )
  for (const sign of [-1, 1]) {
    b.stroke(
      boot.rim,
      [
        [3.41 * sign, -2.21, -9.21, 0.72, 0.44],
        [2.77 * sign, 0.28, -6.59, 0.66, 0.36],
        [2.37 * sign, 3.27, -4.66, 0.47, 0.29],
        [2.31 * sign, 6.51, -4.22, 0.39, 0.26],
      ],
      [1, 0, 0],
      6,
      1
    )
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.42 + i * 1.38,
      z = -9.56 + 2.01 * i
    b.line(
      boot.lace,
      0.17,
      [
        [-2.66, y - 0.19, z + 0.16],
        [0.09, y + 0.4, z - 0.23],
        [2.62, y + 1.12, z + 1.91],
      ],
      5
    )
    b.line(
      boot.lace,
      0.17,
      [
        [2.66, y - 0.19, z + 0.16],
        [-0.09, y + 0.48, z - 0.23],
        [-2.62, y + 1.12, z + 1.91],
      ],
      5
    )
  }
  b.oval(metal.gold, s * 4.29, 0.21, -2.6, 0.41, 0.76, 0.76, 7, 5)
}

/** 抬腿时大腿根部逐渐转交给骨盆控制，防止高抬膝把安全裤翻到腰封外。 */
function thighRoot(mesh: Mesh, hip: Group, torso: Group) {
  const pos = mesh.geometry.getAttribute('position') as Float32BufferAttribute
  const normals = mesh.geometry.getAttribute('normal') as Float32BufferAttribute
  const first = Array.from({ length: pos.count }, (_, i) => i).find((i) => pos.getY(i) > -23.01)!
  const rest = pos.array.slice(first * 3),
    basis = normals.array.slice(first * 3)
  const inverse = new Quaternion(),
    rotation = new Quaternion()
  const p = new Vector3(),
    waist = new Vector3(),
    offset = new Vector3(0, 13, 0)
  const vertical = new Vector3()
  return (cushion?: number) => {
    let depth = 0
    if (cushion !== undefined) {
      // 身体重量落到客车软垫上，腿根与衣料贴平座面。离垫时还原原始截面。
      const pelvis = hip.parent!
      vertical.set(0, 1, 0).applyQuaternion(rotation.copy(pelvis.quaternion).invert())
      depth = cushion - pelvis.position.y - vertical.dot(hip.position)
      vertical.applyQuaternion(rotation.copy(hip.quaternion).invert())
    }
    inverse.copy(hip.quaternion).invert()
    let lastY = -999
    for (let i = 0, k = first * 3; i < rest.length; i += 3, k += 3) {
      const y = rest[i + 1]
      if (y !== lastY) {
        const w = smooth((y + 23.01) / 24.31)
        rotation.identity().slerp(inverse, w * 0.84)
        lastY = y
      }
      const belt = smooth((y + 6.46) / 12.6)
      const shrink = 1 - 0.19 * belt
      p.set(rest[i] * shrink, y, rest[i + 2] * shrink).applyQuaternion(rotation)
      if (belt > 0) {
        waist
          .copy(p)
          .applyQuaternion(hip.quaternion)
          .add(hip.position)
          .sub(offset)
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
          .sub(hip.position)
          .applyQuaternion(inverse)
        p.lerp(waist, belt)
      }
      if (cushion !== undefined) {
        const press = depth - p.dot(vertical)
        if (press > -0.61) p.addScaledVector(vertical, 0.5 * (press + Math.sqrt(press * press + 0.14)))
      }
      p.toArray(pos.array, k)
      p.fromArray(basis, i).applyQuaternion(rotation).toArray(normals.array, k)
    }
    pos.needsUpdate = normals.needsUpdate = true
  }
}

export function leg(pelvis: Group, torso: Group, kind: Kind, s: number) {
  const c = colors[kind]
  const side = s < 0 ? '左' : '右'
  const hip = joint(pelvis, side + '髋', s * 7.52, 0, 0)
  const knee = joint(hip, side + '膝', 0, -thighLength, 0)
  const ankle = joint(knee, side + '踝', 0, -shinLength, 0)
  const upper = new Sculpt(),
    lower = new Sculpt(),
    foot = new Sculpt()
  upper.loft(
    c.skin,
    [
      [-70.11, 3.31, 3.55, 0, 0.38],
      [-65.16, 3.67, 4.14, 0, 0.66],
      [-60.44, 4.22, 4.86, 0, 1.17],
      [-54.61, 5, 5.38, 0, 1.19],
      [-49.3, 4.94, 5.33, 0, 0.94],
      [-45.91, 4.53, 4.91, 0, 0.59],
      [-43.1, 4.19, 4.48, 0, 0.21],
      [-41.59, 4.05, 4.29, 0, -0.07],
      [-40.13, 4.12, 4.31, 0, -0.28],
      [-38.7, 4.26, 4.52, 0, -0.43],
      [-37.1, 4.34, 4.64, 0, -0.32],
      [-35, 4.53, 4.82, 0, -0.16],
      [-32.16, 4.91, 5.26],
      [-28.18, 5.47, 6.15],
      [-19.56, 6.49, 7.71, 0, 0.24],
      [-10.48, 7.28, 8.36, 0, 0.53],
      [-4.38, 7.61, 8.76, 0, 0.76],
      [4.91, 6.41, 7.69, 0, 0.16],
    ],
    16,
    1,
    (a, t) => 0.93 - 0.16 * t + 0.051 * Math.cos(a) + 0.11 * Math.sin(t * 4.86)
  )
  const skinCount = upper.count
  upper.loft(
    sea.deep,
    [
      [-16, 6.99, 8.68, 0, 0.41],
      [-15.46, 7.14, 8.97, 0, 0.41],
      [-8.23, 7.87, 9.24, 0, 0.76],
      [2.13, 7.73, 9.45, 0, 1.05],
      [6.31, 6.96, 8.32],
    ],
    16
  )
  lower.loft(
    boot.leather,
    [
      [-40.36, 4.13, 4.94],
      [-36.77, 4.42, 4.88],
      [-33.11, 4.13, 4.66],
      [-30.49, 4.76, 5.01, 0, 0.32],
      [-27.41, 4.33, 4.98, 0, 0.63],
      [-24.62, 5.04, 5.47, 0, 0.93],
      [-22.93, 5.32, 5.85, 0, 1.09],
    ],
    16,
    1,
    (a, t, p) => {
      p.y += 0.36 * Math.sin(a * 2 + t * 5)
      return 0.84 + 0.17 * Math.cos(a * 2 + 0.48)
    }
  )
  lower.loft(
    boot.rim,
    [
      [-26.44, 5.14, 5.86, 0, 0.79],
      [-25.94, 5.81, 6.09, 0, 0.86],
      [-21.28, 5.94, 6.36, 0, 1.03],
      [-20.93, 4.13, 4.75, 0, 1.05],
    ],
    16
  )
  lower.loft(
    boot.seam,
    [
      [-21.96, 5.99, 6.42, 0, 1.02],
      [-21.55, 5.97, 6.44, 0, 1.03],
    ],
    16
  )
  lower.loft(
    0x8c5134,
    [
      [-32.16, 4.76, 5.17, 0, 0.12],
      [-29.84, 4.91, 5.31, 0, 0.28],
    ],
    16
  )
  lower.line(
    metal.gold,
    0.23,
    [
      [s * 4.99, -32.12, -1.6],
      [s * 4.99, -32.12, 1.8],
      [s * 5.14, -29.65, 1.8],
      [s * 5.14, -29.65, -1.6],
      [s * 4.99, -32.12, -1.6],
    ],
    5
  )
  lower.line(
    boot.seam,
    0.12,
    [
      [0, -34.86, 5.09],
      [0, -31.12, 5.34],
      [0, -26.44, 6.41],
      [0, -24.42, 7.22],
    ],
    5
  )
  for (let i = 0; i < 3; i++) {
    const y = -30.14 + i * 1.56
    lower.line(
      boot.lace,
      0.19,
      [
        [-2.32, y, -4.71],
        [0, y + 0.68, -5.01],
        [2.32, y + 1.17, -4.58],
      ],
      5
    )
    lower.line(
      boot.lace,
      0.19,
      [
        [2.32, y, -4.71],
        [0, y + 0.71, -5.13],
        [-2.32, y + 1.17, -4.58],
      ],
      5
    )
  }
  shoe(foot, s)
  const skin = upper.finish(hip, side + '腿与安全裤')
  const jointSkin = bendSurface(skin, knee, thighLength, skinCount, 7.7)
  const rootSkin = thighRoot(skin, hip, torso)
  const bend = (cushion?: number) => {
    jointSkin()
    rootSkin(cushion)
  }
  lower.finish(knee, side + '翻领靴筒')
  const sole = foot.finish(ankle, side + '短靴')
  return { hip, knee, ankle, s, bend, sole }
}

function shirtSleeve(b: Sculpt, c: Palette, s: number) {
  // 先做收束袖口。三道包边的截面完全共用，避免袖身鼓起时盖住金线。
  b.loft(
    c.coat,
    [
      [-18.72, 2.88, 2.98],
      [-18.72, 3.82, 3.99],
      [-18.34, 4.96, 5.59],
      [-18.13, 5.12, 5.79],
    ],
    18
  )
  b.loft(
    c.trim,
    [
      [-18.13, 5.12, 5.79],
      [-17.18, 5.29, 5.92],
    ],
    18
  )
  b.loft(
    metal.gold,
    [
      [-17.18, 5.29, 5.92],
      [-16.86, 5.37, 5.94],
    ],
    18
  )
  b.loft(
    c.coat,
    [
      [-16.86, 5.37, 5.94],
      [-15.78, 4.7, 5.36],
      [-14.14, 6.42, 6.94],
      [-10.13, 7.24, 7.69],
      [-6.3, 6.73, 7.56],
      [-1.33, 5.58, 6.36],
      [2.7, 3.94, 4.13],
      [4.87, 0.01, 0.01],
    ],
    18,
    1,
    (a, t, p) => {
      const wave = Math.cos(a * 6 + t * 2)
      const f = Math.sin(t * Math.PI)
      p.x *= 1 + f * wave * 0.079
      p.z *= 1 + f * wave * 0.078
      p.x += s * 0.51 * f
      return 0.78 + 0.21 * t + 0.077 * f * wave
    }
  )
}

type HandShape =
  | 'cup'
  | 'castOpen'
  | 'angler'
  | 'release'
  | 'latch'
  | 'unhook'
  | 'lap'
  | 'shears'
  | 'press'
  | 'pinch'
  | 'fare'
  | 'tiller'
  | 'shutter'
  | 'kite'
  | PortraitHand

export function hand(b: Sculpt, c: Palette, s: number, closed = false, shape?: HandShape) {
  const portrait =
    shape === 'victory' || shape === 'heart' || shape === 'breeze' || shape === 'rain' ? shape : undefined
  const start = b.count
  const uniform = c === colors.conductor
  if (uniform) workingPalm(b, c.skin, s)
  else if (shape === 'heart') {
    b.loft(
      c.skin,
      [
        [-7.23, 1.19, 2.57, 0, 0.16],
        [-6.72, 1.69, 3.39, 0, 0.16],
        [-4.86, 1.97, 3.61, 0, 0.17],
        [-2.2, 1.87, 3.11],
        [0.54, 2.39, 2.76],
        [2.41, 1.54, 2.12],
      ],
      10
    )
  } else if (c === colors.girl) {
    b.loft(
      c.skin,
      [
        [-8.51, 0.91, 2.68, 0, -0.26],
        [-7.88, 1.61, 3.46, 0, -0.01],
        [-5.51, 1.96, 3.84, 0, -0.08],
        [-3.35, 1.87, 3.11],
        [-1.81, 2.07, 2.52],
        [0, 2.23, 2.41],
      ],
      10
    )
  } else
    b.loft(
      c.skin,
      [
        [-8.51, 0.91, 2.68, 0, -0.26],
        [-7.88, 1.61, 3.46, 0, -0.01],
        [-5.51, 1.96, 3.84, 0, -0.08],
        [-2.2, 1.87, 3.11],
        [0.54, 2.39, 2.76],
        [2.41, 1.54, 2.12],
      ],
      10
    )
  // 封住正对摄影镜头的指端和掌缘，小指末节有轻微血色。
  const finishTip = (sides: number) => {
    if (c !== colors.hero && c !== colors.girl && c !== colors.conductor) return
    const tip = b.count - sides
    for (let i = 1; i < sides - 1; ++i) b.face(tip, tip + i, tip + i + 1)
    for (let j = 0; j < 4; ++j)
      for (let i = 0; i < sides; ++i) {
        const k = (tip - j * sides + i) * 3
        const amount = (4 - j) / 4
        b.rgb[k] *= 1 + 0.088 * amount
        b.rgb[k + 1] *= 1 - 0.127 * amount
        b.rgb[k + 2] *= 1 - 0.031 * amount
      }
  }
  if (c === colors.hero || c === colors.girl || c === colors.conductor)
    for (let i = 1; i < (uniform ? palmSides : 10) - 1; ++i) b.face(start, start + i + 1, start + i)
  const first = b.count
  let second = first
  const lengths = [6.29, 6.98, 6.71, 5.28]
  for (let i = 0; i < 4; i++) {
    if (i === 1) second = b.count
    const z = (i - 1.5) * 1.57 - 0.14,
      l = lengths[i]
    const curl = shape === 'cup' ? [0.348, 0.178, 0.12, -0.221][i] : 0
    const finger: Strand[] =
      shape === 'cup'
        ? [
            [0.04, -6.89, z, 0.96, 0.93],
            [-(0.411 + curl * 0.37) * s, -8.84, z - 0.01, 0.88, 0.79],
            [-(1.061 + curl) * s, -8.87 - l * 0.354, z - 0.117, 0.82, 0.76],
            [-(2.117 + curl) * s, -8.74 - l * 0.543, z - 0.17, 0.73, 0.68],
            [-(2.582 + curl) * s, -8.61 - l * 0.689, z - 0.21, 0.46, 0.39],
            [-(2.861 + curl) * s, -8.62 - l * 0.748, z - 0.27, 0.047, 0.021],
          ]
        : shape === 'angler' || shape === 'castOpen'
          ? poleFinger(s, i, z, shape === 'castOpen')
          : shape === 'latch' || shape === 'unhook'
            ? latchFinger(i, z, shape === 'latch')
            : shape === 'lap'
              ? lapFinger(i, z, s, l)
              : shape === 'shears' || shape === 'press'
                ? clipFinger(i, z, shape === 'press')
                : portrait
                  ? posingFinger(portrait, s, i, z, l)
                  : shape === 'kite'
                    ? [
                        [0.04, -6.89, z, 0.96, 0.93],
                        [-1.21 * s, -8.49, z - 0.03, 0.89, 0.82],
                        [-3.35 * s, -9.56, z - 0.11, 0.81, 0.76],
                        [-5.29 * s, -8.85, z - 0.16, 0.73, 0.68],
                        [-6.11 * s, -7.86 + (l - 5.3) * 0.51, z - 0.21, 0.49, 0.43],
                        [-6.06 * s, -7.39 + (l - 5.3) * 0.62, z - 0.21, 0.04, 0.03],
                      ]
                    : shape === 'tiller'
                      ? [
                          [0.04, -6.89, z, 0.96, 0.93],
                          [-0.48 * s, -8.33, z - 0.03, 0.91, 0.83],
                          [-1.88 * s, -9.68, z - 0.11, 0.82, 0.77],
                          [-3.72 * s, -10.51, z - 0.16, 0.73, 0.68],
                          [-(4.38 + 0.59 * (l - 5.3)) * s, -10.21, z - 0.21, 0.47, 0.42],
                          [-(4.69 + 0.66 * (l - 5.3)) * s, -9.79, z - 0.21, 0.04, 0.03],
                        ]
                      : closed
                        ? [
                            [0.04, -6.89, z, 0.96, 0.93],
                            [-0.74 * s, -8.84, z - 0.01, 0.88, 0.76],
                            [-2.46 * s, -9.89, z - 0.12, 0.82, 0.76],
                            [-4.42 * s, -8.99, z - 0.17, 0.73, 0.68],
                            [-5.17 * s, -8.61 + (l - 5.3), z - 0.21, 0.46, 0.39],
                            [-5.19 * s, -8.21 + (l - 5.3), z - 0.21, 0.03, 0.015],
                          ]
                        : [
                            [0.04, -6.89, z, 0.96, 0.93],
                            [0.03, -9.01, z - 0.06, 0.82, 0.8],
                            [-0.51 * s, -8.49 - l * 0.46, z - 0.1, 0.77, 0.71],
                            [-1.43 * s, -7.41 - l * 0.9, z - 0.21, 0.64, 0.61],
                            [-1.61 * s, -7.36 - l, z - 0.21, 0.42, 0.39],
                            [-1.76 * s, -7.65 - l, z - 0.21, 0.01, 0.01],
                          ]
    const sides = uniform ? 12 : 7
    b.stroke(c.skin, finger, [1, 0, 0], sides, uniform ? 3 : 2, (_a, t) => 0.97 - t * 0.14)
    finishTip(sides)
    if (uniform) fingernail(b, s, sides)
  }
  const last = b.count
  const thumb: Strand[] =
    shape === 'cup'
      ? [
          [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
          [-0.41 * s, -2.43, -2.28, 1.12, 1.43],
          [-0.81 * s, -4.41, -3.3, 1.23, 1.32],
          [-1.22 * s, -5.88, -4.13, 1.04, 1.09],
          [-1.54 * s, -7.77, -4.21, 0.88, 0.84],
          [-1.81 * s, -8.51, -4.02, 0.083, 0.061],
        ]
      : shape === 'angler' || shape === 'castOpen'
        ? poleThumb(s, shape === 'castOpen')
        : shape === 'release'
          ? clipThumb(false, true)
          : shape === 'latch' || shape === 'unhook'
            ? latchThumb(shape === 'latch')
            : shape === 'lap'
              ? lapThumb(s)
              : shape === 'shears' || shape === 'press'
                ? clipThumb(shape === 'press')
                : portrait
                  ? posingThumb(portrait, s)
                  : shape === 'kite'
                    ? [
                        [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                        [-1.11 * s, -2.34, -2.48, 1.12, 1.37],
                        [-2.08 * s, -3.77, -3.28, 1.14, 1.22],
                        [-3.67 * s, -3.97, -3.21, 1.09, 1.07],
                        [-5.43 * s, -4.76, -1.89, 0.94, 0.87],
                        [-5.94 * s, -5.57, -1.46, 0.11, 0.14],
                      ]
                    : shape === 'tiller'
                      ? [
                          [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                          [-1.08 * s, -2.36, -2.48, 1.12, 1.43],
                          [-2.63 * s, -3.04, -3.12, 1.11, 1.24],
                          [-4.67 * s, -3.17, -3.41, 1.14, 1.07],
                          [-6.57 * s, -4.11, -3.26, 0.94, 0.87],
                          [-7.03 * s, -5.51, -3.16, 0.11, 0.14],
                        ]
                      : shape === 'shutter'
                        ? [
                            [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                            [-0.41 * s, -1.09, -2.51, 1.16, 1.36],
                            [-0.77 * s, -0.22, -3.84, 1.12, 1.26],
                            [-1.01 * s, 1.94, -4.87, 1.14, 1.04],
                            [-3.28 * s, 2.56, -5.27, 0.91, 0.84],
                            [-4.86 * s, 2.64, -5.13, 0.14, 0.12],
                          ]
                        : shape === 'fare'
                          ? [
                              [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                              [-0.51 * s, -2.39, -2.42, 1.16, 1.31],
                              [-2.33 * s, -3.96, -3.17, 1.26, 1.31],
                              [-3.87 * s, -5.41, -3.24, 1.16, 1.09],
                              [-3.61 * s, -7.69, -2.84, 0.93, 0.91],
                              [-2.425 * s, -9.39, -2.42, 0.156, 0.136],
                            ]
                          : shape === 'pinch'
                            ? [
                                [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                                [-0.51 * s, -2.39, -2.42, 1.16, 1.31],
                                [-2.33 * s, -3.96, -3.17, 1.26, 1.31],
                                [-4.22 * s, -5.41, -3.24, 1.16, 1.09],
                                [-4.53 * s, -7.76, -2.81, 0.96, 0.89],
                                [-3.72 * s, -9.41, -2.19, 0.13, 0.14],
                              ]
                            : closed
                              ? [
                                  [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                                  [-0.41 * s, -2.43, -2.28, 1.12, 1.43],
                                  [-1.31 * s, -4.29, -3.29, 1.23, 1.32],
                                  [-2.51 * s, -5.54, -3.92, 1.04, 1.09],
                                  [-4.17 * s, -6.03, -3.46, 0.92, 0.89],
                                  [-5.22 * s, -6.34, -1.69, 0.02, 0.02],
                                ]
                              : [
                                  [-0.03 * s, -1.13, -1.56, 0.54, 0.67],
                                  [-0.41 * s, -2.43, -2.28, 1.12, 1.43],
                                  [-0.87 * s, -4.65, -3.32, 1.23, 1.32],
                                  [-1.46 * s, -6.21, -4.13, 1.04, 1.09],
                                  [-2.34 * s, -8.34, -4.01, 0.88, 0.84],
                                  [-2.7 * s, -9, -3.49, 0.01, 0.01],
                                ]
  const sides = uniform ? 12 : 8
  b.stroke(c.skin, thumb, [1, 0, 0], sides, uniform ? 3 : 2)
  finishTip(sides)
  if (uniform) fingernail(b, s, sides, true)
  return { first, second, last }
}

/** 同一组手指拓扑在松手和握持之间插值，动作稳定后不再上传顶点。 */
export function grip(mesh: Mesh, c: Palette, s: number, first = 0, drop = 0) {
  const b = new Sculpt()
  const ranges = hand(b, c, s, true)
  const indexStart = ranges.first * 3,
    indexEnd = ranges.second * 3,
    thumbStart = ranges.last * 3
  const pos = mesh.geometry.getAttribute('position') as Float32BufferAttribute
  const normals = mesh.geometry.getAttribute('normal') as Float32BufferAttribute
  const closed = b.geometry()
  const fist = closed.getAttribute('normal').array
  const id = first * 3
  const rest = pos.array.slice(id)
  const basis = normals.array.slice(id)
  const delta = new Float32Array(rest.length)
  const smooth = new Float32Array(rest.length)
  for (let i = 0; i < delta.length; i++) {
    delta[i] = b.xyz[i] - (i % 3 === 1 ? drop : 0) - rest[i]
    smooth[i] = fist[i] - basis[i]
  }
  closed.dispose()
  let previous = -1,
    lastIndex = -1,
    lastBlend = -1,
    special: HandShape | undefined,
    lastSource: HandShape | undefined
  const forms = new Map<HandShape, { start: number; points: Float32Array; normals: Float32Array }>()
  const form = (mode: HandShape) => {
    let shape = forms.get(mode)
    if (!shape) {
      // 按照纸边、舵柄、快门和纸鸢把手形状弯曲手指。用到时才生成对应的指节。
      const variant = new Sculpt()
      hand(variant, c, s, false, mode)
      const g = variant.geometry()
      const start =
        mode === 'heart' ? 0 : mode === 'pinch' || mode === 'fare' || mode === 'shutter' ? thumbStart : indexStart
      const points = new Float32Array(variant.xyz.slice(start))
      for (let j = 1; j < points.length; j += 3) points[j] -= drop
      shape = { start, points, normals: new Float32Array(g.getAttribute('normal').array.slice(start)) }
      forms.set(mode, shape)
      g.dispose()
    }
    return shape
  }
  const control = (amount: number, index = amount, mode?: HandShape, blend = 1, source?: HandShape) => {
    if (
      Math.abs(previous - amount) < 0.005 &&
      Math.abs(lastIndex - index) < 0.005 &&
      special === mode &&
      lastBlend === blend &&
      lastSource === source
    )
      return
    previous = amount
    lastIndex = index
    special = mode
    lastSource = source
    lastBlend = blend
    const shape = mode ? form(mode) : undefined
    const end = shape ? shape.start : delta.length
    for (let i = 0; i < end; i++) {
      const t = i >= indexStart && i < indexEnd ? index : amount
      pos.array[id + i] = rest[i] + t * delta[i]
      normals.array[id + i] = basis[i] + t * smooth[i]
    }
    if (shape && blend < 1) {
      const open = source
        ? form(source)
        : mode === 'press'
          ? form('shears')
          : mode === 'latch'
            ? form('unhook')
            : undefined
      for (let i = shape.start, k = 0; i < delta.length; i++, k++) {
        const t = i >= indexStart && i < indexEnd ? index : amount
        pos.array[id + i] = (open ? open.points[k] : rest[i] + t * delta[i]) * (1 - blend) + shape.points[k] * blend
        normals.array[id + i] =
          (open ? open.normals[k] : basis[i] + t * smooth[i]) * (1 - blend) + shape.normals[k] * blend
      }
    } else if (shape) {
      pos.array.set(shape.points, id + shape.start)
      normals.array.set(shape.normals, id + shape.start)
    }
    pos.needsUpdate = normals.needsUpdate = true
  }
  return Object.assign(control, {
    invalidate() {
      previous = -1
    },
  })
}

export function arm(torso: Group, kind: Kind, s: number) {
  const c = colors[kind],
    side = s < 0 ? '左' : '右'
  const shoulder = joint(torso, side + '肩', s * 16.28, 126.54 - waistHeight, 0.04)
  const elbow = joint(shoulder, side + '肘', 0, -upperLength, 0)
  const wrist = joint(elbow, side + '腕', 0, -foreLength, 0)
  const socket = joint(wrist, side + '手道具锚点', -s * 3.08, -7.03, -0.74)
  socket.scale.setScalar(100)
  const upper = new Sculpt(),
    fore = new Sculpt(),
    palm = new Sculpt()
  upper.loft(
    c.skin,
    [
      [-50.94, 1.93, 2.12],
      [-49.46, 2.46, 2.68],
      [-43.51, 2.61, 2.86, 0, 0.23],
      [-37.46, 3.17, 3.6, 0, 0.26],
      [-32.66, 3.69, 3.88, 0, 0.17],
      [-30.31, 3.58, 3.69, 0, 0.17],
      [-28.3, 3.41, 3.58, 0, 0.24],
      [-27.1, 3.3, 3.41, 0, 0.33],
      [-26.23, 3.21, 3.36, 0, 0.39],
      [-24.71, 3.31, 3.46, 0, 0.34],
      [-22.38, 3.56, 3.68, 0, 0.18],
      [-20.67, 3.71, 3.81, 0, 0.08],
      [-13.55, 4.21, 4.36, 0, 0.01],
      [-6.91, 4.48, 4.77],
      [0.18, 4, 4.67],
      [3.22, 0.96, 1.02],
    ],
    14
  )
  const skinCount = upper.count
  shirtSleeve(upper, c, s)
  fore.loft(
    s > 0 ? boot.rim : c.trim,
    [
      [-23.12, 1.74, 2.05],
      [-23.12, 2.31, 2.5],
      [-22.66, 2.99, 3.22],
      [-17.62, 3.21, 3.49, 0, 0.18],
      [-17.2, 2.56, 2.79, 0, 0.25],
    ],
    14
  )
  for (const y of [-22.42, -18.31]) {
    const f = (y + 22.42) * 0.05
    fore.loft(
      metal.gold,
      [
        [y, 3.09 + f, 3.32 + f, 0, f],
        [y + 0.44, 3.11 + f, 3.34 + f, 0, f],
      ],
      14
    )
  }
  fore
    .oval(metal.gold, s * 2.99, -19.94, -0.46, 0.46, 1.36, 1.41, 8, 6)
    .oval(s > 0 ? 0x359d9b : berryStone, s * 3.39, -19.94, -0.46, 0.3, 0.85, 0.82, 8, 5)
  hand(palm, c, s)
  const bend = bendSurface(upper.finish(shoulder, side + '手臂与灯笼袖'), elbow, upperLength, skinCount, 6.5)
  fore.finish(elbow, side + '腕甲')
  const handMesh = palm.finish(wrist, side + '手')
  const close = grip(handMesh, c, s)
  return { shoulder, elbow, wrist, socket, s, close, bend, handMesh }
}

const berryStone = 0xdf5546
