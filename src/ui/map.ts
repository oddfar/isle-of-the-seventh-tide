import { breeze, kiteFlag, kites, ledge } from '../skyway/gliding'
import { clamp, gap, noise, TAU, type XZ } from '../engine/math'
import { coast, HOUSE, locations as L, PIER_YAW, routes, type Site } from '../world/atlas'
import { coastDistance, height, lakeRadius } from '../world/terrain'
import type { Save } from '../story/model'
import type { Target } from '../story/targets'

const span = 140,
  ox = 40,
  oz = -8
const unit = 10
const blue = '#244656',
  green = '#4b6854',
  yellow = '#ffe7a0'
type Brush = CanvasRenderingContext2D
const point = (c: Brush, x: number, z: number, r: number, fill: string, stroke = '', line = 0.12) => {
  c.beginPath()
  c.arc(x, z, r, 0, TAU)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = line
    c.stroke()
  }
}
const poly = (c: Brush, ps: XZ[], closed = false) => {
  c.beginPath()
  ps.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
  if (closed) c.closePath()
}
function sea(c: Brush) {
  const bg = c.createLinearGradient(-7, -80, 64, 59)
  bg.addColorStop(0, '#366479')
  bg.addColorStop(0.51, '#438599')
  bg.addColorStop(1, '#33596e')
  c.fillStyle = bg
  c.fillRect(-120, -120, 320, 240)
  c.strokeStyle = '#e7e6bf25'
  c.lineWidth = 0.09
  for (let i = -100; i < 160; i += 7.5) {
    c.beginPath()
    c.moveTo(-100, i)
    c.lineTo(170, i)
    c.stroke()
    c.beginPath()
    c.moveTo(i, -120)
    c.lineTo(i, 100)
    c.stroke()
  }
  for (let z = -80; z < 76; z += 2.8)
    for (let x = -42; x < 129; x += 5.84) {
      const u = x + noise(x, z) * 1.34,
        v = z + noise(x + 1, z) * 1.15
      c.strokeStyle = 'rgba(185,231,207,' + (0.07 + 0.15 * noise(u, v)) + ')'
      c.beginPath()
      c.moveTo(u, v)
      for (let i = 0; i < 3; i++) c.quadraticCurveTo(u + i + 0.5, v - 0.35, u + i + 1, v)
      c.stroke()
    }
  for (const [w, col] of [
    [7, '#77c0c31f'],
    [5.9, '#e1ead35c'],
    [5.68, '#64a4ad'],
    [3.58, '#b4d7cc9d'],
    [3.38, '#74b9bc'],
    [1.9, '#d9ece1bf'],
    [1.52, '#dbe9d8'],
    [0.93, '#284955'],
  ] as const) {
    poly(c, coast, true)
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
}
function topography(c: Brush) {
  c.save()
  poly(c, coast, true)
  c.clip()
  c.fillStyle = '#ddc795'
  c.fillRect(-30, -80, 150, 155)
  for (let i = 0; i < 285; i++)
    for (let j = 0; j < 263; j++) {
      const x = -12 + i * 0.414,
        z = -67 + j * 0.451
      const h = height(x, z),
        d = coastDistance(x, z)
      if (d < 1) continue
      const r = lakeRadius(x, z)
      const color =
        r < 1
          ? '#559dad'
          : d < 3
            ? '#ebd4a0'
            : h < 2
              ? '#b9be85'
              : h < 3.5
                ? '#abb778'
                : h < 5
                  ? '#8ea66d'
                  : h < 7
                    ? '#789266'
                    : h < 9
                      ? '#688664'
                      : '#537b60'
      c.fillStyle = color
      c.fillRect(x, z, 0.55, 0.57)
      const grade = height(x - 0.5, z - 0.5) - height(x + 0.5, z + 0.5)
      if (grade > 0.34 || grade < -0.34) {
        c.fillStyle = grade > 0.34 ? '#1e453b2f' : '#e6e3af2f'
        c.fillRect(x, z, 0.55, 0.57)
      }
      if ((h + 0.008) % 1.25 < 0.069 && r > 1.1) {
        c.fillStyle = '#354a4029'
        c.fillRect(x, z, 0.54, 0.56)
      }
      if (Math.abs(r - 1) < 0.037) {
        c.fillStyle = '#eae2ae'
        c.fillRect(x, z, 0.56, 0.58)
      }
    }
  c.restore()
  c.strokeStyle = green
  c.lineWidth = 0.17
  for (let x = -6; x <= 90; x += 2.8)
    for (let z = -60; z < 45; z += 2.8) {
      if (coastDistance(x, z) < 4 || lakeRadius(x, z) < 1.17 || noise(x * 0.079, z * 0.079) < 0.28) continue
      const a = x + 0.73 * noise(x, z * 7),
        b = z + 0.73 * noise(x * 5, z)
      poly(
        c,
        [
          [a - 0.64, b + 0.57],
          [a, b - 0.95],
          [a + 0.64, b + 0.57],
        ],
        true
      )
      c.fillStyle = 'rgba(44,88,58,.28)'
      c.fill()
      c.strokeStyle = 'rgba(40,70,42,.49)'
      c.stroke()
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(a, b + 0.96)
      c.stroke()
    }
  for (const [width, col] of [
    [0.77, '#8e7757ad'],
    [0.46, '#f3d9a1'],
  ] as const) {
    c.strokeStyle = col
    c.lineWidth = width
    for (const r of routes) {
      poly(c, r.line)
      c.stroke()
    }
  }
  const building = ([x, z]: XZ, w: number, h: number, yaw: number) => {
    c.save()
    c.translate(x, z)
    c.rotate(-yaw)
    c.fillStyle = '#9e593c'
    c.strokeStyle = '#f0daae'
    c.lineWidth = 0.23
    c.fillRect(-w / 2, -h / 2, w, h)
    c.strokeRect(-w / 2, -h / 2, w, h)
    c.fillStyle = '#703f38'
    c.fillRect(0, -h / 2, w / 2, h)
    c.restore()
  }
  building([HOUSE.x, HOUSE.z], 6.9, 5.1, HOUSE.yaw)
  building(L.stall, 4.24, 2.38, 0.15)
  building(L.shrine, 3.8, 2.8, 0)
  building(L.dock, 4, 1.58, PIER_YAW)
  c.lineWidth = 1.6
  c.strokeStyle = '#805b3d'
  poly(c, [L.dock, L.jetty])
  c.stroke()
  poly(c, [
    [81.7, 3.8],
    [88.5, 3.8],
  ])
  c.stroke()
  point(c, ...L.lighthouse, 2.35, '#ebd6b1', '#754537', 0.45)
  point(c, ...L.lighthouse, 1.12, '#b7422f')
  c.save()
  c.translate(...L.wreck)
  c.rotate(0.27)
  c.fillStyle = '#925737'
  c.beginPath()
  c.ellipse(0, 0, 1.85, 4.57, 0, 0, TAU)
  c.fill()
  c.restore()
}
function baseChart() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = span * unit
  const c = canvas.getContext('2d')!
  c.scale(unit, unit)
  c.translate(span / 2 - ox, span / 2 - oz)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  sea(c)
  topography(c)
  return canvas
}

