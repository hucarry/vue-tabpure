let sharedAudioCtx: AudioContext | null = null

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null

  if (!sharedAudioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      sharedAudioCtx = new AudioContextClass()
    }
  }

  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Browser autoplay policy prevented resuming until next user gesture
    })
  }

  return sharedAudioCtx
}

export function unlockAudioContext(): void {
  const ctx = getSharedAudioContext()
  if (ctx && ctx.state === 'suspended') {
    ctx.resume()
  }
}

export interface WoodenFishSoundOptions {
  pitch?: number
  volume?: number
}

export function playSynthesizedWoodenFish(options: WoodenFishSoundOptions = {}) {
  const ctx = getSharedAudioContext()
  if (!ctx) return

  const pitch = options.pitch ?? 1.0
  const volume = options.volume ?? 0.8

  const now = ctx.currentTime

  // Create oscillators and gain nodes
  const osc = ctx.createOscillator()
  const clickOsc = ctx.createOscillator()
  const gainNode = ctx.createGain()
  const clickGainNode = ctx.createGain()

  // Primary resonant wood cavity thump
  osc.type = 'sine'
  const baseFreq = 160 * pitch
  const endFreq = 110 * pitch
  osc.frequency.setValueAtTime(baseFreq, now)
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.15)

  // Primary volume decay
  gainNode.gain.setValueAtTime(Math.max(0.001, volume), now)
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.22)

  // Mallet click high frequency transient
  clickOsc.type = 'triangle'
  const clickBaseFreq = 900 * pitch
  const clickEndFreq = 400 * pitch
  clickOsc.frequency.setValueAtTime(clickBaseFreq, now)
  clickOsc.frequency.exponentialRampToValueAtTime(clickEndFreq, now + 0.02)

  // Click volume decay
  clickGainNode.gain.setValueAtTime(Math.max(0.001, volume * 0.25), now)
  clickGainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.025)

  // Connect graph
  osc.connect(gainNode)
  clickOsc.connect(clickGainNode)
  gainNode.connect(ctx.destination)
  clickGainNode.connect(ctx.destination)

  // Trigger
  osc.start(now)
  osc.stop(now + 0.25)
  clickOsc.start(now)
  clickOsc.stop(now + 0.03)
}
