import * as T from 'three'
import { Workshop, type Block, type Point, add, tau, iron, cord } from '../workshop'
import { type Lamp, fixedLamps, joinHalos } from '../lamplight'
import { gold, brass, cream, dark, deep, enamel, teal, red } from '../rail/shared'

export type Ground = (x: number, z: number) => number
export type Souvenirs = {
  pair?: boolean
  checked?: boolean
  seated?: boolean
  tea?: boolean
  reply?: number
  caseOpened?: boolean
  whistle?: boolean
}
export type Place = readonly [number, number]
export type Fixture = {
  root: T.Group
  blocks: Block[]
  update(time: number, night: number, distance?: number): void
}
export type Station = {
  root: T.Group
  blocks: Block[]
  ground: Ground
  locations: Record<string, Place>
  spawn: { x: number; z: number; facing: number }
  update(time: number, dt: number, night: number): void
}

export const places = {
  gate: [0, 5.95],
  board: [0, -0.52],
  sign: [3.66, 1.99],
  case: [-2.95, 3.53],
  clock: [-5.62, 3.12],
  bench: [-9.08, 2.81],
  ticket: [-7.6, 9.12],
  tea: [7.48, 9.96],
  wheat: [0.6, 17.42],
  mail: [-3.42, 8.48],
  engine: [13.95, 0.04],
  aisle: [0, -3],
  seat: [2.34, -3],
  bag: [-5.92, -3],
  diner: [-15.31, -3],
  tail: [-24.65, -3],
} as const satisfies Record<string, Place>
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const maple = 0xa66642,
  walnut = 0x66392a,
  alabaster = 0xf5dfb4,
  sky = 0x599294
export const pad = [0xa7432f, 0x92352a, 0xb75534, 0x944628]
export const covers = [0x944632, 0x286b6a, 0x415671, 0x775455, 0x8c5a35]

/** 合并静态构件与老灯晕。封闭的车内在日间也保留一层吊灯余光。 */
export function assemble(b: Workshop, lamps: Lamp[], distance = 48, day = 0.25): Fixture {
  const part = b.finish(distance)
  const power = fixedLamps(b.root, lamps)
  const parent = b.root.getObjectByName(b.root.name + '·构件')?.parent
  const halo = joinHalos(
    b.root,
    b.root.name + '·合并灯晕',
    parent instanceof T.Group && parent !== b.root ? parent : undefined
  )
  return {
    root: part.root,
    blocks: part.blocks,
    update(time, night) {
      part.update?.(time, Math.max(day * 0.67, night))
      power((day + (1 - day) * night) * (0.982 + 0.014 * Math.sin(time * 5.26) + 0.004 * Math.sin(13 * time)))
      halo()
    },
  }
}

export function luggage(b: Workshop, p: Point, yaw: number, scale: number, color = walnut) {
  b.at(
    p,
    yaw,
    () => {
      b.box([0, 0.239, 0], [0.718, 0.478, 0.344], color, 0.029)
      b.box([0, 0.317, 0], [0.723, 0.031, 0.351], dark)
      for (const s of [-1, 1]) {
        b.box([0.215 * s, 0.239, 0], [0.037, 0.487, 0.353], 0x592f28)
        b.box([0.216 * s, 0.314, 0.181], [0.077, 0.059, 0.02], brass, 0.005)
        b.box([0.218 * s, 0.324, 0.194], [0.042, 0.016, 0.005], gold)
        for (const y of [0.041, 0.434]) b.box([s * 0.328, y, 0.165], [0.063, 0.068, 0.028], brass, 0.007)
      }
      b.rope(
        [
          [-0.106, 0.478, 0],
          [-0.093, 0.541, 0.004],
          [0.119, 0.541, 0.006],
          [0.142, 0.471, 0.003],
        ],
        0.018,
        walnut,
        5
      )
      b.rod([-0.086, 0.542, 0.004], [0.113, 0.542, 0.006], 0.023, dark, 6)
      b.rope(
        [
          [0.092, 0.538, 0],
          [0.172, 0.484, 0.038],
          [0.182, 0.458, 0.186],
          [0.14, 0.323, 0.197],
        ],
        0.007,
        cord,
        4
      )
      b.at([0.123, 0.337, 0.201], 0, () => b.box([0, 0, 0], [0.078, 0.112, 0.009], cream), 0, -0.286)
    },
    0,
    0,
    scale
  )
}

