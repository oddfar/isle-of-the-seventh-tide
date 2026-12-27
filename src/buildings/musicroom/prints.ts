import { type Ink, PrintAtlas, paint, script, tide } from '../printing'
import { type Point, Workshop, pi, tau } from '../workshop'

/** 以灯塔和白帆为图案的旧版画。 */
function engraving(c: Ink, w: number, h: number, sepia: boolean) {
  c.save()
  c.scale(w / 500, h / 345)
  const palette = sepia
    ? ['#d3ae7e', '#fdf0be', '#98765d', '#754c39', '#d2a274', '#65432c', '#592f21', '#eddcb1']
    : ['#297f86', '#ffd378', '#537972', '#12605c', '#48a4a0', '#123d43', '#c85737', '#fff1be']
  const sky = c.createLinearGradient(0, 0, 0, 240)
  sky.addColorStop(0, palette[0])
  sky.addColorStop(1, sepia ? '#e6bf8e' : '#f1b878')
  c.fillStyle = sky
  c.fillRect(-3, -3, 506, 351)
  const path = (d: string, index: number) => {
    c.fillStyle = palette[index]
    c.fill(new Path2D(d))
  }
  c.fillStyle = palette[1]
  c.beginPath()
  c.arc(328, 145, 86, 0, tau)
  c.fill()
  path('M0 176L68 150L123 173L176 142L203 157L242 150L298 176L381 135L405 154L467 128L504 139V251H0Z', 2)
  path('M0 207L77 166L121 191L218 174L251 202L362 184L407 167L445 185L493 152L504 165V222H0Z', 3)
  c.fillStyle = palette[4]
  c.fillRect(-3, 218, 506, 130)
  path('M-3 210Q49 231 115 205L186 183L248 199L327 241L-3 254Z', 5)
  path('M504 185Q469 169 417 224L398 237L504 261Z', 5)
  path('M167 199L177 100H204L215 199Z', 7)
  path('M175 126H207L210 147H172Z', 6)
  path('M171 102H210V94H171ZM175 65H206V94H175Z', 5)
  path('M167 66L190 47L214 66Z', 6)
  path('M178 72H203V89H178ZM169 74L16 32V65L169 84Z', 1)
  path('M134 185L155 172H173V196H134Z', 7)
  path('M128 184L149 161L177 164V181Z', 6)
  path('M81 241L123 229L157 239L176 230L199 249H67Z', 3)
  path('M140 283Q211 240 321 267Q424 294 500 267V350H0V284Q67 305 140 283Z', 3)
  c.strokeStyle = palette[7]
  c.lineWidth = 3.1
  c.lineCap = 'round'
  c.stroke(
    new Path2D(
      'M255 94Q269 89 280 101Q295 88 313 98M330 129Q344 120 359 135Q374 120 396 127M424 49Q434 44 441 51Q455 40 463 46'
    )
  )
  c.stroke(
    new Path2D('M0 273H103M226 243H294M301 228H376M294 237H336M125 262H198M326 260H443M22 300Q165 319 211 287')
  )
  path('M353 278L383 216L381 279ZM389 239L416 277H389Z', 7)
  path('M347 284H431L414 295H355Z', 6)
  path('M-2 314Q107 289 219 313Q363 343 502 288V351H-2Z', 5)
  c.restore()
}

