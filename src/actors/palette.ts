import type { Group, Object3D } from 'three'

export type Kind = 'hero' | 'granny' | 'woman' | 'ghost' | 'fisher' | 'girl'

export type Expression = 'calm' | 'smile' | 'sad' | 'fear' | 'angry' | 'surprise'

export interface RibbonBlocker {
  x: number
  z: number
  radius: number
  base: number
  top: number
}

export interface ActorPose {
  dt: number
  time: number
  speed: number
  airborne: boolean
  vy: number
  turn: number
  night: number
  action?: string
  /** 当前演出动作从起点算起的秒数，可直接跳到指定镜头。 */
  actionTime?: number
  /** 两人同行时的共享牵手点，单位为世界坐标米。许汐伸右手，婆婆伸左手。 */
  handLink?: { x: number; y: number; z: number }
  /** 小满轻扶鹿角，使用世界坐标下的左掌心、右掌心，单位米。 */
  cuddle?: [{ x: number; y: number; z: number }, { x: number; y: number; z: number }]
  /** 许汐右手持物，掌心为世界米制坐标，三个方向向量使用角色自身坐标。 */
  parcel?: {
    at: { x: number; y: number; z: number }
    fingers: [number, number, number]
    palm: [number, number, number]
    bend: [number, number, number]
    grip: number
  }
  /** 寻灯号的实际角速度（弧度每秒）与船速（米每秒）。与船体更新共用这两个值。 */
  helm?: { turn: number; speed: number }
  /** 纸鸢展开量、侧倾（负左正右）、俯冲和上升气流强度。仅侧倾可取负值，其余均为 0 至 1。 */
  glide?: { open: number; bank: number; dive: number; lift: number }
  /** 逐浪垂钓各阶段由宿主计时。蓄力及张力取 0 至 1，横向偏移从 −1 到 1，正值朝自己的右手。 */
  angling?: {
    phase: 'ready' | 'cast' | 'wait' | 'hook' | 'reel' | 'land' | 'release'
    charge: number
    tension: number
    lean: number
    /** 当前是否收线。宿主提供累计转数时，松手可以精确停在摇柄当前位置。 */
    winding?: boolean
    turns?: number
  }
  /** 保存的归乡站检票状态。重新入站后，乔姨不会再拿着上一张车票。 */
  ticketChecked?: boolean
  /** 替潮时披风从许汐肩上移交给婆婆，传入同一个 0～1 的进度。 */
  homeCape?: number
  /** 七号客车车窗的开启程度，0～1，用于坐稳后保留窗外来风。 */
  windowOpen?: number
  /** 单独转头的偏航角，弧度制。正值朝自己的左侧看。 */
  lookYaw?: number
  /** 让递鱼、挥手等姿势与口型动画同时播放。 */
  speaking?: boolean
  /** 近景对话可显式指定表情。省略时随动作和昼夜变化。 */
  expression?: Expression
  /** 世界坐标下的落足平面高度，单位米。未传时按平地处理。 */
  ground?: (x: number, z: number) => number
  /** 供发带绕行的树干圆柱，使用场景世界坐标。 */
  blockers?: readonly RibbonBlocker[]
}

export interface Actor {
  root: Group
  handR: Group
  handL: Group
  /** 竹竿末端导线环的世界定位点。仅许汐垂钓时可见。 */
  rodTip?: Object3D
  update: (p: ActorPose) => void
}

export const metal = { gold: 0xe9a33e, shadow: 0x88451b, sun: 0xffdb77, shine: 0xfff1b3, bronze: 0xbd702c }
export const berry = { red: 0xf53338, light: 0xff5b46, dark: 0xa01831 }
export const ink = 0x20243c
export const boot = { rim: 0x3e2430, leather: 0x653c32, seam: 0xb46a3d, lace: 0xc98e5d, soles: 0x281e2a }
export const sea = {
  deep: 0x172842,
  middle: 0x234a64,
  light: 0x32627b,
  pearl: 0xfffbef,
  shade: 0xc0c7e4,
  indigo: 0x303d5c,
}

