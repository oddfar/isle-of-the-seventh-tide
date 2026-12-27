import * as THREE from 'three'
import { ancientTree } from './ancient'
import { bronzeBell } from './bell'
import { meadow, perch, type GroundKind, type Bloom } from './meadow'
import { random } from './model'
import { tree, type TreeKind } from './trees'
import { clearSight, PlantView } from './view'

export type PlantKind = 'ancient' | TreeKind | GroundKind

interface Plant {
  x: number
  y: number
  z: number
  scale: number
  yaw: number
  seed: number
}

type Wind = ReturnType<typeof windUniforms>

function windUniforms() {
  return {
    plantClock: { value: new THREE.Vector2() },
    plantFocus: { value: new THREE.Vector3() },
  }
}

/** 风沿海岸从东向西推进。用世界坐标取相位，随机旋转过的实例仍会成片起伏。 */
function windVertex(source: string) {
  return source
    .replace(
      '#include <common>',
      `
      #include <common>
      attribute vec2 breeze;
      uniform vec2 plantClock;
      uniform vec3 plantFocus;
      uniform float plantLimit;
      varying float vFirefly;
    `
    )
    .replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vFirefly = breeze.y * plantClock.y;
      #ifdef USE_INSTANCING
        mat4 plantMatrix = instanceMatrix;
      #else
        mat4 plantMatrix = modelMatrix;
      #endif
      vec3 wp = (plantMatrix * vec4(position, 1.)).xyz;
      vec2 delta = wp.xz - plantFocus.xz;
      float t = plantClock.x;
      float swell = sin(t*1.83 + dot(wp.xz, vec2(.93,.38)));
      float flutter = sin(t*3.59 + dot(wp, vec3(1.34,.4,1.42)));
      vec3 force = vec3(-.44 - .49*swell - .18*flutter,
                  -.062*abs(swell), .19*flutter + .23*swell);
      float stature = 1.;
      if (plantLimit > 0.) {
        vec2 offsetXZ = plantMatrix[3].xz - plantFocus.xz;
        float d2 = dot(offsetXZ, offsetXZ);
        float fraction = d2 / (plantLimit*plantLimit);
        stature = 1. - smoothstep(.60, .98, fraction);
        float stepMask = 1. - smoothstep(.014,.42,dot(delta,delta));
        force.xz += delta * (stepMask*12.);
        force.y -= stepMask*1.73;
      }
      // 以垂直方向的一致缩放抵消实例旋转，使风力随植物的自然尺寸变化。
      vec3 localForce = force * mat3(plantMatrix) / max(.05, length(plantMatrix[1].xyz));
      transformed = (transformed + localForce * breeze.x) * stature;
    `
    )
}

/** 阴影与可见模型共享变形函数。微风掠过花瓣时，投影也跟着在小径上移动。 */
function plantDepth(wind: Wind, far: number) {
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind, { plantLimit: { value: far } })
    shader.vertexShader = windVertex(shader.vertexShader)
  }
  depth.customProgramCacheKey = () => 'isle-flora-depth-1'
  return depth
}

function plantMaterial(wind: Wind, far = 0, tall = true) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  material.name = far ? '草花 · 潮风' : '枝叶 · 潮风'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind, { plantLimit: { value: far } })
    // 细草与远枝比单个像素更窄。多重采样时从覆盖到的采样点取色，防止亮叶轮廓外出现暗点。
    shader.vertexShader = windVertex(shader.vertexShader)
      .replace(
        '#include <color_pars_vertex>',
        THREE.ShaderChunk.color_pars_vertex.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
      )
      .replace(
        '#include <common>',
        `
        #include <common>
        attribute vec4 bundle;
        varying float vCluster;
        varying float vLeaf;
      `
      )
      .replace(
        '#include <project_vertex>',
        `
        vCluster = -1.;
        vLeaf = 0.;
        if (bundle.w > 0.) {
          if (plantLimit == 0.) vLeaf = (1.-.91*plantClock.y) * smoothstep(.018,.075,breeze.x);
          vec3 center = (plantMatrix * vec4(bundle.xyz,1.)).xyz;
          vec3 eye = cameraPosition - plantFocus - vec3(0.,1.31,0.);
          vec3 q = center - plantFocus - vec3(0.,1.31,0.);
          float along = clamp(dot(q,eye) / max(.05, dot(eye,eye)),0.,1.);
          float separation = length(q - eye*along);
          float extent = bundle.w * length(plantMatrix[1].xyz);
          vCluster = smoothstep(extent+.435,extent+.595,separation);
        }
        #include <project_vertex>
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_pars_fragment>',
        THREE.ShaderChunk.color_pars_fragment.replace('varying vec4 vColor', 'centroid varying vec4 vColor')
      )
      .replace('#include <common>', '#include <common>\nvarying float vFirefly;\nvarying float vLeaf;')
      // 正反两面共享透光的叶片颜色，树干与果实的外表面仍按原法线着色。
      .replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')
      )
      .replace(
        '#include <opaque_fragment>',
        `
        outgoingLight += diffuseColor.rgb * vFirefly;
        if (vLeaf > .001) {
          vec3 viewDir = normalize(vViewPosition);
          float rim = 1. - abs(dot(normal,viewDir));
          float facing = .18;
          #if NUM_DIR_LIGHTS > 0
            facing += .82 * smoothstep(-.5,.65,-dot(viewDir,directionalLights[0].direction));
          #endif
          vec3 transmitted = diffuseColor.rgb * vec3(1.37,1.06,.53) + vec3(.064,.061,.014);
          outgoingLight += transmitted * vLeaf * (.047 + rim*rim*(.17+.28*facing));
        }
        #include <opaque_fragment>
      `
      )
  }
  clearSight(material, wind.plantFocus, tall ? 1 : 0, 'isle-flora-8')
  return material
}

