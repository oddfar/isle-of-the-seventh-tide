import * as T from 'three'
import { Sculpt, cubic, pigment } from '../../actors/shape'
import { mix, smooth, TAU } from '../../engine/math'

/** 岛外银青背、金尾，湖里是珊瑚背、乳白鳍。两组顶点色共用一张鱼体。 */
function fishShape(low: boolean, lake: boolean, silver = false) {
  const b = new Sculpt()
  const back = silver ? 0x063e61 : lake ? 0xbf4325 : 0x034467
  const shoulder = silver ? 0x2794b3 : lake ? 0xff842f : 0x138d9a
  const gold = silver ? 0xf9bd36 : lake ? 0xffc64a : 0xebbc3f
  const shine = silver ? 0xd4eff9 : lake ? 0xffebad : 0xc2f4f3
  const cream = silver ? 0xfff9e3 : lake ? 0xfff8d8 : 0xe5f5ff
  const tip = lake ? 0xffcf9a : 0xffe691
  const dark = lake ? 0xd6411e : 0xf58a28
  const edge = lake ? 0x9d302c : 0x024467
  const tint = new T.Color()
  // z、中心高度、厚度、高度。头部收于略上翘的吻端，尾柄细而扁。
  const profile = [
    [-14.45, 0.31, 0.06, 0.04],
    [-13.53, 0.39, 1.22, 1.21],
    [-11.52, 0.38, 2.38, 2.83],
    [-8.39, 0.18, 3.28, 4.27],
    [-4.34, 0.08, 3.76, 5.04],
    [0.17, 0.29, 3.46, 4.81],
    [4.08, 0.42, 2.83, 3.81],
    [8.36, 0.63, 1.87, 2.34],
    [11.81, 0.65, 1.12, 1.24],
    [13.77, 0.67, 0.91, 1.11],
    [14.93, 0.62, 0.34, 1.29],
    [15.11, 0.61, 0.006, 0.014],
  ]
  function surface(out: T.Vector3, t: number, a: number, d = 0) {
    out.set(
      (cubic(profile, t, 2) + d) * Math.sin(a),
      cubic(profile, t, 1) + (cubic(profile, t, 3) + d) * Math.cos(a),
      cubic(profile, t, 0)
    )
  }
  const p = new T.Vector3()
  b.grid(
    low ? 12 : 20,
    low ? 14 : 24,
    (u, t) => {
      const a = TAU * u,
        h = Math.cos(a)
      surface(p, t, a)
      const dorsal = smooth(0.19, 0.98, h + 0.072 * Math.sin(p.z * 0.85))
      const cheek = smooth(-4.11, -9.41, p.z)
      tint.copy(pigment(cream)).lerp(pigment(shine), smooth(-0.96, -0.17, h))
      tint.lerp(pigment(shoulder), smooth(-0.13, 0.37, h))
      tint.lerp(pigment(back), dorsal)
      tint.lerp(pigment(gold), smooth(0.32, 0.08, Math.abs(h - 0.037)) * (1 - cheek) * (silver ? 0.38 : 0.91))
      if (silver) {
        const band = smooth(0.09, 0.35, h) * smooth(0.66, 0.34, h)
        tint.lerp(pigment(0xd0f3ff), band * (0.68 + 0.19 * Math.cos(t * 66)))
      }
      const flash = smooth(0.39, 0.12, Math.abs(h + 0.38)) * (0.04 + 0.23 * cheek)
      b.v(p.x, p.y, p.z, tint, 0.86 + 0.18 * t + flash)
    },
    true,
    true
  )
  for (const s of [-1, 1]) {
    // 体侧细斑逐渐延伸到尾柄，眼后的鳃盖是一条渐细的月牙弧线。
    const n = low ? 8 : 12
    b.grid(
      2,
      n,
      (u, t) => {
        const a = s * (1.59 + 0.038 * Math.cos(t * TAU) - 0.042 * u)
        surface(p, 0.339 + 0.436 * t, a, 0.103)
        b.v(p.x, p.y, p.z, u > 0.5 ? gold : cream, 0.92 + 0.23 * t)
      },
      false
    )
    if (!low || silver)
      for (let k = 0; k < 8; k++) {
        const t = 0.39 + k * 0.048
        const a = s * (1.04 + 0.091 * Math.sin(k * 2.2))
        const first = b.count
        surface(p, t, a, 0.096)
        b.v(p.x, p.y, p.z, shine)
        for (let j = 0; j < 6; j++) {
          const f = (j / 6) * TAU
          surface(p, t + Math.cos(f) * 0.0071, a + Math.sin(f) * 0.094, 0.083)
          b.v(p.x, p.y, p.z, k % 3 === 0 ? gold : shine)
        }
        for (let j = 0; j < 6; j++) b.face(first, first + 1 + j, first + 1 + ((j + 1) % 6))
      }
    b.grid(
      2,
      low ? 6 : 11,
      (u, t) => {
        const a = s * (0.71 + t * 1.94)
        const wave = Math.sin(t * Math.PI)
        surface(p, 0.244 + wave * (0.089 + 0.012 * u), a, 0.091)
        b.v(p.x, p.y, p.z, u > 0.5 ? edge : shine)
      },
      false
    )
    b.oval(gold, 2.73 * s, 1.042, -9.8, 0.426, 1.07, 1.11, low ? 6 : 10, low ? 4 : 6)
    b.oval(0x151930, 2.95 * s, 1.091, -9.96, 0.381, 0.81, 0.86, low ? 6 : 10, low ? 4 : 6)
    b.oval(0xfff9ea, 3.309 * s, 1.41, -10.16, 0.112, 0.274, 0.251, 5, 3)
    b.stroke(
      edge,
      [
        [0.13 * s, 0.34, -14.53, 0.081],
        [1.21 * s, 0.31, -13.75, 0.143],
        [2.26 * s, 0.11, -11.89, 0.041],
      ],
      [0, 1, 0],
      4,
      1
    )
  }

  // 尾鳍上下叶与背、臀、胸鳍都采用带鳍条的薄曲面。
  for (const side of [-1, 1]) {
    b.grid(
      silver ? 8 : low ? 5 : 10,
      low ? 3 : 6,
      (u, t) => {
        const y = side * mix(0.94 * u, 5.82 * u, Math.sin(t * 1.57)) + 0.61
        const z = mix(13.13 + 0.47 * u, silver ? 15.49 + 4.88 * u ** 2.21 : 16.18 + 4.19 * u ** 1.67, t)
        const x = 0.33 * Math.sin(t * Math.PI) * side + 0.191 * u * t
        tint.copy(pigment(dark)).lerp(pigment(gold), t * 0.74)
        if (silver) {
          tint.copy(pigment(0x287a91)).lerp(pigment(gold), smooth(0.07, 0.67, t))
          tint.lerp(pigment(0x135c76), smooth(0.71, 1, u) * 0.77)
        }
        tint.lerp(pigment(silver ? 0xfff4be : tip), smooth(0.78, 0.97, t))
        b.v(x, y, z, tint, 0.89 + 0.1 * Math.cos(23 * u))
      },
      false
    )
    b.grid(
      low ? 5 : 9,
      low ? 2 : 4,
      (u, t) => {
        const h = Math.sin(Math.PI * u) ** 0.64
        const z = (side > 0 ? -4.21 : 2.61) + u * (side > 0 ? 9.53 : 6.11) + t * (side > 0 ? 1.69 : 1.72)
        const y =
          side > 0 ? 5.01 - 0.18 * (z + 4.2) + t * h * (3.74 - 2.81 * u) : -4.01 + 0.41 * (z - 2.61) - t * h * 2.41
        b.v(0.12 * h * t, y, z, t > 0.74 ? gold : shoulder, 0.77 + 0.23 * Math.cos(18 * u))
      },
      false
    )
    b.grid(
      low ? 4 : 7,
      3,
      (u, t) => {
        const x = side * mix(3.21, 6.41 - 0.67 * u, t)
        const y = -0.52 - u * 1.38 - 0.97 * t
        const z = -5.74 + 0.84 * u + t * (3.64 + 1.23 * Math.sin(Math.PI * u))
        b.v(
          x,
          y,
          z,
          silver ? (t > 0.66 ? 0x9fe5e7 : 0x14798b) : t > 0.66 ? tip : dark,
          0.96 - 0.11 * Math.cos(19 * u)
        )
      },
      false
    )
  }
  return b.geometry()
}