/** 银盐照片里，小木屋还没褪色，岸边那串脚印一直延伸到画框外。 */
function keepsake(c: Ink, w: number, h: number) {
  c.save()
  c.scale(w / 400, h / 274)
  const sky = c.createLinearGradient(0, 0, 0, 185)
  sky.addColorStop(0, '#846d58')
  sky.addColorStop(1, '#eed5a3')
  c.fillStyle = sky
  c.fillRect(-3, -3, 406, 280)
  const draw = (s: string, tone: string) => {
    c.fillStyle = tone
    c.fill(new Path2D(s))
  }
  const coal = '#493125',
    umber = '#76503c',
    soft = '#aa8058',
    cream = '#eed2a0'
  c.fillStyle = cream
  c.beginPath()
  c.arc(107, 115, 55, 0, tau)
  c.fill()
  draw('M-3 104L24 118L48 109L94 127L159 108L203 131L217 116L236 122L312 87L403 112V187H-3Z', soft)
  draw('M-3 142L62 159L137 147L203 161L245 138L338 141L401 128V175H-3Z', umber)
  draw('M-3 162H403V285H-3Z', '#c2986c')
  draw('M-3 219L116 211L159 225L276 214L307 202L403 179V280H-3Z', cream)
  draw('M403 121Q343 99 312 153Q253 150 220 166L125 209H403Z', umber)
  draw('M208 171H350V199H208Z', coal)
  draw('M217 118H342V178H217Z', cream)
  draw('M221 126L258 98L295 126Z', '#ddbb89')
  draw('M203 131L248 85H322L358 124L295 126L251 101L216 131Z', coal)
  draw('M267 131H293V182H267ZM227 135H244V154H227ZM309 133H328V152H309Z', umber)
  draw('M306 86V58H317V86Z', coal)
  draw(
    'M347 184V131L332 123L359 77L368 88L374 72L395 117L376 138V192ZM13 180V97L0 82L0 53L8 60L34 30L67 80L55 91L69 108L34 131L24 174Z',
    coal
  )
  draw('M-3 225L51 218L65 224L92 213L164 249L403 229V280H-3Z', '#b78d64')
  draw('M74 174L146 181L152 174L146 189L87 189Z', coal)
  c.strokeStyle = cream
  c.lineWidth = 2.2
  c.stroke(new Path2D('M47 196H109M0 217H53M153 184H171M184 126H202M67 206H123M91 166H146M14 137L9 163'))
  c.strokeStyle = coal
  c.lineWidth = 2.6
  c.stroke(
    new Path2D(
      'M162 60Q173 56 180 65Q189 54 200 59M119 92Q127 85 134 91Q144 82 153 85M238 137V153M317 136V154M233 182V127'
    )
  )
  for (let i = 0; i < 9; i++) {
    c.fillStyle = umber
    c.beginPath()
    c.ellipse(255 - i * 9 + (i % 2 === 1 ? 10 : 0), 193 + 7.86 * i, 2 + i * 0.29, 3.8 + i * 0.56, 0.68, 0, tau)
    c.fill()
  }
  // 照片上的擦伤和底片颗粒只烘焙一次。
  const seed = new Workshop('底片', 70271)
  for (let i = 0; i < 1430; i++) {
    c.fillStyle = seed.random() < 0.54 ? 'rgba(255,244,197,.21)' : 'rgba(70,37,20,.17)'
    c.fillRect(seed.rand(0, 400), seed.rand(0, 274), seed.rand(0.6, 2.4), seed.rand(0.4, 1.3))
  }
  c.strokeStyle = 'rgba(255,240,189,.43)'
  c.lineWidth = 1.27
  c.stroke(new Path2D('M19 11L17 103M16 156L13 229M348 32L352 111M319 234L322 248'))
  c.restore()
}

function postcard(b: Workshop, ink: PrintAtlas) {
  const under: Point = [-0.97, 0.0019, 0.427]
  b.at(under, 0.121, () => {
    b.box([0, 0, 0], [0.294, 0.0034, 0.195], 0x843f29, 0.001)
    b.contact([0, -0.00127, 0], 0.217, 0.121, 0.4)
  })
  const anchor: Point = [-0.946, 0.0071, 0.429]
  const yaw = -0.09
  b.at(anchor, yaw, () => {
    b.box([0, 0, 0], [0.306, 0.0066, 0.201], 0xe8c898, 0.001)
    b.box([0, -0.001, 0], [0.308, 0.0005, 0.202], 0xb58a5b)
  })
  const page = ink.stamp(355, 227, (c, w, h) => {
    paint(c, w, h, '#efd5a1')
    c.fillStyle = '#dbc395'
    for (let i = 0; i < 6; i++) c.fillRect(19, 44 + 30 * i, 313, 1.5)
    c.textAlign = 'left'
    c.font = 'bold 23px ' + script
    c.fillStyle = '#6b4334'
    c.fillText('潮水替我捎句话', 27, 45)
    c.fillStyle = '#2c5e5a'
    c.font = '25px ' + script
    c.fillText('你一回来，花就开了。', 27, 78, 196)
    c.fillStyle = '#ab482b'
    c.fillRect(281, 21, 49, 53)
    c.fillStyle = '#f9df9e'
    c.beginPath()
    c.arc(306, 47, 19, 0, tau)
    c.fill()
    c.fillStyle = '#2c5e5a'
    c.font = 'bold 24px ' + script
    c.textAlign = 'center'
    c.fillText('岛', 306, 48)
    c.strokeStyle = '#95502d'
    c.lineWidth = 2.3
    c.beginPath()
    c.arc(282, 68, 29, 0, tau)
    c.stroke()
    c.stroke(new Path2D('M218 62Q248 49 274 64M217 72Q248 61 276 75M217 81Q248 71 276 84'))
    c.font = '26px ' + script
    c.fillStyle = '#484a3d'
    c.fillText('汐', 302, 178)
  })
  ink.front(page, [-0.946, 0.01081, 0.429], 0.303, 0.198, yaw, -pi / 2)
}

