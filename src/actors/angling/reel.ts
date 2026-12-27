import { Group, Vector3 } from 'three'
import { Sculpt, cloth, joint, tau } from '../shape'
import { colors as c } from './colors'

/** 轴心与摇臂长均以厘米表示。线轮绕横轴旋转，摇柄在许汐左侧。 */
const centerY = -10.706,
  centerZ = -9.268
const throwRadius = 4.13
const knobX = -13.21

function band(b: Sculpt, color: number, y: number, r: number, h: number, n = 10) {
  b.loft(
    color,
    [
      [y - h, r - 0.091, r - 0.091],
      [y - h * 0.71, r, r],
      [y + h * 0.71, r, r],
      [y + h, r - 0.091, r - 0.091],
    ],
    n
  )
}

function cylinder(b: Sculpt, color: number, x: number, y: number, z: number, r: number, h: number, n = 11) {
  const first = b.count
  const rim = Math.min(0.121, h * 0.69, r * 0.31)
  b.loft(
    color,
    [
      [-h, 0.01, 0.01],
      [-h, r - rim, r - rim],
      [-h + rim, r, r],
      [h - rim, r, r],
      [h, r - rim, r - rim],
      [h, 0.01, 0.01],
    ],
    n
  )
  b.transform(first, (p) => p.set(x + p.y, y - p.x, z + p.z))
}
function rim(b: Sculpt, color: number, x: number, r: number, w: number) {
  b.grid(18, 5, (u, v) => {
    const a = tau * u,
      t = tau * v,
      radial = r + w * Math.cos(t)
    b.v(x + w * Math.sin(t), radial * Math.sin(a), radial * Math.cos(a), color, 0.9 + 0.14 * Math.cos(t))
  })
}
function stud(b: Sculpt, color: number, x: number, y: number, z: number, r: number, d: number) {
  b.grid(8, 1, (u, v) => {
    const a = tau * u
    b.v(x + d * (1 - v), y + v * r * Math.sin(a), z + v * r * Math.cos(a), color, 1.31 - 0.43 * v)
  })
}

function handle(parent: Group) {
  const b = new Sculpt()
  b.loft(
    c.leather,
    [
      [-22.11, 0.02, 0.02],
      [-21.45, 1.94, 1.94],
      [-17.77, 1.72, 1.72],
      [-13.84, 1.44, 1.44],
      [-5.48, 1.46, 1.46],
      [-4.67, 1.36, 1.36],
      [5.41, 1.36, 1.36],
      [6.24, 1.68, 1.68],
      [10.63, 1.63, 1.63],
      [13.62, 1.416, 1.416],
    ],
    14,
    1,
    (a, t) => 0.91 + 0.127 * Math.sin(a * 3 + 5 * t)
  )
  band(b, c.ink, -21.12, 2.13, 0.913)
  band(b, c.brass, -20.71, 2.18, 0.337)
  band(b, c.bright, -21.461, 2.141, 0.089)
  band(b, c.brass, -17.24, 1.864, 0.337)
  band(b, c.ink, -11.01, 1.74, 5.92)
  band(b, c.enamel, -10.51, 1.81, 3.54)
  band(b, c.brass, -5.34, 1.821, 0.36)
  band(b, c.copper, 5.476, 1.845, 0.41)
  band(b, c.ink, 9.43, 1.773, 3.704)
  band(b, c.brass, 12.974, 1.748, 0.28)
  band(b, c.bright, 13.364, 1.68, 0.112)
  for (const s of [-1, 1]) {
    // 两股绞线略高于漆面，在斜光中保持连续。
    b.line(
      s > 0 ? c.red : c.rose,
      0.149,
      Array.from({ length: 36 }, (_, j) => {
        const a = s * j * 0.724
        return [1.897 * Math.sin(a), 6.23 + 0.179 * j, 1.897 * Math.cos(a)]
      }),
      4
    )
  }
  for (let i = 0; i < 7; i++) {
    const y = -4.064 + 1.329 * i
    band(b, i % 2 ? c.hide : c.rose, y, 1.478, 0.622, 10)
  }
  // 两脚铜座绕在竹节底部，承托蓝漆轮架。
  for (const s of [-1, 1]) {
    const y = centerY + 3.617 * s
    band(b, c.brass, y, 1.94, 0.561)
    band(b, c.bright, y + 0.23, 1.949, 0.121)
    b.stroke(
      c.patina,
      [
        [0, y, -0.97, 0.851, 0.74],
        [0, y, -2.36, 0.898, 0.73],
        [0, centerY + s * 2.83, -3.91, 0.96, 0.671],
        [0, centerY + s * 1.41, -4.58, 0.891, 0.61],
      ],
      [1, 0, 0],
      8
    )
    b.line(
      c.brass,
      0.231,
      [
        [0.731, y, -1.47],
        [0.761, y, -2.61],
        [0.74, centerY + s * 2.47, -4.06],
      ],
      6
    )
  }
  b.line(
    c.brass,
    0.206,
    Array.from({ length: 15 }, (_, i) => [
      1.99 + 1.086 * Math.cos((i * tau) / 14),
      -19.43 + 0.973 * Math.sin((i * tau) / 14),
      0,
    ]),
    5
  )
  b.finish(parent, '绞红缠线与七道握把', cloth)
}

