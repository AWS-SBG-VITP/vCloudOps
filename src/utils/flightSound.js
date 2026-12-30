import { ambientAudio } from './ambientAudio'

// The sound of the club rocket: its landing film and its take off. The browser makes it, so there is no file to load.
// Both flights tell their own time on every frame, so the sound follows the picture, also when the film has to wait.
const KEY = 'flight-sound' // 'off' when the visitor turned it off
const LEVEL = 0.48
const TOUCHDOWN = 23.6 // seconds into the landing film
const IGNITION = 0.7 // seconds into the take off, see engine/launch.js
const CHORDS = [
  [110, 164.81, 220, 261.63], // Am
  [87.31, 174.61, 220, 261.63], // F
  [130.81, 164.81, 196, 261.63], // C
  [98, 146.83, 196, 246.94], // G
]
const LIGHTS = [440, 523.25, 659.25, 783.99, 987.77, 1318.51] // one note after the other when the campus lights up

const ease = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function wantsSound() {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true // storage is blocked
  }
}

// Four seconds of noise that repeat without a click: hiss, or a deep rumble.
function noise(ctx, deep) {
  const length = ctx.sampleRate * 4
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = deep ? last * 3.5 : white
    }
    const jump = data[length - 1] - data[0]
    for (let i = 0; i < length; i++) data[i] -= (jump * i) / length
  }
  return buffer
}

class FlightSound {
  constructor() {
    this.on = wantsSound()
    this.ctx = null
    this.flying = false
    this.played = new Set() // the single sounds of this flight
    this.listeners = new Set()
  }