function planks(b: Workshop, c: Ink, w: number, h: number) {
  const tones = ['#ae7046', '#a0643d', '#ab693c', '#b5794d', '#a5633a', '#9a5e3a', '#aa7046', '#9d623c']
  const step = h / tones.length
  const lines = (y: number, x: number, end: number, depth: number, alpha: number, light: boolean) => {
    const phase = b.rand(0, tau)
    c.strokeStyle = light ? '#ffd391' : '#502a20'
    c.globalAlpha = alpha
    c.lineWidth = depth
    c.beginPath()
    const n = 1 + Math.round((end - x) / 26)
    for (let i = 0; i <= n; i++) {
      const u = x + ((end - x) * i) / n
      const v =
        y + 1.66 * Math.sin(0.014 * u + phase) + 0.88 * Math.cos(0.034 * u + phase * 1.6) + b.rand(-0.63, 0.63)
      if (!i) c.moveTo(u, v)
      else c.lineTo(u, v)
    }
    c.stroke()
  }
  for (const [j, color] of tones.entries()) {
    const top = j * step
    c.fillStyle = color
    c.fillRect(-3, top - 3, w + 6, step + 6)
    c.save()
    c.beginPath()
    c.rect(-3, top + 2, w + 6, step - 4)
    c.clip()
    for (let i = 0; i < 58; i++) {
      const x = b.rand(-140, w)
      lines(
        top + b.rand(0, step),
        x,
        Math.min(x + b.rand(33, 749), w + 2),
        b.rand(0.62, 2.1),
        b.rand(0.056, 0.249),
        b.random() > 0.637
      )
    }
    for (let i = 0; i < 3; i++) {
      const x = b.rand(0, w),
        y = top + b.rand(16, step - 16)
      c.globalAlpha = 0.39
      c.fillStyle = '#653a21'
      c.beginPath()
      c.ellipse(x, y, b.rand(4, 17), b.rand(1.7, 3.8), b.rand(-0.04, 0.04), 0, tau)
      c.fill()
      for (let k = 1; k <= 3; k++) {
        c.strokeStyle = k === 3 ? '#ffc383' : '#5b3120'
        c.lineWidth = 1.3
        c.globalAlpha = 0.185
        c.beginPath()
        c.ellipse(x, y, 15 + 12 * k, 2.4 + 2.55 * k, 0, 0.03, 5.86)
        c.stroke()
      }
    }
    c.restore()
    c.fillStyle = '#573423'
    c.fillRect(-3, top - 2, w + 6, 2.3)
    c.fillStyle = '#ca925a'
    c.fillRect(-3, top + 0.5, w + 6, 1.3)
  }
  const shade = c.createRadialGradient(w * 0.49, h * 0.51, 46, w * 0.49, h * 0.51, w * 0.65)
  shade.addColorStop(0, 'rgba(255,215,146,.02)')
  shade.addColorStop(1, 'rgba(42,19,21,.39)')
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
}

export function grain(ink: PrintAtlas) {
  const b = new Workshop('木纹', 30864)
  const area = ink.stamp(1755, 704, (c, w, h) => planks(b, c, w, h))
  ink.front(area, [0, 0, -0.076], 3.64, 1.464, 0, -pi / 2)
}

