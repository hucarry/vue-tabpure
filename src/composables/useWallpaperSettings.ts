import { computed, ref } from 'vue'
import { useSettingsBindings } from './useSettingsBindings'
import { defaultOnlineWallpaper, pickOnlineWallpaper } from '../data/wallpapers'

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
  const wallpaperPreviewUrl = computed(() => wallpaperUrl.value || defaultOnlineWallpaper.url)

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

  async function fetchOnlineWallpaper() {
    isFetchingWallpaper.value = true
    wallpaperStatus.value = '正在获取在线壁纸'

    try {
      const wallpaper = pickOnlineWallpaper(wallpaperUrl.value)
      wallpaperUrl.value = wallpaper.url
      wallpaperSource.value = 'default'
      wallpaperAuthor.value = wallpaper.author
      wallpaperAuthorUrl.value = wallpaper.authorUrl
      wallpaperDownloadUrl.value = wallpaper.url
      wallpaperStatus.value = `来自 ${wallpaper.author}`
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
    fetchOnlineWallpaper,
    downloadWallpaper,
  }
}
