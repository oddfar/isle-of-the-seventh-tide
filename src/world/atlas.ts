import { anglingSites } from '../buildings/anglingSites'
import { curve, toWorld, type XZ } from '../engine/math'

export const HOUSE = { x: 8.6, z: -19.5, yaw: -1.04, y: 3.2 }
export const atHouse = (x: number, z: number) => toWorld(x, z, HOUSE.x, HOUSE.z, HOUSE.yaw)
export const LAKE = { x: 36.5, z: -16, rx: 9.4, rz: 7.8, y: 2.45 }
export const TREE: XZ = [4.1, -2.35]
export const PIER: XZ = [-4.6, -12.7]
export const PIER_YAW = -0.57
export const atPier = (x: number, z: number) => toWorld(x, z, PIER[0], PIER[1], PIER_YAW)
export const terrainSites = {
  start: [0, 0],
  coconut: [0.45, -1.78],
  bell: [2.9, -2.05],
  granny: [1.28, -7.65],
  fish: [-7.65, 10.1],
  fire: [2.4, 14.15],
  brush: [10.5, 15.6],
  shore: [-1.12, 21.3],
  meet: [1.85, -5.15],
  trust: [3.15, -8.7],
  woman: [-0.18, -8.4],
  door: atHouse(0, 3.47),
  indoor: atHouse(0, -0.62),
  desk: atHouse(2.35, 0.43),
  cape: atHouse(-2.17, -1.65),
  timber: [-3.6, -13.6],
  plank: [17.6, -20.6],
  jetty: PIER,
  boat: atPier(-9.45, 2.38),
  drift: atPier(-5.4, 1.93),
  ashore: [79.8, -32.9],
  note: [62, -42],
  left: [55, -52.5],
  right: [69.15, -52.5],
  lighthouse: [24, -55.5],
  shrine: [51, 5],
  wreck: [30, 39],
  stall: [74, 6],
  fisher: [73.1, 8.85],
  moor: [87.33, 3.8],
  girl: [44.8, -10.35],
  grave: [42.4, -40],
  mirror: [27.2, -15.1],
  bottle: [11.4, 34.8],
  logbook: [29.08, 39.05],
  lens: [83.7, -7.4],
  scarf: [13.7, -36.1],
  shrineBell: [51, 8.1],
  lightDoor: [24, -52.45],
  token: [59, 27],
  oath: [4.9, -27.65],
  hatch: [23.65, -1.34],
  dock: atPier(-8.1, 0),
  overlook: [66.4, -16.7],
  stones: [41, 18.5],
  cove: [82.45, 16.4],
} as const satisfies Record<string, XZ>
// 鹿径沿已经清好的小路经过。将这些路标另列，保留林木和山石的随机种子顺序。
export const locations = {
  ...terrainSites,
  angleBay: [anglingSites.bay.x, anglingSites.bay.z],
  angleLake: [anglingSites.lake.x, anglingSites.lake.z],
  angleEast: [anglingSites.east.x, anglingSites.east.z],
  deerGrove: [9.06, -0.27],
  deerPost: [20.41, -0.14],
  deerWind: [33.05, 2.35],
  deerLake: [45.93, -7.21],
} as const satisfies Record<string, XZ>
export type Site = keyof typeof locations

/** 海岸由实走轮廓定义。北岬是岩墙，南岸和东侧林海隔出两片沙湾。 */
export const coast = curve(
  [
    [-9, -1],
    [-7.4, -7.2],
    [-5.95, -13.1],
    [-3.25, -16.5],
    [-2.4, -22.3],
    [1, -27],
    [2, -32.8],
    [7, -37.4],
    [11, -45],
    [11.8, -56],
    [18, -63.7],
    [27, -65.8],
    [36, -61],
    [43, -58],
    [50, -61.4],
    [58, -65],
    [70, -63.5],
    [75, -58.1],
    [83, -56.4],
    [86.4, -49],
    [91.3, -43.1],
    [88, -36.8],
    [82.5, -31.6],
    [83.2, -26.4],
    [91.2, -20.4],
    [93, -12.1],
    [86.5, -7],
    [83.9, 3.8],
    [89.45, 13.3],
    [87.6, 21],
    [82.3, 25.2],
    [81.5, 32.4],
    [71.8, 38.8],
    [61, 38],
    [55.6, 45],
    [45.7, 47.5],
    [37.4, 44.5],
    [30, 44.3],
    [24.6, 49.25],
    [16, 45.55],
    [13.3, 39.3],
    [6.8, 36.1],
    [2, 30],
    [-3.2, 26.8],
    [-7.25, 18.3],
    [-9.9, 15.2],
    [-8.65, 9.3],
    [-11.4, 4.7],
  ],
  3,
  true
)

