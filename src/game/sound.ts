let ctx: AudioContext | null = null
let muted = false

export const isMuted = () => muted
export const setMuted = (m: boolean) => {
  muted = m
}

export function beep(freq = 660, ms = 120, type: OscillatorType = 'sine', vol = 0.08) {
  if (muted || typeof window === 'undefined') return
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(vol, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + ms / 1000)
  } catch {
    /* audio unavailable */
  }
}

export const sfx = {
  count: () => beep(520, 160, 'triangle', 0.1),
  go: () => {
    beep(880, 100, 'square', 0.07)
    setTimeout(() => beep(1320, 220, 'square', 0.07), 90)
  },
  tick: () => beep(900, 70, 'square', 0.05),
  end: () => beep(220, 450, 'sawtooth', 0.08),
  point: () => {
    beep(660, 100)
    setTimeout(() => beep(990, 180), 90)
  },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 260, 'triangle', 0.1), i * 140)),
}
