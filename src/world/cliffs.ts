import * as T from 'three'
import { archStones, channel } from '../marine/chart'
import { clamp, mix, rng, TAU } from '../engine/math'
import { Carving, color, lerp3, type P3 } from './shapes'

function rock(u: number, y: number, v: number): P3 {
  const xz = channel(u, v)
  return [xz[0], y, xz[1]]
}

const stone = ['#757f93', '#788899', '#89929e', '#88929f', '#919da3', '#97a29f', '#8a8ca1']
const grass = ['#93b443', '#acc64a', '#9db540', '#759d3c', '#78953e']
const pick = <A>(list: A[], p: number) => list[Math.floor(list.length * p)]

/** 海水向内掏蚀出一道壁龛。崖顶与潮线间的石层共享棱线，近看有岩缝而不会开裂。 */
export function seaCliffs() {
  const rand = rng(787173),
    land = new Carving(),
    islets = new Carving()
  const trees = (b: Carving, p: P3, k: number, kind: number) => {
    const [x, y, z] = p
    const lean = -0.26 * k
    if (kind > 0.64) {
      const h = 2.06 * k
      b.rod([x, y - 0.35, z], [x + lean, y + h * 0.94, z], 0.081 * k, 0.052 * k, '#645147', 5)
      const n = k > 1 ? 3 : 2
      for (let j = 0; j < n; j++) {
        const c = j / n,
          a: P3 = [x + lean * (0.32 + c * 0.38), y + h * (0.12 + c * 0.6), z]
        b.rod(
          a,
          [a[0] + lean * 0.45, a[1] + h * (0.53 - 0.11 * c), z],
          k * (0.59 - 0.32 * c),
          k * 0.045,
          j === 0 ? '#37745a' : j === 1 ? '#598843' : '#85a545',
          6,
          true,
          '#98b944'
        )
      }
    } else {
      const h = 1.84 * k
      b.rod([x, y - 0.37, z], [x + lean * 0.68, y + h * 0.67, z], 0.14 * k, 0.074 * k, '#6e5945', 5)
      const n = b === land ? 3 : 1
      for (let j = 0; j < n; j++) {
        const d = (j === 0 ? 0 : j === 1 ? -1 : 1) * 0.84 * k
        const tip: P3 = [x + lean + d, y + h * (j === 0 ? 1 : 0.73), z + Math.abs(d) * 0.21]
        b.rod([x + lean * 0.56, y + h * 0.59, z], tip, 0.086 * k, 0.045 * k, '#695443', 5, false)
        b.gem(
          tip,
          [(j === 0 ? 1.32 : 0.93) * k, (j === 0 ? 0.85 : 0.57) * k, 0.95 * k],
          pick(['#68963f', '#74a33e', '#6a9c51', '#8ab047'], rand()),
          rand() * 10000,
          0.19,
          7,
          3,
          0.43
        )
      }
    }
  }

  function stack(x: number, z: number, r: number, h: number, close = false) {
    const b = close ? land : islets,
      n = close ? 13 : 8 + Math.floor(rand() * 3)
    const rot = rand() * 6.2
    const base = pick(stone, rand())
    const green = h > 4.5 && r > 2.65
    const lean = (rand() - 0.49) * r * (close ? 0.29 : 0.69)
    const bend = (rand() - 0.52) * r * (close ? 0.28 : 0.65)
    const change = Array.from({ length: n }, () => rand())
    const sides = change.map(
      (v, i) => [mix(0.82, 1, v), rot + ((i + 0.33 * (rand() - 0.5)) * TAU) / n, rand()] as const
    )
    let row: P3[] = []
    const layers = close
      ? [
          [-1.6, 1.056],
          [0.16, 1.022],
          [0.47, 0.972],
          [1.24, 0.91],
          [1.39, 0.981],
          [2, 0.954],
          [3, 0.913],
          [0.48 * h, 0.87],
          [0.69 * h, 0.86],
          [0.8 * h, 0.82],
          [0.927 * h, 0.78],
          [0.965 * h, 0.79],
          [h, 0.627],
        ]
      : [
          [-2.84, 1.054],
          [0.11 * h, 1.01],
          [0.56 * h, 0.84],
          [h * 0.83, 0.773],
          [0.947 * h, 0.71],
          [h, 0.554],
        ]
    const top = layers.filter(
      ([v], i) => i === 0 || i === layers.length - 1 || (v < h - 0.06 && v > layers[i - 1][0] + 0.072)
    )
    let below = -5
    for (const [y, scale] of top) {
      if (y <= below) continue
      const ring: P3[] = []
      const t = clamp(y / h)
      for (let j = 0; j < n; j++) {
        const [v, a, tilt] = sides[j]
        const rad = r * scale * v * (0.995 + rand() * 0.064)
        const dy = Math.min(0.39, Math.min(y - below, h * 0.17) * 0.37) * (0.8 * Math.sin(a + 0.7) + 0.21 * rand())
        ring.push([
          x + Math.sin(a) * rad + lean * t,
          y + dy + (tilt - 0.5) * t * h * 0.118,
          z + Math.cos(a) * rad + bend * t,
        ])
      }
      if (row.length)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n
          const wet = y <= 0.51
          const cladding = green && t > 0.944
          const main = cladding
            ? pick(grass, rand())
            : wet
              ? '#4b6472'
              : y < 1.38
                ? '#626e7e'
                : y < 1.5
                  ? '#596573'
                  : base
          const lum = cladding
            ? 0.82 + 0.21 * rand()
            : (0.66 + 0.36 * change[j]) * (0.86 + 0.25 * rand()) * mix(0.8, 1.15, t)
          const tone = color(main, lum)
          b.quad(
            row[j],
            row[k],
            ring[k],
            ring[j],
            tone,
            tone.clone().multiplyScalar(wet ? 0.83 : 1.04 + rand() * 0.13)
          )
          if (close && r > 2 && rand() < 0.26 && y > 1 && t < 0.91) {
            const spot = lerp3(row[j], ring[j], 0.46)
            const size = Math.min(0.69, r * 0.078) * (rand() * 0.59 + 0.74)
            b.gem(
              spot,
              [size, size * (0.71 + rand()), size],
              color(base, 0.77 + 0.28 * rand()),
              rand() * 1730,
              0.23,
              5,
              3
            )
          }
        }
      row = ring
      below = y
    }
    const crown: P3 = [x + lean, h * 1.04, z + bend]
    for (let i = 0; i < n; ++i) b.tri(row[i], row[(i + 1) % n], crown, green ? '#a0bb49' : base)
    if (green) {
      const count = close ? Math.floor(r * 1.04 + 2) : Math.floor(1 + r * 0.27)
      for (let i = 0; i < count; i++) {
        const a = rand() * TAU,
          d = 0.44 * r * Math.sqrt(rand())
        const p: P3 = [crown[0] + d * Math.sin(a), h * 1.009, crown[2] + d * Math.cos(a)]
        if (rand() > 0.26 && h > 6) trees(b, p, 0.39 + rand() * (close ? 0.8 : 1.48), rand())
        else b.gem(p, [1, 0.86, 0.98], pick(grass, rand()), i * 5, 0.22, 6, 3)
      }
    }
  }
  for (const [u, v, r, h] of archStones) {
    const [x, z] = channel(u, v)
    stack(x, z, r, h, true)
  }
  /*
   * 拱洞本身用闭合截面扫掠。两侧外壁、拱腹、顶面使用不同层色。
   * 门洞在水面以上至少净宽十四米，帆杆高度以内无垂下的石头。
   */
  const spans = [
    [-23, -2, 18.3],
    [-17, -2, 19.77],
    [-13, -2, 18.6],
    [-10, -2, 17.4],
    [-8.26, -2, 17.6],
    [-7.83, 0.24, 17.64],
    [-7.78, 1.46, 17.62],
    [-7.51, 3.6, 17.27],
    [-7.13, 5.08, 17.41],
    [-6.4, 8.2, 17.92],
    [-5.48, 9.71, 17.1],
    [-4.36, 10.96, 16.98],
    [-2.08, 12.12, 16.83],
    [0.15, 12.53, 16.76],
    [2.12, 11.86, 16.25],
    [4.25, 10.84, 15.95],
    [5.34, 9.72, 15.62],
    [6.61, 8.03, 14.57],
    [7.38, 5.33, 14.26],
    [7.68, 3.26, 14.12],
    [7.83, 1.61, 14.24],
    [8.14, 0.33, 13.7],
    [8.05, -2, 13.6],
    [10.67, -2, 12.53],
    [12.72, -2, 12.18],
    [16.32, -2, 10.9],
    [21, -2, 7],
  ]
  const cross: [number, number, number][] = [
    [0, 0, 4.98],
    [0.087, 0.044, 5.34],
    [-0.072, 0.22, 5.24],
    [0.14, 0.39, 5.45],
    [-0.28, 0.431, 5.75],
    [-0.16, 0.54, 5.77],
    [-0.012, 0.73, 5.15],
    [-0.23, 0.86, 5.22],
    [-0.22, 0.91, 4.7],
    [-0.03, 0.957, 4.61],
    [0.27, 1, 3.72],
    [0.34, 1.027, 1.61],
    [0.14, 1.023, -0.77],
    [0.02, 0.985, -3.91],
    [0.29, 0.927, -4.66],
    [0.12, 0.789, -5.22],
    [-0.12, 0.67, -5.11],
    [0.28, 0.51, -5.31],
    [-0.19, 0.347, -5.21],
    [0.014, 0.107, -4.91],
    [0, 0, -4.89],
    [0.018, 0, -3.03],
    [-0.15, 0, -1.84],
    [0.23, 0, 0.07],
    [0.12, 0, 2.39],
    [-0.04, 0, 3.9],
  ]
  let prev: P3[] = []
  const arc: P3[] = []
  for (let i = 0; i < spans.length; i++) {
    const [u, base, top] = spans[i]
    const row: P3[] = []
    const edge = (rand() - 0.41) * 0.54
    for (const [dx, t, v] of cross) {
      const under = t === 0 && Math.abs(v) < 4
      const y = mix(base, top, t) + (under ? (rand() - 0.59) * 0.66 : (rand() - 0.5) * 0.24)
      row.push(rock(u + dx, y, v + edge + (rand() - 0.5) * 0.38))
    }
    if (i > 0)
      for (let k = 0; k < row.length; k++) {
        const n = (k + 1) % row.length
        const dark = k >= 20
        const meadow = k >= 9 && k <= 13
        const col = meadow
          ? pick(grass, rand())
          : dark
            ? pick(['#5c687d', '#545c77', '#454e65', '#6e758c'], rand())
            : pick(stone, rand())
        const damp = clamp((row[k][1] + prev[k][1]) * 0.31)
        const rate =
          (0.74 + rand() * 0.34) *
          (dark ? 0.67 + (0.23 * Math.abs(12 - i)) / 12 : mix(0.51, 1, damp)) *
          (k === 3 || k === 8 ? 0.84 : 1)
        const a = color(col, rate),
          b = color(col, rate * (0.94 + 0.28 * rand()))
        land.quad(prev[k], row[k], row[n], prev[n], a, b)
        if (!meadow && k < 20 && rand() < 0.24) {
          const p = lerp3(prev[k], row[n], rand() * 0.56 + 0.24)
          if (p[1] > 0.62)
            land.gem(
              p,
              [0.28 + rand() * 0.66, 0.14 + rand() * 0.31, 0.33 + rand() * 0.39],
              a,
              rand() * 4458,
              0.24,
              5,
              3
            )
        }
      }
    prev = row
    arc.push(row[10])
  }
  // 近景石根刻出颜色较深的潮间带，凹处嵌入碎石和海草。
  for (const s of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const v = -4.5 + (9 * i) / 18
      const r = 0.33 + rand() * 0.69,
        x = (8.17 + Math.sin(v * 1.4) * 0.23) * s
      land.gem(
        rock(x, 0.06, v),
        [r, 0.48 + rand() * 0.6, r * 1.48],
        pick(['#566c76', '#657780', '#4b5e69', '#4e766f'], rand()),
        i * 7,
        0.16,
        7,
        4,
        0.37
      )
      if (i % 3 === 0) land.gem(rock(x, 0.59, v), [r * 0.63, 0.27, r * 0.87], '#5d884a', i * 33, 0.26, 6, 4)
    }
    for (let i = 0; i < 14; i++) {
      const v = -4.62 + rand() * 9.22,
        k = rand()
      const u = s * (7.95 - rand() * 0.19)
      const mid = rock(u, 1.21 + k * 3.86, v)
      land.gem(mid, [0.52, 0.38 + rand() * 1.84, 0.93], pick(stone, rand()), i * 13, 0.16, 6, 4, 0.51)
    }
  }
  // 垂藤锚在实际崖顶。长度随石缝改变，中间保留通船净空。
  for (let i = 5; i < arc.length - 3; i++) {
    const [u, , h] = spans[i]
    if (Math.abs(u) < 4 && rand() < 0.51) continue
    for (const s of [-1, 1]) {
      const lead = rock(u, h - 0.21, 4.36 * s)
      land.gem(lead, [1.34, 0.66, 0.97], pick(grass, rand()), i * 123, 0.2, 7, 4, 0.49)
      for (let j = 0; j < 4; j++) {
        const x = u + (rand() - 0.5) * 2.09
        const length = (Math.abs(u) < 5 ? 0.48 : 1) * (0.33 + rand() ** 1.65 * 5.1)
        let first = lead
        for (let l = 0; l <= 7; l++) {
          const e = l / 7
          const a = x + 0.21 * Math.sin(e * 3 + u)
          const p = rock(a, h - 0.33 - e * length, s * (5.34 + e * 0.49))
          land.rod(first, p, 0.034, 0.027, '#466644', 4, false)
          if (l > 0 && rand() > 0.21)
            land.gem(
              [p[0] + (l % 2 ? 1 : -1) * 0.1, p[1], p[2]],
              [0.118, 0.21, 0.096],
              pick(['#4d803b', '#7b9d47', '#8dba4a'], rand()),
              l * j + 15,
              0.24,
              4,
              2
            )
          first = p
        }
      }
    }
    if (Math.abs(u) > 3 && rand() > 0.43) trees(land, rock(u, h + 0.11, -0.13), 0.44 + rand() * 0.78, rand())
  }
  // 海上远礁有尖峰、层叠石台和相互呼应的树群，中间保留大片海平线。
  for (const [bearing, dist, spread, r, height, count] of [
    [0.19, 178, 41, 12, 16, 6],
    [0.81, 164, 42, 11, 11, 6],
    [1.56, 186, 69, 21, 24, 7],
    [2.28, 183, 40, 9, 10, 5],
    [2.91, 181, 63, 18, 11, 7],
    [3.22, 194, 41, 11, 9, 5],
    [4.57, 182, 61, 17, 18, 7],
    [5.05, 186, 31, 8, 7, 4],
    [5.76, 161, 53, 14, 13, 7],
  ]) {
    const s = Math.sin(bearing),
      c = Math.cos(bearing)
    const center = 0.28 + 0.38 * rand()
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1),
        along = (k - 0.5) * spread
      const rel = 1 - Math.abs(center - k)
      const d = dist + (rand() - 0.48) * 11
      const x = 34 + s * d + c * along,
        z = -6 + c * d - s * along
      const radius = r * (0.53 + rand() * 0.73) * (0.51 + 0.55 * rel)
      const h = height * (0.84 + rand() * 0.37) * (0.22 + 0.89 * rel * rel)
      stack(x, z, radius, h)
      if (h >= 5)
        for (let j = 0; j < 3; j++) {
          const q = rand() * TAU
          const x1 = x + Math.sin(q) * radius,
            z1 = z + Math.cos(q) * radius
          islets.gem(
            [x1, -0.44, z1],
            [radius * 0.44, 0.96 + rand() * h * 0.28, radius * 0.37],
            pick(stone, rand()),
            rand() * 737,
            0.13,
            6,
            4
          )
        }
    }
  }
  const group = new T.Group()
  const cliffs = land.mesh(false, false),
    outer = islets.mesh(false, false)
  cliffs.name = '天门崖 · 潮带与拱腹'
  outer.name = '白鹭群礁'
  group.add(cliffs, outer)
  return group
}
