import { ref, computed, watch, getCurrentInstance, onUnmounted } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import { getSharedAudioContext } from '../../../utils/audioManager'
import type { TimerMode, TimerStatus, FocusRecord } from '../types'

export function usePomodoroEngine(widgetId?: string) {
  const mode = ref<TimerMode>('focus')
  const status = ref<TimerStatus>('idle')

  const focusDuration = useWidgetStorage('pomodoro-focus-time', 1500, {
    widgetId,
    debounce: 300,
  })
  const restDuration = useWidgetStorage('pomodoro-rest-time', 300, {
    widgetId,
    debounce: 300,
  })

  const timeLeft = ref(focusDuration.value)
  let timerId: number | undefined

  const history = useWidgetStorage<FocusRecord[]>('itab-pomodoro-history', [], {
    widgetId,
    debounce: 300,
  })

  const todayCompletedCount = computed(() => {
    const todayStr = new Date().toISOString().split('T')[0]
    return history.value.filter((record) => record.date === todayStr).length
  })

  function playAlertSound() {
    try {
      const ctx = getSharedAudioContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(800, ctx.currentTime)
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + 1.2)
    } catch (e) {
      console.error('播放提示音失败:', e)
    }
  }

  let noiseNode: ScriptProcessorNode | null = null
  let gainNode: GainNode | null = null
  const isWhiteNoisePlaying = ref(false)
  const whiteNoiseVolume = ref(0.2)

  function startWhiteNoise() {
    try {
      const ctx = getSharedAudioContext()
      if (!ctx) return

      if (noiseNode) return

      noiseNode = ctx.createScriptProcessor(4096, 1, 1)
      let lastOut = 0.0
      noiseNode.onaudioprocess = (e) => {
        const output = e.outputBuffer.getChannelData(0)
        for (let i = 0; i < output.length; i++) {
          const white = Math.random() * 2 - 1
          output[i] = 0.95 * lastOut + 0.05 * white
          lastOut = output[i] ?? 0
          output[i] = (output[i] ?? 0) * 1.5
        }
      }

      gainNode = ctx.createGain()
      gainNode.gain.setValueAtTime(whiteNoiseVolume.value * 0.15, ctx.currentTime)

      noiseNode.connect(gainNode)
      gainNode.connect(ctx.destination)
      isWhiteNoisePlaying.value = true
    } catch (e) {
      console.error('启动白噪音失败:', e)
    }
  }

  function stopWhiteNoise() {
    if (noiseNode) {
      noiseNode.disconnect()
      noiseNode = null
    }
    isWhiteNoisePlaying.value = false
  }

  function toggleWhiteNoise() {
    if (isWhiteNoisePlaying.value) {
      stopWhiteNoise()
    } else {
      startWhiteNoise()
    }
  }

  watch(whiteNoiseVolume, (newVol) => {
    if (gainNode) {
      const ctx = getSharedAudioContext()
      if (ctx) {
        gainNode.gain.setValueAtTime(newVol * 0.15, ctx.currentTime)
      }
    }
  })

  const maxDuration = computed(() =>
    mode.value === 'focus' ? focusDuration.value : restDuration.value,
  )

  const progressPercent = computed(() => {
    if (maxDuration.value <= 0) return 0
    return timeLeft.value / maxDuration.value
  })

  const strokeDashoffset = computed(() => {
    const circumference = 2 * Math.PI * 45
    return circumference * (1 - progressPercent.value)
  })

  const timeDisplay = computed(() => {
    const mins = Math.floor(timeLeft.value / 60)
    const secs = timeLeft.value % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  })

  function startTimer() {
    if (status.value === 'running') return
    status.value = 'running'

    timerId = window.setInterval(() => {
      if (timeLeft.value > 0) {
        timeLeft.value--
      } else {
        handleTimerComplete()
      }
    }, 1000)
  }

  function pauseTimer() {
    if (status.value !== 'running') return
    status.value = 'paused'
    if (timerId !== undefined) {
      window.clearInterval(timerId)
      timerId = undefined
    }
  }

  function resetTimer() {
    pauseTimer()
    status.value = 'idle'
    timeLeft.value = mode.value === 'focus' ? focusDuration.value : restDuration.value
  }

  function handleTimerComplete() {
    pauseTimer()
    playAlertSound()

    if (mode.value === 'focus') {
      const now = new Date()
      const record: FocusRecord = {
        id: createUniqueId('focus'),
        date: now.toISOString().split('T')[0] ?? '',
        time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        duration: Math.round(focusDuration.value / 60),
      }
      history.value.unshift(record)

      mode.value = 'rest'
      timeLeft.value = restDuration.value
    } else {
      mode.value = 'focus'
      timeLeft.value = focusDuration.value
    }

    status.value = 'idle'
  }

  function switchMode(newMode: TimerMode) {
    pauseTimer()
    mode.value = newMode
    status.value = 'idle'
    timeLeft.value = newMode === 'focus' ? focusDuration.value : restDuration.value
  }

  const showDetail = ref(false)
  const inputFocusTime = ref(Math.round(focusDuration.value / 60))
  const inputRestTime = ref(Math.round(restDuration.value / 60))

  watch(showDetail, (val) => {
    if (val) {
      inputFocusTime.value = Math.round(focusDuration.value / 60)
      inputRestTime.value = Math.round(restDuration.value / 60)
    }
  })

  function saveSettingsAction() {
    const fTime = Math.max(1, inputFocusTime.value) * 60
    const rTime = Math.max(1, inputRestTime.value) * 60

    focusDuration.value = fTime
    restDuration.value = rTime

    resetTimer()
    showDetail.value = false
  }

  if (getCurrentInstance()) {
    onUnmounted(() => {
      if (timerId !== undefined) {
        window.clearInterval(timerId)
      }
      stopWhiteNoise()
    })
  }

  return {
    mode,
    status,
    focusDuration,
    restDuration,
    timeLeft,
    history,
    todayCompletedCount,
    maxDuration,
    progressPercent,
    strokeDashoffset,
    timeDisplay,
    isWhiteNoisePlaying,
    whiteNoiseVolume,
    showDetail,
    inputFocusTime,
    inputRestTime,
    startTimer,
    pauseTimer,
    resetTimer,
    switchMode,
    startWhiteNoise,
    stopWhiteNoise,
    toggleWhiteNoise,
    saveSettingsAction,
  }
}