export interface Palette {
  skin: number
  blush: number
  lips: number
  iris: number
  pupil: number
  brow: number
  hair: number
  hairShade: number
  hairGlint: number
  coat: number
  dress: number
  trim: number
  sash: number
}

export type FaceKind = Kind | 'postwoman' | 'conductor'

export const colors: Record<FaceKind, Palette> = {
  conductor: {
    skin: 0xf1c3a5,
    blush: 0xd3866e,
    lips: 0x974944,
    iris: 0x87a087,
    pupil: 0x573729,
    brow: 0x4c3233,
    hair: 0x41343d,
    hairShade: 0x271f2b,
    hairGlint: 0xa99992,
    coat: 0x344964,
    dress: 0x26374d,
    trim: 0x172b42,
    sash: 0xa43138,
  },
  postwoman: {
    skin: 0xf3d7c8,
    blush: 0xef9384,
    lips: 0xae5557,
    iris: 0xf2bc54,
    pupil: 0x694331,
    brow: 0x49515b,
    hair: 0x9ab8b8,
    hairShade: 0x557178,
    hairGlint: 0xd7f0dd,
    coat: 0x497e78,
    dress: 0x2d5155,
    trim: 0x193f47,
    sash: 0xa53436,
  },
  hero: {
    skin: 0xffd5bc,
    blush: 0xff9386,
    lips: 0xb95058,
    iris: 0x36c8cb,
    pupil: 0x172f54,
    brow: 0x3f3345,
    hair: 0x313a66,
    hairShade: 0x1d284a,
    hairGlint: 0x616d9f,
    coat: sea.pearl,
    dress: sea.middle,
    trim: sea.indigo,
    sash: berry.red,
  },
  granny: {
    skin: 0xeab699,
    blush: 0xe28471,
    lips: 0x884346,
    iris: 0x72adac,
    pupil: 0x274558,
    brow: 0x615263,
    hair: 0xb3b4c6,
    hairShade: 0x6e748f,
    hairGlint: 0xefe9dc,
    coat: 0xe2c69a,
    dress: 0x344962,
    trim: 0x63445c,
    sash: 0xb02c3e,
  },
  woman: {
    skin: 0x9dbaae,
    blush: 0x77759a,
    lips: 0x663747,
    iris: 0xe39041,
    pupil: 0x251830,
    brow: 0x210f24,
    hair: 0x281e36,
    hairShade: 0x171427,
    hairGlint: 0x463759,
    coat: 0x715365,
    dress: 0x482d3f,
    trim: 0x241d35,
    sash: 0x883948,
  },
  ghost: {
    skin: 0xaacbcc,
    blush: 0x9a8da4,
    lips: 0x321a30,
    iris: 0xf04139,
    pupil: 0x0d1524,
    brow: 0x1d192d,
    hair: 0x17202f,
    hairShade: 0x0b1120,
    hairGlint: 0x315275,
    coat: 0xb6c4ca,
    dress: 0x839da9,
    trim: 0x33445e,
    sash: 0x63404f,
  },
  fisher: {
    skin: 0xb46c50,
    blush: 0xb85041,
    lips: 0x7d4835,
    iris: 0x8dbeb5,
    pupil: 0x243945,
    brow: 0x3c2b2c,
    hair: 0x514041,
    hairShade: 0x372b34,
    hairGlint: 0x826954,
    coat: 0xe2a843,
    dress: 0x2c4550,
    trim: 0x593b3b,
    sash: 0x864032,
  },
  girl: {
    skin: 0xffd5b9,
    blush: 0xfc8e7d,
    lips: 0xc25555,
    iris: 0x8cc65a,
    pupil: 0x38584b,
    brow: 0x6e3d39,
    hair: 0x783c36,
    hairShade: 0x492931,
    hairGlint: 0xb56843,
    coat: 0xffedc1,
    dress: 0x3c9086,
    trim: 0x37786b,
    sash: 0xffad38,
  },
}