function cage(parent: Group) {
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    rim(b, c.ink, s * 3.13, 5.71, 0.602)
    rim(b, c.brass, s * 3.63, 5.77, 0.172)
    rim(b, c.enamel, s * 3.11, 5.29, 0.337)
    for (let i = 0; i < 3; i++) {
      const a = (tau * i) / 3 + 0.26
      const d = Math.sin(a),
        e = Math.cos(a)
      b.stroke(
        c.blue,
        [
          [s * 3.54, 0.56 * d, 0.56 * e, 0.629, 0.49],
          [s * 3.74, 2.87 * d, 2.87 * e, 0.51, 0.31],
          [s * 3.74, 5.74 * d, 5.74 * e, 0.943, 0.43],
        ],
        [0, e, -d],
        7
      )
      b.oval(c.bright, s * 4.186, 5.61 * d, 5.61 * e, 0.157, 0.298, 0.298, 8, 5)
    }
  }
  for (const a of [0.62, 2.221, 3.733, 5.291]) {
    cylinder(b, c.copper, 0, 5.61 * Math.sin(a), 5.61 * Math.cos(a), 0.324, 3.33, 9)
  }
  b.box(c.enamel, 0, 0.03, 5.73, 3.18, 1.783, 0.53, 0.42)
  cylinder(b, c.patina, 0, 0, 0, 1.761, 3.993, 18)
  cylinder(b, c.brass, 4.27, 0, 0, 1.82, 0.297, 18)
  cylinder(b, c.sea, 4.543, 0, 0, 1.52, 0.244, 18)
  // 右侧珐琅里嵌七道金线，形状取自许汐披肩上的贝壳。
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.303
    b.line(
      c.bright,
      0.096,
      [
        [4.826, -0.81, 0.16],
        [4.827, 0.13 + 0.24 * Math.cos(a), 0.16 + 0.63 * Math.sin(a)],
        [4.837, 0.964 * Math.cos(a), 0.136 + 1.26 * Math.sin(a)],
      ],
      5
    )
  }
  b.oval(c.shine, 4.891, -0.79, 0.139, 0.142, 0.244, 0.347, 7, 5)
  b.finish(parent, '铜铆珐琅绕线轮架', cloth)
}

function spool(parent: Group) {
  const b = new Sculpt()
  // 一体放样的线轴。深浅细纹沿轮芯错开，近看可辨绕线方向。
  b.grid(16, 22, (u, v, _i, j) => {
    const a = u * tau,
      r = 2.733 + (j % 2 ? 0.157 : -0.107)
    const col = j % 6 === 1 ? c.gem : j % 2 ? c.sea : c.enamel
    b.v((v - 0.5) * 4.711 + 0.037 * Math.sin(a), r * Math.sin(a), r * Math.cos(a), col)
  })
  for (const s of [-1, 1]) {
    cylinder(b, c.honey, s * 2.463, 0, 0, 4.94, 0.231, 20)
    rim(b, c.copper, s * 2.503, 4.84, 0.234)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      stud(b, c.pitch, s * 2.741, 3.456 * Math.sin(a), 3.456 * Math.cos(a), 0.679, -s * 0.014)
      stud(b, c.bright, s * 2.748, 4.364 * Math.sin(a), 4.364 * Math.cos(a), 0.201, s * 0.131)
    }
  }
  return b.finish(parent, '双耳木轮与青丝线轴', cloth)
}

