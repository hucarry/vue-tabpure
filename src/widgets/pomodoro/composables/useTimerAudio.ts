import { ref, watch, getCurrentScope, onScopeDispose, type Ref } from 'vue'
import { getSharedAudioContext } from '../../../utils/audioManager'
export function useTimerAudio(volume: Ref<number>) {
  const playing = ref(false)
  const error = ref('')
  let source: AudioBufferSourceNode | undefined
  let gain: GainNode | undefined
  function stop() {
    source?.stop()
    source?.disconnect()
    gain?.disconnect()
    source = undefined
    gain = undefined
    playing.value = false
  }
  function toggle() {
    if (playing.value) {
      stop()
      return
    }
    error.value = ''
    try {
      const ctx = getSharedAudioContext()
      if (!ctx) throw new Error()
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      source = ctx.createBufferSource()
      gain = ctx.createGain()
      gain.gain.value = volume.value * 0.15
      source.buffer = buffer
      source.loop = true
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start()
      playing.value = true
    } catch {
      stop()
      error.value = '无法播放白噪音，请检查浏览器音频设置'
    }
  }
  function chime() {
    try {
      const ctx = getSharedAudioContext()
      if (!ctx || ctx.state !== 'running') return
      const tone = ctx.createOscillator(),
        level = ctx.createGain()
      tone.frequency.value = 784
      level.gain.setValueAtTime(0.18, ctx.currentTime)
      level.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1)
      tone.connect(level)
      level.connect(ctx.destination)
      tone.onended = () => {
        tone.disconnect()
        level.disconnect()
      }
      tone.start()
      tone.stop(ctx.currentTime + 1)
    } catch {
      error.value = '无法播放结束提示音'
    }
  }
  watch(volume, (v) => {
    if (gain) gain.gain.value = v * 0.15
  })
  if (getCurrentScope()) onScopeDispose(stop)
  return { playing, toggle, stop, chime, error }
}
