import { computed, onMounted, shallowRef, watch } from 'vue'
import type { ItabSettings } from '../types/itab'
import { getStorageItem, setStorageItem } from '../utils/storageAdapter'

interface WallpaperStore {
  settings: ItabSettings
}

interface PexelsPhoto {
  photographer: string
  photographer_url: string
  url: string
  src: {
    landscape: string
    large2x: string
    original: string
  }
}

interface PexelsSearchResponse {
  photos: PexelsPhoto[]
}

const wallpaperLastSwitchKey = 'itab-wallpaper-last-switch'
const pexelsApiKey = (import.meta.env.VITE_PEXELS_API_KEY ?? '').trim()

const PEXELS_CONFIG = {
  baseUrl: 'https://api.pexels.com/v1/search',
  query: 'nature wallpaper',
  orientation: 'landscape',
  perPage: 1,
  maxPage: 30,
} as const

const WALLPAPER_INTERVALS = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
} as const

const fallbackWallpapers = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1472214222541-d510753a4707?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1433832597046-4f10e10ac764?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1920&q=80',
] as const
const defaultFallbackWallpaper = fallbackWallpapers[0]

function pickFallbackWallpaper(currentUrl: string) {
  const available = fallbackWallpapers.filter((url) => url !== currentUrl)
  return available[Math.floor(Math.random() * available.length)] ?? defaultFallbackWallpaper
}

function applyFallbackWallpaper(settings: ItabSettings) {
  const randomUrl = pickFallbackWallpaper(settings.wallpaperUrl)

  settings.wallpaperUrl = randomUrl
  settings.wallpaperSource = 'default'
  settings.wallpaperAuthor = 'Unsplash Curated'
  settings.wallpaperAuthorUrl = 'https://unsplash.com'
  settings.wallpaperDownloadUrl = randomUrl
}

export function useWallpaper(store: WallpaperStore) {
  const isSwitchingWallpaper = shallowRef(false)

  const wallpaperBackgroundStyle = computed(() => ({
    backgroundImage: store.settings.wallpaperUrl
      ? `url("${store.settings.wallpaperUrl}")`
      : undefined,
    backgroundSize: store.settings.wallpaperUrl ? 'cover' : undefined,
    backgroundPosition: store.settings.wallpaperUrl ? 'center' : undefined,
    filter: `blur(${store.settings.wallpaperBlur}px)`,
    transform: `scale(${1 + store.settings.wallpaperBlur / 150})`,
  }))

  async function switchOnlineWallpaper() {
    if (isSwitchingWallpaper.value) {
      return
    }

    isSwitchingWallpaper.value = true
    try {
      if (!pexelsApiKey) {
        applyFallbackWallpaper(store.settings)
        setStorageItem(wallpaperLastSwitchKey, String(Date.now()))
        return
      }

      const page = Math.max(1, Math.floor(Math.random() * PEXELS_CONFIG.maxPage))
      const url = new URL(PEXELS_CONFIG.baseUrl)
      url.searchParams.set('query', PEXELS_CONFIG.query)
      url.searchParams.set('orientation', PEXELS_CONFIG.orientation)
      url.searchParams.set('per_page', String(PEXELS_CONFIG.perPage))
      url.searchParams.set('page', String(page))

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: pexelsApiKey,
        },
      })

      if (!response.ok) {
        throw new Error('Pexels request failed')
      }

      const data = (await response.json()) as PexelsSearchResponse
      const photo = data.photos[0]
      if (!photo) {
        throw new Error('No wallpaper found')
      }

      store.settings.wallpaperUrl = photo.src.large2x || photo.src.landscape || photo.src.original
      store.settings.wallpaperSource = 'pexels'
      store.settings.wallpaperAuthor = photo.photographer
      store.settings.wallpaperAuthorUrl = photo.photographer_url
      store.settings.wallpaperDownloadUrl = photo.src.original || photo.url
      setStorageItem(wallpaperLastSwitchKey, String(Date.now()))
    } catch {
      applyFallbackWallpaper(store.settings)
      setStorageItem(wallpaperLastSwitchKey, String(Date.now()))
    } finally {
      isSwitchingWallpaper.value = false
    }
  }

  function refreshAutoWallpaperIfNeeded() {
    if (store.settings.autoWallpaper === 'none' || !pexelsApiKey) {
      return
    }

    const lastSwitch = Number(getStorageItem(wallpaperLastSwitchKey) || 0)
    const interval = WALLPAPER_INTERVALS[store.settings.autoWallpaper as keyof typeof WALLPAPER_INTERVALS] ?? WALLPAPER_INTERVALS.daily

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