export const routes: { line: XZ[]; width: number }[] = []
function lane(width: number, ...points: XZ[]) {
  routes.push({ width, line: curve(points, 5) })
}
const L = locations
lane(1.11, [-1.4, 4], L.start, [0.55, -3], [1.45, -6], [1.86, -9.6], [3.5, -12.1], [5.12, -13.3], L.door)
lane(0.84, [2.22, -10.54], [0.46, -11.68], [-1.52, -12.52], L.jetty)
lane(0.86, [-1.4, 4], [-2.4, 7], [-0.46, 10.55], L.fire, [1.8, 16.3], L.shore)
lane(0.66, [-2.4, 7], [-4.8, 8.35], L.fish)
lane(
  0.89,
  L.fire,
  L.brush,
  [11.62, 17.44],
  [16.4, 20],
  [23.65, 30],
  [31.74, 32.01],
  [33.6, 36.4],
  [33.073, 39.892],
  [31.2, 39.3],
  L.logbook
)
lane(0.62, [16.4, 20], [15.67, 28.22], L.bottle)
lane(0.86, [1.32, -1.8], [3.1, 0.92], [8.44, -0.15], [14.2, 2.1], [20.4, -0.14], [31, 3.5], [44, 7.77], L.shrineBell)
lane(
  0.85,
  [5.12, -13.3],
  [9.6, -11.26],
  [13.2, -11.54],
  [18.2, -17],
  L.plank,
  [16.47, -27.16],
  L.scarf,
  [16.7, -44.3],
  L.lightDoor
)
lane(0.63, [16.47, -27.16], [11.2, -29.3], L.oath)
lane(0.73, [14.2, 2.1], [15.2, -3.3], [13.2, -11.54])
lane(0.9, [18.2, -17], [23, -17.1], L.mirror)
lane(0.8, L.lightDoor, [30.44, -48.65], [35, -42.75], [42.4, -38.6], [52, -42.75], L.note)
lane(1.02, L.ashore, [75, -33.5], [69.1, -36.32], [64.3, -36.7], [62, -39.4], L.note)
lane(0.94, L.note, [60, -45.42], [56.7, -48.2], L.left, [52.7, -56.2])
lane(0.94, L.note, [64, -45.42], [67.3, -48.2], L.right, [71.3, -56.2])
lane(0.78, [35, -42.75], [30, -35.52], [30.5, -29.3], [24.6, -25.92], [23, -17.1])
lane(0.91, [30.5, -29.3], [41, -28.8], [49.3, -24.3], [51.3, -14.5], L.girl)
lane(0.68, L.girl, [43, -3.8], [31, 3.5])
lane(0.79, [51.3, -14.5], [53.5, -6.8], [58, 3.3], [56, 6.6], L.shrineBell)
lane(0.89, [49.3, -24.3], [58.8, -23], [62, -27.45], [62, -39.4])
lane(0.85, [62, -27.45], [69.6, -22.6], L.overlook, [68.43, -11.31], [66.6, -2.36], [70.6, 6.75], L.fisher)
lane(0.77, L.fisher, [78.13, 7.79], [80.46, 4.14], [81.71, 3.8])
lane(0.67, [68.43, -11.31], [75, -9.87], L.lens)
lane(0.66, L.fisher, [78.9, 11.44], L.cove)
lane(0.93, L.fisher, [68.9, 11], [58.4, 15.3], [52.8, 12.4], L.shrineBell)
lane(0.78, [23.65, 30], [31.9, 26.5], L.stones, [49.4, 23.2], L.token, [60.2, 20.8], [58.4, 15.3])
lane(0.74, L.stones, [39, 13], [44, 7.77])
lane(0.66, [20.4, -0.14], [24.5, 9.75], [16.4, 20])

export const districts: [string, XZ, number][] = [
  ['风铃坡', L.bell, 10],
  ['旧栈桥', L.dock, 10],
  ['红瓦药舍', [HOUSE.x, HOUSE.z], 11],
  ['白沙湾', L.fish, 10],
  ['眠潮滩', L.shore, 12],
  ['粉贝林', [12, 16], 13],
  ['折桅湾', L.wreck, 15],
  ['潮音石阵', L.stones, 15],
  ['归鸟岬', L.lighthouse, 18],
  ['红线岭', L.scarf, 15],
  ['停针湖', [LAKE.x, LAKE.z], 17],
  ['无姓冢', L.grave, 14],
  ['双岔林', L.note, 18],
  ['失物滩', L.ashore, 12],
  ['风车垭', L.overlook, 15],
  ['潮神社', L.shrine, 13],
  ['旧鱼市', L.stall, 15],
  ['星砂礁', L.lens, 10],
  ['望乡台', L.token, 15],
  ['月螺汀', L.cove, 14],
  ['青萝径', [21, 1], 13],
]
export function district(x: number, z: number) {
  let best = Infinity,
    label = '孤魂岛'
  for (const [name, [a, b], r] of districts) {
    const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r)
    if (d < best) {
      best = d
      label = name
    }
  }
  return label
}
