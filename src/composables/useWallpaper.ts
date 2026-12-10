import { computed, onMounted, shallowRef, watch } from 'vue'
import type { ItabSettings } from '../types/itab'
import { getStorageItem, setStorageItem } from '../utils/storageAdapter'
import { pickOnlineWallpaper } from '../data/wallpapers'

interface WallpaperStore {
  settings: ItabSettings
}

const wallpaperLastSwitchKey = 'itab-wallpaper-last-switch'

const WALLPAPER_INTERVALS = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
} as const

function applyOnlineWallpaper(settings: ItabSettings) {
  const wallpaper = pickOnlineWallpaper(settings.wallpaperUrl)

  settings.wallpaperUrl = wallpaper.url
  settings.wallpaperSource = 'default'
  settings.wallpaperAuthor = wallpaper.author
  settings.wallpaperAuthorUrl = wallpaper.authorUrl
  settings.wallpaperDownloadUrl = wallpaper.url
}

export function useWallpaper(store: WallpaperStore) {
  const isSwitchingWallpaper = shallowRef(false)

  const wallpaperBackgroundStyle = computed(() => {
    const raw = store.settings.wallpaperUrl.trim()
    const isGradient = /^(linear|radial|conic)-gradient\(/i.test(raw)
    const isSolidColor = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(raw)

    return {
      background: isSolidColor ? raw : undefined,
      backgroundImage: !raw
        ? undefined
        : isSolidColor
          ? 'none'
          : isGradient
            ? raw
            : `url("${raw}")`,
      backgroundSize: raw && !isGradient && !isSolidColor ? 'cover' : undefined,
      backgroundPosition: raw && !isGradient && !isSolidColor ? 'center' : undefined,
      filter: `blur(${store.settings.wallpaperBlur}px)`,
      transform: `scale(${1 + store.settings.wallpaperBlur / 150})`,
    }
  })

  async function switchOnlineWallpaper() {
    if (isSwitchingWallpaper.value) {
      return
    }

    isSwitchingWallpaper.value = true
    try {
      applyOnlineWallpaper(store.settings)
      setStorageItem(wallpaperLastSwitchKey, String(Date.now()))
    } finally {
      isSwitchingWallpaper.value = false
    }
  }

  function refreshAutoWallpaperIfNeeded() {
    if (store.settings.autoWallpaper === 'none') {
      return
    }

    const lastSwitch = Number(getStorageItem(wallpaperLastSwitchKey) || 0)
    const interval =
      WALLPAPER_INTERVALS[store.settings.autoWallpaper as keyof typeof WALLPAPER_INTERVALS] ??
      WALLPAPER_INTERVALS.daily

    if (Date.now() - lastSwitch >= interval) {
      void switchOnlineWallpaper()
    }
  }

  onMounted(refreshAutoWallpaperIfNeeded)

  watch(() => store.settings.autoWallpaper, refreshAutoWallpaperIfNeeded)

  return {
    isSwitchingWallpaper,
    wallpaperBackgroundStyle,
    switchOnlineWallpaper,
  }
}
