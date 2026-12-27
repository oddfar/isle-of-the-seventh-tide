import { DoubleSide, Group, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three'
import { Sculpt, clothBuffer, fabricNormals, joint, mix, smooth, tau } from '../shape'
import type { Rig } from '../motion'
import type { StreamerGuide } from '../streamers'
import { across, along, dye as c, Framework, up } from './framework'
import type { Wind, wing } from './wing'

type Wing = ReturnType<typeof wing>
export const gripRadius = 1.72

/** 把手的外缠麻线段直径 34.4 毫米。两端的铜环留在指节之外。 */
function makeGrip(parent: Group, s: number) {
  const part = joint(parent, (s < 0 ? '左' : '右') + '手提梁')
  const b = new Sculpt()
  const a = gripRadius
  b.stroke(
    c.wood,
    [
      [-9.21, 0, 0, 0.03],
      [-8.84, 0, 0, 1.52],
      [-5.21, 0, 0, 1.38],
      [5.21, 0, 0, 1.38],
      [8.84, 0, 0, 1.52],
      [9.21, 0, 0, 0.03],
    ],
    [0, 1, 0],
    10,
    1
  )
  b.grid(10, 20, (u, v, i, j) => {
    const r = a - 0.083 * (j % 2)
    b.v(
      10.73 * v - 5.36 + 0.19 * Math.sin(u * tau),
      r * Math.cos(u * tau),
      r * Math.sin(u * tau),
      j % 2 ? c.cord : c.bark,
      0.93 + 0.053 * (i % 2)
    )
  })
  for (const sign of [-1, 1]) {
    b.stroke(
      c.ring,
      [
        [sign * 5.13, 0, 0, 1.61],
        [sign * 5.35, 0, 0, 1.94],
        [sign * 5.88, 0, 0, 1.94],
        [sign * 6.01, 0, 0, 1.36],
      ],
      [0, 1, 0],
      10,
      1
    )
    b.oval(c.wood, sign * 8.01, 0.31, 0, 1.66, 1.96, 1.66, 9, 5)
    b.oval(c.ring, sign * 8.02, 0.37, 0.11, 1.43, 1.47, 1.69, 8, 5)
    b.oval(c.sun, sign * 8.02, 0.55, 1.73, 0.47, 0.47, 0.26, 7, 4)
  }
  b.finish(part, '朱漆缠麻提梁')
  return part
}

/** 两缕暗朱带逐段保持弧长。转向时惯性把尾梢带到弯外，飘带随动而不跟机翼硬转。 */
function pennant(parent: Group, s: number) {
  const b = new Sculpt()
  const sections = 30,
    lanes = 8
  const rows = Array.from({ length: sections + 1 }, (_, i) => i / sections)
  const marks = [
    [0.082, 0.107],
    [0.837, 0.848],
    [0.864, 0.893],
  ]
  for (const [lo, hi] of marks) rows.push(lo - 0.002, lo, hi, hi + 0.002)
  rows.sort((a, b) => a - b)
  const colors = [c.red, c.ring, c.red, c.bright, c.bright, c.bright, c.red, c.ring, c.red]
  b.grid(
    lanes,
    rows.length - 1,
    (_u, v, i, j) => {
      const rim = marks.some(([lo, hi]) => rows[j] >= lo && rows[j] <= hi)
      b.v(0, 0, 0, rim ? c.ring : colors[i], 0.75 + 0.17 * v + 0.19 * Math.sin((i / lanes) * Math.PI))
    },
    false
  )
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: 0x7d1716,
    emissiveIntensity: 0,
  })
  const mesh = b.finish(parent, (s < 0 ? '左' : '右') + '翼暗朱飘带', material)
  const normals = fabricNormals(mesh)
  const { positions, live } = clothBuffer(mesh, 433)
  const point = new Vector3(),
    tangent = new Vector3(),
    edge = new Vector3(),
    normal = new Vector3()
  const uv = [-1, -0.936, -0.86, -0.42, 0, 0.42, 0.86, 0.936, 1]
  return (origin: Vector3, w: Wind) => {
    const { open, t, bank, lift, dive, speed } = w
    point.copy(origin)
    const stretch = 0.16 + 0.84 * smooth((open - 0.048) / 0.82)
    material.emissiveIntensity = w.night * 0.19
    const length = 99.14 * stretch
    for (let i = 0; i < rows.length; ++i) {
      const u = rows[i]
      const phase = t * (5.3 + speed * 2.7) - 10.13 * u + s * 0.79
      const pressure = 0.5 + 0.5 * stretch
      const wave = (0.44 * Math.sin(phase) + 0.133 * Math.sin(phase * 1.52 + s * 0.79)) * pressure
      const sway = -bank * (0.17 + 0.21 * u) + 0.14 * Math.cos(phase * 0.64)
      const sink = mix(-0.77, -0.23 + 0.23 * speed - 0.16 * lift + 0.11 * dive, smooth(u * 3.16))
      tangent.set(s * 0.12 + sway - 0.061, sink + wave, 1).normalize()
      if (i) point.addScaledVector(tangent, length * (u - rows[i - 1]))
      const turn = 0.16 * s + 0.38 * Math.sin(phase * 0.73 + 1.6) + 0.62 * s * u + 0.18 * bank
      edge.set(Math.cos(turn), Math.sin(turn), 0)
      normal.crossVectors(tangent, edge).normalize()
      edge.crossVectors(normal, tangent).normalize()
      for (let j = 0; j <= lanes; ++j) {
        const x = uv[j]
        const width = x * (1.39 + 1.71 * smooth(8 * u) + 1.09 * u) * (0.52 + 0.48 * stretch)
        const height = 0.46 * (1 - x * x)
        const cut = i === rows.length - 1 ? Math.abs(x) * 6.67 * stretch : 0
        const k = (i * (lanes + 1) + j) * 3
        live[k] = point.x + edge.x * width + normal.x * height + tangent.x * cut
        live[k + 1] = point.y + edge.y * width + normal.y * height + tangent.y * cut
        live[k + 2] = point.z + edge.z * width + normal.z * height + tangent.z * cut
      }
    }
    positions.needsUpdate = true
    normals()
  }
}

