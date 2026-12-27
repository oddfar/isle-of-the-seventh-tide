import * as T from 'three'
import { Workshop, type Point, add, tau, ring } from '../workshop'
import { type SetPiece, smooth, trackZ } from './shared'

const line = (z: number) => 0.41 * (z - 7) * Math.sin((z - 7) * 0.21)
const pathDistance = (x: number, z: number) => Math.abs(x - line(z)) - 1.056
const palette = [0xe8a741, 0xcb893d, 0xe7a843, 0xe5a443, 0xd69539, 0xcc9038, 0xf1ad48]
const herb = [0xb98933, 0xabb253, 0x9d842d, 0x9e8d38, 0xaca53e]
const petals = [0xffffe0, 0xfff1cc, 0xfef5dc, 0xf45237, 0xe66247, 0x986eb2, 0x837bc5]

/** 铁路保持水平，站台后接一条穿过麦地的土路。地形与作物共用高度函数。 */
function relief(x: number, z: number) {
  const d = Math.abs(z - trackZ)
  const hill =
    0.612 * Math.sin(0.127 * x + 0.126 * z) +
    0.417 * Math.cos(0.061 * x - 0.292 * z) +
    0.731 * Math.sin(x * 0.078 - z * 0.047) +
    0.242 * Math.cos(z * 0.164 + x * 0.373)
  const small = -1.672 + (z > trackZ ? 1.552 : 1.135) * smooth(2.041, 7.923, d)
  const rise = smooth(9.61, 58, d)
  return (
    small +
    smooth(8.973, 22.56, d) * hill * (0.624 + 1.641 * rise) +
    rise * (2.326 + 1.533 * Math.sin(x * 0.057 + z * 0.063))
  )
}

function earth() {
  const b = new Workshop('秋野·田畦', 19398)
  const xs: number[] = [],
    zs: number[] = []
  for (let i = -54; i <= 54; i++) xs.push(i * 0.893 + Math.pow(i / 54, 5) * 108)
  for (let i = -48; i <= 48; i++) zs.push(trackZ + i * 0.918 + Math.pow(i / 48, 5) * 115)
  const pt = (x: number, z: number): Point => [x, relief(x, z), z]
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const x = xs[i],
        z = zs[j]
      const tilt = Math.sin(x * 0.095 + z * 0.278) + 0.369 * Math.cos(x * 0.038 - z * 0.449)
      const dry = z > 0 && z < 22 && pathDistance(x, z) < 0.334
      const color = dry
        ? 0xedb96f
        : Math.abs(z - trackZ) < 2.185
          ? 0x8e704f
          : tilt < -0.738
            ? b.pick([0xbd8937, 0xc2923e, 0xa48940, 0xb18a42])
            : b.pick(palette)
      const a = pt(x, z),
        c = pt(xs[i + 1], z),
        d = pt(xs[i + 1], zs[j + 1]),
        e = pt(x, zs[j + 1])
      const brightness = 0.941 + 0.12 * tilt
      b.tri(a, e, c, color, brightness, brightness + 0.12, brightness + 0.044)
      b.tri(c, e, d, color, brightness + 0.081, brightness + 0.134, brightness - 0.027)
    }
  }
  for (let j = 0; j < 72; j++) {
    const z = 6.889 + j * 0.387
    const p = (t: number, side: number) => {
      const v = z + t
      const x = line(v) + side * (1.189 + Math.sin(3.564 * v) * 0.117)
      return [x, relief(x, v) + 0.033, v] as Point
    }
    b.quad(p(0, -1), p(0.387, -1), p(0.387, 1), p(0, 1), 0xf5c181)
  }
  return b.finish().root
}

