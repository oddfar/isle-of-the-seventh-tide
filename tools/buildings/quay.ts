import * as T from 'three'
import { Island } from '../../src/world/island'
import { fresh, type Climate } from '../../src/story/model'
import { vistas } from '../../src/story/stroll'
import { Cinema } from '../../src/engine/cinema'
import { locations as L, atHouse, atPier, type Site } from '../../src/world/atlas'
import { surface } from '../../src/world/terrain'
import { toWorld, toLocal, type XZ } from '../../src/engine/math'
import type { Point } from '../../src/buildings/workshop'

const island = new Island(document.querySelector('canvas')!, location.search.includes('low'))
const { rig, player, renderer, camera } = island
const cinema = new Cinema(island)
const stall = island.built.get('stall')!.root
const cottage = island.built.get('cottage')!.root
const pier = island.built.get('pier')!.root
const eastern = island.scene.children.find((o) => o.name === pier.name && o !== pier)!
const skiff = island.built.get('boat')!.root
const center = L.stall
const atMarket = (x: number, z: number) => toWorld(x, z, ...center, 0.15)
const toMarket = (x: number, z: number) => toLocal(x, z, ...center, 0.15)
const stroll = vistas.find((v) => v.name === '旧鱼市')!.anchor
type Pose = {
  p?: XZ
  target?: XZ
  yaw?: number
  pitch?: number
  range?: number
  phase?: number
  site?: Site
  eye?: Point
  focus?: Point
  fov?: number
  area?: '木屋' | '栈桥' | '小船' | '东岸' | '潮祠' | '灯塔' | '沉船' | '风车' | '柴棚'
  climate?: Climate
  lamp?: boolean
  time?: number
  empty?: boolean
  taken?: boolean
}
const walk = (u: number, v: number, x: number, z: number, pitch = 0.103, range = 4.29): Pose => ({
  p: atMarket(u, v),
  target: atMarket(x, z),
  pitch,
  range,
})
const sight = (eye: Point, focus: Point, fov = 43, p?: XZ): Pose => ({ eye, focus, fov, p })
const other = {
  潮祠: island.built.get('shrine')!.root,
  灯塔: island.built.get('lighthouse')!.root,
  沉船: island.built.get('wreck')!.root,
  风车: island.built.get('windmill')!.root,
  柴棚: island.built.get('shed')!.root,
}
function visit(area: keyof typeof other, eye: Point, focus: Point, fov = 43, lamp = false): Pose {
  const { position, rotation } = other[area]
  const p = toWorld(area === '沉船' ? 2.97 : 0, area === '沉船' ? 0.028 : 3.853, position.x, position.z, rotation.y)
  return { area, eye, focus, fov, lamp, p }
}
const poses: Record<string, Pose> = {
  祠前: visit('潮祠', [1.971, 2.14, 6.627], [0, 1.691, 0.032], 37),
  祠灯: visit('潮祠', [0.721, 1.624, 3.012], [0, 1.473, -0.046], 42),
  祠侧: visit('潮祠', [-3.223, 2.534, 2.774], [-0.663, 1.623, 0.201], 45),
  塔口: visit('灯塔', [1.036, 1.879, 6.377], [0, 1.424, 2.011], 48),
  灯座: visit('灯塔', [-1.325, 1.767, 4.35], [-1.116, 1.424, 2.163], 44),
  修塔: visit('灯塔', [-2.441, 1.667, 6.329], [0, 1.321, 2.311], 53, true),
  归鸟: visit('灯塔', [9.42, 6.997, 22.64], [0, 7.83, 1.514], 48, true),
  折桅: visit('沉船', [8.142, 4.009, 3.346], [0, 2.594, 0.046], 54),
  破口: visit('沉船', [3.424, 1.421, 0.564], [-0.668, 0.863, 0.337], 51),
  船板: visit('沉船', [0.917, 1.621, 1.211], [-0.735, 0.84, 0.811], 46),
  日记: visit('沉船', [0.466, 1.612, -0.03], [-0.822, 0.723, 0.391], 36),
  舱底: visit('沉船', [0.726, 1.648, -0.611], [-0.375, 0.865, 3.338], 58),
  船铭: visit('沉船', [1.551, 1.83, 9.264], [0, 1.643, 4.97], 41),
  后桅: visit('沉船', [-6.392, 3.215, 7.092], [0, 2.251, 0.063], 43),
  磨坊: visit('风车', [5.177, 3.16, 16.372], [0, 5.247, 0], 42),
  磨坊门: visit('风车', [1.531, 1.738, 6.447], [0, 1.361, 2.152], 45),
  门扣: visit('风车', [1.482, 1.214, 4.127], [0.181, 1.38, 2.39], 41),
  磨坊背: visit('风车', [-4.139, 2.312, -6.158], [0, 1.739, -0.614], 42),
  追风: visit('风车', [-4.553, 8.981, 7.486], [0, 6.91, 1.93], 55),
  柴棚: visit('柴棚', [2.863, 1.321, 4.513], [0.069, 1.152, 0], 41),
  柴堆: visit('柴棚', [-0.463, 1.514, 2.86], [0, 0.8, -0.091], 43),
  斧头: visit('柴棚', [1.712, 1.398, 2.152], [0.621, 0.773, 0.52], 50),
  散步: { p: [stroll.x, stroll.z], yaw: stroll.heading, pitch: stroll.pitch, range: stroll.range },
  看周: { p: [72.88, 10.557], target: L.fisher, site: 'fisher' },
  摸猫: walk(-3.23, 2.53, -2.81, 1.81, 0.264, 3.8),
  入市: walk(-5.3, 4, 0.28, 0.18),
  寻灯: walk(3.84, 2.47, -1.27, 1.49),
  赶海: walk(2.72, 5.21, 0, 0.98),
  下山: walk(-3.99, -1.12, -0.75, 1.41, 0.148, 4.24),
  向东: walk(1.7, 2.67, 4.92, 1.41, 0.12, 3.29),
  后院: walk(0.15, -2.19, 0.3, -5, 0.139, 3.3),
  看棚: walk(3.46, 1.49, 3.58, -1.12),
  全市: sight([1.854, 4.149, 10.812], [0, 1.044, -0.471], 40),
  市西: sight([-7.8, 4.313, 7.88], [0.269, 1.026, -0.722], 40),
  市东: sight([9.07, 5.23, 5.836], [0, 1.17, -0.851], 41),
  市北: sight([-0.572, 4.587, -9.346], [0, 1.07, -1.163], 48),
  市空: sight([0.573, 17.662, 0.888], [0.45, 0, 0], 48),
  市前: sight([-0.229, 2.082, 5.493], [0, 1.43, 0.33], 42),
  猫视: sight([-3.61, 0.376, 3.704], [-1.85, 0.778, 1.04], 48),
  摊内: sight([-0.471, 1.577, -0.59], [0.37, 0.838, 1.535], 49),
  摊面: sight([0.724, 1.89, 3.107], [0.563, 0.821, 1.069], 45),
  晒架: sight([-3.141, 1.756, 1.9], [-5.379, 1.68, -0.103], 47),
  舀汤: sight([2.785, 1.625, 2.424], [3.79, 1, -0.123], 45),
  看网: sight([0.08, 1.645, -1.52], [0.48, 1.31, -4.41], 51),
  借据: sight([1.107, 1.538, -3.067], [1.263, 1.403, -4.192], 43),
  后街: sight([-4.138, 2.025, -1.928], [0.2, 1.109, -3.516], 54),
  晒干: sight([-2.839, 1.653, -2.253], [-1.661, 1.314, -4.139], 48),
  蟹篓: sight([3.823, 1.814, 1.439], [3.837, 0.814, 0.142], 38),
  碗: sight([-2.847, 1.047, 0.79], [-1.659, 0.72, -0.161], 39),
  旧巷: sight([3.56, 1.52, -2.73], [-2.644, 1.413, -2.706], 54),
  码头望市: sight([8.18, 1.45, -1.96], [-0.65, 1.268, 0.53], 44),
  岸边望市: sight([7.87, 2.53, 7.42], [0.681, 1.39, -0.44], 44),
  登岛: { p: [0, 0], yaw: -0.007, pitch: 0.109, range: 4.29, empty: true },
  归家: { p: atHouse(2.6, 6.43), target: atHouse(0, 0), pitch: 0.049, range: 5.52 },
  入屋: { p: atHouse(0.12, 1.43), target: atHouse(0, 0), pitch: 0.182 },
  灶台: { ...sight([0.633, 1.82, 0.108], [2.65, 1.08, -1.586], 52, atHouse(0, 0.27)), area: '木屋' },
  全屋: { ...sight([0, 2.067, 2.473], [0, 1.09, -1.12], 68, atHouse(0, 0.2)), area: '木屋' },
  桌上: { ...sight([1.06, 1.843, 1.092], [2.402, 0.81, 0.429], 49, atHouse(0.744, 1.13)), area: '木屋' },
  左床: { ...sight([0.39, 1.712, 0.382], [-2.218, 0.593, -1.367], 48, atHouse(0.11, 0.141)), area: '木屋' },
  烟囱: { ...sight([-7.86, 5.029, 9.521], [-0.18, 4.178, -0.253], 41, atHouse(-2, 4.85)), area: '木屋' },
  烟羽: { ...sight([7.239, 7.678, 7.61], [1.24, 6.214, -0.805], 33, atHouse(-2, 4.85)), area: '木屋', time: 4.378 },
  烟侧: { ...sight([8.156, 5.375, -2.628], [2.12, 6.894, -1.295], 50, atHouse(2, 4.17)), area: '木屋', time: 8.953 },
  时钟: { ...sight([0.151, 1.718, -0.848], [0, 1.746, -2.725], 49, atHouse(0.2, -1)), area: '木屋' },
  药柜: { ...sight([1.764, 1.766, 0.317], [3.432, 1.531, 0.33], 49, atHouse(1, 0.414)), area: '木屋' },
  煎药: { ...sight([1.669, 0.981, -0.877], [2.356, 0.641, -2.088], 39, atHouse(1.02, -0.58)), area: '木屋' },
  吊壶: { ...sight([1.994, 1.074, -1.243], [2.438, 0.987, -2.071], 37, atHouse(1.14, -0.74)), area: '木屋' },
  草帽: { ...sight([-1.177, 1.517, 1.317], [-2.223, 1.789, 2.822], 39, atHouse(-0.527, 0.883)), area: '木屋' },
  房门: { ...sight([-1.237, 1.434, 2.174], [-2.219, 1.836, 2.775], 44, atHouse(-0.727, 1.82)), area: '木屋' },
  绳头: { ...sight([-11.918, 0.773, 2.089], [-9.842, -0.253, 0.659], 47, atPier(-7.3, 0)), area: '栈桥' },
  救生圈: { ...sight([-3.674, 0.37, -3.249], [-3.059, -0.111, -1.102], 41, atPier(-3, 0)), area: '栈桥' },
  右舷: visit('沉船', [0.564, 1.237, 0.291], [-0.97, 0.758, -1.753], 55),
  船桨: visit('沉船', [0.893, 1.651, -1.242], [-1.077, 0.994, -1.728], 43),
  木箱: visit('沉船', [0.727, 0.813, 0.45], [-0.849, 0.517, 0.29], 42),
  破帆: visit('沉船', [4.436, 2.813, 2.698], [-1.092, 2.38, -0.873], 45),
  舷旁: visit('沉船', [7.193, 3.682, 4.91], [0, 2.528, 0], 54),
  左船材: visit('沉船', [-4.381, 0.492, 0.708], [-2.057, 0.267, -0.802], 41),
  右船材: visit('沉船', [4.287, 0.539, 4.728], [1.796, 0.259, 2.381], 40),
  断桅绳: visit('沉船', [3.488, 2.119, 1.474], [-0.693, 2.392, -0.142], 56),
  磨坊牌: visit('风车', [0.35, 1.663, 3.661], [0, 1.339, 2.39], 41),
  磨坊灯: visit('风车', [2.971, 1.787, 3.627], [1.566, 2.08, 1.497], 44),
  归灯: visit('灯塔', [-3.553, 2.374, 4.863], [-1.556, 1.772, 1.949], 36, true),
  塔锚: visit('灯塔', [4.542, 1.512, 4.078], [1.861, 0.851, 1.912], 38, true),
  锚钩: visit('灯塔', [2.893, 0.162, 2.666], [1.861, 0.274, 1.908], 36, true),
  风车东: visit('风车', [4.168, 1.046, 4.238], [1.155, 0.917, 1.932], 42),
  破帆近: visit('沉船', [2.715, 3.463, -0.23], [-1.048, 3.478, -1.082], 48),
  龛内: visit('潮祠', [0.259, 1.552, 2.083], [0, 1.427, 0.126], 45),
  听铃: visit('潮祠', [0.375, 2.011, 2.751], [0.03, 1.956, 1.114], 38),
  沈灯: { ...sight([2.614, 2.38, -1.628], [-1.978, 1.27, 0.832], 64, atHouse(-1, 0.233)), area: '木屋' },
  入户: { ...sight([-0.32, 1.595, 4.195], [0.15, 1.455, -1.616], 53, atHouse(0, 4.1)), area: '木屋' },
  屋前: { ...sight([2.277, 2.713, 11.947], [0, 2.566, 0.901], 37, atHouse(0.11, 4.38)), area: '木屋' },
  归舟: { p: atPier(-5.4, 0), target: L.boat, pitch: 0.21 },
  海边: { p: atPier(-8.1, 0), target: L.boat, pitch: 0.49 },
  船近: { ...sight([-7.372, 1.748, 0.31], [-9.37, -0.335, 2.36], 48, atPier(-6.161, 0)), area: '栈桥' },
  栈桥: { ...sight([-11.537, 3.775, 7.354], [-6.479, 0.278, 1.636], 44, atPier(-7.3, 0)), area: '栈桥' },
  船头: { ...sight([-1.07, 1.344, -2.899], [0.072, 0.446, -1.286], 36, atPier(-7.3, 0)), area: '小船' },
  船尾: { ...sight([-1.323, 1.228, 3.74], [0.04, 0.338, 0.98], 41, atPier(-7.3, 0)), area: '小船' },
  船侧: { ...sight([-3.747, 0.914, 0.118], [0, 0.331, -0.072], 43, atPier(-7.3, 0)), area: '小船' },
  船舱: { ...sight([-0.183, 2.788, -0.624], [0, 0.131, 0.044], 52, atPier(-7.3, 0)), area: '小船' },
  钉眼: { ...sight([-0.029, 1.083, -0.058], [0.72, 0.202, -0.584], 38, atPier(-7.3, 0)), area: '小船' },
  泊位: { ...sight([-7.171, 1.53, 0.462], [-9.773, 0.059, 2.438], 44, atPier(-7.3, 0)), area: '栈桥' },
  临海: { ...sight([-8.034, 1.413, -6.372], [-5.999, 0.186, -0.88], 46, atPier(-5, 0)), area: '栈桥' },
  上桥: { ...sight([1.345, 1.368, -1.237], [-7.89, 0.731, 0.14], 46, atPier(-3, 0)), area: '栈桥' },
  栈桥东: { ...sight([-9.844, 0.846, -4.062], [-6.897, 0.184, -1.027], 48, atPier(-7, 0)), area: '栈桥' },
  东岸: { ...sight([-10.248, 2.571, -6.221], [-5.199, 0.46, -0.697], 42, L.moor), area: '东岸' },
  浮子: { ...sight([-7.195, 0.25, -4.235], [-7.816, -0.356, -1.484], 39, atPier(-7, 0)), area: '栈桥' },
  鱼篓: { ...sight([-2.579, 0.015, -4.039], [-2.475, -0.136, -1.231], 45, atPier(-3, 0)), area: '栈桥' },
  回望: { p: atPier(-9.557, 0), target: L.jetty, pitch: 0.115 },
}
for (const k of [
  '散步',
  '赶海',
  '寻灯',
  '全市',
  '市东',
  '市西',
  '市北',
  '市前',
  '看周',
  '旧巷',
  '看网',
  '借据',
  '后街',
  '归家',
  '入屋',
  '全屋',
  '桌上',
  '屋前',
  '归舟',
  '海边',
  '栈桥',
  '时钟',
  '灶台',
  '药柜',
  '煎药',
  '烟羽',
  '沈灯',
  '入户',
]) {
  poses[k + '夜'] = { ...poses[k], phase: 1 }
  poses[k + '夕'] = { ...poses[k], phase: 0.481 }
}
function draw({
  p,
  target,
  yaw,
  pitch = 0.136,
  range = 4.29,
  phase = 0,
  site,
  eye,
  focus,
  fov = 43,
  area,
  climate = 'clear',
  lamp,
  time = 12.636,
  empty,
  taken,
}: Pose) {
  const scene =
    area === '木屋'
      ? cottage
      : area === '栈桥'
        ? pier
        : area === '小船'
          ? skiff
          : area === '东岸'
            ? eastern
            : area
              ? other[area]
              : stall
  const feet = p ?? [stroll.x, stroll.z]
  const facing = yaw ?? (target ? Math.atan2(target[0] - feet[0], feet[1] - target[1]) : 0.93)
  const state = fresh()
  if (lamp) state.memory.clues.push('lamp')
  if (taken && area === '沉船') state.run.bag.push('boardWreck')
  state.run.stage = empty ? 'beach' : area === '木屋' ? 'gift' : 'roam'
  if (taken) state.run.flags.push('metFisher')
  island.sync(state, !!empty)
  cinema.set(site ? 'conversation' : 'play', site, site)
  player.teleport(feet, facing)
  rig.center(facing, pitch, true)
  rig.range = range
  island.phase = phase
  island.climate = climate
  island.time = time
  scene.updateMatrixWorld(true)
  island.framing = (dt) => {
    if (eye && focus) {
      rig.fadeBody = true
      camera.position.set(...eye).applyMatrix4(scene.matrixWorld)
      camera.lookAt(new T.Vector3(...focus).applyMatrix4(scene.matrixWorld))
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    } else cinema.update(dt)
  }
  island.update(1 / 60, true)
  const { calls, triangles } = renderer.info.render
  return [calls, triangles, ...player.pos.toArray().map((v) => +v.toFixed(2)), rig.fadeBody]
}
for (const name of [
  '船近',
  '船头',
  '船尾',
  '船侧',
  '船舱',
  '临海',
  '泊位',
  '回望',
  '上桥',
  '栈桥东',
  '东岸',
  '浮子',
  '鱼篓',
]) {
  poses[name + '夜'] = { ...poses[name], phase: 1 }
  poses[name + '夕'] = { ...poses[name], phase: 0.486 }
}
function render(name: string) {
  if (name in poses) return draw(poses[name])
  const m = name.match(/^(.*?)(取板|雨夜|雨|夜|夕|雾)$/)
  if (!m || !(m[1] in poses)) throw new Error('没有这个取景位置 ' + name)
  const mode = m[2]
  return draw({
    ...poses[m[1]],
    phase: mode.includes('夜') ? 1 : mode === '夕' ? 0.461 : 0.163,
    climate: mode.includes('雨') ? 'rain' : mode === '雾' ? 'mist' : 'clear',
    taken: mode === '取板',
  })
}
function around() {
  const sites = island.collision.all.flatMap((c) => {
    const loc = toMarket(c.x, c.z)
    if (!c.enabled || Math.abs(loc[0]) > 12 || Math.abs(loc[1]) > 11 || c.source === 'stall') return []
    return [[c.source, ...[...loc, c.minY - 1.95, c.maxY - 1.95, c.radius].map((v) => +v.toFixed(3))]]
  })
  return {
    sites,
    center: stall.position.toArray(),
    spawn: [...toMarket(stroll.x, stroll.z), surface(stroll.x, stroll.z)],
  }
}
Object.assign(window, { draw, render, poses, island, stall, around, atMarket, toMarket, cinema })
render('散步')
