import { computed, ref } from 'vue'
import { useSettingsBindings } from './useSettingsBindings'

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

const defaultWallpaperUrl =
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80'

const pexelsApiKey = (
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PEXELS_API_KEY || ''
).trim()

export function useWallpaperSettings() {
  const {
    wallpaperUrl,
    wallpaperSource,
    wallpaperAuthor,
    wallpaperAuthorUrl,
    wallpaperDownloadUrl,
  } = useSettingsBindings()

  const wallpaperFileInputRef = ref<HTMLInputElement | null>(null)
  const wallpaperStatus = ref('')
  const isFetchingWallpaper = ref(false)
  const wallpaperPreviewUrl = computed(() => wallpaperUrl.value || defaultWallpaperUrl)

  function openWallpaperFilePicker() {
    wallpaperFileInputRef.value?.click()
  }

  function handleWallpaperFileChange(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      wallpaperUrl.value = String(reader.result || '')
      wallpaperSource.value = 'local'
      wallpaperAuthor.value = ''
      wallpaperAuthorUrl.value = ''
      wallpaperDownloadUrl.value = ''
      wallpaperStatus.value = '已应用本地壁纸'
      input.value = ''
    }
    reader.readAsDataURL(file)
  }

  async function fetchPexelsWallpaper() {
    if (!pexelsApiKey) {
      wallpaperStatus.value = '请先配置 VITE_PEXELS_API_KEY'
      return
    }

    isFetchingWallpaper.value = true
    wallpaperStatus.value = '正在获取在线壁纸'

    try {
      const page = Math.max(1, Math.floor(Math.random() * 30))
      const response = await fetch(
        `https://api.pexels.com/v1/search?query=nature%20wallpaper&orientation=landscape&per_page=1&page=${page}`,
        {
          headers: {
            Authorization: pexelsApiKey,
          },
        },
      )

      if (!response.ok) {
        throw new Error('Pexels request failed')
      }

      const data = (await response.json()) as PexelsSearchResponse
      const photo = data.photos[0]
      if (!photo) {
        throw new Error('No wallpaper found')
      }

      wallpaperUrl.value = photo.src.large2x || photo.src.landscape || photo.src.original
      wallpaperSource.value = 'pexels'
      wallpaperAuthor.value = photo.photographer
      wallpaperAuthorUrl.value = photo.photographer_url
      wallpaperDownloadUrl.value = photo.src.original || photo.url
      wallpaperStatus.value = `来自 Pexels · ${photo.photographer}`
    } catch {
      wallpaperStatus.value = '在线壁纸获取失败'
    } finally {
      isFetchingWallpaper.value = false
    }
  }

  function downloadWallpaper() {
    const url = wallpaperDownloadUrl.value || wallpaperUrl.value
    if (!url) {
      wallpaperStatus.value = '当前没有可下载的壁纸'
      return
    }

    const link = document.createElement('a')
    link.href = url
    link.download = wallpaperSource.value === 'local' ? 'itab-wallpaper.png' : 'itab-wallpaper.jpg'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return {
    wallpaperFileInputRef,
    wallpaperStatus,
    isFetchingWallpaper,
    wallpaperPreviewUrl,
    openWallpaperFilePicker,
    handleWallpaperFileChange,
    fetchPexelsWallpaper,
    downloadWallpaper,
  }
}