export function shoalModel(low: boolean, silver = false) {
  const capacity = silver ? 6 : low ? 3 : 5
  const geo = fishShape(low, false, silver)
  const lakeTint = silver ? geo : fishShape(low, true)
  geo.setAttribute('lakeTint', lakeTint.attributes.color)
  const beat = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage)
  const water = new T.InstancedBufferAttribute(new Float32Array(3 * capacity), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('tailBeat', beat)
  geo.setAttribute('surfacePlane', water)
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lake = { value: 0 },
    night = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lakeFish = lake
    shader.uniforms.fishNight = night
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
        #include <common>
        attribute vec4 tailBeat;
        attribute vec3 lakeTint;
        attribute vec3 surfacePlane;
        uniform float lakeFish;
        varying float exposed;
      `
      )
      .replace(
        '#include <color_vertex>',
        `
        #include <color_vertex>
        vColor.rgb=mix(vColor.rgb,lakeTint,lakeFish)*tailBeat.w;
      `
      )
      .replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        float depthAlong=max(0.,(position.z+8.)/28.4);
        float waveAngle=tailBeat.x-depthAlong*3.83;
        float volume=tailBeat.y;
        float beatX=volume*depthAlong*depthAlong*sin(waveAngle);
        float beatY=-position.z*position.z*tailBeat.z;
        float dx=volume*(2.*depthAlong*sin(waveAngle)-3.83*depthAlong*depthAlong*cos(waveAngle))/28.4;
        float dy=-2.*position.z*tailBeat.z;
        objectNormal.z-=objectNormal.x*dx+objectNormal.y*dy;
      `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.xy+=vec2(beatX,beatY);
        // 胸鳍根部不动，鳍端侧摆。靠近水面时仍以整条鱼的瞬时曲面决定露水部分。
        float fin=smoothstep(3.75,6.41,abs(position.x));
        transformed.y+=fin*.89*sin(tailBeat.x*.57);
        transformed.z+=fin*.51*cos(tailBeat.x*.57);
        vec3 delta=(instanceMatrix*vec4(transformed,0.)).xyz;
        exposed=delta.y+instanceMatrix[3].y-surfacePlane.x-dot(surfacePlane.yz,delta.xz);
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float exposed; uniform float fishNight;')
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(exposed<-.006) discard;'
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=vec3(.11,.23,.27)*glancing*glancing*(1.-.75*fishNight);
        ${
          silver
            ? `
          vec3 shine=normalize(normalize(vViewPosition)+mat3(viewMatrix)*vec3(-.44,.81,.39));
          float silverGlow=pow(max(0.,dot(normal,shine)),25.);
          outgoingLight+=vec3(.69,.88,1.)*silverGlow*(.72-.43*fishNight);
          outgoingLight+=diffuseColor.rgb*(.17+.12*fishNight);
          outgoingLight=mix(outgoingLight,vec3(.25,.91,.94)*(.61-.46*fishNight),
            .46*(1.-smoothstep(-.004,.012,exposed)));
        `
            : ''
        }
        #include <opaque_fragment>
      `
      )
  }
  material.customProgramCacheKey = () => (silver ? 'island-silver-school-1' : 'island-shoal-2')
  const mesh = new T.InstancedMesh(geo, material, capacity)
  mesh.name = '波上鱼群'
  mesh.count = 0
  mesh.visible = false
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 4.3)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  function begin(isLake: boolean, phase: number) {
    mesh.count = 0
    lake.value = isLake ? 1 : 0
    night.value = phase
  }
  function finish() {
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    beat.needsUpdate = water.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, beat, water, begin, finish, capacity }
}
