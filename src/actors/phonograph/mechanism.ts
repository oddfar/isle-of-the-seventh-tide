import * as T from 'three'
import { Sculpt, joint, smooth, tau, type XYZ } from '../shape'
import { center } from './disc'
import { alloy as c, board, button, gleam, ring, scaleTicks, stud, turn, type Finish } from './workshop'

export const crankCenter = new T.Vector3(44.1, 15.1, 9.3)
const rest = new T.Vector3(29.2, 37.8, -14.5)
const length = 30.5
const needleLocal = new T.Vector3(0, center.y - rest.y, length)

export function tonearm(parent: T.Group, paint: Finish, b: Sculpt) {
  const plinth: XYZ = [rest.x, 25.54, rest.z]
  button(b, c.bronze, plinth, 6.17, 0.54)
  button(b, c.gold, [plinth[0], 26.05, plinth[2]], 5.98, 0.49)
  button(b, c.blue, [plinth[0], 26.54, plinth[2]], 5.56, 0.36)
  scaleTicks(b, c.pale, [plinth[0], 26.94, plinth[2]], 5.39, 21, 'y', -0.39 * tau, 0.47 * tau)
  turn(
    b,
    c.gold,
    [plinth[0], 26.88, plinth[2]],
    [
      [0, 4.4],
      [0.65, 4.41],
      [0.97, 3.98],
      [2.9, 3.68],
      [3.3, 3.25],
      [9.36, 3.25],
      [9.7, 3.01],
      [10.27, 0],
    ]
  )
  for (const y of [28, 30.25, 34.49, 35.35]) ring(b, c.copper, [rest.x, y, rest.z], y < 28.8 ? 4.04 : 3.34, 0.16)
  turn(
    b,
    c.dark,
    [rest.x, 30.32, rest.z],
    [
      [0, 3.33],
      [0.4, 3.41],
      [3.6, 3.41],
      [3.87, 3.33],
    ]
  )
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18,
      x = rest.x + 3.39 * Math.cos(a),
      z = rest.z + 3.39 * Math.sin(a)
    b.line(
      c.pale,
      0.062,
      [
        [x, 30.9, z],
        [x, 33.84, z],
      ],
      4
    )
  }
  // 右侧停针架，半圆叉卡住抬起的臂管。
  button(b, c.umber, [33.13, 25.55, 3.52], 2.42, 0.54)
  button(b, c.gold, [33.13, 26.09, 3.52], 2.18, 0.44)
  button(b, c.bronze, [33.13, 26.53, 3.52], 0.93, 12.05)
  button(b, c.dark, [33.13, 27.44, 3.52], 1.01, 8.89, 'y', 15)
  for (const height of [27.56, 36.27]) ring(b, c.pale, [33.13, height, 3.52], 1.05, 0.17, 'y', 14)
  b.line(
    c.gold,
    0.48,
    [
      [31.36, 40.13, 3.52],
      [31.65, 39.17, 3.52],
      [33.13, 38.52, 3.52],
      [34.61, 39.17, 3.52],
      [34.9, 40.13, 3.52],
    ],
    8,
    3
  )
  for (const x of [31.36, 34.9]) b.oval(c.pale, x, 40.13, 3.52, 0.47, 0.45, 0.47, 8, 4)

  const jointRoot = joint(parent, '水平循槽关节', ...rest.toArray())
  const pivot = new Sculpt()
  button(pivot, c.gold, [-4.11, 0, 0], 2.17, 8.21, 'x')
  for (const s of [-1, 1]) {
    const x = s * 2.88
    board(pivot, c.teal, [x, -0.76, 0], 4.03, 1.49, 4.66, 0.47, 0.29, 'x')
    button(pivot, c.pale, [x - 0.94, 0, 0], 1.43, 1.88, 'x', 13)
  }
  stud(pivot, [4.1, 0, 0], 'x', 1.25)
  button(pivot, c.pale, [0, 1.83, 0], 1.12, 0.54)
  pivot.finish(jointRoot, '抬针铰节与横销', paint.metal)
  const arm = joint(jointRoot, '唱针升降臂')
  const a = new Sculpt()
  a.stroke(
    c.gold,
    [
      [0, 0, -9.8, 1.53],
      [0, 0, -5, 1.53],
      [0, 0, 0, 1.44],
      [0, 0, 6.49, 1.39],
      [1.71, 0.19, 11, 1.21],
      [2.16, 0.41, 15.77, 1.17],
      [0.4, 0.15, 21.88, 1.16],
      [0, 0, 24.27, 1.31],
      [0, -0.96, 26.22, 1.64],
      [0, -3.56, 26.62, 1.55],
    ],
    [1, 0, 0],
    13,
    3,
    (ang) => 0.88 + 0.18 * Math.cos(ang + 0.25)
  )
  turn(
    a,
    c.blue,
    [0, 0, 0],
    [
      [-10.56, 0],
      [-10.32, 2.4],
      [-9.9, 2.83],
      [-6.84, 2.83],
      [-6.38, 2.23],
      [-6.1, 1.47],
    ],
    'z'
  )
  for (const z of [-9.9, -9.25, -8.6, -7.95, -7.3]) ring(a, c.copper, [0, 0, z], 2.86, 0.19, 'z', 22)
  for (const z of [3.58, 4.15, 5.47]) ring(a, c.pale, [0, 0, z], 1.55, 0.18, 'z', 16)
  const headY = -3.68
  button(a, c.bronze, [0, headY, 25.8], 3.71, 1.53, 'z', 28)
  button(a, c.gold, [0, headY, 27.23], 4.4, 1.98, 'z', 32)
  button(a, c.blue, [0, headY, 29.16], 3.83, 0.56, 'z', 32)
  button(a, c.teal, [0, headY, 29.7], 3.28, 0.21, 'z', 32)
  ring(a, c.pale, [0, headY, 29.92], 3.46, 0.162, 'z')
  for (let i = 0; i < 16; i++) {
    const angle = (i * tau) / 16
    const x = Math.sin(angle),
      y = Math.cos(angle)
    a.line(
      c.gold,
      0.077,
      [
        [1.27 * x, headY + 1.27 * y, 30.1],
        [2.87 * x, headY + 2.87 * y, 30.03],
      ],
      5
    )
    if (i % 4 === 0) stud(a, [4.07 * x, headY + 4.07 * y, 29.17], 'z', 0.285)
  }
  button(a, c.pale, [0, headY, 29.92], 1.43, 0.57, 'z')
  a.oval(c.garnet, 0, headY, 30.43, 1.13, 1.13, 0.34, 12, 6)
  a.line(
    c.gold,
    0.45,
    [
      [0, -5, 30.4],
      [0, -6.8, 30.92],
      [0, -7.96, 30.85],
    ],
    9,
    2
  )
  // 末端收成针尖，投影位置由盘心和支点的圆交点求得。
  a.stroke(
    0xd0d5d6,
    [
      [0, -7.82, 30.85, 0.245],
      [0, -8.87, 30.7, 0.141],
      [0, needleLocal.y, needleLocal.z, 0.043],
    ],
    [1, 0, 0],
    8
  )
  a.line(
    c.bronze,
    0.275,
    [
      [3, headY - 0.61, 27.9],
      [5, headY + 0.51, 27.9],
      [6.67, headY + 2.73, 27.9],
    ],
    6,
    2
  )
  a.oval(c.gold, 6.67, headY + 2.73, 27.9, 0.95, 0.6, 0.81, 12, 5)
  a.finish(arm, '弯管、唱头振膜与配重', paint.metal)
  const axis = needleLocal.clone().normalize(),
    vibrate = new T.Quaternion()
  const dx = rest.x - center.x,
    dz = rest.z - center.z,
    d = Math.hypot(dx, dz)
  return (position: number, lift: number, change: number, energy: number, out: T.Vector3) => {
    const r = 23.18 - (23.18 - 9.84) * position
    const along = (d * d + r * r - length * length) / (2 * d)
    const sideways = Math.sqrt(Math.max(0, r * r - along * along))
    const x = (dx * along - dz * sideways) / d - dx
    const z = (dz * along + dx * sideways) / d - dz
    const up = Math.max(lift, smooth(change * 5))
    // 先垂直抬起，再越过铜叉回落。极轻微的振动绕针尖与枢轴的连线发生。
    const park = smooth((up - 0.21) / 0.57)
    const play = Math.atan2(x, z)
    jointRoot.rotation.y = play + (0.134 - play) * park
    arm.rotation.set(-0.211 * smooth(up * 3.94) + 0.1 * smooth((up - 0.78) / 0.22), 0, 0)
    arm.quaternion.multiply(vibrate.setFromAxisAngle(axis, energy * 0.0031 * (1 - up)))
    out
      .copy(needleLocal)
      .applyQuaternion(arm.quaternion)
      .applyQuaternion(jointRoot.quaternion)
      .add(rest)
      .multiplyScalar(0.01)
  }
}

