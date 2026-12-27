import * as T from 'three'
import { createAfterStation } from '../../src/buildings/afterstation'
import { type Point, pi } from '../../src/buildings/workshop'
import { createConductor } from '../../src/actors/conductor'
import { RailRoom } from '../../src/rail/room'
import { type Stop, type RailState, initialStation } from '../../src/rail/trip'
import { type RailLine } from '../../src/rail/lines'
import { defaults } from '../../src/story/storage'

const params = new URLSearchParams(location.search)
const low = params.has('low')
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#rail')!,
  preserveDrawingBuffer: true,
  antialias: !low,
})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = !params.has('noshadow')
renderer.shadowMap.type = T.PCFShadowMap
const start = performance.now()
const station = createAfterStation(low)
const init = performance.now() - start
const room = new RailRoom(renderer, station, createConductor(), low)
const { scene, camera, hero } = room
type Shot = {
  stop?: Stop
  pos?: [number, number]
  facing?: number
  pitch?: number
  range?: number
  at?: number
  seconds?: number
  view?: number
  open?: boolean
  cue?: RailLine
  hidden?: boolean
  custom?: [Point, Point, number]
  data?: Record<string, unknown>
  state?: Partial<RailState>
  frames?: number
  raise?: boolean
}
const portrait = innerWidth < innerHeight
const poses: Record<string, Shot> = {
  初见: {},
  站房: { pos: [0, 1.39], facing: pi, custom: [[3.9, 4.173, -0.121], [-6.998, 1.45, 9.341], 43], hidden: true },
  正庭: { pos: [0, 4], facing: pi, custom: [[0.53, 2.214, 0.38], [0, 2.238, 10.48], 51] },
  屋前: { pos: [-5.171, 7], facing: -2.276, custom: [[-3.143, 1.811, 4.766], [-7.563, 1.369, 10.51], 46] },
  售票: { stop: 'ticket', facing: pi },
  乔姨: { stop: 'ticket', facing: pi, cue: { who: '乔姨', words: '检票' } },
  剪票: { stop: 'ticket', facing: pi, cue: { who: '乔姨', words: '检票', cue: 'punch' }, at: 1.55 },
  剪票反拍: { stop: 'ticket', facing: pi, cue: { who: '许汐', words: '早' } },
  花房: { pos: [3.238, 6.389], facing: 2.278, custom: [[2.229, 2.556, 3.567], [7.267, 1.857, 10.777], 45] },
  热茶: { stop: 'tea', facing: pi },
  茶香: { stop: 'tea', facing: pi, hidden: true, custom: [[7.235, 1.413, 9.351], [7.534, 1.069, 11.154], 45] },
  麦径: { stop: 'wheat', facing: pi },
  田野: { stop: 'wheat', facing: 0, cue: { who: '许汐', words: '风' } },
  麦田归来: { pos: [0.276, 22.083], facing: 0, custom: [[0.235, 3.842, 24.019], [0.153, 1.137, 11.918], 48] },
  邮筒: { stop: 'mail', facing: -2.944, custom: [[-2.219, 1.41, 7.043], [-3.293, 0.996, 9.374], 39], hidden: true },
  旅客: { stop: 'bench', facing: pi },
  候车: { stop: 'clock', facing: -0.231, custom: [[-2.33, 2.14, 6.344], [-8.37, 1.716, 1.526], 49] },
  寄放: { stop: 'case', facing: 0, custom: [[-1.28, 1.077, 3.65], [-3, 0.61, 2.614], 37], hidden: true },
  迟钟: { stop: 'clock', facing: 0, custom: [[-4.156, 2.853, 4.181], [-5.65, 2.763, 1.052], 43], hidden: true },
  站牌: { stop: 'sign', facing: 0, custom: [[5.125, 1.728, 4.826], [3.611, 1.434, 0.896], 44], hidden: true },
  临别: { stop: 'board', facing: 0, cue: { who: '列车广播', words: '上车' } },
  踏板: { stop: 'board', facing: 0 },
  车内: {
    stop: 'aisle',
    facing: -pi * 0.5,
    custom: [[2.941, 1.521, -3.249], [-3.719, 1.187, -2.841], 60],
    hidden: true,
  },
  门厅: { stop: 'aisle', facing: pi, custom: [[0.121, 1.411, -4.034], [0.31, 1.408, 0.913], 62], hidden: true },
  座位: { stop: 'seat', facing: pi, cue: { who: '许汐', words: '就坐' } },
  行李: { stop: 'bag', facing: 0, pitch: 0.16 },
  餐车: { stop: 'diner', facing: 0, pitch: 0.084 },
  餐车全貌: {
    stop: 'diner',
    facing: 0,
    custom: [[-11.151, 1.581, -3.087], [-19.747, 1.084, -3.034], 61],
    hidden: true,
  },
  尾窗: { stop: 'tail', facing: -pi * 0.5 },
  车头: { stop: 'engine', facing: 0.42, cue: { who: '许汐', words: '你好', cue: 'wave' } },
  车头正面: { pos: [15.294, 1.18], facing: 0, custom: [[22.496, 1.519, 4.681], [12.058, 1.103, -3.471], 48] },
  大景: { pos: [0.064, 4.839], facing: 0, custom: [[21.448, 12.58, 23.338], [-2.263, 1.079, 3.365], 43] },
  俯瞰: { pos: [0, 6], facing: pi, custom: [[-14.243, 17.738, -18.663], [0.41, 1.272, 6.634], 46] },
  屋后: { pos: [-3.038, 17.949], facing: -0.342, custom: [[-2.81, 2.644, 19.271], [-7.11, 2.012, 13.314], 52] },
  车内反拍: { pos: [-6.377, -3], facing: pi * 0.5, custom: [[-8.441, 1.68, -3.231], [2.179, 1.023, -3], 58] },
  身高线: { stop: 'sign', cue: { who: '站台', words: '膝盖' } },
  寄语: { stop: 'sign', cue: { who: '站台', words: '题字' } },
  椅背: { stop: 'bench', cue: { who: '许汐', words: '刻字' } },
  行李条: { stop: 'case', cue: { who: '行李条', words: '拾得' } },
  六月七日: { stop: 'case', cue: { who: '行李条', words: '打开', cue: 'glass' }, frames: 11 },
  明信片: { stop: 'mail', cue: { who: '站台', words: '寄一张' } },
  昨天: { stop: 'mail', cue: { who: '站台', words: '寄出' }, state: { reply: 2 } },
  赊账: { stop: 'tea', cue: { who: '站台', words: '茶钱' } },
  冷热: { stop: 'tea', cue: { who: '站台', words: '杨梅茶' } },
  欠条: { stop: 'tea', cue: { who: '站台', words: '欠条' }, state: { seen: ['tea'] } },
  许汐: { stop: 'seat', cue: { who: '许汐', words: '座位' }, state: { checked: true } },
  斗篷: { stop: 'seat', cue: { who: '许汐', words: '座位' }, state: { checked: true }, data: { pair: true } },
  帽檐: { stop: 'bag', cue: { who: '站台', words: '帽' } },
  食谱: { stop: 'diner', cue: { who: '菜单', words: '菜单' } },
  车尾窗: { stop: 'tail', cue: { who: '车窗', words: '来路' } },
  汽笛: { stop: 'engine', cue: { who: '站台', words: '蒸汽', cue: 'rustle' }, frames: 10 },
  寄语近: {
    stop: 'sign',
    hidden: true,
    custom: [[3.856, 1.246, portrait ? -1.287 : -0.686], [3.681, 1.065, 0.822], portrait ? 72 : 43],
  },
  旧箱近: { stop: 'case', hidden: true, custom: [[-2.423, 0.492, 3.664], [-2.762, 0.353, 2.77], portrait ? 59 : 38] },
  月历近: {
    stop: 'case',
    hidden: true,
    custom: [[-2.518, 1.099, 3.273], [-2.676, 0.421, 2.645], portrait ? 63 : 42],
    state: { seen: ['case'] },
    frames: 11,
  },
  车票近: {
    stop: 'board',
    hidden: true,
    custom: [[0.873, 1.482, -0.138], [1.365, 1.257, -1.333], portrait ? 57 : 36],
  },
  车尾近: {
    stop: 'tail',
    hidden: true,
    custom: [[-24.421, 1.49, -3.164], [-26.117, 1.422, -2.962], portrait ? 75 : 45],
  },
  茶香近: {
    stop: 'tea',
    hidden: true,
    custom: [[7.331, 1.473, portrait ? 9.015 : 9.487], [7.405, 1.083, 11.021], portrait ? 71 : 46],
  },
  菜单近: {
    stop: 'diner',
    hidden: true,
    custom: [[-15.17, 1.562, portrait ? -2.116 : -2.611], [-15.283, 1.394, -4.067], portrait ? 71 : 48],
  },
  明信近: {
    stop: 'mail',
    hidden: true,
    custom: [[-3.13, 1.447, 8.794], [-3.052, 1.047, 9.233], portrait ? 67 : 44],
    state: { reply: 2 },
  },
  椅字近: {
    stop: 'bench',
    hidden: true,
    custom: [[-8.976, 1.037, 2.982], [-9.078, 0.804, 4.031], portrait ? 68 : 32],
  },
  杨梅旅途: { view: 3, seconds: 19.832, state: { seen: ['tea'] }, open: true },
  杨梅关窗: { view: 2, seconds: 19.832, state: { seen: ['tea'] } },
  杨梅开窗: { view: 2, seconds: 19.832, state: { seen: ['tea'] }, open: true },
  杨梅窗边: { view: 1, seconds: 31.29, state: { seen: ['tea'] }, open: true },
  扶窗起: { view: 2, seconds: 0, state: { seen: ['tea'] }, raise: true, frames: 7 },
  扶窗中: { view: 2, seconds: 0, state: { seen: ['tea'] }, raise: true, frames: 16 },
  扶窗落: { view: 2, seconds: 0, state: { seen: ['tea'] }, raise: true, frames: 26 },
}
for (const [i, name] of ['窗边', '侧颜', '窗外', '车前', '车尾'].entries()) {
  for (const [suffix, seconds] of Object.entries({
    停靠: 0,
    出站: 4.26,
    乡野: 12.38,
    途中: 26.78,
    入夜: 42.17,
    夜色: 56.652,
    到站: 64,
  })) {
    poses[name + suffix] = { view: i + 1, seconds, open: seconds > 4 }
  }
}
for (const name of ['鹿角', '麻雀'])
  for (const frames of [0, 4, 7, 10, 14, 16, 19, 23, 27, 31, 37, 48]) {
    poses[name + frames] = { stop: 'wheat', facing: 0, cue: { who: '站台', words: name }, frames }
    poses[name + '近' + frames] = {
      ...poses[name + frames],
      hidden: true,
      custom:
        name === '鹿角'
          ? [[-2.852, 1.158, 20.893], [-2.978, 1.372, 24.109], portrait ? 36.5 : 23.4]
          : [[1.786, 0.387, 18.112], [1.777, 0.158, 19.354], portrait ? 61.5 : 28.2],
    }
  }
