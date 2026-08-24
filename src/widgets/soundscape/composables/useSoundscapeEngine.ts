import { ref, computed, watch, onUnmounted, getCurrentInstance } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { getSharedAudioContext } from '../../../utils/audioManager'
import { type SoundPreset, SOUND_PRESETS, TIMER_OPTIONS } from '../types'

export function useSoundscapeEngine(widgetId?: string) {
  const isPlaying = ref(false)
  const masterVolume = useWidgetStorage('itab-soundscape-master-vol', 80, { widgetId })
  const rainVolume = useWidgetStorage('itab-soundscape-rain-vol', 50, { widgetId })
  const waveVolume = useWidgetStorage('itab-soundscape-wave-vol', 0, { widgetId })
  const fireVolume = useWidgetStorage('itab-soundscape-fire-vol', 30, { widgetId })

  const timerDuration = ref(0)
  const timeLeft = ref(0)
  let timerInterval: number | null = null

  // Web Audio Synth Engine Variables
  let audioCtx: AudioContext | null = null
  let synthNode: ScriptProcessorNode | null = null
  let gainNode: GainNode | null = null
  let analyserNode: AnalyserNode | null = null
  let visualizerAnimationId: number | null = null

  const audioFrequencies = ref<number[]>(new Array(16).fill(0))

  // Paul Kellet's Pink Noise filter coefficients for stereo
  let b0_L = 0,
    b1_L = 0,
    b2_L = 0,
    b3_L = 0,
    b4_L = 0,
    b5_L = 0,
    b6_L = 0
  let b0_R = 0,
    b1_R = 0,
    b2_R = 0,
    b3_R = 0,
    b4_R = 0,
    b5_R = 0,
    b6_R = 0

  let rain_filter_L = 0
  let rain_filter_R = 0
  let wave_filter_L = 0
  let wave_filter_R = 0
  let fire_rumble_L = 0
  let fire_rumble_R = 0

  let pop_env_L = 0
  let pop_env_R = 0
  let waveTime = 0
  const waveSpeed = 0.08 // ~12 seconds per wave

  function initAudio() {
    if (audioCtx) return

    audioCtx = getSharedAudioContext()
    if (!audioCtx) {
      return
    }
    analyserNode = audioCtx.createAnalyser()
    analyserNode.fftSize = 64

    gainNode = audioCtx.createGain()
    gainNode.gain.setValueAtTime(masterVolume.value / 100, audioCtx.currentTime)

    synthNode = audioCtx.createScriptProcessor(4096, 0, 2)
    synthNode.onaudioprocess = (e) => {
      const outputL = e.outputBuffer.getChannelData(0)
      const outputR = e.outputBuffer.getChannelData(1)
      const len = outputL.length

      const sampleRate = audioCtx?.sampleRate || 44100
      const volRain = rainVolume.value / 100
      const volWave = waveVolume.value / 100
      const volFire = fireVolume.value / 100

      for (let i = 0; i < len; i++) {
        // 1. Generate Pink Noise (Stereo)
        const whiteL = Math.random() * 2 - 1
        const whiteR = Math.random() * 2 - 1

        b0_L = 0.99886 * b0_L + whiteL * 0.0555179
        b1_L = 0.99332 * b1_L + whiteL * 0.0750759
        b2_L = 0.969 * b2_L + whiteL * 0.153852
        b3_L = 0.8665 * b3_L + whiteL * 0.3104856
        b4_L = 0.55 * b4_L + whiteL * 0.5329522
        b5_L = -0.7616 * b5_L - whiteL * 0.016898
        const pinkL = b0_L + b1_L + b2_L + b3_L + b4_L + b5_L + b6_L + whiteL * 0.5362
        b6_L = whiteL * 0.115926

        b0_R = 0.99886 * b0_R + whiteR * 0.0555179
        b1_R = 0.99332 * b1_R + whiteR * 0.0750759
        b2_R = 0.969 * b2_R + whiteR * 0.153852
        b3_R = 0.8665 * b3_R + whiteR * 0.3104856
        b4_R = 0.55 * b4_R + whiteR * 0.5329522
        b5_R = -0.7616 * b5_R - whiteR * 0.016898
        const pinkR = b0_R + b1_R + b2_R + b3_R + b4_R + b5_R + b6_R + whiteR * 0.5362
        b6_R = whiteR * 0.115926

        // 2. Synthesize Rain (Deep, lowpass filtered pink noise)
        rain_filter_L = rain_filter_L * 0.88 + pinkL * 0.12
        rain_filter_R = rain_filter_R * 0.88 + pinkR * 0.12
        const rainOutL = rain_filter_L * volRain * 0.7
        const rainOutR = rain_filter_R * volRain * 0.7

        // 3. Synthesize Waves (Slow rolling gains modulated by LFO)
        waveTime += 1 / sampleRate
        const lfoL = Math.sin(waveTime * waveSpeed * 2 * Math.PI) * 0.5 + 0.5
        const lfoR = Math.sin((waveTime * waveSpeed + 0.25) * 2 * Math.PI) * 0.5 + 0.5

        const alphaL = 0.04 + 0.12 * lfoL
        const alphaR = 0.04 + 0.12 * lfoR
        wave_filter_L = wave_filter_L * (1 - alphaL) + pinkL * alphaL
        wave_filter_R = wave_filter_R * (1 - alphaR) + pinkR * alphaR

        const waveOutL = wave_filter_L * lfoL * volWave * 1.2
        const waveOutR = wave_filter_R * lfoR * volWave * 1.2

        // 4. Synthesize Camp Fire (Deep rumble lowpass + random cracking pops)
        fire_rumble_L = fire_rumble_L * 0.982 + pinkL * 0.018
        fire_rumble_R = fire_rumble_R * 0.982 + pinkR * 0.018

        if (Math.random() < 0.00012) {
          pop_env_L = 1.0 + Math.random() * 0.8
        }
        pop_env_L *= 0.994
        const popL = pop_env_L > 0.01 ? (Math.random() * 2 - 1) * Math.pow(pop_env_L, 2.5) : 0

        if (Math.random() < 0.00012) {
          pop_env_R = 1.0 + Math.random() * 0.8
        }
        pop_env_R *= 0.994
        const popR = pop_env_R > 0.01 ? (Math.random() * 2 - 1) * Math.pow(pop_env_R, 2.5) : 0

        const sparkL = Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.18 : 0
        const sparkR = Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.18 : 0

        const fireOutL = (fire_rumble_L * 1.4 + popL * 0.5 + sparkL) * volFire
        const fireOutR = (fire_rumble_R * 1.4 + popR * 0.5 + sparkR) * volFire

        // 5. Mix Outputs
        outputL[i] = (rainOutL + waveOutL + fireOutL) * 0.6
        outputR[i] = (rainOutR + waveOutR + fireOutR) * 0.6
      }
    }

    synthNode.connect(analyserNode)
    analyserNode.connect(gainNode)
    gainNode.connect(audioCtx.destination)
  }

  function startVisualizer() {
    if (!analyserNode) return
    const bufferLength = analyserNode.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const draw = () => {
      if (!isPlaying.value || !analyserNode) return
      visualizerAnimationId = requestAnimationFrame(draw)
      analyserNode.getByteFrequencyData(dataArray)

      const step = Math.floor(bufferLength / 16)
      const freqs: number[] = []
      for (let i = 0; i < 16; i++) {
        let sum = 0
        for (let j = 0; j < step; j++) {
          sum += dataArray[i * step + j] || 0
        }
        freqs.push(sum / step)
      }
      audioFrequencies.value = freqs
    }
    draw()
  }

  function stopVisualizer() {
    if (visualizerAnimationId) {
      cancelAnimationFrame(visualizerAnimationId)
      visualizerAnimationId = null
    }
    audioFrequencies.value = new Array(16).fill(0)
  }

  function startAudio() {
    initAudio()
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume()
    }
    isPlaying.value = true
    startVisualizer()
  }

  function stopAudio() {
    isPlaying.value = false
    stopVisualizer()
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend()
    }
  }

  function togglePlay() {
    if (isPlaying.value) {
      stopAudio()
    } else {
      startAudio()
    }
  }

  watch(masterVolume, (newVol) => {
    if (gainNode && audioCtx) {
      gainNode.gain.setValueAtTime(newVol / 100, audioCtx.currentTime)
    }
  })

  function applyPreset(preset: SoundPreset) {
    rainVolume.value = preset.rain
    waveVolume.value = preset.wave
    fireVolume.value = preset.fire
    if (!isPlaying.value) {
      startAudio()
    }
  }

  const timerText = computed(() => {
    if (timeLeft.value <= 0) return '已关闭'
    const m = Math.floor(timeLeft.value / 60)
    const s = timeLeft.value % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  })

  function selectTimer(seconds: number) {
    timerDuration.value = seconds
    timeLeft.value = seconds

    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }

    if (seconds > 0) {
      if (!isPlaying.value) {
        startAudio()
      }

      timerInterval = window.setInterval(() => {
        if (timeLeft.value > 0) {
          timeLeft.value--
          if (timeLeft.value === 0) {
            stopAudio()
            selectTimer(0)
          }
        }
      }, 1000)
    }
  }

  if (getCurrentInstance()) {
    onUnmounted(() => {
      stopAudio()
      if (timerInterval) {
        clearInterval(timerInterval)
      }
    })
  }

  return {
    isPlaying,
    masterVolume,
    rainVolume,
    waveVolume,
    fireVolume,
    timerDuration,
    timeLeft,
    timerText,
    audioFrequencies,
    presets: SOUND_PRESETS,
    timerOptions: TIMER_OPTIONS,
    startAudio,
    stopAudio,
    togglePlay,
    applyPreset,
    selectTimer,
  }
}