  build(AudioCtx) {
    const ctx = new AudioCtx({ latencyHint: 'playback' })
    const make = (type, settings = {}) => {
      const node = ctx['create' + type]()
      for (const [name, value] of Object.entries(settings)) {
        if (node[name] instanceof AudioParam) node[name].value = value
        else node[name] = value
      }
      return node
    }
    const play = (buffer, playbackRate = 1) => {
      const source = make('BufferSource', { buffer, playbackRate, loop: true })
      source.start()
      return source
    }
    const hiss = noise(ctx, false)
    const rumble = noise(ctx, true)
    this.master = make('Gain', { gain: 0 })
    this.master.connect(make('DynamicsCompressor', { threshold: -14, ratio: 8 })).connect(ctx.destination)

    // engine: a rumble that gets brighter with power, and a crackle that comes and goes at random
    this.engine = make('Gain', { gain: 0 })
    this.engineTone = make('BiquadFilter', { type: 'lowpass', frequency: 200 })
    play(rumble).connect(this.engineTone).connect(this.engine).connect(this.master)
    this.crackle = make('Gain', { gain: 0 })
    const flutter = make('Gain', { gain: 0.4 })
    play(hiss, 0.0012).connect(make('Gain', { gain: 0.7 })).connect(flutter.gain)
    play(hiss, 0.7)
      .connect(make('BiquadFilter', { type: 'bandpass', frequency: 900, Q: 0.5 }))
      .connect(flutter)
      .connect(this.crackle)
      .connect(this.master)

    // air rushing past
    this.wind = make('Gain', { gain: 0 })
    this.windTone = make('BiquadFilter', { type: 'bandpass', frequency: 500, Q: 0.8 })
    play(hiss).connect(this.windTone).connect(this.wind).connect(this.master)

    // soft chords below it all
    this.pad = make('Gain', { gain: 0 })
    const padTone = make('BiquadFilter', { type: 'lowpass', frequency: 620, Q: 0.4 })
    padTone.connect(this.pad).connect(this.master)
    this.voices = CHORDS[0].map((frequency) =>
      [-6, 0, 7].map((detune) => {
        const voice = make('Oscillator', { type: 'sawtooth', frequency, detune })
        voice.connect(padTone)
        voice.start()
        return voice
      }),
    )

    // an echo for the notes
    this.echo = make('Delay', { delayTime: 0.33 })
    const again = make('Gain', { gain: 0.42 })
    this.echo.connect(again).connect(this.echo)
    again.connect(this.master)

    this.hiss = hiss
    ctx.onstatechange = this.tell
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend()
      else if (this.flying && this.on) ctx.resume()
    })
    return ctx
  }

  /** Browsers allow sound only after a click, tap or key, so call this from one, just before a flight. */
  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!this.on || !AudioCtx) return
    clearTimeout(this.sleep)
    this.ctx ??= this.build(AudioCtx)
    this.ctx.resume()
  }

  // for the sound button: is there sound right now
  subscribe = (listener) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  tell = () => this.listeners.forEach((listener) => listener())
  audible = () => this.on && this.ctx?.state === 'running'

  toggle = () => {
    this.on = !this.audible()
    try {
      localStorage.setItem(KEY, this.on ? 'on' : 'off')
    } catch {
      // storage is blocked: the choice lasts until the page closes
    }
    if (this.on) this.unlock()
    else this.ctx?.suspend()
    this.tell()
  }

  // Levels from 0 to 1. Chords stay out while the visitor plays the music of the site.
  mix({ engine, wind, pad, chord }) {
    this.flying = true
    if (!this.audible()) return
    const now = this.ctx.currentTime
    if (now - this.mixedAt < 0.04) return
    this.mixedAt = now
    const set = (param, value, seconds = 0.08) => param.setTargetAtTime(value, now, seconds)
    set(this.master.gain, LEVEL)
    set(this.engine.gain, engine * 1.5)
    set(this.engineTone.frequency, 140 + 900 * engine * engine)
    set(this.crackle.gain, engine * engine * 0.9)
    set(this.wind.gain, wind * 0.75)
    set(this.windTone.frequency, 320 + 900 * wind)
    set(this.pad.gain, ambientAudio.isPlaying ? 0 : pad * 0.075, 0.4)
    this.voices.forEach((chorus, i) => chorus.forEach((voice) => set(voice.frequency, CHORDS[chord][i], 0.03)))
  }

  // Plays a single sound once per flight, on time: the browser gets it a moment before.
  once(name, wait, sound) {
    if (!this.audible() || wait > 0.25 || wait < -0.3 || this.played.has(name)) return
    this.played.add(name)
    sound(this.ctx.currentTime + Math.max(0, wait))
  }

  note(at, from, to, seconds, volume, echo) {
    const tone = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    tone.frequency.setValueAtTime(from, at)
    tone.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.6)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    tone.connect(gain).connect(this.master)
    if (echo) gain.connect(this.echo)
    tone.start(at)
    tone.stop(at + seconds)
  }

  dust(at, seconds, volume) {
    const source = this.ctx.createBufferSource()
    const tone = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()
    source.buffer = this.hiss
    tone.type = 'lowpass'
    tone.frequency.setValueAtTime(1600, at)
    tone.frequency.exponentialRampToValueAtTime(260, at + seconds)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    source.connect(tone).connect(gain).connect(this.master)
    source.start(at)
    source.stop(at + seconds)
  }

  /** t: seconds into the landing film. */
  landing(t) {
    const near = ease(14, 23, t)
    const space = 0.5 * ease(0, 0.9, t) * (1 - ease(2, 2.7, t))
    const brake = (0.35 + 0.6 * near) * ease(13.4, 14, t) * (1 - ease(TOUCHDOWN - 0.08, TOUCHDOWN + 0.16, t))
    const entry = ease(7.5, 9.4, t) * (1 - ease(10.3, 12, t))
    const clouds = 0.5 * ease(10.8, 12.6, t) * (1 - ease(16.4, 19.5, t))
    this.mix({
      engine: Math.max(space, brake),
      wind: Math.max(entry, clouds),
      pad: ease(0.3, 4, t) * (1 - 0.45 * near * (1 - ease(TOUCHDOWN, TOUCHDOWN + 1, t))),
      chord: t < 6.8 ? 0 : t < 12 ? 1 : t < 17.8 ? 2 : t < TOUCHDOWN ? 3 : 0,
    })
    this.once('touchdown', TOUCHDOWN - t, (at) => {
      this.note(at, 95, 38, 0.9, 0.9)
      this.dust(at, 1.8, 0.35)
    })
    LIGHTS.forEach((pitch, i) =>
      this.once('light' + i, TOUCHDOWN + 1.1 + i * 0.24 - t, (at) => this.note(at, pitch, pitch, 1.3, 0.16, true)),
    )
  }

  /** t: seconds into the take off. */
  takeoff(t) {
    this.mix({
      engine: ease(IGNITION, IGNITION + 0.45, t) * (1 - 0.65 * ease(4.3, 6.6, t)),
      wind: 0.75 * ease(2.2, 4.6, t),
      pad: ease(1.4, 4, t),
      chord: t < 2.6 ? 0 : t < 4.4 ? 1 : 2,
    })
    this.once('ignition', IGNITION - t, (at) => {
      this.note(at, 80, 36, 1.1, 0.8)
      this.dust(at, 1.6, 0.3)
    })
  }

  stop(seconds) {
    if (!this.flying) return
    this.flying = false
    this.played.clear()
    if (!this.ctx) return
    for (const level of [this.master, this.engine, this.crackle, this.wind, this.pad])
      level.gain.setTargetAtTime(0, this.ctx.currentTime, seconds / 4)
    this.sleep = setTimeout(() => this.ctx.suspend(), seconds * 1000 + 300)
  }
}

export const flightSound = new FlightSound()