for (const [i, eye] of [
  [3.52, 1.289, -2.208],
  [3.58, 1.353, -2.455],
  [3.57, 1.284, -1.967],
  [3.557, 1.325, -1.869],
  [3.566, 1.349, -2.641],
].entries()) {
  poses['试坐' + i] = { view: 2, seconds: 0, custom: [eye as Point, [2.311, 1.201, -2.134], 41] }
  poses['试乘' + i] = { view: 2, seconds: 29.2, open: true, custom: [eye as Point, [2.311, 1.201, -2.134], 41] }
  poses['试座' + i] = {
    stop: 'seat',
    hidden: true,
    custom: [[3.321, 1.288, -3 - 0.23 * i], [2.329, 0.853, -2.143], 47],
  }
}
for (const [i, eye] of [
  [3.302, 1.354, -0.777],
  [2.965, 1.288, -0.814],
  [2.943, 1.347, -0.59],
].entries())
  poses['倚窗' + i] = { view: 3, seconds: 32.7, open: true, custom: [eye as Point, [2.306, 1.224, -2.127], 41] }
function render(name: string) {
  const q = poses[name]
  const state: RailState = {
    anchor: initialStation(),
    checked: !!q.view,
    seen: [],
    stage: q.view ? (q.seconds ? 'travel' : 'seated') : 'walk',
    seconds: q.seconds ?? 0,
    view: q.view ?? 0,
    open: !!q.open,
    reply: 0,
  }
  if (q.stop || q.pos) {
    const [x, z] = q.pos ?? station.locations[q.stop!]
    const facing = q.facing ?? 0
    Object.assign(state.anchor, { x, z, facing, heading: facing, pitch: q.pitch ?? 0.114, range: q.range ?? 4.29 })
  }
  Object.assign(state, q.state)
  room.bind(state, defaults())
  station.root.userData.pair = false
  if (q.cue) room.speak(q.stop, q.cue)
  if (q.at) room.actionTime = q.at
  if (q.data) Object.assign(station.root.userData, q.data)
  room.render(1 / 60)
  if (q.raise) room.openPane()
  if (q.frames) for (let i = 0; i < q.frames; i++) room.render(1 / 15)
  if (q.custom) {
    const [eye, aim, fov] = q.custom
    camera.position.set(...eye)
    camera.lookAt(...aim)
    camera.fov = fov
    camera.updateProjectionMatrix()
    if (q.hidden) {
      hero.root.visible = false
      room.shadow.mesh.visible = false
    }
    renderer.render(scene, camera)
  } else if (!q.cue) {
    room.render(1 / 15)
  }
  return [renderer.info.render.calls, renderer.info.render.triangles]
}
function cost(n = 240) {
  const start = performance.now()
  for (let i = 0; i < n; i++) station.update(i / 60, 1 / 60, 0.17)
  const elapsed = (performance.now() - start) / n
  const objects: Array<[string, number]> = []
  station.root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry
    const instances =
      o instanceof T.InstancedMesh ? o.count : g instanceof T.InstancedBufferGeometry ? g.instanceCount : 1
    const n = ((g.index?.count ?? g.attributes.position.count) / 3) * instances
    objects.push([o.name, n])
  })
  return { init, elapsed, low, objects }
}
Object.assign(window, { room, station, poses, render, cost })
render('初见')
