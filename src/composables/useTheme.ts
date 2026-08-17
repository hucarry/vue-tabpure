import { computed, watchEffect } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import type { ItabSettings } from '../types/itab'

interface ThemeStore {
  settings: ItabSettings
}

const defaultAccent = '#3b82f6'

function normalizeHexColor(value: string) {
  const color = value.trim()
  return /^#[\da-f]{6}$/i.test(color) ? color : defaultAccent
}

function hexToRgbChannels(color: string) {
  const hex = normalizeHexColor(color).slice(1)
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16)).join(' ')
}

export function useTheme(store: ThemeStore) {
  const prefersDark = usePreferredDark()
  const isDark = computed(() =>
    store.settings.followSystem ? prefersDark.value : store.settings.darkMode,
  )
  const accent = computed(() => normalizeHexColor(store.settings.themeColor))

  watchEffect(() => {
    const root = document.documentElement
    root.dataset.theme = isDark.value ? 'dark' : 'light'
    root.style.setProperty('--theme-accent', accent.value)
    root.style.setProperty('--theme-accent-rgb', hexToRgbChannels(accent.value))
  })

  return { isDark, accent }
}