function hills() {
  const b = new Workshop('九重暮山', 77462)
  for (const [layer, r, h, seed] of [
    [0, 78, 4.231, 1.184],
    [1, 103, 10.384, 3.277],
    [2, 133, 16.3, 5.698],
  ]) {
    const colors =
      layer === 0
        ? [0x9c854a, 0xb49253, 0xce934b, 0x9e8554]
        : layer === 1
          ? [0x7d6863, 0x7d6a64, 0x6a6563, 0x7d6258]
          : [0x855e76, 0x755b79, 0x846183, 0x956982]
    const n = 104
    const ridges: Point[][] = []
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n
      const nose = Math.abs(Math.sin(a))
      const wave =
        0.42 * Math.cos(3.65 * a + seed) +
        0.227 * Math.cos(a * 7.512 + 4.1 * seed) +
        0.138 * Math.sin(25 * a + seed * 2.437)
      const high = h * (1.061 + wave) + 1.651 * b.rand(-0.418, 0.666)
      const scale = 0.439 + 0.561 * smooth(0, 0.24, nose)
      const rad = r * (0.968 + 0.075 * Math.cos(a * 6.451 - seed))
      ridges.push([
        ring(a, -2.302, rad * 0.693),
        ring(a - 0.052, high * 0.287 * scale, rad * b.rand(0.772, 0.884)),
        ring(a - 0.018, high * 0.702 * scale, rad * b.rand(0.96, 1.018)),
        ring(a, high * scale, rad * b.rand(1.015, 1.102)),
        ring(a + 0.061, 0, rad * 1.137),
      ])
    }
    for (let i = 0; i < n; i++) {
      const a = ridges[i],
        c = ridges[(i + 1) % n]
      for (let j = 0; j < 4; j++) {
        const color = b.pick(colors)
        b.lit(() => {
          b.tri(a[j], c[j], c[j + 1], color, 0.774, 0.891, 1.101)
          b.tri(c[j + 1], a[j + 1], a[j], color, 1.042, 1.216, 0.82)
        })
      }
    }
  }
  return b.finish().root
}

function wheatModel(kind: 'near' | 'far' | 'flower' | 'grass', seed: number) {
  const b = new Workshop('麦穗', seed)
  const ratio = kind === 'near' ? 3 : kind === 'grass' ? 7 : kind === 'flower' ? 2 : 5
  for (let k = 0; k < ratio; k++) {
    const angle = k * 2.418
    const base = ring(angle, -0.089, b.rand(0.01, kind === 'far' ? 0.487 : 0.179))
    const blade = kind === 'grass'
    const far = kind === 'far'
    const flower = kind === 'flower'
    const h = b.rand(0.657, 1.063) * (blade ? 0.542 : flower ? 0.704 : 1)
    const p = (t: number): Point =>
      add(base, [0.127 * Math.sin(angle) * t - 0.117 * t * t, t * h, Math.cos(angle) * t * 0.164])
    const stalk = b.pick(herb)
    if (blade || far) {
      const r = far ? 0.193 : 0.043
      b.tri(add(base, [-r, 0, 0]), add(base, [r, 0, 0]), p(1), blade ? stalk : b.pick(palette), 0.528, 0.792, 1.317)
      if (far && k % 2 === 0)
        b.tri(add(p(0.721), [-0.068, 0, 0]), add(p(0.721), [0.068, 0, 0]), p(1.158), 0xffca59, 0.816, 1.034, 1.427)
      continue
    }
    b.quad(
      add(base, [-0.019, 0, 0]),
      add(base, [0.019, 0, 0]),
      add(p(1.008), [0.008, 0, 0]),
      add(p(1.008), [-0.009, 0, 0]),
      stalk,
      0.458,
      1.23
    )
    for (const sign of [-1, 1]) {
      b.tri(
        p(0.171),
        add(p(0.524), [sign * 0.106, 0.067, sign * 0.083]),
        add(p(0.803), [sign * 0.175, 0.072, sign * 0.138]),
        b.pick(herb),
        0.587,
        1.019,
        1.164
      )
    }
    if (flower) {
      const q = p(1.017)
      const color = b.pick(petals)
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        b.quad(
          q,
          add(q, ring(a - 0.496, 0.028, 0.08)),
          add(q, ring(a, 0.055, 0.105)),
          add(q, ring(a + 0.499, 0.028, 0.08)),
          color,
          0.815,
          1.244
        )
      }
      for (let j = 0; j < 4; j++) {
        b.tri(
          add(q, [0, 0.051, 0]),
          add(q, ring((j * tau) / 4, 0.012, 0.041)),
          add(q, ring(((j + 1) * tau) / 4, 0.012, 0.041)),
          0xff9b2c
        )
      }
    } else {
      const a = p(0.774),
        c = p(1.067)
      const color = b.pick([0xffc247, 0xf6bb49, 0xffd778, 0xf4af37, 0xfeda81])
      for (let i = 0; i < 3; i++) {
        const s = angle + (i * tau) / 3
        const l = add(p(0.922), ring(s, 0, 0.048)),
          r = add(p(0.922), ring(s + tau / 3, 0, 0.048))
        b.tri(a, l, r, color, 0.853, 1.235, 1.142)
        b.tri(l, c, r, color, 1.234, 1.534, 1.071)
      }
      b.tri(add(c, [-0.007, -0.042, 0]), add(c, [0.014, -0.041, 0]), add(c, [-0.046, 0.089, 0]), creamTip)
    }
  }
  return (b.finish().root.children[0] as T.Mesh).geometry
}
const creamTip = 0xffdc8e

