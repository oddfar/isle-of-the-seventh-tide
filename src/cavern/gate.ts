import * as T from 'three'
import { rng, TAU } from '../engine/math'
import type { Collision } from '../engine/collision'
import { Carving, type P3 } from '../world/shapes'
import { locations } from '../world/atlas'
import { surface } from '../world/terrain'

export function plaque(title: string, w: number, h: number, bg = '#203c47', fg = '#ffdb90') {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  canvas.width = Math.round((152 * w) / h)
  canvas.height = 152
  const p = canvas.width,
    q = canvas.height
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, p, q)
  ctx.strokeStyle = fg
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, p - 20, q - 20)
  ctx.lineWidth = 1
  ctx.strokeRect(16, 16, p - 32, q - 32)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font =
    'bold ' + Math.floor(Math.min(93, (p - 56) / title.length)) + 'px "Songti SC","STSong","Noto Serif CJK SC",serif'
  ctx.fillStyle = fg
  Array.from(title).forEach((letter, i) => ctx.fillText(letter, 35 + ((i + 0.5) * (p - 70)) / title.length, q * 0.53))
  for (const x of [22, p - 22])
    for (const y of [22, q - 22]) {
      ctx.beginPath()
      ctx.arc(x, y, 5, 0, TAU)
      ctx.fill()
    }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  panel.name = title
  return panel
}

/** 地面入口与洞中回程共用一式拱门。里侧用同心砖环衔接到六十年前的旧邮路。 */
export function oldGate(exit = false) {
  const b = new Carving(),
    rand = rng(14503),
    light = new Carving()
  const g = new T.Group()
  const stone = ['#787d81', '#788089', '#78798a', '#88847d', '#918577']
  const brick = () => stone[Math.floor(rand() * stone.length)]
  const timber = '#694031',
    metal = '#ac723a',
    gold = '#eabc71'
  // 门扇是实心的，最上层按半圆截断。
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.154,
      y = 1.77 + Math.sqrt(1 - x * x)
    b.block(
      [x, y * 0.5 - 0.13, 0.014],
      [0.151, y + 0.1, 0.1],
      i % 3 === 0 ? '#512f25' : i % 3 === 1 ? '#763f29' : '#6c3727'
    )
    if (i !== 6)
      for (let k = 0; k < 2; k++) {
        const p = rand() * y * 0.57 + 0.11
        b.block(
          [x + (rand() - 0.5) * 0.11, p, 0.065],
          [0.007 + rand() * 0.011, 0.27 + rand() * 0.44, 0.005],
          '#522b26'
        )
      }
  }
  b.block([0, 1.31, -0.553], [2.28, 3.33, 1.14], '#191c24')
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      b.block(
        [s * 1.229, i * 0.326 - 0.293, -0.27],
        [0.56 + rand() * 0.07, 0.324, 0.95 + rand() * 0.136],
        brick(),
        0,
        (rand() - 0.5) * 0.034
      )
    b.block([s * 1.22, 1.81, -0.23], [0.71, 0.19, 1.32], '#97968c')
    for (let i = 0; i < 14; i++) {
      const k = i % 4,
        x = s * (1.63 + rand() * 0.39 + k * 0.37),
        z = -0.76 - rand() * 1.41
      const a = 0.43 + rand() * 0.55,
        y = 0.22 + rand() * (2.3 - 0.43 * k)
      b.gem([x, y - 0.45, z], [a, a * 1.41, a * 1.43], brick(), i * 56, 0.19, 6, 4, 0.54)
      b.gem([x - 0.13, y + a * 0.93, z], [a, 0.37 * a, 1.31 * a], '#77964b', i * 182, 0.19, 7, 3)
    }
    for (const y of [0.44, 1.59]) {
      b.block([s * 0.61, y, 0.086], [0.74, 0.094, 0.069], timber)
      for (let j = 0; j < 3; j++)
        b.rod([s * (0.33 + j * 0.23), y, 0.101], [s * (0.33 + j * 0.23), y, 0.136], 0.023, 0.018, gold, 6)
    }
    b.block([s * 0.192, 1.08, 0.124], [0.21, 0.36, 0.069], metal)
    for (let j = 0; j < 10; j++) {
      const pin = (a: number): P3 => [
        s * 0.192 + 0.097 * Math.sin(a),
        1.04 + 0.095 * Math.cos(a),
        0.204 + 0.039 * Math.cos(a),
      ]
      b.rod(pin((j * TAU) / 10), pin(((j + 1) * TAU) / 10), 0.018, 0.018, gold, 5, false)
    }
    const x = s * 1.25
    b.rod([x, 1.513, 0.08], [x, 1.49, 0.54], 0.035, 0.035, timber, 5)
    b.rod([x, 1.48, 0.46], [x, 1.33, 0.46], 0.014, 0.016, gold)
    b.rod([x, 1.22, 0.46], [x, 1.38, 0.46], 0.177, 0.036, '#29474a', 6)
    light.rod([x, 0.92, 0.46], [x, 1.23, 0.46], 0.076, 0.125, '#ffde81', 6)
    b.rod([x, 0.88, 0.46], [x, 0.95, 0.46], 0.08, 0.12, metal, 6)
    for (let j = 0; j < 4; j++) {
      const a = TAU * j * 0.25
      b.rod(
        [x + 0.081 * Math.sin(a), 0.93, 0.46 + 0.081 * Math.cos(a)],
        [x + 0.135 * Math.sin(a), 1.22, 0.46 + 0.135 * Math.cos(a)],
        0.011,
        0.011,
        timber,
        4
      )
    }
  }
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) * Math.PI) / 15
    const x = Math.cos(a) * 1.24,
      y = Math.sin(a) * 1.24 + 1.79
    b.block([x, y, -0.217], [0.284, 0.512, 1.14 + rand() * 0.21], brick(), 0, a - Math.PI / 2)
  }
  for (let j = 0; j < 30; j++) {
    const x = (rand() - 0.5) * 4.2,
      d = -1 - rand() * 1.5
    const y = 2.86 - 0.21 * x * x + rand() * 0.57
    b.gem([x, y - 0.53, d], [0.84, 0.77, 1.44], brick(), j * 513, 0.26, 6, 4)
    b.gem([x, y + 0.128, d], [0.92, 0.34, 1.31], '#72954a', j * 427, 0.23, 7, 4)
  }
  for (let j = 0; j < 50; j++) {
    const x = (j % 2 ? 1 : -1) * (0.87 + rand() * 0.76),
      y = 2.21 + rand() * 0.57
    let prev: P3 = [x, y, -0.69]
    for (let i = 0; i < 6; i++) {
      const p: P3 = [x + 0.14 * Math.cos(i * 0.9 + j), y - i * 0.14, 0.38 + rand() * 0.05]
      b.rod(prev, p, 0.011, 0.012, '#415337', 4, false)
      b.gem(p, [0.074, 0.12, 0.064], rand() < 0.5 ? '#5f8339' : '#97b53c', i * j, 0.17, 4, 2)
      prev = p
    }
  }
  const label = plaque(exit ? '青萝径' : '候潮邮路', 1.85, 0.56)
  label.position.set(0, 2.526, 0.57)
  b.block([0, 2.524, 0.46], [2, 0.68, 0.193], timber)
  for (const s of [-1, 1]) {
    const x = s * 0.86
    b.rod([x, 2.152, 0.533], [x, 2.3, 0.533], 0.027, 0.023, metal)
    b.rod([x, 1.95, 0.533], [x, 2.16, 0.533], 0.046, 0.058, '#b53524', 8)
  }
  const solid = b.mesh(),
    lit = light.mesh(false, false, new T.MeshBasicMaterial({ vertexColors: true }))
  g.add(solid, lit, label)
  return g
}