export function fittings(root: Group, deck: Group, rig: Rig, wings: Wing[]) {
  const ropes = new Framework()
  const torsoToKite = new Matrix4()
  const wristToKite = new Matrix4()
  const basis = new Matrix4(),
    flank = new Vector3()
  const controls = rig.arms.map((arm, i) => {
    const { s } = arm
    const handle = makeGrip(root, s)
    const align = new Quaternion().setFromRotationMatrix(
      basis.makeBasis(along.clone().multiplyScalar(s), up.clone().negate(), across.clone().multiplyScalar(s))
    )
    const outside = new Vector3(),
      inside = new Vector3(),
      guide = new Vector3()
    const stay = new Vector3(),
      strut = new Vector3(),
      pitch = new Vector3(),
      ribbon = new Vector3()
    const shoulder = new Vector3(),
      clasp = new Vector3(),
      button = new Vector3(),
      knot = new Vector3()
    const wind = pennant(root, s)
    // 肩背上是一根包皮窄带，自铜扣以上分为两股上拉绳。
    ropes.stem(shoulder, button, [
      [0, 1.71, c.pitch],
      [0.32, 2.16, c.cord],
      [0.51, 2.13, c.ring],
      [0.73, 1.52, c.sun],
      [1, 0.86, c.wood],
    ])
    ropes.stem(shoulder, clasp, [
      [0, 0.86, c.wood, 0.47],
      [0.06, 1.61, c.pitch, 0.53],
      [0.08, 1.68, c.ring, 0.58],
      [0.18, 1.68, c.ring, 0.58],
      [0.19, 1.49, c.cord, 0.33],
      [0.81, 1.26, c.bark, 0.27],
      [0.84, 1.44, c.pitch, 0.33],
      [0.92, 1.58, c.ring, 0.62],
      [1, 1.1, c.ring, 0.41],
    ])
    ropes.curve([clasp, stay], 0.53, c.cord, across, 6)
    ropes.curve([clasp, pitch], 0.34, c.pale, along, 5)
    // 一根带两节套管的竹撑承重，细索在把手内侧配平迎角。
    ropes.stem(
      outside,
      strut,
      [
        [0, 0.83, c.wood],
        [0.04, 1.24, c.pitch],
        [0.077, 1.26, c.ring],
        [0.081, 1.13, c.red],
        [0.113, 1.11, c.red],
        [0.121, 0.97, c.bark],
        [0.39, 0.94, c.cane],
        [0.4, 1.03, c.ring],
        [0.45, 1.02, c.ring],
        [0.464, 0.82, c.wood],
        [0.79, 0.79, c.cane],
        [0.806, 0.86, c.wood],
        [0.837, 0.84, c.bark],
        [0.85, 0.78, c.cane],
        [0.92, 0.76, c.cane],
        [0.94, 1.16, c.cord],
        [0.964, 1.2, c.ring],
        [1, 1.09, c.wood],
      ],
      across,
      7
    )
    ropes.curve([inside, guide], 0.52, c.cord, across, 6)
    ropes.curve([guide, pitch], 0.44, c.bark, across, 5)
    ropes.curve([guide, strut], 0.36, c.pale, across, 5)
    ropes.stem(
      ribbon,
      knot,
      [
        [-0.23, 0.51, c.cord],
        [0.04, 1.27, c.red],
        [0.22, 1.33, c.bright],
        [0.28, 1.76, c.ring],
        [0.56, 1.91, c.sun],
        [0.81, 1.39, c.ring],
        [0.92, 1.19, c.red],
        [1.18, 1.64, c.red],
      ],
      across,
      7
    )
    return {
      arm,
      handle,
      wing: wings[i],
      align,
      outside,
      inside,
      stay,
      strut,
      pitch,
      ribbon,
      wind,
      guide,
      shoulder,
      clasp,
      button,
      knot,
    }
  })
  const draw = ropes.build(root, '纸鸢竹撑与肩带')
  const guide: StreamerGuide = {
    space: rig.puppet,
    rods: controls.flatMap(({ shoulder, clasp, stay, pitch, inside, guide, outside, strut }) => [
      { from: shoulder, to: clasp, radius: 1.55 },
      { from: clasp, to: stay, radius: 0.53 },
      { from: clasp, to: pitch, radius: 0.34 },
      { from: inside, to: guide, radius: 0.52 },
      { from: outside, to: strut, radius: 1.18 },
      { from: guide, to: strut, radius: 0.36 },
      { from: guide, to: pitch, radius: 0.44 },
    ]),
  }
  const update = (w: Wind) => {
    deck.updateMatrix()
    torsoToKite.multiplyMatrices(rig.pelvis.matrix, rig.torso.matrix)
    for (const ctrl of controls) {
      const {
        arm,
        handle,
        wing,
        align,
        outside,
        inside,
        guide,
        stay,
        strut,
        pitch,
        ribbon,
        wind,
        shoulder,
        clasp,
        button,
        knot,
      } = ctrl
      const s = arm.s
      stay.copy(wing.stay).applyMatrix4(deck.matrix)
      strut.copy(wing.strut).applyMatrix4(deck.matrix)
      pitch.copy(wing.pitch).applyMatrix4(deck.matrix)
      ribbon.copy(wing.ribbon).applyMatrix4(deck.matrix)
      knot.copy(ribbon).add(flank.set(0.81 * s - 1.42 * w.bank, -3.11 + 0.62 * Math.sin(4.7 * w.t + s * 0.61), 4.21))
      wind(knot, w)

      arm.shoulder.updateMatrix()
      arm.elbow.updateMatrix()
      arm.wrist.updateMatrix()
      wristToKite
        .copy(torsoToKite)
        .multiply(arm.shoulder.matrix)
        .multiply(arm.elbow.matrix)
        .multiply(arm.wrist.matrix)
      handle.position.set(-s * 3.66, -6.94, 0).applyMatrix4(wristToKite)
      handle.quaternion.setFromRotationMatrix(wristToKite).multiply(align)
      handle.updateMatrix()
      outside.set(8.02 * s, 0.42, 0).applyMatrix4(handle.matrix)
      inside.set(-8.02 * s, 0.42, 0).applyMatrix4(handle.matrix)
      guide.lerpVectors(inside, strut, 0.36).addScaledVector(flank.subVectors(pitch, strut), 0.115)
      if (s < 0) shoulder.set(-15.99, 35.21, 8.11)
      else shoulder.set(16.03, 35.3, 8.15)
      button
        .copy(shoulder)
        .add(flank.set(0.21, 1.38, 1.54))
        .applyMatrix4(torsoToKite)
      shoulder.applyMatrix4(torsoToKite)
      clasp.lerpVectors(shoulder, stay, 0.37)
      clasp.x += s * 2.14
      clasp.z += 1.38 + 0.69 * Math.sin(w.t * 3.97 + 0.19 * s)
    }
    draw()
  }
  return { update, guide }
}