function transform(p: Plant, matrix: THREE.Matrix4) {
  matrix.makeRotationY(p.yaw)
  const e = matrix.elements
  e[0] *= p.scale
  e[2] *= p.scale
  e[5] *= p.scale
  e[8] *= p.scale
  e[10] *= p.scale
  matrix.setPosition(p.x, p.y, p.z)
}

/** 同一品种略有冷暖和明度变化，保留花心和白花固有色。 */
function tint(p: Plant, kind: PlantKind, color: THREE.Color) {
  const rnd = random((p.seed * 61441 + 1033 + p.x * 1234 + p.z * 425) >>> 0)
  const a = rnd(),
    b = 0.83 + rnd() * 0.38
  if (kind === 'daisy' || kind === 'lily' || kind === 'blue') {
    color.setRGB(1, 0.95 + 0.09 * a, 1 - a * 0.13).multiplyScalar(0.94 + 0.13 * b)
  } else {
    color.setRGB(0.71 + a * 0.51, 0.95 + 0.1 * rnd(), 1.21 - 0.54 * a).multiplyScalar(b)
  }
}

type Repack = (x: number, z: number, view: PlantView) => void

/** 每株的变换和色差只求一次。重排时复用预分配的矩阵与颜色缓存。 */
function instanceData(kind: PlantKind, plants: Plant[]) {
  const matrix = new THREE.Matrix4(),
    color = new THREE.Color()
  const source = new Float32Array(plants.length * 19)
  for (let i = 0; i < plants.length; ++i) {
    transform(plants[i], matrix)
    tint(plants[i], kind, color)
    matrix.toArray(source, i * 19)
    color.toArray(source, i * 19 + 16)
  }
  return source
}

function layer(
  count: number,
  geometry: THREE.BufferGeometry,
  surface: THREE.MeshLambertMaterial,
  depth?: THREE.MeshDepthMaterial
) {
  const mesh = new THREE.InstancedMesh(geometry, surface, count)
  mesh.receiveShadow = true
  mesh.castShadow = !!depth
  mesh.customDepthMaterial = depth
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  // 由视锥筛选实际提交的实例，避免裁剪球停留在上一处景观。
  mesh.frustumCulled = false
  mesh.setColorAt(0, new THREE.Color())
  mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage)
  mesh.count = 0
  return mesh
}

