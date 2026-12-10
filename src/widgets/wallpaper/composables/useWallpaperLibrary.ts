import { computed, ref } from 'vue'
import { onlineWallpapers, pickOnlineWallpaper } from '../../../data/wallpapers'
import { useItabStore } from '../../../stores/itab'
import { fetchWithRetry } from '../../../utils/fetchWithRetry'
import { getJsonStorage, setJsonStorage } from '../../../utils/storageAdapter'
import {
  getWidgetIndexedDbValue,
  isWidgetIndexedDbSupported,
  setWidgetIndexedDbValue,
} from '../../../utils/widgetIndexedDb'
import { solidWallpapers, type WallpaperItem } from '../types'

export const WALLPAPER_FAVORITES_STORAGE_KEY = 'itab-wallpaper-favorites'
export const WALLPAPER_CUSTOM_STORAGE_KEY = 'itab-wallpaper-custom-items'
const BING_CACHE_KEY = 'itab-bing-wallpapers-cache-v2'
const BING_CACHE_TTL_MS = 60 * 60 * 1000

interface BingImageEntry {
  url?: string
  urlbase?: string
  title?: string
  copyright?: string
  copyrightlink?: string
}

interface BingApiResponse {
  images?: BingImageEntry[]
  data?: BingImageEntry[]
}

interface BingCachePayload {
  updatedAt: number
  items: WallpaperItem[]
}