function lever(parent: Group) {
  const b = new Sculpt()
  cylinder(b, c.brass, -5.42, 0, 0, 0.904, 1.84)
  cylinder(b, c.enamel, -6.69, 0, 0, 1.269, 0.62)
  b.stroke(
    c.brass,
    [
      [-6.94, -2.46, 0, 0.879, 0.341],
      [-7.04, -0.76, 0, 0.933, 0.421],
      [-7.3, 1.19, 0, 0.51, 0.31],
      [-7.48, 3.42, 0, 0.772, 0.314],
      [-7.571, throwRadius, 0, 0.941, 0.391],
    ],
    [0, 0, 1],
    9
  )
  b.line(
    c.bright,
    0.097,
    [
      [-7.37, -1.736, 0.53],
      [-7.59, 0.114, 0.613],
      [-7.75, 2.41, 0.349],
      [-7.79, 4.114, 0.367],
    ],
    5
  )
  cylinder(b, c.patina, -7.21, -2.447, 0, 1.029, 0.643)
  cylinder(b, c.bright, -7.83, -2.447, 0, 0.739, 0.161)
  cylinder(b, c.ink, -11.26, throwRadius, 0, 0.431, 4.13, 10)
  cylinder(b, c.brass, -9.41, throwRadius, 0, 0.761, 0.53)
  cylinder(b, c.hide, knobX, throwRadius, 0, 1.206, 3.286)
  cylinder(b, c.copper, knobX - 3.393, throwRadius, 0, 1.061, 0.171)
  cylinder(b, c.bright, knobX - 3.596, throwRadius, 0, 0.443, 0.139, 8)
  return b.finish(parent, '偏心铜摇臂与梨木钮', cloth)
}

function cord(parent: Group) {
  const pivot = joint(parent, '留风绳结', 2.92, -19.43, 0)
  const b = new Sculpt()
  for (const s of [-1, 1]) {
    b.line(
      c.clay,
      0.269,
      [
        [0, 0.27, 0],
        [0.51 * s, -1.411, 0.06],
        [0.24 * s, -2.16, -0.13],
        [0, -3.52, 0],
      ],
      6,
      2
    )
    b.stroke(
      s < 0 ? c.clay : c.red,
      [
        [s * 0.21, -3.41, 0, 0.59, 0.22],
        [s * 0.27, -5.48, 0.06, 0.671, 0.198],
        [s * 0.79, -7.16, s * 0.24, 0.491, 0.161],
        [s * (1.654 + 0.61 * s), -8.98 + 0.84 * s, s * 0.35, 0.27, 0.078],
      ],
      [1, 0, 0],
      7
    )
  }
  b.oval(c.sea, 0, -2.156, -0.02, 0.617, 0.87, 0.641, 10, 7)
  band(b, c.brass, -3.1, 0.664, 0.337, 9)
  b.finish(pivot, '海青小珠与朱穗', cloth)
  return pivot
}

export function fittings(rod: Group) {
  handle(rod)
  const base = joint(rod, '卷轮轴心', 0, centerY, centerZ)
  cage(base)
  const wheel = spool(base),
    crank = lever(base)
  const drop = cord(rod)
  const button = new Vector3()
  return (turn: number, rotation: number, time: number, swing: number, tilt: number) => {
    wheel.rotation.x = rotation
    crank.rotation.x = turn
    drop.quaternion.copy(rod.quaternion).invert()
    drop.rotateX(0.183 * Math.sin(time * 4.34) - swing * 0.96)
    drop.rotateZ(-0.26 + 0.174 * Math.cos(time * 3.17) + 0.46 * tilt)
    button.set(knobX, centerY + throwRadius * Math.cos(turn), centerZ + throwRadius * Math.sin(turn))
    return button.applyQuaternion(rod.quaternion).add(rod.position)
  }
}