/** 半抽出的唱片和封套。封面、照片及票据都用自绘画布，离线版不发出图像请求。 */
export function collection(b: Workshop, ink: PrintAtlas) {
  const oldCover = ink.stamp(474, 474, (c, w, h) => {
    paint(c, w, h, '#ebd3a0')
    c.fillStyle = '#153f46'
    c.fillRect(10, 10, w - 20, h - 20)
    c.save()
    c.beginPath()
    c.rect(23, 23, w - 46, 301)
    c.clip()
    c.translate(23, 23)
    engraving(c, w - 46, 302, false)
    c.restore()
    c.fillStyle = '#ffe6a9'
    c.font = 'bold 69px ' + script
    c.fillText('潮 声', 170, 380)
    c.fillStyle = '#e99a5c'
    c.font = 'bold 22px ' + script
    c.fillText('海 岸 留 声', 365, 389)
    tide(c, w, 56, 16, 63, '#164343', '#d59858')
    c.fillStyle = '#ecbc6f'
    c.fillRect(37, 429, 400, 2)
  })
  const at: Point = [-1.071, 0.013, 0.105]
  const angle = 0.359
  b.at(at, angle, () => {
    b.box([0, 0, 0], [0.337, 0.009, 0.337], 0xe9ce99, 0.0014)
    b.box([-0.001, -0.0119, 0], [0.337, 0.0019, 0.337], 0xe7be82)
    b.box([-0.163, -0.0041, 0], [0.014, 0.0178, 0.34], 0x143e42, 0.001)
    b.contact([0.032, -0.0125, 0], 0.243, 0.209, 0.43)
  })
  ink.front(oldCover, [-1.071, 0.018, 0.105], 0.321, 0.329, angle, -pi / 2)
  b.at([-0.919, 0.00055, 0.03], 0, () => {
    b.lathe(
      [0, 0, 0],
      [
        [0, 0.153],
        [0.004, 0.154],
        [0.006, 0.151],
      ],
      0x26202b,
      48
    )
    b.lathe(
      [0, 0.0063, 0],
      [
        [0, 0.055],
        [0.0007, 0.055],
      ],
      0xb84933,
      24
    )
    for (const r of [0.054, 0.064, 0.076, 0.094, 0.117, 0.141, 0.15])
      b.loop([0, 0.0067, 0], r, 0.0006, r < 0.06 ? 0xf9cd7d : 0x514550, 40, 3)
  })
  postcard(b, ink)
}

export function portrait(b: Workshop, ink: PrintAtlas, p: Point, yaw: number, side = false) {
  const stamp = ink.stamp(357, 246, (c, w, h) => (side ? engraving(c, w, h, p[0] < 0) : keepsake(c, w, h)))
  const w = side ? 0.519 : 0.292,
    h = side ? 0.395 : 0.227
  const lean = side ? 0 : -0.156
  const z = 0.0128
  const edge: Point = [
    p[0] + Math.sin(yaw) * Math.cos(lean) * z,
    p[1] - Math.sin(lean) * z,
    p[2] + Math.cos(yaw) * Math.cos(lean) * z,
  ]
  b.at(
    p,
    yaw,
    () => {
      b.box([0, 0, 0], [w, h, 0.019], 0x6a3624, 0.005)
      b.box([0, 0, 0.01], [w - 0.024, h - 0.024, 0.004], 0xffe6b8)
      for (const s of [-1, 1]) {
        b.box([s * (w * 0.5 - 0.007), 0, 0.012], [0.014, h, 0.012], 0xb67e3e, 0.002)
        b.box([0, s * (h * 0.5 - 0.007), 0.012], [w - 0.015, 0.014, 0.012], 0xc48e45, 0.002)
      }
      if (!side) b.beam([0, 0.036, -0.007], [0, -0.094, -0.104], 0.013, 0.064, 0x743c26, 0.002)
    },
    lean
  )
  ink.front(stamp, edge, w - 0.055, h - 0.051, yaw, lean)
  if (!side) b.contact([p[0], 0.0011, p[2] - 0.009], 0.185, 0.104, 0.41)
}

export function ticket(b: Workshop, ink: PrintAtlas) {
  const area = ink.stamp(449, 177, (c, w, h) => {
    paint(c, w, h, '#f3d9a8')
    c.strokeStyle = '#99542f'
    c.strokeRect(7, 7, w - 14, h - 14)
    c.lineWidth = 5
    c.strokeRect(13, 13, w - 26, h - 26)
    c.fillStyle = '#81472b'
    c.font = 'bold 31px ' + script
    c.fillText('白 沙 湾 · 船 票', 176, 47)
    c.font = 'bold 45px ' + script
    c.fillStyle = '#1b5651'
    c.fillText('潮　汐　号', 173, 94)
    c.fillStyle = '#9e4c2b'
    c.font = 'bold 23px ' + script
    c.fillText('六 月 初 七', 173, 138)
    c.setLineDash([6, 5])
    c.beginPath()
    c.moveTo(330, 8)
    c.lineTo(330, h - 8)
    c.stroke()
    c.strokeStyle = '#bc402b'
    c.lineWidth = 3
    c.setLineDash([])
    c.beginPath()
    c.arc(384, 86, 39, 0, tau)
    c.stroke()
    c.fillStyle = '#ae3c29'
    c.font = 'bold 35px ' + script
    c.fillText('留', 384, 88)
  })
  const at: Point = [-0.411, 0.0014, 0.532]
  b.at(at, 0.198, () => {
    b.box([0, 0, 0], [0.231, 0.0021, 0.093], 0xe5ca99)
    b.contact([0, -0.00089, 0], 0.144, 0.062, 0.27)
  })
  ink.front(area, [-0.411, 0.0027, 0.532], 0.229, 0.09, 0.198, -pi / 2)
}
