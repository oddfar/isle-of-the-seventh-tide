import * as T from 'three'
import { Sculpt, type XYZ } from '../../actors/shape'
import { trackZ } from '../../buildings/rail/shared'
import { rng, smooth, TAU } from '../../engine/math'
import { canopyLight, tree } from './canopy'
import { buildHills } from './hills'
import { farm } from './farm'
import { edge, paddy, sea } from './terrain'
import type { RideWorld } from './world'

/** 麦浪、稻穗和花冠的风向固定在田野坐标里。列车经过不会把波纹拉着一起跑。 */
function wind(w: RideWorld, height: number, bend: number, glow: number) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.customProgramCacheKey = () => 'rail-crop-' + height + '-' + bend + '-' + glow
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = w.clock
    shader.uniforms.homeNight = w.night
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float windTime; varying float head;')
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        head=clamp(position.y/${height.toFixed(3)},0.,1.);
        vec2 foot=instanceMatrix[3].xz;
        float gust=sin(.531*foot.x+.43*foot.y-windTime*2.31)
          +.37*cos(.174*foot.x-.241*foot.y-windTime*1.41)
          +.16*sin(1.43*foot.y+.81*foot.x+windTime*3.13);
        vec3 drift=vec3(gust-.6,-.173*abs(gust),.29*gust);
        transformed+=drift*mat3(instanceMatrix)*head*head*${bend.toFixed(3)}/max(.14,length(instanceMatrix[1].xyz));
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float homeNight; varying float head;')
      .replace(
        '#include <opaque_fragment>',
        `
        outgoingLight+=diffuseColor.rgb*vec3(.39,.261,.151)*(${glow.toFixed(3)}+head)*(1.-.93*homeNight);
        #include <opaque_fragment>
      `
      )
  }
  w.air.apply(mat)
  return mat
}

/** 向日葵花盘略向天抬，内外两层舌状花逐瓣外翻，靠近轨道能看见花心的螺旋。 */
function sunflower(near: boolean) {
  const b = new Sculpt(),
    rand = rng(18699)
  const green = 0x63833e,
    vein = 0x92ac45
  b.stroke(
    green,
    [
      [0, -0.17, 0, 0.032],
      [0.038, 0.78, -0.032, 0.03],
      [0.139, 1.61, 0.013, 0.028],
      [0.122, 1.91, -0.054, 0.031],
      [0.106, 2.053, -0.138, 0.061],
    ],
    [1, 0, 0],
    near ? 5 : 3,
    1
  )
  for (let i = 0; i < (near ? 6 : 3); i++) {
    const a = 2.41 * i + 1.01,
      h = 0.36 + i * (near ? 0.248 : 0.423)
    const s = Math.sin(a),
      c = Math.cos(a),
      r = 0.344 + 0.21 * rand()
    const base = b.v(0.067 * h, h, 0, green, 0.78)
    const mid = b.v(0.067 * h + s * 0.51 * r, h + 0.149, c * r * 0.51, vein)
    const l = b.v(0.067 * h + s * 0.47 * r + c * 0.141, h + 0.069, c * r * 0.47 - s * 0.141, green, 1.13)
    const right = b.v(0.067 * h + s * 0.47 * r - c * 0.141, h + 0.093, c * r * 0.47 + s * 0.141, green, 0.94)
    const end = b.v(0.067 * h + s * r, h - 0.048, c * r, vein, 0.87)
    b.face(base, l, mid)
    b.face(base, mid, right)
    b.face(mid, l, end)
    b.face(right, mid, end)
  }
  const start = b.count
  function at(a: number, r: number, d: number, tint: number, light = 1) {
    return b.v(Math.cos(a) * r, Math.sin(a) * r, -d, tint, light)
  }
  const m = near ? 15 : 9,
    rays = near ? 24 : 12
  const disk = b.count
  b.v(0, 0, -0.061, 0x4e2d27)
  for (let i = 0; i < m; i++) at((TAU * i) / m, 0.118, 0.043, 0x743c1e, 0.93 + rand() * 0.16)
  for (let i = 0; i < m; i++) at((TAU * i) / m, 0.142, 0.019, 0xcf7922)
  for (let i = 0; i < m; i++) {
    const l = disk + 1 + i,
      r = disk + 1 + ((i + 1) % m)
    b.face(disk, l, r)
    b.face(l, r, l + m)
    b.face(l + m, r, r + m)
  }
  for (let i = 0; i < rays; i++) {
    const a = (TAU * i) / rays + 0.046 * rand(),
      s = 0.193 + 0.031 * rand(),
      length = 0.281 + 0.052 * rand() - 0.043 * (i % 2)
    const start = at(a, 0.121, 0.026, 0xd97514),
      bright = i % 2 ? 0xffd126 : 0xffe142
    const l = at(a - 0.183, s, 0.012, 0xfaaa1d),
      r = at(a + 0.16, s, 0.018, bright)
    const tip = at(a + 0.031, length, -0.052 + rand() * 0.139, bright, 1.17)
    b.face(start, l, r)
    if (near) {
      const center = at(a, s + 0.047, 0.037, bright, 1.24)
      b.face(l, center, r)
      b.face(l, tip, center)
      b.face(center, tip, r)
    } else b.face(l, tip, r)
  }
  if (near)
    for (let i = 1; i <= 29; i++) {
      const a = i * 2.3999,
        r = 0.02 * Math.sqrt(i)
      const d = 0.064 - (0.011 * r * r) / 0.012
      const j = at(a, r + 0.008, d, i % 3 ? 0xab6426 : 0xefa23d)
      at(a - 0.12, r - 0.007, d, 0xbd6e1d)
      at(a + 0.12, r - 0.007, d, 0xb35417)
      b.face(j, j + 1, j + 2)
    }
  const rot = new T.Euler(0.221, -0.084, 0.34)
  b.transform(start, (p) => {
    p.applyEuler(rot)
    p.x += 0.107
    p.y += 2.064
    p.z -= 0.151
  })
  return b.geometry()
}

