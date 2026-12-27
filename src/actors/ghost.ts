import { Group, MeshBasicMaterial, MeshLambertMaterial, DoubleSide } from 'three'
import { Sculpt, clamp, clothBuffer, joint, mix, smooth, tau, type XYZ } from './shape'
import { type Actor } from './palette'
import { sculptFace } from './face'
import { portrait } from './portraits'

const skin = 0x9dbbc7
const moonCloth = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: 0x102433 })
const duskFace = new MeshLambertMaterial({ vertexColors: true, emissive: 0x050c16 })
const pupil = new MeshBasicMaterial({ vertexColors: true })

// 轮廓在斜视角泛起淡淡的水色。保持不透明深度测试，鬼魂不会隔墙穿透到镜头前。
for (const material of [moonCloth, duskFace]) {
  material.customProgramCacheKey = () => 'spectral-rim-1'
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float tideRim = pow(1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), 3.35);
      float tideBleach = min(1.0, diffuseColor.g * 1.64 + 0.14);
      outgoingLight += vec3(0.021, 0.103, 0.138) * tideRim * tideBleach;
      outgoingLight += diffuseColor.rgb * vec3(0.044, 0.078, 0.097);
      #include <opaque_fragment>
    `
    )
  }
}

function spectralBody(upper: Group) {
  const b = new Sculpt()
  b.loft(
    skin,
    [
      [-11.46, 6.51, 5.63],
      [-5.46, 4.91, 4.71],
      [2.84, 4.46, 4.57],
      [8.46, 6.14, 5.73],
    ],
    12
  )
  b.loft(
    0xa6c6d1,
    [
      [-48.21, 13.32, 9.94],
      [-41.31, 10.74, 8.29],
      [-32.16, 11.86, 8.6],
      [-24.67, 14.61, 10.47, 0, -0.96],
      [-17.31, 15.87, 10.81, 0, -0.47],
      [-12.68, 17.92, 8.73],
      [-8.88, 16.81, 7.44],
      [-5.49, 6.04, 5.18],
    ],
    18,
    1,
    (a, t, p) => {
      const f = Math.cos(a * 7 - t * 1.12)
      p.z *= 1 + 0.067 * f
      return 0.67 + 0.36 * t + 0.16 * f
    }
  )
  b.loft(
    0x2d3e51,
    [
      [-49.31, 13.93, 10.64],
      [-45.6, 13.21, 10.12],
      [-40.13, 11.64, 9.43],
      [-38.61, 11.37, 9.14],
    ],
    18
  )
  b.loft(
    0x8e3645,
    [
      [-44.67, 13.39, 10.46],
      [-42.21, 12.7, 10.03],
    ],
    18
  )
  for (const s of [-1, 1]) {
    b.stroke(
      0x465b73,
      [
        [s * 6.86, -6.14, -4.04, 1.81, 0.59],
        [s * 7.61, -12.41, -8.17, 1.98, 0.5],
        [s * 4.29, -22.67, -12.13, 1.86, 0.52],
        [-s * 3.54, -32.41, -9.41, 1.64, 0.62],
        [-s * 6.17, -40.57, -7.72, 1.36, 0.42],
      ],
      [1, 0, 0],
      6
    )
    b.stroke(
      0x81405e,
      [
        [s * 7.39, -43.1, 7.49, 2.1, 0.68],
        [s * 9.42, -48.11, 14.6, 2.31, 0.53],
        [s * 12.69, -60.28, 21.5, 2.84, 0.49],
        [s * 15.46, -66.14, 35.86, 1.46, 0.57],
        [s * 16.72, -81.64, 48.26, 0.02, 0.02],
      ],
      [1, 0, 0],
      6
    )
  }
  b.finish(upper, '旧时丧衣', moonCloth).castShadow = false
}

function shroud(upper: Group) {
  const b = new Sculpt()
  const weights: number[] = []
  const contour = (a: number, t: number, w: number): XYZ => {
    const f = Math.sin(9 * a + 0.74 * t) + 0.64 * Math.cos(4 * a + 1.91 * t)
    const rag = Math.cos(11 * a + 0.17) * 0.68 + Math.sin(7 * a + 0.8) * 0.32
    const radius = 12.1 + 15.26 * t + 3.26 * t * f + w
    return [
      Math.sin(a) * radius,
      -48.21 - 80.8 * t - t ** 3 * (18 * rag + 5.73 * Math.sin(16 * a)),
      Math.cos(a) * radius * 0.83 + t * t * 15.01,
    ]
  }
  b.grid(
    60,
    12,
    (u, t) => {
      const a = u * tau
      const fold = Math.cos(9 * a + 0.71 * t) * 0.46 + Math.sin(4 * a + 1.91 * t) * 0.54
      const p = contour(a, t, 0)
      b.v(...p, 0xa9d1d9, (0.9 + fold * 0.27) * (1 - t * 0.77))
      weights.push(t)
    },
    true,
    true
  )
  for (let i = 0; i < 14; i++) {
    const a = (i / 14 + 0.012) * tau
    const len = 0.73 + 0.18 * Math.sin(5.9 * i)
    b.grid(
      3,
      8,
      (u, t) => {
        const s = 0.26 + t * len
        const x =
          a +
          (u - 0.5) * (0.21 + 0.08 * Math.sin(i)) * smooth(t * 5) * (1 - smooth((t - 0.58) / 0.46)) +
          0.09 * Math.sin(t * 5 + i)
        const p = contour(x, mix(0.11, 0.96, s), -1.11 + smooth(t * 2.7) * 5.82)
        p[1] += (u - 0.5) * t * 9.27
        b.v(...p, i % 3 ? 0x84a8bd : 0x7291a5, 0.78 + 0.19 * Math.sin(i + u * 2) - 0.43 * t)
        weights.push(s)
      },
      false,
      true
    )
  }
  const mesh = b.finish(upper, '潮水浸透的裙裾', moonCloth)
  mesh.castShadow = false
  const { live, rest, positions } = clothBuffer(mesh, 48)
  return (time: number, chase: number) => {
    for (let i = 0, k = 0; i < weights.length; i++, k += 3) {
      const t = weights[i]
      const x = rest[k],
        y = rest[k + 1],
        z = rest[k + 2]
      const wave = Math.sin(time * 2.7 + 0.111 * z + t * 3.3) + 0.49 * Math.sin(time * 4.1 + x * 0.14)
      live[k] = x + t * t * (4.67 * wave - 3.54)
      live[k + 1] = y + t * (2.76 * wave + t * chase * 13.8)
      live[k + 2] = z + t * t * (3.74 * Math.cos(time * 3.46 + t * 3 + x * 0.11) + chase * 27.34)
    }
    positions.needsUpdate = true
  }
}

function reach(upper: Group, s: number) {
  const shoulder = joint(upper, '浮袖', s * 16.24, -11.77, 0.21)
  const elbow = joint(shoulder, '枯腕', 0, -32.74, 0)
  const socket = joint(elbow, '掌心', -s * 1.3, -37.49, -1.23)
  socket.scale.setScalar(100)
  const b = new Sculpt()
  b.loft(
    0x8baab6,
    [
      [-39.67, 9.22, 8.39],
      [-34.02, 8.61, 7.69],
      [-29.31, 7.91, 7.54],
      [-18.16, 6.67, 6.21],
      [-7.58, 5.82, 5.74],
      [-1.21, 5.59, 6.19],
      [4.49, 0.18, 0.18],
    ],
    16,
    1,
    (a, t, p) => {
      const f = Math.cos(a * 5 + t * 1.8)
      p.y += (1 - t) ** 3 * (5.72 * f + 1.25 * Math.cos(7 * a))
      p.z *= 1 + 0.09 * f
      return 0.42 + 0.5 * t + 0.16 * f
    }
  )
  b.finish(shoulder, '撕裂的袖子', moonCloth).castShadow = false
  const arm = new Sculpt()
  arm.loft(
    skin,
    [
      [-39.87, 0.71, 2.11],
      [-37.41, 1.84, 3.98],
      [-31.81, 1.94, 3.41],
      [-29.63, 2.16, 2.18],
      [-19.33, 2.19, 2.56],
      [-8.26, 3.4, 3.48],
      [-2.74, 3.26, 3.41],
      [2.68, 1.07, 1.21],
    ],
    10,
    1,
    (a, t) => 0.53 + 0.31 * t + 0.09 * Math.sin(3 * a)
  )
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 1.69,
      l = [8.47, 12.34, 14.56, 13.61, 10.71][i]
    arm.stroke(
      skin,
      [
        [0, -36.74, z, 0.91, 0.87],
        [-0.37 * s, -41.41, z * 1.26, 0.82, 0.74],
        [-1.24 * s, -37.41 - l * 0.69, z * 1.59, 0.66, 0.57],
        [-3.4 * s, -37.33 - l, z * 1.72, 0.47, 0.41],
        [-5.62 * s, -36.61 - l, z * 1.79, 0.02, 0.01],
      ],
      [1, 0, 0],
      6,
      1,
      (_a, t) => 0.72 - 0.61 * t
    )
  }
  arm.finish(elbow, '抓握的手', duskFace).castShadow = false
  return { shoulder, elbow, socket, s }
}

/** 追逐者的根节点仍贴地。悬浮、滞后的衣摆和突然抬头均在局部骨架内完成。 */
export function createGhost(): Actor {
  const root = new Group()
  const puppet = joint(root, '潮影')
  puppet.scale.setScalar(0.01)
  const upper = joint(puppet, '颈背', 0, 157, 0)
  const head = joint(upper, '垂首')
  head.scale.setScalar(0.97)
  const b = new Sculpt()
  const face = sculptFace(head, b, 'ghost')
  portrait(head, b, 'ghost')
  b.finish(head, '湿发与苍白面容', duskFace).castShadow = false
  const glow = new Sculpt()
  for (const s of [-1, 1]) {
    glow
      .oval(0xff3529, s * 4.03, 11.83, -10.34, 0.42, 0.49, 0.21, 8, 4)
      .oval(0xffc475, s * 4.03, 11.95, -10.48, 0.21, 0.23, 0.09, 7, 4)
  }
  const pin = glow.finish(head, '余烬般的眼睛', pupil)
  pin.castShadow = pin.receiveShadow = false
  const arms = [reach(upper, -1), reach(upper, 1)]
  spectralBody(upper)
  const trail = shroud(upper)
  let chase = 0,
    attack = 0
  return {
    root,
    handL: arms[0].socket,
    handR: arms[1].socket,
    update(p) {
      const t = p.time,
        rate = 1 - Math.exp(-clamp(p.dt, 0, 0.1) * 12)
      chase = mix(chase, clamp(p.speed / 3.3), rate)
      const close = p.action === 'lunge'
      attack = mix(attack, p.action === 'attack' || close ? 1 : 0, rate)
      const lurch = Math.exp(-((Math.sin(t * 1.86) - 0.08) ** 2) * 73.7)
      const float = Math.sin(t * 2.27) + 0.51 * Math.sin(t * 1.21)
      upper.position.set(1.76 * Math.sin(t * 2.36), 157 + float * 3.31 - attack * 13.26, -attack * 11.74)
      upper.rotation.set(
        -0.073 - chase * 0.25 - attack * 0.29,
        0.051 * Math.cos(t * 2.24),
        0.036 * Math.sin(t * 3.17)
      )
      head.rotation.set(
        -0.22 + chase * 0.38 + attack * 0.39 + 0.21 * lurch,
        0.14 * Math.sin(t * 3.28) + 0.19 * lurch,
        -0.21 + 0.047 * Math.sin(t * 9.3) + 0.24 * lurch
      )
      face(p, 0, 0)
      trail(t, chase)
      for (const { shoulder, elbow, s } of arms) {
        shoulder.rotation.set(
          0.21 + 0.19 * s + 0.21 * Math.sin(t * 2.71 + s) + chase * 0.91 + attack * (1.46 - 0.49 * chase),
          s * 0.04,
          s * (0.34 + 0.16 * Math.cos(t * 2.94 + s * 0.38) - attack * 0.29),
          'YZX'
        )
        elbow.rotation.set(0.37 + 0.26 * Math.cos(t * 2.67 + s) + 0.17 * chase - 0.11 * attack, s * 0.66, s * 0.14)
        if (close) {
          // 扑到视点前时双手从两侧抓过来。近处的指尖不能越过相机或盖住红眼。
          const reach = clamp(p.actionTime ?? 0)
          const wave = Math.sin(t * 2.71 + s)
          shoulder.rotation.set(
            1.63 + 0.14 * s + 0.093 * wave + 0.2 * reach,
            -s * (0.22 + 0.087 * wave),
            s * 0.17,
            'YZX'
          )
          elbow.rotation.set(0.66 + 0.26 * Math.cos(t * 2.67 + s), s * 0.242, s * (0.16 + 0.11 * reach))
        }
      }
    },
  }
}