export function hatch(solids: Collision) {
  const g = oldGate(),
    b = new Carving()
  const [x, z] = locations.hatch,
    y = surface(x, z)
  g.position.set(x, y, z - 0.92)
  // 旧邮筒和露出半截的信封在林间仍然看得见。
  b.rod([1.66, -0.42, 0.97], [1.66, 1.09, 0.97], 0.27, 0.28, '#a43327', 12)
  b.rod([1.66, 1.09, 0.97], [1.66, 1.24, 0.97], 0.341, 0.14, '#bd4935', 12)
  b.rod([1.66, 1.245, 0.97], [1.66, 1.304, 0.97], 0.066, 0.045, '#c38d44', 8)
  b.block([1.66, 0.958, 1.248], [0.39, 0.071, 0.06], '#351f25')
  b.block([1.66, 0.932, 1.33], [0.27, 0.173, 0.027], '#f3d9ae', 0, -0.139, 0.073)
  b.rod([1.66, 0.92, 1.343], [1.66, 0.92, 1.369], 0.036, 0.033, '#ae3024', 7)
  g.add(b.mesh())
  solids.box({ x, z: z - 1.72, w: 3.34, d: 2.22, from: y - 0.92, to: y + 3.42 }, '石门')
  for (const s of [-1, 1])
    solids.circle({ x: x + s * 2.08, z: z - 2.27, radius: 1.04, base: y - 1, top: y + 2.6 }, '苔岩')
  solids.circle({ x: x + 1.66, z: z + 0.05, radius: 0.29, base: y - 0.77, top: y + 1.22 }, '邮筒')
  return g
}
