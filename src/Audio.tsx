import { useEffect, useRef, useState } from 'react'
import { places, type Place } from './catalog'
export function useBoombox(place: Place) {
  const [on, set] = useState(false),
    [volume, adjust] = useState(0.35),
    [tape, select] = useState<File>(),
    [mode, modeSet] = useState<'radio' | 'cassette'>('radio')
  const graph = useRef<AudioContext | null>(null),
    bus = useRef<GainNode | null>(null),
    player = useRef<HTMLAudioElement | null>(null)
  const [error, warn] = useState('')
  function toggle() {
    warn('')
    if (on) {
      set(false)
      return
    }
    if (mode === 'cassette') {
      if (!player.current) return
      player.current.play().catch(() => {
        warn('Choose a supported audio file.')
        set(false)
      })
    } else {
      graph.current ??= new AudioContext()
      graph.current.resume().catch(() => {
        set(false)
        warn('Audio is unavailable.')
      })
    }
    set(true)
  }
  function choose(m: typeof mode) {
    set(false)
    modeSet(m)
    warn('')
  }
  useEffect(() => {
    if (!tape) return
    const url = URL.createObjectURL(tape)
    const p = new Audio(url)
    p.onended = () => set(false)
    player.current = p
    return () => {
      p.pause()
      player.current = null
      URL.revokeObjectURL(url)
    }
  }, [tape])
  useEffect(() => {
    if (player.current) player.current.volume = volume
    if (bus.current) bus.current.gain.value = volume
  }, [volume, tape])
  useEffect(() => {
    if (!on) player.current?.pause()
    const ctx = graph.current
    if (!on || mode !== 'radio' || !ctx) return
    const out = ctx.createGain()
    bus.current = out
    out.gain.value = volume
    out.connect(ctx.destination)
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const arr = buffer.getChannelData(0)
    for (let i = 0; i < arr.length; i++) arr[i] = (Math.random() * 2 - 1) * 0.52
    const noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = place === 'india' ? 4100 : 520
    noise.buffer = buffer
    noise.loop = true
    noise.connect(filter).connect(out)
    noise.start()
    const breeze = ctx.createOscillator(),
      depth = ctx.createGain()
    depth.gain.value = place === 'india' ? 610 : 250
    breeze.frequency.value = 0.155
    breeze.connect(depth).connect(filter.frequency)
    breeze.start()
    function tone(f: number, to: number, d: number, level: number) {
      const t = ctx!.currentTime,
        o = ctx!.createOscillator(),
        g = ctx!.createGain()
      o.frequency.value = f
      o.frequency.exponentialRampToValueAtTime(to, t + d)
      g.gain.value = 0.0001
      g.gain.exponentialRampToValueAtTime(level, t + d * 0.23)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(out)
      o.start()
      o.stop(t + d)
    }
    const clock = setInterval(
      () => {
        if (place === 'eire') tone(2160 + Math.random() * 600, 3850, 0.29, 0.034)
        else tone(148, 119, 3, 0.057)
      },
      place === 'eire' ? 4780 : 7400,
    )
    return () => {
      clearInterval(clock)
      breeze.stop()
      noise.stop()
      out.disconnect()
      bus.current = null
    }
  }, [on, place, mode])
  function chime() {
    if (!on || !graph.current) return
    const ctx = graph.current
    ;[490, 660, 740, 980].forEach((f, i) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + i * 0.09
      o.frequency.value = f
      g.gain.setValueAtTime(0.14 * volume, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.55)
    })
  }
  return {
    on,
    mode,
    choose,
    volume,
    adjust,
    tape,
    select,
    toggle,
    chime,
    error,
    place,
    stop: () => set(false),
  }
}
export function Boombox({ audio: a }: { audio: ReturnType<typeof useBoombox> }) {
  return (
    <>
      <div className="row">
        <button aria-pressed={a.mode === 'radio'} onClick={() => a.choose('radio')}>
          Radio
        </button>
        <button aria-pressed={a.mode === 'cassette'} onClick={() => a.choose('cassette')}>
          Cassette
        </button>
      </div>
      <div className={'tape ' + (a.on ? 'playing' : '')}>
        <div>
          <i /> {a.mode === 'radio' ? places[a.place] + ' FM' : a.tape?.name || 'Side A'} <i />
        </div>
      </div>
      {a.mode === 'radio' ? (
        <p>
          {a.place === 'eire' ? 'Evening breeze and birds' : 'Monsoon rain and city hum'} · synthesised
          ambience
        </p>
      ) : (
        <p>
          The mixtape is blank. Play a local audio file for this session. It stays on your device.
          <br />
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              a.stop()
              a.select(e.target.files?.[0])
            }}
          />
        </p>
      )}
      <div className="row">
        <button disabled={a.mode === 'cassette' && !a.tape} onClick={a.toggle}>
          {a.on ? 'Ⅱ Pause' : '▶ Play'}
        </button>
        <label>
          Volume{' '}
          <input
            type="range"
            min="0"
            max="1"
            step=".01"
            value={a.volume}
            onChange={(e) => a.adjust(+e.target.value)}
          />
        </label>
      </div>
      <p role="status">{a.error}</p>
    </>
  )
}