export function grain(
  b: Workshop,
  kind: 'near' | 'far' | 'flower' | 'grass',
  seed: number,
  placements: Point[],
  clock: { value: number },
  surface = relief,
  warmth = { value: 1 },
  model?: T.BufferGeometry,
  growth = { value: 1 }
) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  mat.customProgramCacheKey = () => 'isle-rail-wheat-2'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock
    shader.uniforms.wheatWarmth = warmth
    shader.uniforms.wheatScale = growth
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float windTime;
        uniform float wheatScale;
        varying float vTip;
      `
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float a = instanceMatrix[3].x * 0.817 + instanceMatrix[3].z * 0.328;
        float breeze = 0.61 * sin(a + windTime * 2.49)
          + 0.24 * sin(instanceMatrix[3].z * 2.43 + windTime * 3.16 - a);
        vTip = clamp(position.y, 0., 1.);
        vec3 sway = vec3(-0.143 - 0.204 * breeze, -0.041 * abs(breeze), 0.066 * breeze);
        float len = max(0.1, length(instanceMatrix[0].xyz));
        transformed += (sway * mat3(instanceMatrix)) / len * vTip * vTip;
        transformed.y *= wheatScale;
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTip;\nuniform float wheatWarmth;')
      .replace(
        '#include <opaque_fragment>',
        `
        outgoingLight += diffuseColor.rgb * vec3(0.35,0.231,0.141) * (0.36 + vTip) * wheatWarmth;
        #include <opaque_fragment>
      `
      )
  }
  const mesh = new T.InstancedMesh(model ?? wheatModel(kind, seed), mat, placements.length)
  mesh.name = kind === 'flower' ? '路边野花' : kind === 'grass' ? '野草' : '麦浪'
  const m = new T.Matrix4(),
    s = new T.Vector3(),
    color = new T.Color()
  for (let i = 0; i < placements.length; i++) {
    const [x, z, scale] = placements[i]
    m.makeRotationY(b.rand(0, tau))
    m.scale(s.setScalar(scale))
    m.setPosition(x, surface(x, z) - 0.006, z)
    mesh.setMatrixAt(i, m)
    const shade = b.rand(0.808, 1.127)
    mesh.setColorAt(i, color.setRGB(shade, shade * b.rand(0.876, 1.097), shade * b.rand(0.79, 1.128)))
  }
  mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.447
  b.root.add(mesh)
  return mesh
}

function swath(b: Workshop, side: number, clock: { value: number }) {
  const close: Point[] = [],
    remote: Point[] = [],
    bank: Point[] = []
  const flowers: Point[][] = [[], [], []]
  const station = (x: number, z: number) =>
    side === 1 &&
    ((z <= 5.762 && Math.abs(x) < 17.829) ||
      (z <= 7.569 && Math.abs(x) < 2.308) ||
      (z > 7.569 && pathDistance(x, z) < 0.43))
  const scatter = (n: number, extent: number, z1: number, z2: number, result: Point[], size: number) => {
    for (let j = 0; j < n; j++) {
      const x = b.rand(-extent, extent)
      const z = side > 0 ? b.rand(z1, z2) : -b.rand(z1, z2)
      if (station(x, z)) continue
      result.push([x, z, size * b.rand(0.616, 1.203)])
    }
  }
  scatter(1791, 21, 5.742, 13.591, close, 1.083)
  scatter(684, 9.02, 5.606, 8.53, close, 0.936)
  scatter(4926, 56.8, 10.42, 47.31, remote, 0.996)
  scatter(981, 19.8, 5.568, 8.77, bank, 1.14)
  for (let i = 0; i < 83; i++) {
    const x = b.rand(-16.76, 16.76)
    const z = b.rand(5.581, 8.998) * side
    const kind = i % 3
    for (let j = 0; j < 6; j++) {
      const u = x + b.rand(-0.559, 0.551),
        v = z + b.rand(-0.35, 0.362)
      if (station(u, v) || (side < 0 && v > -5.271)) continue
      flowers[kind].push([u, v, b.rand(0.712, 1.324)])
    }
  }
  grain(b, 'near', 3714, close, clock)
  grain(b, 'far', 4165, remote, clock)
  grain(b, 'grass', 54655, bank, clock)
  for (let k = 0; k < 3; k++) grain(b, 'flower', [6851, 1913, 7394][k], flowers[k], clock)
}

export function meadow(): SetPiece {
  const b = new Workshop('麦田', 89455)
  const clock = { value: 0 }
  swath(b, -1, clock)
  swath(b, 1, clock)
  b.root.add(earth(), hills())
  return {
    root: b.root,
    update: (_, t) => {
      clock.value = t
    },
  }
}