function append(mesh: THREE.InstancedMesh, source: Float32Array, j: number) {
  const slot = mesh.count++
  const matrices = mesh.instanceMatrix.array,
    colors = mesh.instanceColor!.array
  for (let k = 0; k < 16; ++k) matrices[slot * 16 + k] = source[j + k]
  for (let k = 0; k < 3; ++k) colors[slot * 3 + k] = source[j + 16 + k]
}

function upload(mesh: THREE.InstancedMesh) {
  mesh.visible = mesh.count > 0
  if (!mesh.visible) return
  const color = mesh.instanceColor!
  color.clearUpdateRanges()
  color.addUpdateRange(0, mesh.count * 3)
  color.needsUpdate = true
  mesh.instanceMatrix.clearUpdateRanges()
  mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
  mesh.instanceMatrix.needsUpdate = true
}

/** 树干和树冠始终成套提交，保留近处镜头外的树，防止它们在山坡投下的阴影消失。 */
function grove(
  root: THREE.Group,
  kind: TreeKind,
  list: Plant[],
  material: THREE.MeshLambertMaterial,
  depth: THREE.MeshDepthMaterial,
  low: boolean,
  packs: Repack[]
) {
  const count = low ? 1 : kind === 'oak' ? 3 : 2
  const subsets: Plant[][] = Array.from({ length: count }, () => [])
  for (const p of list) {
    const variant = Math.abs(Math.round(p.seed * 179 + p.x * 7.61 + p.z * 12.17)) % count
    subsets[variant].push(p)
  }
  subsets.forEach((batch, variant) => {
    if (!batch.length) return
    const mesh = layer(batch.length, tree(kind, variant, low), material, depth)
    mesh.name = { oak: '海橡林', pine: '青针松', palm: '椰影', dead: '枯木' }[kind]
    const source = instanceData(kind, batch)
    root.add(mesh)
    packs.push((x, z, view) => {
      mesh.count = 0
      for (let j = 0; j < source.length; j += 19) {
        const px = source[j + 12],
          py = source[j + 13],
          pz = source[j + 14],
          scale = source[j + 5]
        const d2 = (px - x) * (px - x) + (pz - z) * (pz - z)
        if (d2 > 43 * 43 && !view.visible(px, py + scale * 3, pz, scale * 4.84)) continue
        append(mesh, source, j)
      }
      upload(mesh)
    })
  })
}

// 分级使用半径以主角为中心，最外层在被删去前已收入地面。
const distance: Record<GroundKind, [number, number]> = {
  grass: [0, 27],
  daisy: [16, 43],
  lily: [17, 44],
  blue: [17, 39],
  reed: [0, 53],
  fern: [14, 35],
  bush: [22, 71],
}
// 低画质保留每棵树及其碰撞位置，主要削减轮廓内的枝叶和远处草花。
const lowDistance: Record<GroundKind, [number, number]> = {
  grass: [0, 15],
  daisy: [8, 24],
  lily: [8, 25],
  blue: [8, 23],
  reed: [0, 29],
  fern: [0, 22],
  bush: [0, 37],
}
const label: Record<GroundKind, string> = {
  grass: '潮草',
  daisy: '珍珠菊',
  lily: '夕照百合',
  blue: '蓝花铃',
  reed: '晚汀香蒲',
  fern: '凤尾蕨',
  bush: '野灌木',
}

/** 地面上的花草还按距离分级，降低几十米外的花冠细节开销。 */
function carpet(root: THREE.Group, wind: Wind, kind: GroundKind, plants: Plant[], low: boolean): Repack {
  const [cut, far] = (low ? lowDistance : distance)[kind]
  const surface = plantMaterial(wind, far, kind === 'bush' || kind === 'reed')
  const patch = (fine: boolean) => {
    const depth = !low && fine ? plantDepth(wind, far) : undefined
    const mesh = layer(plants.length, meadow(kind, fine, low), surface, depth)
    mesh.name = label[kind] + (fine ? ' · 近' : ' · 远')
    root.add(mesh)
    return mesh
  }
  const main = patch(false)
  const near = cut > 0 ? patch(true) : null
  const source = instanceData(kind, plants)
  const radius = kind === 'bush' ? 1.31 : kind === 'reed' ? 1.11 : kind === 'grass' ? 0.42 : 0.82
  return (x, z, view) => {
    main.count = 0
    if (near) near.count = 0
    for (let j = 0; j < source.length; j += 19) {
      const px = source[j + 12],
        py = source[j + 13],
        pz = source[j + 14],
        scale = source[j + 5]
      const dx = px - x,
        dz = pz - z
      const d = dx * dx + dz * dz
      if (d >= (far + 1) * (far + 1)) continue
      const mesh = near && d < cut * cut ? near : main
      // 低角度月光能把坡后灌木的影子投到镜头里，近景投影层保留完整。
      if (!mesh.castShadow && !view.visible(px, py + radius * scale * 0.45, pz, radius * scale)) continue
      append(mesh, source, j)
    }
    upload(main)
    if (near) upload(near)
  }
}