export function winding(parent: T.Group, paint: Finish, mount: Sculpt) {
  const [x, y, z] = crankCenter.toArray()
  button(mount, c.umber, [38.5, y, z], 5.92, 0.49, 'x', 30)
  button(mount, c.gold, [38.96, y, z], 5.66, 0.54, 'x', 30)
  button(mount, c.dark, [39.48, y, z], 5.11, 0.45, 'x', 30)
  ring(mount, c.pale, [39.93, y, z], 4.38, 0.13, 'x')
  scaleTicks(mount, c.gold, [39.95, y, z], 4.13, 24, 'x')
  button(mount, c.copper, [39.91, y, z], 2.75, 0.71, 'x')
  button(mount, c.gold, [40.57, y, z], 1.76, 3.62, 'x')
  for (const s of [-1, 1]) stud(mount, [39.92, y, z + 4.9 * s], 'x', 0.47)
  const crank = joint(parent, '上弦曲柄', x, y, z)
  const b = new Sculpt()
  button(b, c.bronze, [-0.3, 0, 0], 2.3, 0.96, 'x', 20)
  b.stroke(
    c.gold,
    [
      [0.16, 0, 0, 1.92, 0.69],
      [0.37, 0, 1.43, 1.51, 0.64],
      [0.72, 0, 4.59, 0.98, 0.58],
      [1.77, 0, 7.36, 1.16, 0.59],
      [2, 0, 9.1, 1.48, 0.61],
    ],
    [0, 1, 0],
    9,
    3
  )
  b.line(
    c.pale,
    0.14,
    [
      [1.29, 0, 2.19],
      [1.39, 0, 4.61],
      [2.35, 0, 7.98],
    ],
    5,
    2
  )
  stud(b, [0.67, 0, 0], 'x', 1.16)
  button(b, c.bronze, [1.83, 0, 9.1], 1.63, 2.55, 'x')
  button(b, c.gold, [4.27, 0, 9.1], 1.32, 5.7, 'x')
  turn(
    b,
    0x86412a,
    [0, 0, 9.1],
    [
      [5.44, 1],
      [5.67, 1.72],
      [6.17, 1.93],
      [7.12, 1.86],
      [10.83, 1.54],
      [12.25, 1.83],
      [13.17, 1.94],
      [13.69, 1.62],
      [13.85, 0],
    ],
    'x',
    18
  )
  for (const at of [6.07, 6.53, 12.95]) ring(b, c.gold, [at, 0, 9.1], 1.94, 0.16, 'x', 18)
  stud(b, [13.83, 0, 9.1], 'x', 0.64)
  b.finish(crank, '曲杆和车木握把', paint.metal)

  const meter = joint(parent, '进度游标', 29.4, 26.96, 21.17)
  const pointer = new Sculpt()
  pointer.stroke(
    c.garnet,
    [
      [0, 0, -0.64, 0.33, 0.138],
      [0, 0, 0.49, 0.29, 0.12],
      [0, 0, 3.73, 0.062, 0.063],
    ],
    [1, 0, 0],
    6
  )
  button(pointer, c.gold, [0, 0.02, 0], 0.73, 0.33)
  gleam(pointer, c.pale, [0, 0.39, 0], 0.49, 'y')
  pointer.finish(meter, '朱砂针', paint.metal)
  // 盘面可能在每一圈的终点取余，也可能在换片时直接归零。
  // 减速后的木柄只跟随同张唱片的有向小角增量，换片时保留当前位置。
  let lastAngle = 0,
    lastTrack = -1,
    phase = 0.22
  return (angle: number, position: number, grip: T.Vector3, track: number) => {
    if (track === lastTrack) {
      const step = angle - lastAngle
      phase = (phase - 0.125 * Math.atan2(Math.sin(step), Math.cos(step))) % tau
    }
    lastTrack = track
    lastAngle = angle
    crank.rotation.x = phase
    meter.rotation.y = tau * (0.145 + 0.71 * position)
    grip.set(9.9, 0, 9.1).applyQuaternion(crank.quaternion).add(crankCenter).multiplyScalar(0.01)
  }
}
