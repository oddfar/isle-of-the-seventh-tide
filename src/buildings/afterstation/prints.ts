import type { Point, Workshop } from '../workshop'
import { pi, tau } from '../workshop'
import { PrintAtlas, type Ink, paint, script } from '../printing'
import { brass, deep } from '../rail/shared'
import { walnut } from './shared'

/** 老车厢窗间的小幅套色画。天空、远山和潮水分别落一层色。 */
function poster(c: Ink, w: number, h: number, lighthouse: boolean) {
  const panel = (ink: string, points: number[][]) => {
    c.fillStyle = ink
    c.beginPath()
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) c.moveTo(x * w, y * h)
      else c.lineTo(x * w, y * h)
    }
    c.closePath()
    c.fill()
  }
  const sea = lighthouse
  paint(c, w, h, '#efd59c')
  c.save()
  c.beginPath()
  c.rect(w * 0.04, h * 0.056, w * 0.92, h * 0.747)
  c.clip()
  c.fillStyle = sea ? '#7fb0b4' : '#e89673'
  c.fillRect(0, 0, w, h)
  c.fillStyle = sea ? '#ffdf95' : '#fdcf7a'
  c.beginPath()
  c.arc(w * (sea ? 0.677 : 0.252), 0.299 * h, h * 0.163, 0, tau)
  c.fill()
  panel(sea ? '#e1ddc2' : '#eed0a3', [
    [0, 0.157],
    [0.159, 0.162],
    [0.211, 0.222],
    [0.344, 0.224],
    [0.41, 0.262],
    [0.052, 0.269],
  ])
  panel(sea ? '#496d78' : '#905846', [
    [0.012, 0.471],
    [0.147, 0.379],
    [0.205, 0.388],
    [0.317, 0.323],
    [0.522, 0.45],
    [0.657, 0.344],
    [0.783, 0.462],
    [0.929, 0.391],
    [1, 0.398],
    [1, 0.646],
    [0, 0.62],
  ])
  panel(sea ? '#417576' : '#46574c', [
    [0, 0.404],
    [0.126, 0.507],
    [0.324, 0.446],
    [0.557, 0.572],
    [0.766, 0.456],
    [0.943, 0.537],
    [1, 0.382],
    [1, 0.786],
    [0, 0.741],
  ])
  panel(sea ? '#2a616d' : '#99672d', [
    [0, 0.577],
    [1, 0.599],
    [1, 0.814],
    [0, 0.83],
  ])
  if (lighthouse) {
    panel('#143f4b', [
      [0, 0.531],
      [0.268, 0.433],
      [0.347, 0.498],
      [0.417, 0.528],
      [0.513, 0.729],
      [0, 0.822],
    ])
    panel('#ffe4b2', [
      [0.216, 0.515],
      [0.229, 0.234],
      [0.28, 0.234],
      [0.297, 0.539],
    ])
    panel('#b4402e', [
      [0.223, 0.397],
      [0.225, 0.337],
      [0.287, 0.337],
      [0.29, 0.397],
    ])
    panel('#b4402e', [
      [0.197, 0.231],
      [0.253, 0.138],
      [0.305, 0.231],
    ])
    panel('#123f4a', [
      [0.19, 0.281],
      [0.307, 0.281],
      [0.311, 0.308],
      [0.193, 0.308],
    ])
    c.fillStyle = '#213e42'
    c.fillRect(w * 0.251, 0.202 * h, 3, 0.079 * h)
    for (let i = 0; i < 5; i++) {
      const y = (0.598 + i * 0.043) * h
      c.fillStyle = i % 2 ? '#e4ad6f' : '#e8c68a'
      c.fillRect(w * (0.604 + 0.087 * Math.sin(i * 2.514)), y, w * 0.138, 3)
    }
    panel('#e3d591', [
      [0.718, 0.17],
      [0.814, 0.219],
      [0.896, 0.152],
      [0.82, 0.252],
    ])
  } else {
    panel('#1c4a4b', [
      [0.045, 0.584],
      [0.611, 0.519],
      [0.956, 0.449],
      [0.958, 0.646],
      [0.045, 0.644],
    ])
    panel('#e8c36f', [
      [0.031, 0.618],
      [0.954, 0.555],
      [0.957, 0.589],
      [0.033, 0.633],
    ])
    for (let i = 0; i < 11; i++) {
      const x = 0.111 + i * 0.077
      const y = 0.581 - i * 0.008
      panel('#f4cc93', [
        [x, y],
        [x + 0.042, y - 0.002],
        [x + 0.041, y + 0.024],
        [x, y + 0.027],
      ])
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 0.069 + 0.022,
        y = 0.678 + 0.076 * Math.sin(i * 2.37)
      panel(i % 2 ? '#edb552' : '#d18d41', [
        [x - 0.049, 0.867],
        [x, y],
        [x + 0.036, 0.89],
      ])
    }
  }
  c.restore()
  c.strokeStyle = '#76432c'
  c.lineWidth = 4
  c.strokeRect(7, 7, w - 14, h - 14)
  c.font = 'bold 34px ' + script
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#234648'
  c.fillText(sea ? '潮 港  ·  望 灯' : '归 乡  ·  麦 秋', w * 0.5, h * 0.894)
}

export function prints(b: Workshop, ink: PrintAtlas, primary: boolean) {
  const light = ink.stamp(424, 274, (c, w, h) => poster(c, w, h, true))
  const autumn = ink.stamp(424, 274, (c, w, h) => poster(c, w, h, false))
  for (const [x, s, size, coast] of [
    [1.435, -1, 0.667, primary ? 1 : 0],
    [-1.338, -1, 0.599, primary ? 0 : 1],
    [-8.534, 1, 0.337, 1],
    [-6.84, -1, 0.318, 0],
    [-5.146, 1, 0.314, 0],
    [-3.457, -1, 0.347, 1],
  ]) {
    const y = 1.591
    const z = s * 1.287
    const frame: Point = [x, y, z]
    const h = size * 0.646
    b.box(frame, [size + 0.076, h + 0.069, 0.042], walnut, 0.013)
    b.box([x, y, z - 0.025 * s], [size + 0.027, h + 0.031, 0.014], brass, 0.005)
    ink.front(coast ? light : autumn, [x, y, z - 0.035 * s], size, h, s === 1 ? pi : 0)
    for (const e of [-1, 1]) {
      const u = x + size * 0.341 * e
      b.rod([u, y + h * 0.511, z], [x, 1.928, z], 0.005, deep, 3)
    }
  }
}