type Crop = 'barley' | 'wheat' | 'rice' | 'wild'
function grain(kind: Crop, short = false) {
  const b = new Sculpt(),
    rand = rng(72890)
  const rice = kind === 'rice',
    near = kind === 'barley',
    wild = kind === 'wild'
  const n = rice ? 9 : near ? (short ? 3 : 5) : short ? 5 : 8
  const straw = rice ? 0x749c41 : wild ? 0x659449 : 0xb6892f
  const top = rice ? 0xccde66 : wild ? 0xa8bb52 : 0xffc653
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      s = Math.sin(a),
      c = Math.cos(a)
    const r = (0.14 + 0.7 * rand()) * (rice ? 0.31 : near ? 0.46 : 0.76)
    const x = r * s,
      z = r * c
    const height = (0.72 + rand() * 0.49) * (rice ? 0.626 : wild ? 0.536 : 1)
    const base: XYZ = [x, rice ? -0.48 : -0.148, z],
      tip: XYZ = [x + s * 0.176, height, z + c * 0.163]
    const w = near ? 0.02 : rice ? 0.041 : wild ? 0.068 : 0.14
    const k = b.v(x + c * w, base[1], z - s * w, straw, 0.58)
    b.v(x - c * w, base[1], z + s * w, straw, 0.82)
    b.v(...tip, top, 1.19)
    b.face(k, k + 1, k + 2)
    if (near) {
      const mid = b.v(x + 0.078 * s, 0.49 * height, z + 0.073 * c, 0xc0ad4a)
      b.v(x + 0.16 * s, 0.64 * height, z + 0.164 * c, 0xad9b3e)
      b.v(x + 0.34 * s, 0.75 * height, z + 0.295 * c, 0xe2be64)
      b.face(mid, mid + 1, mid + 2)
      const brush = b.count
      b.v(tip[0] - 0.093 * s, tip[1] - 0.23, tip[2] - 0.079 * c, 0xc88225)
      for (let j = 0; j < 3; j++) {
        const end = a + (TAU * j) / 3
        b.v(
          tip[0] - 0.041 * s + 0.047 * Math.sin(end),
          height - 0.106,
          tip[2] - 0.02 * c + 0.044 * Math.cos(end),
          j % 2 ? 0xffda73 : 0xffbc38
        )
      }
      b.v(tip[0] - 0.041 * s + 0.009, height + 0.082, tip[2], 0xffed9b)
      for (let j = 0; j < 3; j++) {
        b.face(brush, brush + j + 1, brush + 1 + ((j + 1) % 3))
        b.face(brush + 4, brush + 1 + ((j + 1) % 3), brush + j + 1)
      }
    } else if (!rice && !wild && i % 2 === 0) {
      const j = b.v(tip[0] - 0.096, tip[1] - 0.156, tip[2], top)
      b.v(tip[0] + 0.058, tip[1] - 0.121, tip[2], 0xeb982a)
      b.v(tip[0] - 0.046, tip[1] + 0.171, tip[2], 0xffdb63)
      b.face(j, j + 1, j + 2)
    } else if (wild && i % 3 === 0) {
      const col = [0xf27236, 0xe8522c, 0xfff0b1][i / 3]
      for (let j = 0; j < 5; j++) {
        const a = (TAU * j) / 5
        const base = b.v(...tip, 0xffb337)
        b.v(tip[0] + 0.095 * Math.cos(a), height + 0.068, tip[2] + 0.086 * Math.sin(a), col, 1.18)
        b.v(tip[0] + 0.092 * Math.cos(a + 1.17), height + 0.04, tip[2] + 0.09 * Math.sin(a + 1.17), col)
        b.face(base, base + 1, base + 2)
      }
    }
  }
  return b.geometry()
}