export function createFlora(low = false) {
  const root = new THREE.Group()
  root.name = '岛上植被'
  const wind = windUniforms()
  const material = plantMaterial(wind)
  const depth = plantDepth(wind, 0)
  const beds = new Map<PlantKind, Plant[]>()
  const blooms: Bloom[] = []
  const covers: Repack[] = []
  const view = new PlantView()
  const bells: ReturnType<typeof bronzeBell>[] = []
  let prevX = 0,
    prevZ = 0
  let complete = false

  function plant(kind: PlantKind, x: number, y: number, z: number, scale: number, yaw: number, seed: number) {
    if (complete) throw new Error('植被已合批，请在合批前布置植株')
    if (low) {
      // 使用种子而非当前帧或视点抽稀，同一轮回以同样的疏密重生。
      const value = random((seed * 93167 + 829017) >>> 0)()
      const chance = kind === 'grass' ? 0.23 : kind === 'daisy' || kind === 'lily' || kind === 'blue' ? 0.19 : 0
      if (value < chance) return
    }
    if (kind === 'daisy' || kind === 'lily' || kind === 'blue') {
      const o = perch[kind],
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      blooms.push({
        x: x + scale * (o.x * c + o.z * s),
        y: y + o.y * scale,
        z: z + scale * (o.z * c - o.x * s),
        sway: o.sway * scale,
      })
    }
    if (!beds.has(kind)) beds.set(kind, [])
    beds.get(kind)!.push({ x, y, z, scale, yaw, seed })
  }

  function finish() {
    if (complete) return
    complete = true
    for (const [kind, plants] of beds) {
      if (kind === 'ancient') {
        const geometry = ancientTree()
        for (const p of plants) {
          const ancient = new THREE.Mesh(geometry, material)
          ancient.name = '风铃坡 · 六十年海橡'
          ancient.position.set(p.x, p.y, p.z)
          ancient.scale.setScalar(p.scale)
          ancient.rotation.y = p.yaw
          ancient.customDepthMaterial = depth
          ancient.castShadow = true
          ancient.receiveShadow = true
          const bell = bronzeBell(wind.plantFocus)
          bells.push(bell)
          ancient.add(bell.root)
          root.add(ancient)
        }
      } else if (kind === 'oak' || kind === 'pine' || kind === 'palm' || kind === 'dead') {
        grove(root, kind, plants, material, depth, low, covers)
      } else {
        covers.push(carpet(root, wind, kind, plants, low))
      }
    }
    for (const cover of covers) cover(prevX, prevZ, view)
    beds.clear()
  }

  function update(time: number, night: number, ring: number, focus: THREE.Vector3, camera?: THREE.Camera) {
    wind.plantClock.value.set(time, night)
    wind.plantFocus.value.copy(focus)
    for (const bell of bells) {
      const tree = bell.root.parent!
      const dx = focus.x - tree.position.x,
        dz = focus.z - tree.position.z
      bell.root.visible = dx * dx + dz * dz < 50 * 50
      if (bell.root.visible) bell.update(time, night, ring)
    }
    const dx = prevX - focus.x,
      dz = prevZ - focus.z
    if (view.refresh(camera) || dx * dx + dz * dz >= 0.64) {
      prevX = focus.x
      prevZ = focus.z
      for (const cover of covers) cover(prevX, prevZ, view)
    }
  }

  return { root, plant, finish, update, blooms }
}
