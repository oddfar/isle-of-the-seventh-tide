import { scores, type Score } from '../audio/score'
import { clamp, damp, smooth, TAU } from '../engine/math'

/** 曲序沿着一封信走完海岛。只给地点和声音，不提前说出结局。 */
const inscriptions: Record<Score, [string, string, number]> = {
  shoreTheme: ['风铃坡', '两股风在这里遇见。我的发带往左，铜铃的红绸往右。', 0],
  orchard: ['白沙湾', '一颗橘子滚下坡。跑去捡它的人，顺便看了一眼海。', 0.04],
  russet: ['红瓦药舍', '路过的人看见炉火，便知道这屋里有人还没睡。', 0.44],
  nightSea: ['眠潮滩', '我停下脚步，沙滩上却多响了两声。', 1],
  crosswind: ['寻灯号', '把帆升起来吧。远处还有几盏灯，等着人去点亮。', 0.17],
  postbox: ['候潮邮局', '潮水退后，信纸上的字又浮了出来。', 0.88],
  swallows: ['归鸟岬', '最后一只纸燕飞得很低。它在等我。', 0],
  windowsill: ['七号车厢', '一扇窗推开，整片麦田坐到了我身边。', 0.32],
  homeDate: ['归乡站', '汽笛响了。先向站台挥挥手，再去找那盏灯。', 0.87],
}
export const records = (Object.keys(inscriptions) as Score[]).map((id, i) => {
  const [place, line, night] = inscriptions[id]
  return { id, index: i, place, line, night, ...scores[id] }
})
export const trackAt = (index: number) => ((index % records.length) + records.length) % records.length
export function recordTime(t: number) {
  const n = Math.max(0, Math.floor(t + 0.001))
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
}
export const orderNames = ['顺序播放', '单曲循环', '播完停止'] as const
export type PlayOrder = 0 | 1 | 2
export const afterTrack = (i: number, order: PlayOrder) => (order === 2 ? null : order === 1 ? i : trackAt(i + 1))

/** 先抬唱臂再取片。多次连点只换到最后所选的一张。转盘为每分钟三十三又三分之一转。 */
export class Mechanism {
  track = 0
  next = 0
  lift = 1
  angle = 0
  change = 0
  speed = 0
  private upward = false
  get changing() {
    return this.upward || this.change > 0 || this.next !== this.track
  }
  choose(index: number) {
    this.next = trackAt(index)
    this.upward = this.next !== this.track
  }
  step(dt: number, playing: boolean, reduced: boolean) {
    const switching = this.changing
    const lift = switching || !playing
    const speedTarget = playing && !switching ? 1 : 0
    this.speed = damp(this.speed, speedTarget, speedTarget ? 6.7 : 8.7, dt)
    this.angle = (this.angle + this.speed * TAU * (100 / 180) * dt) % TAU
    this.lift = clamp(this.lift + dt * (lift ? 4.6 : -3.24))
    if (reduced) {
      this.track = this.next
      this.upward = false
      this.change = 0
    } else if (this.upward) {
      if (this.lift >= 0.97) {
        this.change = clamp(this.change + dt * 3.48)
        if (this.change >= 1) {
          this.upward = false
          this.track = this.next
          this.angle = 0
        }
      }
    } else if (this.change > 0) this.change = clamp(this.change - dt * 3.13)
  }
  get height() {
    return smooth(0, 1, this.change)
  }
}