function hero(c: Brush, x: number, y: number, heading: number, s: number) {
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.scale(s, s)
  c.beginPath()
  c.moveTo(0, -36)
  c.arc(0, 0, 36, -Math.PI * 0.655, -Math.PI * 0.345)
  c.lineTo(0, 0)
  c.fillStyle = '#fff5bd55'
  c.fill()
  poly(
    c,
    [
      [0, -11],
      [8, 9],
      [0, 5],
      [-8, 9],
    ],
    true
  )
  c.strokeStyle = '#173c4a'
  c.lineWidth = 3.4
  c.stroke()
  c.fillStyle = '#fcf5e1'
  c.fill()
  c.restore()
}
function ping(c: Brush, x: number, y: number, primary: boolean, active: boolean, size = 1) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.fillStyle = primary ? '#ffe091' : active ? '#b4f4ed' : '#e9ebcc'
  c.strokeStyle = '#203b48'
  c.lineWidth = 2.1
  if (primary || active) {
    poly(
      c,
      [
        [0, -9],
        [7.2, 0],
        [0, 9],
        [-7.2, 0],
      ],
      true
    )
    c.stroke()
    c.fill()
    point(c, 0, 0, 2.1, primary ? '#ae5827' : blue)
  } else point(c, 0, 0, 3.42, '#e8e8d8', blue, 1.22)
  c.restore()
}
const chartPosition = (x: number, z: number): [number, number] => [
  (x - ox + span * 0.5) * unit,
  (z - oz + span * 0.5) * unit,
]
const notation: Partial<Record<Site, string>> = {
  dock: '旧栈桥',
  overlook: '风车垭',
  moor: '寻灯号',
  bell: '古树铜铃',
  desk: '药方',
  cape: '旧斗篷',
  bottle: '漂流瓶',
  logbook: '航海日记',
  mirror: '湖中倒影',
  grave: '旧碑',
  fisher: '老周',
  girl: '小满',
  cove: '月螺汀',
  lightDoor: '归鸟岬灯塔',
  shrineBell: '潮神社',
  lens: '星砂礁',
  scarf: '旧发带',
  stones: '贝壳石阵',
  oath: '海岬石壁',
  token: '半张车票',
  hatch: '候潮邮路',
}
export function labelFor(site: Site, targets: Target[]) {
  return targets.find((t) => t.site === site)?.label || notation[site] || '追踪地点'
}
function windChart(c: Brush, s: Save, project: (p: XZ) => XZ, scale: number, mini = false) {
  const f = s.run.flight
  if (!f) return
  const factor = mini ? 2.45 : 1
  c.save()
  for (const z of breeze) {
    const [x, y] = project(z.p)
    point(c, x, y, z.radius * scale * 0.72, '#b3fbf02a', '#adf5ed9c', factor * 1.7)
    point(c, x, y, z.radius * scale * 0.46, '#71e6e423', '#d0fafb8b', factor * 0.94)
  }
  const route = [project(ledge), ...kites.map((k) => project(k.p))]
  c.lineWidth = 2.1 * factor
  c.strokeStyle = '#213f4ecd'
  c.lineJoin = 'round'
  poly(c, route)
  c.stroke()
  c.setLineDash([6 * factor, 5 * factor])
  c.lineWidth = 2.44 * factor
  c.strokeStyle = '#ffeab0'
  c.stroke()
  c.setLineDash([])
  for (let i = 0; i < kites.length; i++) {
    const [x, y] = route[i + 1]
    const done = s.memory.once.includes(kiteFlag(i))
    const color = i === (f.gate ?? 0) ? '#ffe99f' : done ? '#a7f4e3' : '#fff8df'
    const primary = i === (f.gate ?? 0)
    if (primary) point(c, x, y, 22 * factor, '#ffe79d2c', color, 2.4 * factor)
    point(c, x, y, (mini ? 7 : 14) * factor, primary ? color : '#144457', color, 1.8 * factor)
    c.fillStyle = primary ? '#124553' : color
    c.font = '700 ' + (mini ? 23 : 18) + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(done ? '✓' : String(i + 1), x, y + 1)
  }
  c.restore()
}
export class Chart {
  readonly base = baseChart()
  marker: Site | undefined
  private clock = 0
  private latest: Target[] = []
  mini(canvas: HTMLCanvasElement, p: XZ, heading: number, targets: Target[], time: number, s?: Save) {
    const c = canvas.getContext('2d')!,
      w = canvas.width,
      half = w / 2,
      k = w / 53
    if (time >= this.clock && time - this.clock < 0.041) return
    this.clock = time
    c.fillStyle = '#3d7486'
    c.fillRect(0, 0, w, w)
    const [u, v] = chartPosition(...p)
    c.drawImage(
      this.base,
      u - ((unit * w) / k) * 0.5,
      v - ((unit * w) / k) * 0.5,
      (unit * w) / k,
      (unit * w) / k,
      0,
      0,
      w,
      w
    )
    for (const goal of targets) {
      const [x, z] = L[goal.site],
        dx = x - p[0],
        dz = z - p[1]
      const r = Math.hypot(dx, dz),
        main = goal.main || goal.site === this.marker
      if (!main && r > 14) continue
      const t = main ? Math.min(1, 21.5 / (r || 1)) : 1
      ping(c, half + dx * k * t, half + dz * k * t, goal.main, goal.site === this.marker, w / 172)
    }
    if (s?.run.flight) windChart(c, s, ([x, z]) => [half + (x - p[0]) * k, half + (z - p[1]) * k], k, true)
    hero(c, half, half, heading, w / 148)
  }
  render(canvas: HTMLCanvasElement, s: Save, targets: Target[]) {
    const c = canvas.getContext('2d')!
    const w = (canvas.width = 1080),
      h = (canvas.height = 1080),
      k = w / span
    this.latest = targets
    c.drawImage(this.base, 0, 0, w, h)
    c.font = '600 17px "Songti SC","SimSun",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    const labels: [string, number, number][] = [
      ['归鸟岬', 23, -61.8],
      ['无姓冢', 40.2, -44.3],
      ['双岔林', 62, -47.4],
      ['失物滩', 85, -35.1],
      ['停针湖', 36.5, -15.86],
      ['风车垭', 63.1, -19.9],
      ['星砂礁', 87.5, -11.6],
      ['红线岭', 14.3, -39.8],
      ['红瓦药舍', 8.4, -25.23],
      ['旧栈桥', -13.2, -21.5],
      ['风铃坡', 4.3, -5.7],
      ['白沙湾', -10.9, 6.53],
      ['眠潮滩', -2.37, 25.8],
      ['粉贝林', 12.23, 11.02],
      ['潮神社', 51.19, 1.42],
      ['旧鱼市', 75.4, 1.73],
      ['折桅湾', 28.75, 46.6],
      ['月螺汀', 85.9, 19.5],
      ['潮音石阵', 41.3, 15],
      ['望乡台', 57.65, 32.25],
    ]
    for (const [name, x, z] of labels) {
      const [u, v] = chartPosition(x, z).map((a) => (a * w) / (unit * span))
      c.strokeStyle = 'rgba(23,51,54,.8)'
      c.lineWidth = 4
      c.strokeText(name, u, v)
      c.fillStyle = s.memory.visits.includes(name) ? '#fff5bd' : '#f3f6e1'
      c.fillText(name, u, v)
    }
    const p = s.run.flight ? { ...s.run.flight, heading: s.run.flight.yaw } : s.run.anchor
    for (const g of targets) {
      const [u, v] = chartPosition(L[g.site][0], L[g.site][1]).map((a) => (a * w) / (unit * span))
      ping(c, u, v, g.main, g.site === this.marker, g.main || g.site === this.marker ? 1.63 : 1.55)
      if (g.site === this.marker) {
        c.beginPath()
        c.arc(u, v, 22, 0, TAU)
        c.lineWidth = 2.45
        c.strokeStyle = '#cdfaf1'
        c.stroke()
      }
    }
    if (s.run.flight) windChart(c, s, ([x, z]) => [(x - ox + span * 0.5) * k, (z - oz + span * 0.5) * k], k)
    const [x, y] = chartPosition(p.x, p.z)
    hero(c, (x * w) / (unit * span), (y * h) / (unit * span), p.heading, 1.65)
    const vignette = c.createRadialGradient(w / 2, h / 2, 0.27 * w, w / 2, h / 2, 0.72 * w)
    vignette.addColorStop(0, 'rgba(15,35,43,0)')
    vignette.addColorStop(1, 'rgba(8,24,43,.52)')
    c.fillStyle = vignette
    c.fillRect(0, 0, w, h)
    c.fillStyle = yellow
    c.font = '26px "Songti SC",serif'
    c.fillText('北', w - 81, 59)
    for (let i = 0; i < 8; i++) {
      c.save()
      c.translate(w - 81, 126)
      c.rotate((i * TAU) / 8)
      poly(
        c,
        [
          [-6, -4],
          [0, i % 2 ? -21 : -40],
          [6, -4],
        ],
        true
      )
      c.fillStyle = i === 0 ? '#e98b65' : i % 2 ? '#dcc282' : '#ffedc8'
      c.fill()
      c.restore()
    }
    point(c, w - 81, 126, 6, blue, yellow, 2)
  }
  select(canvas: HTMLCanvasElement, x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    const pos: XZ = [
      ((x - rect.left) / rect.width) * span + ox - span / 2,
      ((y - rect.top) / rect.height) * span + oz - span / 2,
    ]
    const near = this.latest.reduce<{ d: number; site?: Site }>(
      (a, b) => {
        const d = gap(pos, L[b.site])
        return d < a.d ? { d, site: b.site } : a
      },
      { d: clamp((34 / rect.width) * span, 2.3, 7) }
    )
    this.marker = this.marker === near.site ? undefined : near.site
    return this.marker
  }
}
