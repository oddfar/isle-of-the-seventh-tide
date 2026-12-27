import * as T from 'three'
import { rng, TAU } from '../../engine/math'
import { Garden, gain, mix, offset, ring, rgb, v, type Rng, type Tint, type V } from '../model'
import type { RideWorld } from './world'

type Tree = 'cedar' | 'crown' | 'poplar' | 'bush' | 'maple'

/** 山脊上的枝梢留一线透过针叶的天光，近处树身仍依照主灯和阴影着色。 */
export function canopyLight(w: RideWorld) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.name = '归途 · 林间漏光'
  mat.customProgramCacheKey = () => 'rail-canopy-1'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.homeNight = w.night
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float homeNight;')
      .replace(
        '#include <opaque_fragment>',
        `
        float blade=smoothstep(.058,.29,diffuseColor.g);
        outgoingLight+=diffuseColor.rgb*blade*mix(vec3(.32,.213,.069),vec3(.018,.034,.064),homeNight);
        #include <opaque_fragment>
      `
      )
  }
  w.air.apply(mat)
  return mat
}

/** 枝梢自中央向外下垂，细支羽叶再翘起。缺口和偏斜会打破各层整齐的同心圆。 */
function needles(b: Garden, rand: Rng, low: boolean, shade: Tint, sun: Tint) {
  const tip = mix(sun, rgb(0xb7bd54), 0.29)
  const n = low ? 5 : 7
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const h = 2.23 + 5.88 * t,
      r = (2.91 - 2.11 * t) * (1 + rand() * 0.16)
    const m = low ? 5 : 7
    const base = v(0.18 + 0.19 * Math.sin(3 * t), h, -0.16 * t)
    const peak = offset(base, i, 0.083, 2.52 - 0.31 * t)
    const edge = mix(shade, sun, 0.18 + 0.36 * t)
    for (let j = 0; j < m; j++) {
      const a = (j * TAU) / m + i * 1.72,
        q = a + TAU / m,
        u = a + (TAU * 0.5) / m
      const root = offset(base, a, 0.11, 1.22)
      const inner = offset(base, a, r * 0.54, 0.76 + Math.sin(a * 3.1) * 0.34)
      const far = offset(base, q, r * 0.54, 0.76 + Math.sin(q * 3.1) * 0.34)
      const center = offset(base, u, r * 0.75, 0.56 + 0.42 * rand())
      const twig = offset(base, u, r * (0.83 + 0.37 * rand()), -0.22 + 0.66 * rand())
      const left = offset(base, a, r * 0.76, 0.21 + 0.31 * Math.sin(a * 2.9))
      const right = offset(base, q, r * 0.76, 0.21 + 0.31 * Math.sin(q * 2.9))
      const light = gain(sun, 0.71 + 0.41 * rand() + 0.32 * t)
      const bud = mix(tip, edge, 0.49 + 0.28 * rand())
      b.tri(inner, peak, far, [edge, light, edge])
      b.tri(left, inner, twig, [shade, light, edge])
      b.tri(inner, far, twig, [light, light, edge])
      b.tri(twig, far, right, [edge, light, shade])
      if (low) continue
      b.tri(left, twig, root, [shade, edge, shade])
      b.tri(twig, right, root, [edge, shade, shade])
      const leader = offset(twig, u, r * 0.145, 0.29)
      b.tri(inner, center, leader, [edge, light, bud])
      b.tri(center, far, leader, [light, edge, bud])
    }
  }
}

function edgeLeaves(b: Garden, rand: Rng, center: V, width: number, y: number, n: number, green: Tint, sun: Tint) {
  for (let j = 0; j < n; j++) {
    const a = (TAU * (j + 0.26 * rand())) / n
    const p = offset(center, a, width * (0.67 + 0.19 * rand()), y * (1.17 * rand() - 0.61))
    const left = offset(p, a + 1.6, 0.21 * width, -0.088 * y),
      right = offset(p, a - 1.6, 0.17 * width, -0.11 * y)
    const end = offset(p, a, 0.37 * width, y * (0.27 * rand() - 0.18))
    const high = offset(p, a + 0.07, 0.11 * width, y * (0.048 + rand() * 0.11))
    const light = mix(green, sun, 0.42 + rand() * 0.46)
    b.tri(left, high, end, [green, light, light])
    b.tri(high, right, end, [light, green, light])
    if (j % 2 !== 0) continue
    const flick = offset(end, a + 0.63, 0.14 * width, 0.044 * y)
    const leaf = offset(p, a + 0.42, 0.37 * width, 0.12 * y)
    b.tri(leaf, end, flick, [green, light, light])
  }
}

export function tree(kind: Tree, low: boolean) {
  const b = new Garden(),
    rand = rng(kind === 'poplar' ? 61892 : kind === 'maple' ? 88186 : 85281)
  const pine = kind === 'cedar',
    slim = kind === 'poplar',
    scrub = kind === 'bush',
    maple = kind === 'maple'
  const shade = rgb(pine ? 0x173b38 : slim ? 0x345031 : scrub ? 0x476c37 : maple ? 0x77362c : 0x274938)
  const sun = rgb(pine ? 0x619155 : slim ? 0xc0b354 : scrub ? 0x91ae53 : maple ? 0xf08d37 : 0x98b347)
  const bark = rgb(0x5c4235)
  if (!scrub)
    b.bough(
      [
        [0, -1.47, 0, 0.386],
        [0.064, 2.91, 0.039, 0.249],
        [0.317, 6.32, -0.19, 0.126],
        [0.097, 8.73, -0.042, 0.027],
      ],
      bark,
      low ? 4 : 6,
      rand
    )
  if (pine) needles(b, rand, low, shade, sun)
  else if (slim) {
    for (let i = 0; i < (low ? 3 : 5); i++) {
      const a = i * 2.4
      const center = v(0.59 * Math.cos(a), 5.41 + 0.84 * i, 0.47 * Math.sin(a))
      b.crown(center, [1.41, 3.8, 1.566], shade, sun, rand)
      if (!low) edgeLeaves(b, rand, center, 1.6, 3.68, 6, shade, sun)
    }
  } else if (scrub) {
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const center = ring(i * 2.4, 0.57, 0.23 + 0.44 * rand())
      b.crown(center, [1.04, 0.91, 0.98], shade, sun, rand)
      if (!low) edgeLeaves(b, rand, center, 1.18, 0.87, 3, shade, sun)
    }
  } else {
    for (let i = 0; i < (low ? 6 : 11); i++) {
      const a = i * 2.41
      const r = 1.1 + rand() * 2.13,
        h = 5.81 + rand() * 2.34 - 0.43 * r
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r
      const center = v(x, h, z)
      if (i < 5)
        b.bough(
          [
            [0.012, 2.1, 0, 0.167],
            [x * 0.61, h * 0.681, z * 0.86, 0.133],
            [x, h, z, 0.064],
          ],
          bark,
          4,
          rand
        )
      const edge = gain(sun, 0.76 + 0.44 * rand())
      b.crown(center, [2.23, 1.79, 2.14], shade, edge, rand)
      if (!low) edgeLeaves(b, rand, center, 2.44, 2.03, 6, shade, edge)
    }
    const crown = v(0.1, 7.44, -0.16)
    b.crown(crown, [3.17, 2.14, 3.19], shade, sun, rand)
    if (!low) edgeLeaves(b, rand, crown, 3.54, 2.17, 14, shade, sun)
  }
  const g = b.geometry()
  g.deleteAttribute('bundle')
  g.deleteAttribute('breeze')
  return g
}
