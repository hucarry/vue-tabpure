import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useSoundscapeEngine } from '../widgets/soundscape/composables/useSoundscapeEngine'
import { SOUND_PRESETS } from '../widgets/soundscape/types'

vi.mock('../utils/audioManager', () => ({
  getSharedAudioContext: vi.fn(() => null),
  playSynthesizedWoodenFish: vi.fn(),
}))

describe('soundscapeEngine', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('initializes default volumes and paused state', () => {
    const engine = useSoundscapeEngine('test-sound-1')
    expect(engine.isPlaying.value).toBe(false)
    expect(engine.masterVolume.value).toBe(80)
    expect(engine.rainVolume.value).toBe(50)
    expect(engine.waveVolume.value).toBe(0)
    expect(engine.fireVolume.value).toBe(30)
    expect(engine.timerText.value).toBe('已关闭')
  })

  it('applies preset properly', () => {
    const engine = useSoundscapeEngine('test-sound-2')
    const preset = SOUND_PRESETS.find((p) => p.name === '夏日沙滩')!
    expect(preset).toBeDefined()
    engine.applyPreset(preset)
    expect(engine.rainVolume.value).toBe(0)
    expect(engine.waveVolume.value).toBe(80)
    expect(engine.fireVolume.value).toBe(0)
  })

  it('formats timer countdown', () => {
    const engine = useSoundscapeEngine('test-sound-3')
    engine.timeLeft.value = 125 // 2m 5s
    expect(engine.timerText.value).toBe('02:05')
  })
})