export function isCssWallpaper(url: string): boolean {
  const trimmed = url.trim()
  return (
    /^(linear|radial|conic)-gradient\(/i.test(trimmed) ||
    /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(trimmed)
  )
}

export function isWallpaperFavorite(favorites: readonly WallpaperItem[], url: string): boolean {
  const normalized = url.trim()
  if (!normalized) return false
  return favorites.some((item) => item.url === normalized)
}

export function toggleWallpaperFavorite(
  favorites: readonly WallpaperItem[],
  candidate: WallpaperItem,
): WallpaperItem[] {
  const exists = favorites.some((item) => item.url === candidate.url)
  if (exists) {
    return favorites.filter((item) => item.url !== candidate.url)
  }
  return [{ ...candidate }, ...favorites]
}

export function parseBingImages(data: BingApiResponse): WallpaperItem[] {
  const images = Array.isArray(data?.images)
    ? data.images
    : Array.isArray(data?.data)
      ? data.data
      : []
  return images
    .slice(0, 120)
    .filter((img): img is BingImageEntry & { url: string } => typeof img.url === 'string' && !!img.url)
    .map((img, index) => {
      const fullUrl = img.url.startsWith('http') ? img.url : `https://cn.bing.com${img.url}`
      const thumbUrl = img.urlbase
        ? `https://cn.bing.com${img.urlbase}_400x240.jpg`
        : fullUrl
      const uhdUrl = img.urlbase
        ? `https://cn.bing.com${img.urlbase}_UHD.jpg`
        : fullUrl

      return {
        id: `bing:${img.urlbase || index}`,
        url: fullUrl,
        thumbUrl,
        title: img.title || '必应每日壁纸',
        author: '必应壁纸',
        authorUrl: img.copyrightlink || 'https://cn.bing.com',
        downloadUrl: uhdUrl,
        source: 'bing',
        copyright: img.copyright || '',
      }
    })
}

async function readPersistentList(key: string): Promise<WallpaperItem[]> {
  if (isWidgetIndexedDbSupported()) {
    try {
      const stored = await getWidgetIndexedDbValue<WallpaperItem[]>(key)
      if (Array.isArray(stored)) {
        return stored
      }
    } catch {
      // Fallback to localStorage below
    }
  }
  const fallback = getJsonStorage<WallpaperItem[]>(key, [])
  return Array.isArray(fallback) ? fallback : []
}

async function writePersistentList(key: string, items: WallpaperItem[]): Promise<void> {
  const plainItems = items.map((item) => ({ ...item }))
  if (isWidgetIndexedDbSupported()) {
    try {
      await setWidgetIndexedDbValue(key, plainItems)
      return
    } catch {
      // Fallback to localStorage below
    }
  }
  setJsonStorage(key, plainItems)
}

const officialExtraItems: WallpaperItem[] = [
  {
    id: 'official:arch-1',
    url: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=600&q=80',
    title: '现代建筑几何',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'architecture',
    hotScore: 95,
  },
  {
    id: 'official:art-1',
    url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=600&q=80',
    title: '流体抽象艺术',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'art',
    hotScore: 92,
  },
  {
    id: 'official:life-1',
    url: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=80',
    title: '盛夏繁花',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'life',
    hotScore: 89,
  },
  {
    id: 'official:texture-1',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
    title: '海浪纹理',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'texture',
    hotScore: 94,
  },
  {
    id: 'official:people-1',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
    title: '光影人像',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'people',
    hotScore: 86,
  },
  {
    id: 'official:other-1',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80',
    title: '深空星轨',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'other',
    hotScore: 97,
  },
]

const defaultOfficialTags: WallpaperItem['tag'][] = [
  'nature',
  'nature',
  'nature',
  'nature',
  'nature',
  'nature',
  'nature',
  'art',
  'architecture',
  'anime',
]

const officialPoolItems: WallpaperItem[] = [
  ...onlineWallpapers.map((item, idx) => ({
    id: `official:${idx}`,
    url: item.url,
    thumbUrl: item.url.replace('w=1920', 'w=600'),
    title: `精选风景 #${idx + 1}`,
    author: item.author,
    authorUrl: item.authorUrl,
    downloadUrl: item.url,
    source: 'official' as const,
    tag: defaultOfficialTags[idx] ?? 'nature',
    hotScore: 90 - idx,
  })),
  ...officialExtraItems,
  {
    id: 'official:more-1',
    url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80',
    title: '雪山星空',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'nature',
    hotScore: 98,
  },
  {
    id: 'official:more-2',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    title: '霓虹赛博夜色',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'art',
    hotScore: 93,
  },
  {
    id: 'official:more-3',
    url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=600&q=80',
    title: '城市天际线',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'architecture',
    hotScore: 91,
  },
  {
    id: 'official:more-4',
    url: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80',
    title: '旷野公路',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'nature',
    hotScore: 88,
  },
  {
    id: 'official:more-5',
    url: 'https://images.unsplash.com/photo-1511884642898-4c92249e20b6?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1511884642898-4c92249e20b6?auto=format&fit=crop&w=600&q=80',
    title: '林间晨雾',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1511884642898-4c92249e20b6?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'nature',
    hotScore: 87,
  },
  {
    id: 'official:more-6',
    url: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=600&q=80',
    title: '彩色光斑',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'texture',
    hotScore: 85,
  },
  {
    id: 'official:more-7',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80',
    title: '静谧航行',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'anime',
    hotScore: 96,
  },
  {
    id: 'official:more-8',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80',
    title: '云端山巅',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
    downloadUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80',
    source: 'official',
    tag: 'nature',
    hotScore: 94,
  },
]

export const officialWallpaperItems: WallpaperItem[] = officialPoolItems

export function useWallpaperLibrary() {
  const store = useItabStore()

  const favorites = ref<WallpaperItem[]>([])
  const customItems = ref<WallpaperItem[]>([])
  const bingItems = ref<WallpaperItem[]>([])
  const isLoadingBing = ref(false)
  const bingError = ref('')
  const isReady = ref(false)

  const currentWallpaperUrl = computed(() => store.settings.wallpaperUrl || '')

  const isCurrentFavorited = computed(() =>
    isWallpaperFavorite(favorites.value, currentWallpaperUrl.value),
  )

  const currentWallpaperItem = computed<WallpaperItem>(() => {
    const url = currentWallpaperUrl.value
    const matched =
      favorites.value.find((i) => i.url === url) ||
      bingItems.value.find((i) => i.url === url) ||
      officialWallpaperItems.find((i) => i.url === url) ||
      solidWallpapers.find((i) => i.url === url) ||
      customItems.value.find((i) => i.url === url)

    if (matched) return matched

    return {
      id: `current:${url.slice(0, 32)}`,
      url,
      title: store.settings.wallpaperAuthor ? `${store.settings.wallpaperAuthor} 壁纸` : '当前主页壁纸',
      author: store.settings.wallpaperAuthor || (store.settings.wallpaperSource === 'local' ? '本地壁纸' : '自定义'),
      authorUrl: store.settings.wallpaperAuthorUrl,
      downloadUrl: store.settings.wallpaperDownloadUrl || url,
      source: store.settings.wallpaperSource === 'local' ? 'custom' : 'official',
    }
  })

  async function initLibrary() {
    if (isReady.value) return
    const [loadedFavs, loadedCustom] = await Promise.all([
      readPersistentList(WALLPAPER_FAVORITES_STORAGE_KEY),
      readPersistentList(WALLPAPER_CUSTOM_STORAGE_KEY),
    ])
    favorites.value = loadedFavs
    customItems.value = loadedCustom
    isReady.value = true
  }

  function applyWallpaper(item: WallpaperItem) {
    store.settings.wallpaperUrl = item.url
    store.settings.wallpaperSource = item.source === 'custom' ? 'local' : 'default'
    store.settings.wallpaperAuthor = item.author
    store.settings.wallpaperAuthorUrl = item.authorUrl || ''
    store.settings.wallpaperDownloadUrl = isCssWallpaper(item.url)
      ? ''
      : item.downloadUrl || item.url
  }

  function switchRandomWallpaper() {
    const next = pickOnlineWallpaper(store.settings.wallpaperUrl)
    applyWallpaper({
      id: `official:random`,
      url: next.url,
      title: '精选风景',
      author: next.author,
      authorUrl: next.authorUrl,
      downloadUrl: next.url,
      source: 'official',
    })
  }

  async function toggleFavorite(item: WallpaperItem) {
    favorites.value = toggleWallpaperFavorite(favorites.value, item)
    await writePersistentList(WALLPAPER_FAVORITES_STORAGE_KEY, favorites.value)
  }

  async function toggleCurrentFavorite() {
    if (!currentWallpaperUrl.value) return
    await toggleFavorite(currentWallpaperItem.value)
  }

  async function addCustomWallpaper(url: string, title = '自定义壁纸') {
    const trimmed = url.trim()
    if (!trimmed) return
    const item: WallpaperItem = {
      id: `custom:${Date.now()}`,
      url: trimmed,
      title,
      author: '自定义壁纸',
      downloadUrl: isCssWallpaper(trimmed) || trimmed.startsWith('data:') ? '' : trimmed,
      source: 'custom',
    }
    customItems.value = [item, ...customItems.value.filter((i) => i.url !== trimmed)]
    await writePersistentList(WALLPAPER_CUSTOM_STORAGE_KEY, customItems.value)
    applyWallpaper(item)
  }

  async function removeCustomWallpaper(id: string) {
    customItems.value = customItems.value.filter((i) => i.id !== id)
    await writePersistentList(WALLPAPER_CUSTOM_STORAGE_KEY, customItems.value)
  }

  async function loadBingWallpapers(force = false) {
    if (isLoadingBing.value) return
    if (!force && bingItems.value.length > 0) return

    if (!force) {
      const cached = getJsonStorage<BingCachePayload | null>(BING_CACHE_KEY, null)
      if (cached && Array.isArray(cached.items) && Date.now() - cached.updatedAt < BING_CACHE_TTL_MS) {
        bingItems.value = cached.items
        return
      }
    }

    isLoadingBing.value = true
    bingError.value = ''
    try {
      const isDevWeb =
        import.meta.env.DEV &&
        typeof window !== 'undefined' &&
        !window.location.protocol.includes('extension')
      const bingEndpoint = isDevWeb
        ? '/api/bing/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN'
        : 'https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN'

      let data: BingApiResponse
      try {
        data = await fetchWithRetry<BingApiResponse>(bingEndpoint, undefined, {
          retries: 0,
          timeout: 5000,
        })
      } catch {
        data = await fetchWithRetry<BingApiResponse>(
          'https://raw.onmicrosoft.cn/Bing-Wallpaper-Action/main/data/zh-CN_all.json',
          undefined,
          { retries: 1, timeout: 8000 },
        )
      }
      const parsed = parseBingImages(data)
      bingItems.value = parsed
      if (parsed.length > 0) {
        setJsonStorage(BING_CACHE_KEY, {
          updatedAt: Date.now(),
          items: parsed,
        })
      }
    } catch {
      bingError.value = '必应壁纸加载失败，请检查网络或扩展权限'
    } finally {
      isLoadingBing.value = false
    }
  }

  function downloadWallpaper(item: WallpaperItem) {
    const target = item.downloadUrl || item.url
    if (!target || isCssWallpaper(target)) return
    const link = document.createElement('a')
    link.href = target
    link.download = `${item.title || 'itab-wallpaper'}.jpg`
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return {
    favorites,
    customItems,
    bingItems,
    isLoadingBing,
    bingError,
    currentWallpaperUrl,
    isCurrentFavorited,
    currentWallpaperItem,
    initLibrary,
    applyWallpaper,
    switchRandomWallpaper,
    toggleFavorite,
    toggleCurrentFavorite,
    addCustomWallpaper,
    removeCustomWallpaper,
    loadBingWallpapers,
    downloadWallpaper,
  }
}
