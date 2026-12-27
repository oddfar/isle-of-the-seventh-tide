export type Place = 'land' | 'post' | 'sea' | 'air' | 'train' | 'station' | 'riding'
export const scores = {
  shoreTheme: { title: '风铃坡上的人', level: 0.63, seconds: 92 },
  orchard: { title: '栀子和橘子', level: 0.76, seconds: 121.4 },
  russet: { title: '窗里的一盏灯', level: 0.81, seconds: 91 },
  nightSea: { title: '多出的两步', level: 0.9, seconds: 74 },
  crosswind: { title: '寻灯号', level: 0.7, seconds: 104 },
  postbox: { title: '回信落在明天', level: 0.8, seconds: 86 },
  swallows: { title: '七纸归风', level: 0.71, seconds: 48 },
  windowsill: { title: '风也有一张票', level: 0.86, seconds: 65.48 },
  homeDate: { title: '六十年后的同一班车', level: 0.83, seconds: 56 },
} as const
export type Score = keyof typeof scores
export const isScore = (s: string): s is Score => Object.hasOwn(scores, s)

/** 先让一段完整的曲子唱完，再留几秒海风。场景切换会打断白天的轮播。 */
export class MusicPlan {
  current?: Score
  private start = 0
  private day: Score = 'shoreTheme'
  private timeInDay = 0
  private lastTick = -1
  private zone: 'day' | 'dusk' | 'night' = 'day'
  private moved = false
  private landed = 0
  private soaring = false
  choose(place: Place, phase: number, clock: number, ready: boolean): Score | undefined {
    const delta = this.lastTick < 0 ? 0 : Math.min(1, Math.max(0, clock - this.lastTick))
    this.lastTick = clock
    if (phase > 0.74) this.zone = 'night'
    else if (phase < 0.239) this.zone = 'day'
    else if (phase >= 0.305 && phase < 0.69) this.zone = 'dusk'
    if (place === 'air') {
      this.soaring = true
      this.landed = clock
    } else if (place !== 'land' || clock - this.landed > 1.17) this.soaring = false
    const chosen =
      place === 'riding'
        ? 'windowsill'
        : place === 'station'
          ? 'russet'
          : place === 'train'
            ? 'homeDate'
            : place === 'post'
              ? 'postbox'
              : place === 'sea'
                ? 'crosswind'
                : this.soaring
                  ? 'swallows'
                  : this.zone === 'night'
                    ? 'nightSea'
                    : this.zone === 'dusk'
                      ? 'russet'
                      : this.day
    if (chosen === this.day) {
      if (this.current === this.day && ready) this.timeInDay += delta
      const end = scores[this.day].seconds
      if (this.timeInDay > end - 1.6) {
        this.timeInDay += this.current === this.day && ready ? 0 : delta
        if (this.timeInDay < end + 5.73) {
          this.current = undefined
          return
        }
        this.day = this.day === 'shoreTheme' ? 'orchard' : 'shoreTheme'
        this.timeInDay = 0
        this.current = this.day
        return this.current
      }
    } else if (this.current === this.day) {
      this.moved = true
      this.start = clock
    }
    if (this.moved && chosen === this.day) {
      // 很短的跳跃和过场回来后延续原来的白天曲目。
      if (clock - this.start > 8) {
        if (this.timeInDay > 50) this.day = this.day === 'shoreTheme' ? 'orchard' : 'shoreTheme'
        this.timeInDay = 0
      }
      this.moved = false
      this.current = this.day
    } else this.current = chosen
    return this.current
  }
  reset() {
    this.current = undefined
    this.timeInDay = 0
    this.lastTick = -1
    this.zone = 'day'
    this.day = 'shoreTheme'
    this.moved = false
    this.soaring = false
  }
}
