import { clamp, rng, smooth } from '../engine/math'
import type { Options } from '../story/storage'
import { MusicPlan, isScore, scores, type Place, type Score } from './score'
import { coastDistance } from '../world/terrain'
import type { Island } from '../world/island'

type Clip =
  | Score
  | 'waves'
  | 'copper'
  | 'breach'
  | 'grove'
  | 'nightGrove'
  | 'railway'
  | 'aircloth'
  | 'cat'
  | 'stalker'
  | 'sunshower'
  | 'whistle'
  | 'coach'
type Bus = {
  level: GainNode
  balance: StereoPannerNode
  source: AudioBufferSourceNode
  playing: boolean
  last: number
  gain: number
  pan: number
}
const files: Clip[] = ['shoreTheme', 'waves', 'copper', 'grove', 'breach', 'cat', 'stalker', 'nightGrove', 'railway']

/** 原创主题曲与真实海浪分轨混合。脚步只用短促的滤波噪声，以免盖过方位线索。 */
export class Mixer {
  private ac?: AudioContext
  private waiting?: AudioContext
  private score = new MusicPlan()
  private audible?: Score
  private master!: GainNode
  private music!: GainNode
  private effects!: GainNode
  private clips = new Map<Clip, AudioBuffer>()
  private beds = new Map<Clip, Bus>()
  private rustle!: AudioBuffer
  private requests = new Set<Clip>()
  private closed = false
  private foot = 1
  private lastBell = -100
  errors: Clip[] = []
  constructor(public options: Options) {}
  /** 标题出现前只建立一个暂停的空上下文，不接音源。播放仍由用户的首次操作启动。 */
  prime() {
    if (this.ac || this.waiting || this.options.muted) return
    try {
      const ctx = (this.waiting = new AudioContext())
      if (ctx.state === 'running') void ctx.suspend().catch(() => {})
    } catch {
      this.waiting = undefined
    }
  }
  async enable() {
    try {
      if (!this.ac) {
        const c = (this.ac = this.waiting ?? new AudioContext())
        this.waiting = undefined
        this.master = c.createGain()
        this.music = c.createGain()
        this.effects = c.createGain()
        this.master.gain.value = 0
        const safe = c.createDynamicsCompressor()
        safe.threshold.value = -12
        safe.knee.value = 9
        safe.ratio.value = 7
        safe.attack.value = 0.005
        safe.release.value = 0.15
        this.music.connect(this.master)
        this.effects.connect(this.master)
        this.master.connect(safe)
        safe.connect(c.destination)
        this.rustle = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
        const data = this.rustle.getChannelData(0),
          rand = rng(843412)
        for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1
        this.configure()
        // 给地图和新场景留出请求并发。首批先有海浪、主题和铃声。
        const work = [...files]
        const fill = async () => {
          while (work.length) {
            const name = work.shift()!
            await this.load(name, c)
          }
        }
        for (let i = 0; i < 3; i++) void fill()
      }
      if (this.ac.state !== 'running') await this.ac.resume()
      return this.ac.state === 'running'
    } catch {
      return false
    }
  }
  private async load(name: Clip, c: AudioContext) {
    if (this.requests.has(name) || this.clips.has(name) || this.errors.includes(name)) return
    this.requests.add(name)
    try {
      const embedded = document.getElementById('sound-' + name)?.textContent
      const r = await fetch(
        embedded ? 'data:audio/mpeg;base64,' + embedded : import.meta.env.BASE_URL + 'audio/' + name + '.mp3'
      )
      if (!r.ok) throw new Error('音频载入失败')
      const buffer = await c.decodeAudioData(await r.arrayBuffer())
      this.clips.set(name, buffer)
      if (
        name === 'waves' ||
        isScore(name) ||
        name === 'grove' ||
        name === 'nightGrove' ||
        name === 'aircloth' ||
        name === 'sunshower' ||
        name === 'coach'
      ) {
        const source = c.createBufferSource(),
          balance = c.createStereoPanner(),
          level = c.createGain()
        source.buffer = buffer
        source.loop = name !== 'windowsill'
        level.gain.value = 0
        source.connect(balance)
        balance.connect(level)
        level.connect(isScore(name) ? this.music : this.effects)
        this.beds.set(name, { source, level, balance, playing: false, last: c.currentTime, gain: 0, pan: 0 })
      }
    } catch {
      this.errors.push(name)
    } finally {
      this.requests.delete(name)
    }
  }
  configure() {
    if (!this.ac) return
    const o = this.options,
      now = this.ac.currentTime
    this.master.gain.setTargetAtTime(this.closed || o.muted ? 0 : o.master, now, 0.046)
    this.effects.gain.setTargetAtTime(o.fx, now, 0.072)
    this.music.gain.setTargetAtTime(o.music, now, 0.072)
  }
  silence(hidden: boolean) {
    this.closed = hidden
    this.configure()
  }
  /** 离开页面且不会被浏览器回退缓存复用时，归还声音设备。 */
  dispose() {
    this.silence(true)
    const context = this.ac ?? this.waiting
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }
  get status() {
    return this.ac?.state || 'off'
  }
  get loaded() {
    return this.clips.size
  }
  get title() {
    return this.audible ? scores[this.audible].title : ''
  }
  get track() {
    return this.audible
  }
  beginRide() {
    const old = this.beds.get('windowsill')
    if (!old?.playing) return
    old.source.stop()
    old.source.disconnect()
    old.balance.disconnect()
    old.level.disconnect()
    this.beds.delete('windowsill')
    this.clips.delete('windowsill')
    this.prepare('windowsill')
  }
  resetMusic() {
    this.score.reset()
    this.audible = undefined
  }
  prepare(clip: Clip) {
    if (
      this.ac &&
      !this.options.muted &&
      !this.clips.has(clip) &&
      !this.requests.has(clip) &&
      !this.errors.includes(clip)
    )
      void this.load(clip, this.ac)
  }
  /** 唱片室只接管标题页。每次换片释放上一首的长音频，沿用同一输出总线、静音和动态压缩。 */
  quietForRecord(keep?: Score) {
    const c = this.ac
    if (!c) return
    for (const [id, b] of this.beds) {
      if (b.gain !== 0) {
        b.gain = 0
        b.level.gain.setTargetAtTime(0, c.currentTime, 0.026)
      }
      if (!isScore(id) || id === keep) continue
      if (b.playing) b.source.stop()
      b.source.disconnect()
      b.balance.disconnect()
      b.level.disconnect()
      this.beds.delete(id)
      this.clips.delete(id)
    }
  }
  /** 走近临海窗户才混入窗外实录。切回唱针或暂停时退回干声。 */
  listenAtWindow(open: boolean, night: number) {
    const c = this.ac
    if (!c || c.state !== 'running') return
    const update = (key: 'waves' | 'grove' | 'nightGrove', gain: number, pan: number) => {
      const b = this.beds.get(key)
      if (!b) return
      const amount = open ? gain : 0
      if (amount > 0.001 && !b.playing) {
        b.source.start()
        b.playing = true
      }
      if (Math.abs(b.gain - amount) > 0.0005 || (b.gain !== 0 && amount === 0)) {
        b.gain = amount
        b.level.gain.setTargetAtTime(amount, c.currentTime, open ? 0.43 : 0.055)
        b.pan = pan
        b.balance.pan.setTargetAtTime(pan, c.currentTime, 0.25)
      }
    }
    update('waves', 0.185, 0.22)
    update('grove', 0.084 * (1 - night), -0.24)
    update('nightGrove', 0.079 * night, -0.16)
  }
  record(id: Score) {
    if (!this.ac || this.ac.state !== 'running') return
    this.quietForRecord(id)
    this.prepare(id)
    const buffer = this.clips.get(id)
    if (buffer) return { context: this.ac, output: this.music, buffer }
  }
  retryScore(id: Score) {
    const i = this.errors.indexOf(id)
    if (i >= 0) this.errors.splice(i, 1)
  }
  private noise(
    length: number,
    frequency: number,
    gain: number,
    pan = 0,
    delay = 0,
    tail = 0,
    mode: BiquadFilterType = 'lowpass'
  ) {
    const c = this.ac
    if (!c || !this.rustle) return
    const source = c.createBufferSource(),
      f = c.createBiquadFilter(),
      amp = c.createGain(),
      lr = c.createStereoPanner()
    const time = c.currentTime + delay
    source.buffer = this.rustle
    f.type = mode
    f.frequency.value = frequency
    f.Q.value = 1.22
    if (tail) f.frequency.exponentialRampToValueAtTime(tail, time + length)
    lr.pan.value = clamp(pan, -1, 1)
    amp.gain.setValueAtTime(0.00001, time)
    amp.gain.linearRampToValueAtTime(Math.max(0.00002, gain), time + Math.min(0.044, length * 0.099))
    amp.gain.exponentialRampToValueAtTime(0.00001, time + length)
    source.connect(f)
    f.connect(amp)
    amp.connect(lr)
    lr.connect(this.effects)
    source.start(time, Math.random() * Math.max(0, 1.97 - length), length)
  }
  private one(name: Clip, gain: number, pan = 0, rate = 1, delay = 0, offset = 0, length?: number) {
    const c = this.ac,
      b = this.clips.get(name)
    if (!c || !b) return
    const source = c.createBufferSource(),
      amp = c.createGain(),
      lr = c.createStereoPanner()
    source.buffer = b
    source.playbackRate.value = rate
    lr.pan.value = clamp(pan, -1, 1)
    amp.gain.value = gain
    source.connect(amp)
    amp.connect(lr)
    lr.connect(this.effects)
    if (length) {
      amp.gain.setValueAtTime(gain, c.currentTime + delay + length * 0.62)
      amp.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + length)
    }
    source.start(c.currentTime + delay, offset, length ? length * rate : undefined)
  }
  play(cue?: string, pan = 0, gain = 1) {
    if (!this.ac || !cue || this.options.muted || this.closed) return
    const g = gain
    switch (cue) {
      case 'hoof': {
        this.noise(0.104, 570 + Math.random() * 190, g * 0.127, pan, 0, 180, 'bandpass')
        this.noise(0.061, 3040, 0.049 * g, pan, 0.009, 1060, 'bandpass')
        break
      }
      case 'step': {
        this.foot *= -1
        this.noise(0.17, 240 + Math.random() * 100, g * 0.148, pan + this.foot * 0.085, 0, 105)
        this.noise(0.16, 1980, g * 0.026, pan + this.foot * 0.09, 0.028, 740, 'bandpass')
        break
      }
      case 'jump':
        this.noise(0.29, 960, 0.043, pan, 0.009, 330)
        break
      case 'land':
        this.noise(0.39, 336, 0.275, pan, 0, 104)
        this.noise(0.24, 840, 0.078, pan, 0.09)
        break
      case 'whistle':
        this.one('whistle', 0.79 * g, pan, 0.94)
        break
      case 'ticketSnap':
        if (this.options.scare) {
          this.one('breach', 0.34 * g, pan, 0.92, 0, 0.25, 1.22)
          this.noise(0.12, 768, 0.076, pan, 0, 234, 'bandpass')
        } else this.noise(0.21, 1226, 0.024, pan, 0, 624, 'bandpass')
        break
      case 'plunge':
        this.noise(0.49, 1170, 0.16, pan, 0, 490, 'bandpass')
        this.one('waves', 0.95, pan, 1, 0, 4, 0.9)
        break
      case 'swim':
        this.foot *= -1
        this.noise(0.31, 1640, 0.049, pan + this.foot * 0.34, 0.02, 420, 'bandpass')
        this.noise(0.27, 311, 0.095, pan, 0.009, 122)
        break
      case 'water':
      case 'surf':
        this.noise(0.51, 2691, 0.057, pan, 0.018, 530, 'bandpass')
        this.one('waves', 0.77, pan, 1, 0, 4, 0.9)
        break
      case 'bell':
      case 'seven':
        this.one('copper', 1.06 * g, pan, 0.94 + Math.random() * 0.04, 0, 0.104)
        break
      case 'page':
      case 'rustle':
        this.noise(0.48, 3200, 0.041 * g, pan, 0.018, 780, 'bandpass')
        break
      case 'cat':
        this.one('cat', 0.72 * g, pan, 0.98 + Math.random() * 0.08)
        break
      case 'steps':
      case 'extraSteps':
        if (cue === 'extraSteps' && this.clips.has('stalker')) {
          const force = this.options.scare ? 1 : 0.4
          this.one('stalker', 0.64 * force * g, -0.47, 0.82)
          this.one('stalker', 0.97 * force * g, 0.26, 1, 0.62)
          break
        }
        for (let i = 0; i < 2; ++i) {
          const p = i === 0 ? -0.44 : 0.58,
            v = cue === 'extraSteps' ? 1 : 0.58
          this.noise(0.37, 176, 0.38 * v, p, i * 0.42, 82)
          this.noise(0.22, 1240, 0.089 * v, p, 0.044 + i * 0.42, 370, 'bandpass')
        }
        break
      case 'howl':
      case 'cold':
      case 'mirror':
      case 'rumble':
        this.noise(1.82, 180, 0.34 * g, pan, 0, 340, 'bandpass')
        this.noise(1.53, 650, 0.072 * g, -0.44, 0.2, 183, 'bandpass')
        break
      case 'flare':
      case 'fire':
        this.noise(1.08, 430, 0.18, pan, 0.1, 1764)
        this.noise(0.111, 3744, 0.085, pan)
        break
      case 'scare':
        this.one('breach', this.options.scare ? 0.65 : 0.11, pan, 0.91, 0, 0.1)
        this.noise(1.25, 99, this.options.scare ? 0.56 : 0.13, pan, 0.01)
        break
      case 'castLine':
        this.noise(0.38, 1130, 0.077 * g, pan, 0.09, 140, 'bandpass')
        this.noise(0.28, 2601, 0.055 * g, pan, 0.26, 1140, 'bandpass')
        break
      case 'crank':
        this.noise(0.046, 1429, 0.082 * g, pan, 0.008, 361, 'bandpass')
        this.noise(0.029, 2927, 0.051 * g, pan, 0.025, 740, 'bandpass')
        break
      case 'nibble':
        this.noise(0.073, 1831, 0.081 * g, pan, 0, 348, 'bandpass')
        break
      case 'strain':
        this.noise(0.27, 2380, 0.065 * g, pan, 0.01, 112, 'bandpass')
        break
      case 'clipTicket':
        this.noise(0.09, 1702, 0.23, pan, 0, 782, 'bandpass')
        this.noise(0.12, 820, 0.2, pan, 0.145, 204)
        break
      case 'openPane':
        this.noise(0.46, 473, 0.086, pan, 0, 858, 'bandpass')
        this.noise(0.092, 507, 0.081, pan, 0.386, 431)
        break
      case 'departure':
        this.one('railway', 0.86, pan, 1, 0, 0, 5.51)
        break
      case 'railway':
        this.one('railway', 0.94, 0, 1.27)
        break
      case 'waveHit':
        this.one('waves', 1.3, pan, 0.85, 0.01, 2.1, 3.8)
        break
      case 'sail':
        this.noise(0.82, 314, 0.18 * g, -0.44, 0, 1650, 'bandpass')
        this.noise(0.58, 4200, 0.054 * g, 0.31, 0.14, 520, 'bandpass')
        this.noise(0.12, 2100, 0.11 * g, pan, 0.09, 674, 'bandpass')
        break
      case 'shutter':
        this.noise(0.056, 2514, 0.126 * g, -0.12, 0, 410, 'bandpass')
        this.noise(0.118, 1344, 0.18 * g, 0.08, 0.063, 258, 'bandpass')
        this.noise(0.161, 370, 0.11 * g, 0, 0.097, 120)
        break
      case 'gear':
      case 'wood':
      case 'crack':
        this.noise(0.26, 460, 0.27 * g, pan, 0, 140, 'bandpass')
        this.noise(0.156, 1480, 0.14 * g, pan, 0.044, 540, 'bandpass')
        break
      case 'glass':
      case 'drop':
        this.one('copper', 0.52 * g, pan, 1.48, 0, 0.109, 0.86)
        break
      case 'back':
      case 'select':
        this.noise(0.079, 1850, 0.043, pan, 0, 740, 'bandpass')
        break
      case 'rewind':
        this.one('waves', 1.1, -0.28, 1.6, 0, 4.3, 1.77)
        this.one('copper', 0.69, 0.13, 0.77, 0.24, 0.1)
        break
    }
  }
  update(
    island: Island,
    duck: number,
    place: Place = 'land',
    heading = island.rig.heading,
    speed = 0,
    ride?: { elapsed: number; open: number; paused: boolean }
  ) {
    const c = this.ac
    if (!c || c.state !== 'running') return
    const { time, player, night } = island
    const atSea = place === 'sea',
      cave = place === 'post',
      air = place === 'air',
      aboard = place === 'train' || !!ride
    if (ride) {
      this.prepare('coach')
      this.prepare('aircloth')
      this.prepare('windowsill')
    }
    const wanted = this.score.choose(
      place,
      island.phase,
      c.currentTime,
      !!this.audible && this.audible === this.score.current
    )
    if (wanted) this.prepare(wanted)
    if (air) this.prepare('aircloth')
    if (night > 0.2 && !cave) this.prepare('whistle')
    const rain = cave ? 0 : island.weather.rain
    if (rain > 0.01) this.prepare('sunshower')
    // 解码时延续尚在播放的曲目，切换后旧声部短暂淡出并释放大缓冲。
    if (!wanted || this.beds.has(wanted)) this.audible = wanted
    const { x, z } = player.pos
    const shore = coastDistance(x, z)
    const close = smooth(27, 0, shore)
    const dx = coastDistance(x - 0.6, z) - coastDistance(x + 0.6, z)
    const dz = coastDistance(x, z - 0.6) - coastDistance(x, z + 0.6)
    const pan = (dx * Math.cos(heading) + dz * Math.sin(heading)) * 0.47
    const bed = (id: Clip, g: number, p: number, fade: number) => {
      const b = this.beds.get(id)
      if (!b) return
      if (g > 0.001) {
        b.last = c.currentTime
        if (!b.playing) {
          const start = id === 'windowsill' && ride ? clamp(ride.elapsed, 0, 64) : 0
          b.source.start(0, start)
          b.playing = true
        }
      } else if (
        (isScore(id) || id === 'aircloth' || id === 'sunshower' || id === 'coach') &&
        c.currentTime - b.last > (b.playing ? 8 : 42)
      ) {
        if (b.playing) b.source.stop()
        b.source.disconnect()
        b.level.disconnect()
        b.balance.disconnect()
        this.beds.delete(id)
        this.clips.delete(id)
        return
      }
      const amount = g * duck,
        stereo = clamp(p, -0.77, 0.77)
      if (Math.abs(b.gain - amount) > 0.0009 || (amount === 0 && b.gain !== 0)) {
        b.gain = amount
        b.level.gain.setTargetAtTime(amount, c.currentTime, fade)
      }
      if (Math.abs(b.pan - stereo) > 0.004) {
        b.pan = stereo
        b.balance.pan.setTargetAtTime(stereo, c.currentTime, 0.27)
      }
    }
    const open = atSea || cave || aboard ? 0 : 1
    bed(
      'waves',
      aboard
        ? 0.034
        : cave
          ? 0.28
          : atSea
            ? 0.78 + 0.4 * clamp(Math.abs(speed) / 10)
            : air
              ? 0.13
              : 0.14 + 0.92 * close,
      cave ? 0.4 : pan,
      0.46
    )
    bed('grove', (0.29 + 0.38 * (1 - close)) * (1 - night) * open * (air ? 0.22 : 1), -0.42 * pan, 0.59)
    bed('nightGrove', (0.51 + 0.31 * (1 - close)) * night * open * (air ? 0.25 : 1), 0.39 * pan, 0.52)
    bed('sunshower', rain * (0.96 - 0.55 * island.weather.cover), 0.07, 0.4)
    const rolling = ride ? smooth(0, 20, speed) : 0
    const coach = this.beds.get('coach')
    if (coach) coach.source.playbackRate.setTargetAtTime(0.42 + 0.64 * rolling, c.currentTime, 0.32)
    const railScore = this.beds.get('windowsill')
    if (railScore) railScore.source.playbackRate.value = ride?.paused ? 0 : 1
    bed('coach', ride ? rolling * (ride.open ? 0.84 : 0.68) : 0, -0.08, 0.41)
    bed(
      'aircloth',
      ride ? ride.open * (0.08 + rolling * 0.52) : air ? 0.25 + 0.89 * clamp(speed / 13.6) : 0,
      ride?.open ? 0.53 : Math.sin(time * 0.49) * 0.22,
      0.39
    )
    for (const id of this.beds.keys()) {
      if (isScore(id)) {
        const present = this.audible === id
        bed(id, present ? scores[id].level : 0, 0, present ? (air ? 0.32 : aboard ? 0.42 : 0.86) : 0.56)
      }
    }
    if (!open || air) return
    const d = Math.hypot(x - 2.9, z + 2.05)
    if (time - this.lastBell > 17 && d < 14 && time > 4) {
      this.lastBell = time
      const balance = ((2.9 - x) * Math.cos(heading) + (-2.05 - z) * Math.sin(heading)) / Math.max(0.5, d)
      this.one('copper', 0.33 * smooth(14, 0, d), balance * 0.83, 0.976, 0, 0.11)
    }
  }
}