export function teacup(b: Workshop, p: Point, size = 1, ink = teal) {
  b.at(
    p,
    0,
    () => {
      const origin: Point = [0, 0, 0]
      b.lathe(
        origin,
        [
          [0, 0.079],
          [0.012, 0.089],
          [0.021, 0.067],
          [0.023, 0.041],
        ],
        [deep, ink, cream],
        10
      )
      b.lathe(
        [0, 0.019, 0],
        [
          [0, 0.035],
          [0.017, 0.041],
          [0.06, 0.051],
          [0.069, 0.055],
          [0.074, 0.047],
          [0.064, 0.041],
        ],
        [dark, alabaster, ink, gold, 0x753527],
        10
      )
      b.rope(
        [
          [0.043, 0.044, 0],
          [0.071, 0.041, 0],
          [0.083, 0.062, 0],
          [0.074, 0.079, 0],
          [0.054, 0.078, 0],
        ],
        0.006,
        alabaster,
        4
      )
    },
    0,
    0,
    size
  )
}

export function pendant(b: Workshop, top: Point, length: number, scale = 1) {
  const p = add(top, [0, -length, 0])
  b.rod(top, p, 0.016, brass, 5)
  b.at(
    p,
    0,
    () => {
      const origin: Point = [0, 0, 0]
      b.lathe(
        origin,
        [
          [-0.067, 0.212],
          [-0.048, 0.218],
          [0.036, 0.068],
          [0.081, 0.059],
        ],
        [brass, deep, gold],
        10
      )
      b.lit(() =>
        b.lathe(
          origin,
          [
            [-0.22, 0.065],
            [-0.157, 0.143],
            [-0.071, 0.15],
            [-0.061, 0.12],
          ],
          [0xffc062, 0xffe6a3, 0xffcb71],
          10
        )
      )
      b.rod([0, -0.252, 0], [0, -0.213, 0], 0.047, brass, 7)
    },
    0,
    0,
    scale
  )
}

export function bouquet(b: Workshop, p: Point, size = 1) {
  b.at(
    p,
    0,
    () => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.072],
          [0.056, 0.087],
          [0.148, 0.067],
          [0.19, 0.036],
          [0.206, 0.044],
        ],
        [deep, enamel, sky, brass],
        8
      )
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7
        const end: Point = [Math.cos(a) * 0.091, 0.332 + 0.089 * Math.sin(i + 1), Math.sin(a) * 0.077]
        b.rod([0, 0.183, 0], end, 0.004, 0x72954f, 3, 0.003, false)
        const q = add(end, [0.013, 0.028, 0.004])
        const col = [0xffe2a5, 0xf2bc54, red, 0xead8b8][i % 4]
        b.tri(add(end, [-0.021, 0, 0.009]), add(end, [0.026, 0.018, 0]), q, col)
        b.tri(add(end, [0.016, -0.016, -0.026]), add(end, [-0.018, 0.021, 0.015]), q, col)
        b.tri([0.004, 0.196, 0], add(end, [0.024, -0.062, 0.018]), add(end, [-0.02, -0.103, -0.021]), 0x749331)
      }
    },
    0,
    0,
    size
  )
}

export function leatherBook(b: Workshop, p: Point, yaw: number, color: number, size = 1) {
  b.at(
    p,
    yaw,
    () => {
      b.box([0, 0.031, 0], [0.256, 0.053, 0.17], alabaster)
      for (const y of [0.004, 0.061]) b.box([0, y, 0], [0.268, 0.012, 0.178], color)
      b.box([-0.13, 0.031, 0], [0.012, 0.059, 0.177], color)
      b.box([0, 0.069, 0], [0.086, 0.004, 0.046], brass)
      b.box([0.094, 0.069, 0], [0.009, 0.004, 0.173], gold)
    },
    0,
    0,
    size
  )
}

export function postFinial(b: Workshop, x: number, z: number, height: number) {
  b.lathe(
    [x, 0, z],
    [
      [-0.066, 0.093],
      [0.057, 0.122],
      [0.146, 0.092],
      [height - 0.149, 0.065],
      [height - 0.096, 0.083],
      [height - 0.039, 0.062],
      [height, 0.035],
    ],
    [dark, brass, teal, deep, brass, gold],
    8
  )
  b.rod([x, height - 0.06, z - 0.064], [x, height - 0.06, z + 0.064], 0.023, iron, 5)
}