export function buildGrowth(w: RideWorld) {
  const rand = rng(183945),
    land = w.soil.at
  const n = w.low ? 0.52 : 1
  const small = sunflower(false)
  const flower = w.copies(
    '旅途 · 向阳花',
    w.low ? small : sunflower(true),
    77,
    26,
    wind(w, 2.17, 0.103, 0.38),
    false,
    w.low ? undefined : small
  )
  const remote = w.copies('旅途 · 金花坡', small, 131, 41, wind(w, 2.17, 0.087, 0.47))
  const ears = w.copies(
    '旅途 · 麦芒',
    grain('barley', w.low),
    64,
    27,
    wind(w, 1.03, 0.22, 0.33),
    false,
    grain('barley', true)
  )
  const sweep = w.copies(
    '旅途 · 麦浪',
    grain('wheat'),
    119,
    44,
    wind(w, 1.01, 0.26, 0.44),
    false,
    grain('wheat', true)
  )
  const rice = w.copies('旅途 · 秧苗', grain('rice'), 108, 48, wind(w, 0.83, 0.082, 0.14))
  const wild = w.copies('旅途 · 野花', grain('wild'), 83, 55, wind(w, 0.68, 0.089, 0.34))
  const light = canopyLight(w)
  const cedar = w.copies('旅途 · 青针林', tree('cedar', w.low), 288, 86, light)
  const wood = w.copies('旅途 · 山脊松柏', tree('cedar', true), 321, 127, light)
  const canopy = w.copies('旅途 · 榆树', tree('crown', w.low), 256, 58, light, true)
  const copse = w.copies('旅途 · 远坡榆树', tree('crown', true), 297, 118, light)
  const poplar = w.copies('旅途 · 白杨', tree('poplar', w.low), 246, 113, light, true)
  const bush = w.copies('旅途 · 低灌木', tree('bush', w.low), 134, 83, light)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13091 * n; i++) {
      const x = -118 + rand() * 351,
        d = 7.6 + rand() * 52
      const z = trackZ + s * d
      if (edge(x, z) < 0.71) continue
      const y = land(x, z)
      const light = 0.84 + 0.26 * rand() + 0.14 * Math.sin(0.223 * x + 0.39 * z)
      sweep(x, y, z, rand() * TAU, 0.82, 0.76 + rand() * 0.56, 0.94, light)
    }
    for (let i = 0; i < 3957 * n; i++) {
      const x = -51 + rand() * 273,
        d = 6.9 + rand() * 13.8,
        z = trackZ + s * d
      if (edge(x, z) < 0.53) continue
      ears(x, land(x, z), z, rand() * TAU, 0.91 + rand() * 0.21, 0.92 + rand() * 0.27, 1, 0.91 + rand() * 0.18)
    }
    for (const [x0, x1, d0, d1] of [
      [35, 78, 7.61, 12.7],
      [95, 135, 12.4, 18.3],
      [155, 208, 7.8, 15.4],
      [-69, -37, 8.34, 12.2],
    ]) {
      for (let x = x0; x < x1; x += w.low ? 0.99 : 0.762) {
        const edge = d1 + 1.26 * Math.sin(x * 0.31)
        for (let d = d0; d < edge; d += 0.934) {
          if (rand() < 0.18) continue
          const a = x + 0.32 * rand(),
            z = trackZ + s * (d + 0.31 * rand())
          const y = land(a, z)
          const look = (s === 1 ? 0 : Math.PI) + rand() * 0.84 - 0.42
          const h = 0.842 + rand() * 0.421 + 0.081 * Math.sin(x * 0.46)
          if (d < 12.5) flower(a, y, z, look, h, h, h, 0.91 + rand() * 0.17)
          else remote(a, y, z, look, h, h, h, 0.89 + rand() * 0.19)
        }
      }
    }
    for (let i = 0; i < 1442 * n; i++) {
      const x = -59 + rand() * 525,
        z = trackZ + s * (3.74 + rand() * 3.24)
      if (edge(x, z) > 0.71) wild(x, land(x, z), z, rand() * TAU, 0.891 + rand() * 0.48)
    }
    for (let x = 241.4; x < 383; x += w.low ? 1.64 : 1.027) {
      for (let d = 11.4; d < 51.51; d += 0.93) {
        if ((x > 260 && x < 287 && d < 21) || (x > 308 && x < 339 && d > 21 && d < 35) || (x > 361 && d > 34))
          continue
        const z = trackZ + s * (d + 0.082 * rand())
        const growth = 0.42 + 0.53 * smooth(0, 1, 0.5 + 0.51 * Math.cos(x * 0.07 + d * 0.14))
        rice(x + 0.06 * rand(), paddy, z, rand() * TAU, 0.91, growth, 0.97, 1.12)
      }
    }
    for (let i = 0; i < 1150 * n; i++) {
      const x = -131 + rand() * 1470,
        d = 5.74 + rand() * 42.8,
        z = trackZ + s * d
      const y = land(x, z)
      if (
        edge(x, z) < 1.9 ||
        y < sea + 1.69 ||
        (s === 1 && x > 882 && x < 1210) ||
        (x > 217 && x < 397 && d > 8 && d < 52)
      )
        continue
      const yaw = rand() * TAU,
        size = 0.68 + rand() * 1.04
      if (s < 0 && x > 887 && x < 1301 && d > 10.9 && d < 44.8) continue
      bush(x, y - 0.22, z, yaw, size)
      w.soil.shade(x, z, 2.1 * size, 0.68)
    }
    for (let i = 0; i < 981 * (w.low ? 0.72 : 1); i++) {
      const x = -221 + rand() * 1584,
        d = 39 + rand() * 102,
        z = trackZ + s * d
      const y = land(x, z)
      if (y < sea + 1.46 || (s > 0 && x > 926 && x < 1251) || (x > 227 && x < 395 && d < 62)) continue
      const broad = x < 420 && rand() > 0.42
      const choice = broad ? (d > 46 ? copse : canopy) : d > 61 ? wood : cedar
      const scale = 0.57 + 1.07 * rand()
      const yaw = rand() * TAU,
        value = 0.74 + 0.31 * rand(),
        tint = rand() * 0.14 - 0.08
      if (s < 0 && x > 887 && x < 1301 && d < 58.7) continue
      choice(x, y - 0.59, z, yaw, scale, scale, scale, value, tint)
      w.soil.shade(x, z, (broad ? 6.14 : 4.26) * scale, 0.74)
    }
    for (let i = 0; i < 51; i++) {
      const x = -110 + rand() * 552,
        d = 16.7 + rand() * 29,
        z = trackZ + s * d
      if (edge(x, z) < 1.5 || (x > 221 && x < 399) || (s > 0 && x > 82 && x < 148)) continue
      const yaw = rand() * TAU,
        size = 0.74 + rand() * 0.54
      canopy(x, land(x, z) - 0.23, z, yaw, size)
      w.soil.shade(x, z, 6.14 * size, 0.81)
    }
    for (const offset of [233, 295, 347, 388])
      for (let i = 0; i < 6; i++) {
        const x = offset + rand() * 2.5,
          d = 14.2 + 6.6 * i,
          z = trackZ + s * d
        const h = 0.59 + rand() * 0.44
        poplar(x, land(x, z) - 0.35, z, rand() * TAU, h, h, h, 0.87 + 0.28 * rand())
        w.soil.shade(x, z, 3.55 * h, 0.79)
      }
  }
  const grass = wind(w, 1.14, 0.128, 0.16)
  buildHills(w, { cedar, wood, bush, wild, light, grass })
  farm(w, grass)
}
