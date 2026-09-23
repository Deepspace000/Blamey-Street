/** A tone that can slide from one pitch to another, with a quick attack and a fade-out. */
export interface ToneOptions {
  /** Starting pitch, in Hz. */
  freq: number
  /** Pitch to slide to by the end, in Hz. */
  to?: number
  /** Length in seconds. */
  dur: number
  type?: OscillatorType
  /** Loudness, 0 to 1. */
  vol?: number
  /** Seconds to wait before starting. */
  delay?: number
  /** Vibrato depth in Hz (at 7 wobbles per second). */
  vibrato?: number
}

/** A burst of white noise, optionally through a filter that can sweep. */
export interface NoiseOptions {
  dur: number
  vol?: number
  delay?: number
  filter?: BiquadFilterType
  /** Filter frequency at the start, in Hz. */
  freq?: number
  /** Filter frequency at the end, in Hz. */
  to?: number
  q?: number
}

/** A sound that keeps going until it is switched off, like a motor hum. */
export interface DroneOptions {
  freq: number
  type?: OscillatorType
  vol?: number
  /** Low-pass filter frequency, in Hz. */
  filter?: number
}

const MASTER_VOLUME = 0.5

/**
 * A small synthesizer for sound effects, built on the Web Audio API.
 * Browsers only allow sound after the player presses a key or clicks,
 * so call `unlock()` from a key or click handler. Until then every sound is skipped.
 */
export class Sound {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private readonly drones = new Map<string, () => void>()
  private muted = false

  unlock(): void {
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.out = ctx.createGain()
      this.out.gain.value = this.muted ? 0 : MASTER_VOLUME
      this.out.connect(ctx.destination)
      // One second of white noise, shared by every noise sound.
      this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const samples = this.noiseBuffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      this.ctx = ctx
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  get isMuted(): boolean {
    return this.muted
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.out) this.out.gain.value = muted ? 0 : MASTER_VOLUME
  }

  tone(options: ToneOptions): void {
    const { ctx, out } = this
    if (!ctx || !out) return
    const start = ctx.currentTime + (options.delay ?? 0)
    const end = start + options.dur
    const osc = ctx.createOscillator()
    osc.type = options.type ?? 'square'
    osc.frequency.setValueAtTime(options.freq, start)
    if (options.to) osc.frequency.exponentialRampToValueAtTime(options.to, end)
    if (options.vibrato) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = 7
      depth.gain.value = options.vibrato
      lfo.connect(depth).connect(osc.frequency)
      lfo.start(start)
      lfo.stop(end)
    }
    osc.connect(this.envelope(start, end, options.vol ?? 0.2)).connect(out)
    osc.start(start)
    osc.stop(end + 0.02)
  }

  noise(options: NoiseOptions): void {
    const { ctx, out, noiseBuffer } = this
    if (!ctx || !out || !noiseBuffer) return
    const start = ctx.currentTime + (options.delay ?? 0)
    const end = start + options.dur
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer
    source.loop = true
    let node: AudioNode = source
    if (options.filter) {
      const filter = ctx.createBiquadFilter()
      filter.type = options.filter
      filter.frequency.setValueAtTime(options.freq ?? 1000, start)
      if (options.to) filter.frequency.exponentialRampToValueAtTime(options.to, end)
      filter.Q.value = options.q ?? 1
      node = node.connect(filter)
    }
    node.connect(this.envelope(start, end, options.vol ?? 0.2)).connect(out)
    source.start(start, Math.random() * 0.5)
    source.stop(end + 0.02)
  }

  /**
   * Keeps the drone called `name` playing while `on` is true, and fades it out
   * when `on` turns false. Safe to call every frame.
   */
  drone(name: string, on: boolean, options: DroneOptions): void {
    const stop = this.drones.get(name)
    if (on && !stop) {
      const started = this.startDrone(options)
      if (started) this.drones.set(name, started)
    } else if (!on && stop) {
      stop()
      this.drones.delete(name)
    }
  }

  private startDrone(options: DroneOptions): (() => void) | null {
    const { ctx, out } = this
    if (!ctx || !out) return null
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = options.type ?? 'sawtooth'
    osc.frequency.value = options.freq
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = options.filter ?? 400
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(options.vol ?? 0.1, now + 0.05)
    osc.connect(filter).connect(gain).connect(out)
    osc.start(now)
    return () => {
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setValueAtTime(gain.gain.value, t)
      gain.gain.linearRampToValueAtTime(0, t + 0.08)
      osc.stop(t + 0.1)
    }
  }

  private envelope(start: number, end: number, volume: number): GainNode {
    const gain = this.ctx!.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    return gain
  }
}
