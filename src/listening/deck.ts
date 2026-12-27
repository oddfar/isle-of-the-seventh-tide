import type { Mixer } from '../audio/mixer'
import { clamp, damp } from '../engine/math'
import { Mechanism, afterTrack, records, trackAt, type PlayOrder } from './discs'

type Playback = {
  context: AudioContext
  source: AudioBufferSourceNode
  envelope: GainNode
  meter: AnalyserNode
  since: number
}

/** 播放位置只看声卡时钟。暂停、换片与拖动均停止旧音源，再从实际偏移创建一条新音源。 */
export class Deck {
  readonly mechanism = new Mechanism()
  private node?: Playback
  private want = false
  private offset = 0
  private decoding = 0
  private starting = false
  private generation = 0
  private held = false
  private lengths = new Map<number, number>()
  private samples = new Uint8Array(512)
  private passed = false
  private opened = false
  index = 0
  energy = 0
  order: PlayOrder = 0
  error = ''
  constructor(private mixer: Mixer) {}
  get current() {
    return records[this.index]
  }
  get duration() {
    return this.lengths.get(this.index) ?? this.current.seconds
  }
  get playing() {
    return !!this.node
  }
  get requested() {
    return this.want
  }
  get seeking() {
    return this.held
  }
  get time() {
    return this.node ? clamp(this.node.context.currentTime - this.node.since, 0, this.duration) : this.offset
  }
  get position() {
    return this.time / this.duration
  }
  get silent() {
    const o = this.mixer.options
    return o.muted || o.master <= 0.001 || o.music <= 0.001
  }
  open() {
    this.opened = true
    this.error = ''
    this.mixer.quietForRecord(this.current.id)
    if (!this.silent) this.play()
  }
  close() {
    this.opened = false
    this.pause()
    this.energy = 0
    this.mixer.quietForRecord()
  }
  private release() {
    const p = this.node
    if (!p) return
    this.offset = this.time
    this.node = undefined
    const at = p.context.currentTime
    p.envelope.gain.cancelScheduledValues(at)
    p.envelope.gain.setTargetAtTime(0, at, 0.013)
    p.source.onended = () => {
      p.source.disconnect()
      p.envelope.disconnect()
      p.meter.disconnect()
    }
    p.source.stop(at + 0.082)
  }
  pause() {
    this.want = false
    this.generation++
    this.starting = false
    this.release()
    this.held = false
    this.passed = false
    this.decoding = 0
  }
  play() {
    if (!this.opened || this.node) return
    if (this.offset >= this.duration - 0.01) this.offset = 0
    this.error = ''
    if (this.silent) {
      this.error = this.mixer.options.muted ? '已静音，先打开声音。' : '音量为零，可调整配乐或主音量。'
      this.want = false
      return
    }
    this.want = true
    this.passed = false
    this.held = false
    this.mixer.retryScore(this.current.id)
    this.decoding = 0
    const id = ++this.generation
    this.starting = true
    void this.mixer.enable().then((ok) => {
      if (this.generation !== id || !this.opened) return
      this.starting = false
      if (!ok) {
        this.error = '音频设备未启动，点播放重试。'
        this.want = false
      }
    })
  }
  toggle() {
    if (this.want) this.pause()
    else this.play()
  }
  select(i: number, autoplay = true) {
    this.pause()
    this.index = trackAt(i)
    this.mechanism.choose(this.index)
    this.offset = 0
    this.error = ''
    if (autoplay) this.play()
  }
  seek(fraction: number, dragging = false) {
    this.release()
    this.passed = false
    this.held = dragging
    this.offset = this.duration * clamp(fraction)
    this.decoding = 0
    if (!dragging && this.want && fraction >= 1) this.passed = true
  }
  finishSeek() {
    if (this.held) this.seek(this.position)
  }
  private begin() {
    const record = this.mixer.record(this.current.id)
    if (!record) return
    const { context, output, buffer } = record
    this.lengths.set(this.index, buffer.duration)
    const source = context.createBufferSource(),
      envelope = context.createGain(),
      meter = context.createAnalyser()
    source.buffer = buffer
    meter.fftSize = 512
    source.connect(meter)
    meter.connect(envelope)
    envelope.connect(output)
    envelope.gain.value = 0
    const time = context.currentTime
    const offset = clamp(this.offset, 0, Math.max(0, buffer.duration - 0.002))
    const p: Playback = { context, source, envelope, meter, since: time - offset }
    this.node = p
    envelope.gain.setTargetAtTime(this.current.level, time, 0.042)
    source.onended = () => {
      if (this.node !== p) return
      this.node = undefined
      this.offset = this.duration
      this.passed = true
      source.disconnect()
      meter.disconnect()
      envelope.disconnect()
    }
    source.start(time, offset)
  }
  step(dt: number) {
    if (!this.opened) return
    if (this.passed) {
      this.passed = false
      const next = afterTrack(this.index, this.order)
      if (next === null) this.pause()
      else this.select(next)
    }
    if (this.want && !this.held && !this.node && !this.starting && !this.mechanism.changing) {
      this.decoding += dt
      if (this.mixer.errors.includes(this.current.id) || this.decoding > 14) {
        this.pause()
        this.error = '这一面没读出来。请重新点播放。'
      } else if (this.silent) {
        this.pause()
      } else this.begin()
    }
    let energy = 0
    if (this.node && !this.silent) {
      this.node.meter.getByteTimeDomainData(this.samples)
      let sum = 0
      for (const v of this.samples) sum += (v - 128) * (v - 128)
      energy = clamp(Math.sqrt(sum / this.samples.length) / 16)
    }
    this.energy = damp(this.energy, energy, energy > this.energy ? 16 : 4.4, dt)
    this.mechanism.step(dt, this.playing, this.mixer.options.reduce)
  }
}
