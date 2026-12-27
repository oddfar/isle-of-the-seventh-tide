import { CanvasTexture, DoubleSide, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { cloth, tau } from '../shape'

let silk: MeshLambertMaterial | undefined

/** 在右半幅米绢上染出海潮和日轮，另一侧翻版拓印。画布横纵轴对应摊开时的展向和弦向。 */
export function kiteSilk() {
  if (silk) return silk
  if (typeof document === 'undefined') return cloth
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 640
  const c = canvas.getContext('2d')
  if (!c) return cloth
  c.scale(5, 5)
  c.translate(1, 62)
  c.lineCap = c.lineJoin = 'round'
  const pale = '#ffedbe',
    old = '#d1a462',
    gold = '#eabc62',
    shine = '#ffe8a0'
  const blue = '#163447',
    deep = '#112b41',
    green = '#266878',
    foam = '#8ebbb1'
  function fill(color: string | CanvasGradient, d: string) {
    c!.fillStyle = color
    c!.fill(new Path2D(d))
  }
  function line(color: string, w: number, d: string) {
    c!.lineWidth = w
    c!.strokeStyle = color
    c!.stroke(new Path2D(d))
  }
  function dot(color: string, x: number, z: number, r: number) {
    c!.beginPath()
    c!.arc(x, z, r, 0, tau)
    c!.fillStyle = color
    c!.fill()
  }
  const paper = c.createLinearGradient(0, -55, 0, 45)
  paper.addColorStop(0, '#e7c888')
  paper.addColorStop(0.31, '#f8e6bf')
  paper.addColorStop(0.65, '#efdaac')
  paper.addColorStop(1, '#cf9559')
  c.fillStyle = paper
  c.fillRect(-1, -62, 216, 128)

  // 翼肩的斜霞从骨架向外铺开，在卷浪背后露出一弯朱色日轮。
  fill('#dfb56c', 'M -2 -62 L 90 -62 C 55 -54 30 -39 -2 -2 Z')
  fill('#bd7441', 'M -2 -62 L 73 -62 C 44 -54 26 -41 -2 -10 Z')
  fill('#1a4858', 'M -2 -62 L 68 -62 C 42 -55 18 -37 -2 -19 Z')
  line(gold, 1, 'M -1 -26 C 20 -43 34 -54 56 -61')
  line(shine, 0.44, 'M -1 -32 Q 29 -56 49 -62')
  line('#ffe5a0', 0.46, 'M -1 1 C 32 -39 54 -52 94 -61')
  const sun = c.createLinearGradient(0, -39, 0, -12)
  sun.addColorStop(0, '#d95136')
  sun.addColorStop(1, '#ec9450')
  dot(old, 74, -22, 14.55)
  dot(pale, 74, -22, 13.89)
  c.beginPath()
  c.arc(74, -22, 12.76, 0, tau)
  c.fillStyle = sun
  c.fill()
  c.save()
  c.translate(74, -22)
  for (let i = 0; i < 14; i++) {
    c.rotate(tau / 14)
    fill(old, 'M -0.5 -16 L 0 -19.3 L .5 -16 Z')
  }
  c.restore()
  fill('#ffefc2', 'M 29 -19 Q 46 -20 51 -24 C 56 -27 58 -27 64 -23 L 75 -22 Q 53 -21 29 -19')
  fill('#ffe1a3', 'M 36 -15 Q 56 -16 60 -19.1 C 66 -21 68 -15.8 89 -16.3 Q 68 -15 36 -15')
  line('#df9950', 0.41, 'M 28 -18.3 Q 46 -19 53 -21')
  line(old, 0.34, 'M 41 -13.9 Q 49 -14.1 60 -16.6')

  // 深青潮头向翼尖推开，反卷的白沫把大片深色分解成几层飞羽。
  const wave =
    'M -2 0 Q 14 12 33 4 C 59 -9 74 9 101 -16 C 114 -29 113 -42 105 -44 C 103 -45 99 -42 102 -39 C 89 -42 100 -56 113 -51 C 129 -45 132 -27 145 -23 C 164 -16 173 -24 193 -25 L 222 -24 L 222 72 L -2 72 Z'
  line('#bf8440', 3.4, wave)
  line('#ffedac', 1.8, wave)
  const tide = c.createLinearGradient(0, -43, 16, 50)
  tide.addColorStop(0, '#27586b')
  tide.addColorStop(0.53, '#347887')
  tide.addColorStop(1, '#123b55')
  fill(tide, wave)
  fill('#88bbae', 'M 0 7 Q 25 13 43 6 C 65 -1 77 7 102 -12 C 88 5 64 1 43 9 Q 18 18 0 7')
  fill(
    '#ffefc3',
    'M 49 1 C 90 2 113 -18 109 -39 Q 114 -30 105 -18 C 108 -19 111 -23 115 -26 Q 103 -10 84 -6 Q 61 2 49 1'
  )
  fill('#e7c87f', 'M 18 13 C 66 8 88 10 119 -20 C 108 2 60 14 18 13')
  fill(
    '#15445b',
    'M -5 10 Q 17 20 52 14 C 91 8 107 .2 123 -14 Q 123 -9 114 -2 Q 144 -8 169 -27 L 218 -6 L 224 80 L -5 80 Z'
  )
  line(foam, 1.3, 'M 9 17 C 60 21 86 13 117 -3')
  line('#ffd57e', 0.64, 'M -1 20 C 52 26 94 13 113 .9')
  fill(pale, 'M 96 -40 C 94 -46 101 -52 107 -50 Q 97 -48 102 -39 Z')
  for (const [x, z, r] of [
    [97, -33, 1.85],
    [92, -28, 1.03],
    [100, -29, 0.61],
    [94, -38, 0.63],
    [92, -39, 0.85],
    [88, -6, 0.62],
    [81, -4, 0.71],
    [71, -2.7, 0.49],
    [94, -8, 1.36],
    [114, -36, 0.77],
    [88, -41, 0.48],
  ])
    dot(x > 105 ? pale : gold, x, z, r)

  const wing = c.createLinearGradient(122, -35, 148, 59)
  wing.addColorStop(0, blue)
  wing.addColorStop(0.59, green)
  wing.addColorStop(1, deep)
  fill(wing, 'M -3 25 Q 22 17 50 21 Q 77 25 105 13 C 132 3 143 -16 120 -59 L 223 -59 L 223 73 L -3 73 Z')
  fill('#112d43', 'M 107 34 Q 145 22 145 -11 Q 183 -14 221 3 L 218 75 L 99 75 Z')
  // 后缘每根飞羽都有单独的羽轴、金点和深色羽鞘。
  const tips = [
    [2, 18, 24, 32, 28],
    [20, 19, 37, 48, 32],
    [44, 18, 55, 72, 29],
    [69, 17, 76, 103, 33],
    [96, 12, 105, 128, 42],
    [111, 7, 128, 151, 49],
    [120, 2, 149, 171, 57],
    [127, -7, 154, 189, 56],
    [130, -20, 168, 204, 50],
    [130, -39, 178, 214, 29],
  ]
  for (let i = 0; i < tips.length; i++) {
    const [x, y, m, u, v] = tips[i]
    const w = i < 4 ? 5.4 : 10.7
    const a = i / 9
    const end = v + 3.27
    const curve = 'M ' + x + ' ' + y + ' Q ' + m + ' ' + (y - 0.7 * w) + ' ' + u + ' ' + end
    const returnPath = ' Q ' + (m - w * 0.54) + ' ' + (y + 2.01 * w) + ' ' + x + ' ' + y
    fill(i % 2 ? '#153d51' : '#10334c', curve + returnPath)
    line('#092439', 1.6, curve)
    line(i < 4 ? old : gold, 0.77, curve)
    const mx = m * 0.5 + (x + u) * 0.25,
      my = (y - w * 0.7) * 0.5 + (y + end) * 0.25
    line(
      '#78b7b2',
      0.66,
      'M ' +
        (x + 0.5) +
        ' ' +
        (y + 1.4) +
        ' Q ' +
        (m - w * 0.1) +
        ' ' +
        (y - 0.04 * w) +
        ' ' +
        (u - 3.4) +
        ' ' +
        (end - 5.3)
    )
    if (i > 2) {
      dot(shine, mx - 1.6, my + 2.9, 0.45 + 0.37 * a)
      dot('#5b9da7', mx + 0.8, my + 5, 0.53 + 0.4 * a)
    }
  }
  // 迎风的绢边加黑漆、金线与一缕由粗转细的石青。
  const edge = 'M -2 -43 C 63 -66 122 -65 172 -29 Q 197 -13 218 34'
  line(deep, 11.1, edge)
  line('#347986', 8.4, edge)
  line('#f3c369', 6.3, edge)
  line(blue, 4.52, edge)
  line(gold, 0.6, 'M 78 -52 C 121 -52 156 -39 184 -10')
  fill('#ffe7aa', 'M 132 -37 Q 153 -31 177 -11 Q 162 -20 156 -21 Q 140 -26 132 -37')
  line(blue, 0.87, 'M 137 -34 Q 162 -19 175 -12')
  for (const [x, z] of [
    [147, -28],
    [152, -25],
    [157, -22],
  ])
    dot(shine, x, z, 0.52)

  // 经纱与细小褐斑固定在纸上。生成一次后两翼共用同一张纹理，跑动和折叠时不会抖动。
  let seed = 727
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  c.fillStyle = 'rgba(87,45,21,.053)'
  for (let z = -62; z < 66; z += 0.61) c.fillRect(-1, z, 216, 0.108)
  c.fillStyle = 'rgba(252,239,197,.066)'
  for (let x = -1; x < 215; x += 0.73) c.fillRect(x, -62, 0.124, 128)
  for (let i = 0; i < 1720; i++) {
    c.fillStyle = i % 2 ? 'rgba(75,42,18,.095)' : 'rgba(255,244,227,.138)'
    c.fillRect(216 * rnd() - 1, 128 * rnd() - 62, 0.14 + 1.48 * rnd(), 0.06 + 0.21 * rnd())
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  // 夜间让未染色的纸透出一层微弱暖光，深青处依旧保留暗部层次。
  silk = new MeshLambertMaterial({ map, vertexColors: true, side: DoubleSide, emissive: 0x5e4936, emissiveMap: map })
  return silk
}
