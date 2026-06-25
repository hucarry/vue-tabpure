<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { TabId } from '../../types/itab'
import { useItabStore } from '../../stores/itab'
import {
  downloadBackup,
  exportBackupFile,
  getBackupStatus,
  getCurrentUser,
  importBackupFile,
  restoreCloudBackup,
  signInWithEmail,
  uploadBackup,
  signUpWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from '../../utils/backupSync'
import { isSupabaseConfigured } from '../../lib/supabase'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const itabStore = useItabStore()

type SettingsTab =
  | 'user'
  | 'subscribe'
  | 'openMethod'
  | 'searchBar'
  | 'icon'
  | 'dateTime'
  | 'themeWallpaper'
  | 'layout'
  | 'sidebar'
  | 'backup'
  | 'reset'
  | 'about'

const activeSidebarTab = ref<SettingsTab>('subscribe')

const settingsTabMetaMap: Record<SettingsTab, { title: string; subtitle: string }> = {
  user: { title: '账户', subtitle: '登录、同步和账号状态' },
  subscribe: { title: '订阅', subtitle: '升级权益与获取更新' },
  openMethod: { title: '打开方式', subtitle: '控制新标签与跳转行为' },
  searchBar: { title: '搜索栏', subtitle: '调整搜索框外观与交互' },
  icon: { title: '图标', subtitle: '配置图标样式、尺寸和间距' },
  dateTime: { title: '时间日期', subtitle: '管理时钟与农历显示' },
  themeWallpaper: { title: '主题与壁纸', subtitle: '切换背景、遮罩和明暗模式' },
  layout: { title: '布局', subtitle: '控制主页内容排列方式' },
  sidebar: { title: '侧栏', subtitle: '编辑导航和侧栏显示方式' },
  backup: { title: '备份', subtitle: '导入、导出和云端同步' },
  reset: { title: '重置', subtitle: '恢复默认设置或清理数据' },
  about: { title: '关于', subtitle: '查看版本与项目说明' },
}

const currentTabMeta = computed(() => settingsTabMetaMap[activeSidebarTab.value])

// Form reactive values computed map to store
const newTabSearch = computed({
  get: () => itabStore.settings.newTabSearch,
  set: (val) => {
    itabStore.settings.newTabSearch = val
  },
})
const newTabIcon = computed({
  get: () => itabStore.settings.newTabIcon,
  set: (val) => {
    itabStore.settings.newTabIcon = val
  },
})

const showSearch = computed({
  get: () => itabStore.settings.showSearch,
  set: (val) => {
    itabStore.settings.showSearch = val
  },
})
const searchHeight = computed({
  get: () => itabStore.settings.searchHeight,
  set: (val) => {
    itabStore.settings.searchHeight = Number(val)
  },
})
const searchRadius = computed({
  get: () => itabStore.settings.searchRadius,
  set: (val) => {
    itabStore.settings.searchRadius = Number(val)
  },
})
const searchOpacity = computed({
  get: () => itabStore.settings.searchOpacity,
  set: (val) => {
    itabStore.settings.searchOpacity = Number(val)
  },
})
const searchHistory = computed({
  get: () => itabStore.settings.searchHistory,
  set: (val) => {
    itabStore.settings.searchHistory = val
  },
})
const autoTranslate = computed({
  get: () => itabStore.settings.autoTranslate,
  set: (val) => {
    itabStore.settings.autoTranslate = val
  },
})
const searchSuggestion = computed({
  get: () => itabStore.settings.searchSuggestion,
  set: (val) => {
    itabStore.settings.searchSuggestion = val
  },
})

const iconStyle = computed({
  get: () => itabStore.settings.iconStyle,
  set: (val) => {
    itabStore.settings.iconStyle = val
  },
})
const iconSize = computed({
  get: () => itabStore.settings.iconSize,
  set: (val) => {
    itabStore.settings.iconSize = Number(val)
  },
})
const iconRadius = computed({
  get: () => itabStore.settings.iconRadius,
  set: (val) => {
    itabStore.settings.iconRadius = Number(val)
  },
})
const iconOpacity = computed({
  get: () => itabStore.settings.iconOpacity,
  set: (val) => {
    itabStore.settings.iconOpacity = Number(val)
  },
})
const syncSpacing = computed({
  get: () => itabStore.settings.syncSpacing,
  set: (val) => {
    itabStore.settings.syncSpacing = val
  },
})
const iconSpacing = computed({
  get: () => itabStore.settings.iconSpacing,
  set: (val) => {
    itabStore.settings.iconSpacing = Number(val)
  },
})
const showIconName = computed({
  get: () => itabStore.settings.showIconName,
  set: (val) => {
    itabStore.settings.showIconName = val
  },
})
const iconTextSize = computed({
  get: () => itabStore.settings.iconTextSize,
  set: (val) => {
    itabStore.settings.iconTextSize = Number(val)
  },
})
const iconNameColor = computed({
  get: () => itabStore.settings.iconNameColor,
  set: (val) => {
    itabStore.settings.iconNameColor = val
  },
})
const iconUnit = computed({
  get: () => itabStore.settings.iconUnit,
  set: (val) => {
    itabStore.settings.iconUnit = val
  },
})
const iconMaxWidth = computed({
  get: () => itabStore.settings.iconMaxWidth,
  set: (val) => {
    itabStore.settings.iconMaxWidth = Number(val)
  },
})

// dateTime
const showTime = computed({
  get: () => itabStore.settings.showTime,
  set: (val) => {
    itabStore.settings.showTime = val
  },
})
const timeFields = computed({
  get: () => itabStore.settings.timeFields || [],
  set: (val) => {
    itabStore.settings.timeFields = val
  },
})
const timeSize = computed({
  get: () => itabStore.settings.timeSize,
  set: (val) => {
    itabStore.settings.timeSize = Number(val)
  },
})
const timeFont = computed({
  get: () => itabStore.settings.timeFont,
  set: (val) => {
    itabStore.settings.timeFont = val
  },
})
const timeColor = computed({
  get: () => itabStore.settings.timeColor,
  set: (val) => {
    itabStore.settings.timeColor = val
  },
})

function toggleTimeField(field: string) {
  const fields = [...timeFields.value]
  const idx = fields.indexOf(field)
  if (idx !== -1) {
    timeFields.value = fields.filter((f) => f !== field)
  } else {
    timeFields.value = [...fields, field]
  }
}

// themeWallpaper
const darkMode = computed({
  get: () => itabStore.settings.darkMode,
  set: (val) => {
    itabStore.settings.darkMode = val
  },
})
const followSystem = computed({
  get: () => itabStore.settings.followSystem,
  set: (val) => {
    itabStore.settings.followSystem = val
  },
})
const themeColor = computed({
  get: () => itabStore.settings.themeColor,
  set: (val) => {
    itabStore.settings.themeColor = val
  },
})
const wallpaperMask = computed({
  get: () => itabStore.settings.wallpaperMask,
  set: (val) => {
    itabStore.settings.wallpaperMask = Number(val)
  },
})
const wallpaperBlur = computed({
  get: () => itabStore.settings.wallpaperBlur,
  set: (val) => {
    itabStore.settings.wallpaperBlur = Number(val)
  },
})
const autoWallpaper = computed({
  get: () => itabStore.settings.autoWallpaper,
  set: (val) => {
    itabStore.settings.autoWallpaper = val
  },
})
const showWallpaperSwitch = computed({
  get: () => itabStore.settings.showWallpaperSwitch,
  set: (val) => {
    itabStore.settings.showWallpaperSwitch = val
  },
})
const wallpaperUrl = computed({
  get: () => itabStore.settings.wallpaperUrl,
  set: (val) => {
    itabStore.settings.wallpaperUrl = val
  },
})
const wallpaperSource = computed({
  get: () => itabStore.settings.wallpaperSource,
  set: (val) => {
    itabStore.settings.wallpaperSource = val
  },
})
const wallpaperAuthor = computed({
  get: () => itabStore.settings.wallpaperAuthor || '',
  set: (val) => {
    itabStore.settings.wallpaperAuthor = val
  },
})
const wallpaperAuthorUrl = computed({
  get: () => itabStore.settings.wallpaperAuthorUrl || '',
  set: (val) => {
    itabStore.settings.wallpaperAuthorUrl = val
  },
})
const wallpaperDownloadUrl = computed({
  get: () => itabStore.settings.wallpaperDownloadUrl || '',
  set: (val) => {
    itabStore.settings.wallpaperDownloadUrl = val
  },
})
const defaultWallpaperUrl =
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80'
const wallpaperFileInputRef = ref<HTMLInputElement | null>(null)
const wallpaperStatus = ref('')
const isFetchingWallpaper = ref(false)
const wallpaperPreviewUrl = computed(() => wallpaperUrl.value || defaultWallpaperUrl)
const pexelsApiKey = (
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PEXELS_API_KEY || ''
).trim()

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

// layout
const layoutMode = computed({
  get: () => itabStore.settings.layoutMode,
  set: (val) => {
    itabStore.settings.layoutMode = val
  },
})
const showQuote = computed({
  get: () => itabStore.settings.showQuote,
  set: (val) => {
    itabStore.settings.showQuote = val
  },
})

// sidebar
const sidebarPosition = computed({
  get: () => itabStore.settings.sidebarPosition,
  set: (val) => {
    itabStore.settings.sidebarPosition = val
  },
})
const sidebarAutoHide = computed({
  get: () => itabStore.settings.sidebarAutoHide,
  set: (val) => {
    itabStore.settings.sidebarAutoHide = val
  },
})
const sidebarRememberGroup = computed({
  get: () => itabStore.settings.sidebarRememberGroup,
  set: (val) => {
    itabStore.settings.sidebarRememberGroup = val
  },
})
const sidebarScrollGroup = computed({
  get: () => itabStore.settings.sidebarScrollGroup,
  set: (val) => {
    itabStore.settings.sidebarScrollGroup = val
  },
})
const sidebarOpacity = computed({
  get: () => itabStore.settings.sidebarOpacity,
  set: (val) => {
    itabStore.settings.sidebarOpacity = Number(val)
  },
})
const sidebarWidth = computed({
  get: () => itabStore.settings.sidebarWidth,
  set: (val) => {
    itabStore.settings.sidebarWidth = Number(val)
  },
})

const backupEmail = ref('')
const backupPassword = ref('')
const authMode = ref<'login' | 'register'>('login')
const currentUser = ref<any>(null)
const backupStatusText = ref('')
const backupLastUpdatedAt = ref('')
const isBackupBusy = ref(false)
const backupFileInputRef = ref<HTMLInputElement | null>(null)

async function refreshBackupStatus() {
  if (!isSupabaseConfigured) {
    backupStatusText.value = '请先配置 Supabase'
    return
  }

  try {
    const user = await getCurrentUser()
    currentUser.value = user
    if (!user) {
      backupStatusText.value = '请先登录'
      return
    }

    backupEmail.value = user.email || backupEmail.value
    const status = await getBackupStatus()
    backupLastUpdatedAt.value = status?.updatedAt || ''
    backupStatusText.value = status ? '云端备份已连接' : '云端暂无备份'
  } catch {
    currentUser.value = null
    backupStatusText.value = '备份状态获取失败'
  }
}

async function handleAuthAction() {
  const email = backupEmail.value.trim()
  const password = backupPassword.value.trim()

  if (!email) {
    backupStatusText.value = '请输入邮箱'
    return
  }
  if (!password || password.length < 6) {
    backupStatusText.value = '请输入至少6位密码'
    return
  }

  isBackupBusy.value = true
  try {
    if (authMode.value === 'register') {
      await signUpWithEmailAndPassword(email, password)
      backupStatusText.value = '注册成功，正在登录...'
    }
    
    const user = await signInWithEmailAndPassword(email, password)
    currentUser.value = user
    backupPassword.value = ''
    await refreshBackupStatus()
  } catch (error: any) {
    backupStatusText.value = error?.message || '操作失败，请检查账号密码或 Supabase 配置'
  } finally {
    isBackupBusy.value = false
  }
}

async function handleLogout() {
  isBackupBusy.value = true
  try {
    await signOut()
    currentUser.value = null
    backupEmail.value = ''
    backupPassword.value = ''
    backupStatusText.value = '已成功退出登录'
  } catch (error: any) {
    backupStatusText.value = error?.message || '退出登录失败'
  } finally {
    isBackupBusy.value = false
  }
}

async function handleUploadBackup() {
  isBackupBusy.value = true
  try {
    const result = await uploadBackup()
    backupLastUpdatedAt.value = result.updatedAt
    backupStatusText.value = '备份成功'
  } catch (error) {
    backupStatusText.value = error instanceof Error ? error.message : '备份失败'
  } finally {
    isBackupBusy.value = false
  }
}

async function handleRestoreCloudBackup() {
  isBackupBusy.value = true
  try {
    const result = await restoreCloudBackup()
    backupLastUpdatedAt.value = result.updatedAt
    backupStatusText.value = '已恢复云端数据，刷新页面后生效'
  } catch (error) {
    backupStatusText.value = error instanceof Error ? error.message : '恢复失败'
  } finally {
    isBackupBusy.value = false
  }
}

async function handleSyncToLocal() {
  isBackupBusy.value = true
  try {
    const result = await downloadBackup()
    backupLastUpdatedAt.value = result.updatedAt
    backupStatusText.value = '云端数据已下载，可点击恢复历史数据应用'
  } catch (error) {
    backupStatusText.value = error instanceof Error ? error.message : '同步失败'
  } finally {
    isBackupBusy.value = false
  }
}

function openBackupFilePicker() {
  backupFileInputRef.value?.click()
}

async function handleImportBackupFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  isBackupBusy.value = true
  try {
    await importBackupFile(file)
    backupStatusText.value = '已导入本地备份，刷新页面后生效'
    input.value = ''
  } catch {
    backupStatusText.value = '导入失败，文件格式不正确'
  } finally {
    isBackupBusy.value = false
  }
}

function formatBackupTime(value: string) {
  if (!value) return '暂无备份'
  return new Date(value).toLocaleString()
}

const timeColors = [
  '#ffffff',
  '#93c5fd',
  '#a5b4fc',
  '#fca5a5',
  '#c084fc',
  '#e879f9',
  '#fef08a',
  '#fef9c3',
  '#bbf7d0',
  'linear-gradient(135deg, #ec4899, #3b82f6)',
]

const themeColors = [
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#eab308',
  '#f97316',
  '#dc2626',
  'linear-gradient(135deg, #3b82f6, #8b5cf6)',
]

const iconColors = [
  '#ffffff',
  '#22c55e',
  '#06b6d4',
  '#a855f7',
  '#eab308',
  '#f97316',
  '#ef4444',
  'linear-gradient(135deg, #f43f5e, #10b981)',
]

const openedAt = ref(0)
watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    openedAt.value = Date.now()
    if (activeSidebarTab.value === 'backup') {
      void refreshBackupStatus()
    }
  }
}, { immediate: true })

function handleClose(event?: MouseEvent) {
  if (event && event.detail > 1) {
    return
  }
  if (Date.now() - openedAt.value < 500) {
    return
  }
  emit('close')
}

function selectSettingsTab(tab: SettingsTab) {
  activeSidebarTab.value = tab
  if (tab === 'backup') {
    void refreshBackupStatus()
  }
}

const isClearPanelOpen = ref(false)
const clearPanelActions = ref<Record<string, 'clear' | 'delete' | undefined>>({})

function openClearPanel() {
  const actions: Record<string, 'clear' | 'delete' | undefined> = {}
  itabStore.sidebarNavItems.forEach((item) => {
    actions[item.id] = undefined
  })
  clearPanelActions.value = actions
  isClearPanelOpen.value = true
}

function submitClearPanel() {
  const tabIds = Object.keys(clearPanelActions.value) as TabId[]
  const actions = {} as Record<TabId, 'clear' | 'delete'>
  const hasActions = tabIds.some(id => clearPanelActions.value[id] !== undefined)
  if (!hasActions) {
    isClearPanelOpen.value = false
    return
  }

  if (window.confirm('确定要对选中的频道执行清空/删除操作吗？该操作不可撤销！')) {
    tabIds.forEach(id => {
      const act = clearPanelActions.value[id]
      if (act) {
        actions[id] = act
      }
    })
    itabStore.resetSelectedTabs(tabIds.filter(id => clearPanelActions.value[id] !== undefined), actions)
    isClearPanelOpen.value = false
  }
}
</script>

<template>
  <Transition name="drawer">
    <div v-if="isOpen" class="modal-overlay" @click.self="handleClose">
      <!-- Left overlay close button -->
      <button class="overlay-close-btn" type="button" @click="handleClose" aria-label="关闭设置">
        <span class="material-symbols-outlined">close</span>
      </button>

      <div class="modal-container">
        <!-- Sidebar Navigation -->
        <aside class="modal-sidebar">
          <!-- User Profile Icon Section -->
          <div
            class="user-profile-header"
            :class="{ active: activeSidebarTab === 'user' }"
            @click="activeSidebarTab = 'user'"
          >
            <div class="user-avatar-wrap">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCUv2Ljjc64AkP--cGig7Zbi4AiCKMPjEYmnD6pm-O3DOH5HlnH09IrAM_VaOuNxFH8pnWxzIVu2g-9jz2NuaNff7RcUsTqQcrpLpzpFgB5mmsiw33tGJsmKPYqEaEoO6CBCk976FKBbgpSdoHlCpYfp5k8qt26rmSDixiUeakUghGiXzKnabzuxllt59naO1zQiENjdXdnDp8jFYkmFuQ04C5evZwrljKy2nsDEnox00VFClbvhSOaD3bCZGgwWAYUpYFaUs1yLsYG"
                alt="用户头像"
                class="user-avatar"
              />
            </div>
            <span class="user-profile-name">葫芦</span>
          </div>

          <div class="sidebar-divider"></div>

          <!-- Rest of the tabs -->
          <div class="sidebar-menu-list">
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'subscribe' }"
              @click="activeSidebarTab = 'subscribe'"
            >
              <span class="material-symbols-outlined">stars</span>
              <span>订阅中心</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'openMethod' }"
              @click="activeSidebarTab = 'openMethod'"
            >
              <span class="material-symbols-outlined">open_in_new</span>
              <span>打开方式</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'searchBar' }"
              @click="activeSidebarTab = 'searchBar'"
            >
              <span class="material-symbols-outlined">search</span>
              <span>搜索栏</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'icon' }"
              @click="activeSidebarTab = 'icon'"
            >
              <span class="material-symbols-outlined">crop_square</span>
              <span>图标</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'dateTime' }"
              @click="activeSidebarTab = 'dateTime'"
            >
              <span class="material-symbols-outlined">schedule</span>
              <span>时间/日期</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'themeWallpaper' }"
              @click="activeSidebarTab = 'themeWallpaper'"
            >
              <span class="material-symbols-outlined">palette</span>
              <span>主题/壁纸</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'layout' }"
              @click="activeSidebarTab = 'layout'"
            >
              <span class="material-symbols-outlined">grid_view</span>
              <span>布局</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'sidebar' }"
              @click="activeSidebarTab = 'sidebar'"
            >
              <span class="material-symbols-outlined">view_sidebar</span>
              <span>侧边栏</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'backup' }"
              @click="selectSettingsTab('backup')"
            >
              <span class="material-symbols-outlined">cloud_sync</span>
              <span>备份与恢复</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'reset' }"
              @click="activeSidebarTab = 'reset'"
            >
              <span class="material-symbols-outlined">settings_backup_restore</span>
              <span>重置设置</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'about' }"
              @click="activeSidebarTab = 'about'"
            >
              <span class="material-symbols-outlined">info</span>
              <span>关于</span>
            </button>
          </div>
        </aside>

        <!-- Right Content Layout -->
        <div class="modal-right-layout">
          <!-- Top Header Section -->
          <header class="modal-top-header">
            <div class="header-titles">
              <h2 class="settings-panel-title">
                {{ currentTabMeta.title }}
              </h2>
              <p class="settings-panel-subtitle">
                {{ currentTabMeta.subtitle }}
              </p>
            </div>
            <!-- Close Button -->
            <button class="modal-close-btn" type="button" @click="handleClose">
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <!-- Main Scroll Content Area -->
          <main class="modal-content-area">
            <!-- PANEL 1: USER PROFILE -->
            <div v-if="activeSidebarTab === 'user'" class="settings-group-stack">
              <div class="settings-card user-info-card">
                <div class="user-avatar-row">
                  <div class="avatar-large-wrap">
                    <img
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCUv2Ljjc64AkP--cGig7Zbi4AiCKMPjEYmnD6pm-O3DOH5HlnH09IrAM_VaOuNxFH8pnWxzIVu2g-9jz2NuaNff7RcUsTqQcrpLpzpFgB5mmsiw33tGJsmKPYqEaEoO6CBCk976FKBbgpSdoHlCpYfp5k8qt26rmSDixiUeakUghGiXzKnabzuxllt59naO1zQiENjdXdnDp8jFYkmFuQ04C5evZwrljKy2nsDEnox00VFClbvhSOaD3bCZGgwWAYUpYFaUs1yLsYG"
                      alt="Avatar"
                      class="avatar-large"
                    />
                  </div>
                  <button class="avatar-more-btn">
                    <span class="material-symbols-outlined">more_horiz</span>
                  </button>
                </div>

                <div class="info-row">
                  <span class="info-label">昵称</span>
                  <span class="info-value">葫芦</span>
                  <span class="info-action">编辑</span>
                </div>
                <div class="info-row">
                  <span class="info-label">邮箱</span>
                  <span class="info-value">893522807@qq.com</span>
                  <span class="info-action">修改</span>
                </div>
                <div class="info-row">
                  <span class="info-label">手机</span>
                  <span class="info-value value-dim">未绑定</span>
                  <span class="info-action">绑定</span>
                </div>
                <div class="info-row">
                  <span class="info-label">密码</span>
                  <span class="info-value">••••••</span>
                  <span class="info-action">修改</span>
                </div>
                <div class="info-row">
                  <span class="info-label">微信</span>
                  <span class="info-value">已绑定</span>
                  <span class="info-action action-dim">解绑</span>
                </div>
              </div>

              <!-- Action Card 1 -->
              <button
                class="settings-card action-single-card flex justify-center text-blue-400 font-semibold"
              >
                同步到本地
              </button>

              <div class="backup-label">上次备份: 2026-06-03 10:59:55</div>

              <!-- Action Card 2 -->
              <div class="settings-card flex flex-col gap-4 p-5">
                <button class="text-left text-blue-400 font-semibold hover:opacity-80">
                  立即备份
                </button>
                <div class="card-inner-divider"></div>
                <button class="text-left text-blue-400 font-semibold hover:opacity-80">
                  恢复历史数据
                </button>
              </div>

              <!-- Action Card 3 -->
              <div class="settings-card flex flex-col gap-4 p-5">
                <button class="text-left text-blue-400 font-semibold hover:opacity-80">
                  导出本地数据
                </button>
                <div class="card-inner-divider"></div>
                <button class="text-left text-blue-400 font-semibold hover:opacity-80">
                  导入备份数据
                </button>
              </div>

              <!-- Logout -->
              <button
                class="settings-card action-single-card flex justify-center text-red-500 font-semibold"
              >
                退出登录
              </button>
            </div>

            <!-- PANEL: BACKUP -->
            <div v-else-if="activeSidebarTab === 'backup'" class="settings-group-stack">
              <!-- Section 1: Cloud Sync -->
              <div class="settings-section-block">
                <span class="card-section-title px-1">云端同步管理</span>
                <div class="settings-card p-5 flex flex-col gap-4">
                  <div class="flex items-start gap-3">
                    <span class="material-symbols-outlined text-[22px] text-blue-500 mt-0.5">cloud_queue</span>
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="font-semibold text-[14px] text-gray-800">Supabase 账号云同步</span>
                      <span class="text-xs text-gray-400">使用账号和密码进行安全云同步</span>
                    </div>
                  </div>
                  
                  <!-- Warning/Error Notice banner if config is invalid or login failed -->
                  <div v-if="backupStatusText" class="backup-status-banner" :class="{ 'banner-error': backupStatusText.includes('失败') || backupStatusText.includes('输入') || backupStatusText.includes('至少') }">
                    <span class="material-symbols-outlined text-[16px]">{{ backupStatusText.includes('失败') || backupStatusText.includes('输入') || backupStatusText.includes('至少') ? 'error' : 'info' }}</span>
                    <span>{{ backupStatusText }}</span>
                  </div>

                  <!-- If Logged Out -->
                  <div v-if="!currentUser" class="flex flex-col gap-3">
                    <div class="backup-input-wrapper">
                      <span class="material-symbols-outlined backup-input-icon">mail</span>
                      <input
                        v-model="backupEmail"
                        class="backup-email-input"
                        type="email"
                        placeholder="请输入电子邮箱"
                      />
                    </div>
                    
                    <div class="backup-input-wrapper">
                      <span class="material-symbols-outlined backup-input-icon">lock</span>
                      <input
                        v-model="backupPassword"
                        class="backup-email-input"
                        type="password"
                        placeholder="请输入密码（至少6位）"
                      />
                    </div>

                    <div class="flex items-center justify-between gap-4 mt-1">
                      <button
                        class="text-xs text-blue-500 hover:underline"
                        type="button"
                        @click="authMode = authMode === 'login' ? 'register' : 'login'"
                      >
                        {{ authMode === 'login' ? '没有账号？立即注册' : '已有账号？去登录' }}
                      </button>
                      <button
                        class="settings-btn-primary"
                        type="button"
                        :disabled="isBackupBusy"
                        @click="handleAuthAction"
                      >
                        {{ authMode === 'login' ? '登录' : '注册并登录' }}
                      </button>
                    </div>
                  </div>

                  <!-- If Logged In -->
                  <div v-else class="flex flex-col gap-3">
                    <div class="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 gap-3">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="material-symbols-outlined text-[18px] text-green-500 shrink-0">account_circle</span>
                        <span class="text-xs font-semibold text-gray-700 truncate" :title="currentUser.email">{{ currentUser.email }}</span>
                      </div>
                      <button
                        class="text-xs text-red-500 hover:underline flex items-center gap-0.5 shrink-0 whitespace-nowrap"
                        type="button"
                        @click="handleLogout"
                      >
                        <span class="material-symbols-outlined text-[14px] shrink-0">logout</span>
                        <span>退出登录</span>
                      </button>
                    </div>
                  </div>

                  <div class="card-inner-divider"></div>

                  <!-- Cloud Actions -->
                  <div class="flex flex-col gap-3">
                    <div class="backup-action-row">
                      <div class="backup-row-info">
                        <span class="backup-row-title">备份本地数据至云端</span>
                        <span class="backup-row-desc">将当前配置、小组件及图标布局安全备份到云数据库</span>
                      </div>
                      <button
                        class="backup-row-btn"
                        type="button"
                        :disabled="isBackupBusy"
                        @click="handleUploadBackup"
                      >
                        立即备份
                      </button>
                    </div>

                    <div class="backup-action-row">
                      <div class="backup-row-info">
                        <span class="backup-row-title">从云端恢复历史数据</span>
                        <span class="backup-row-desc">拉取云端最新的同步快照并应用到当前设备</span>
                      </div>
                      <button
                        class="backup-row-btn btn-outline"
                        type="button"
                        :disabled="isBackupBusy"
                        @click="handleRestoreCloudBackup"
                      >
                        恢复数据
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 2: Local Management -->
              <div class="settings-section-block">
                <span class="card-section-title px-1">本地数据备份</span>
                <div class="settings-card p-5 flex flex-col gap-4">
                  <div class="backup-action-row">
                    <div class="backup-row-info">
                      <span class="backup-row-title">导出本地数据 (.json)</span>
                      <span class="backup-row-desc">下载当前浏览器中的所有配置、图标与小组件数据为备份文件</span>
                    </div>
                    <button
                      class="backup-row-btn btn-outline"
                      type="button"
                      @click="exportBackupFile"
                    >
                      导出
                    </button>
                  </div>

                  <div class="card-inner-divider"></div>

                  <div class="backup-action-row">
                    <div class="backup-row-info">
                      <span class="backup-row-title">导入备份数据 (.json)</span>
                      <span class="backup-row-desc">选择之前导出的本地数据文件以覆盖当前浏览器的配置</span>
                    </div>
                    <button
                      class="backup-row-btn btn-outline"
                      type="button"
                      :disabled="isBackupBusy"
                      @click="openBackupFilePicker"
                    >
                      导入
                    </button>
                  </div>

                  <input
                    ref="backupFileInputRef"
                    type="file"
                    accept="application/json,.json"
                    class="hidden"
                    @change="handleImportBackupFile"
                  />
                </div>
              </div>

              <!-- Backup Stats / Sync status -->
              <div class="settings-card p-5 flex justify-between items-center">
                <span class="text-xs text-gray-500 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[16px] text-gray-400">history</span>
                  上次备份时间：{{ formatBackupTime(backupLastUpdatedAt) || '暂无备份' }}
                </span>
                <button
                  class="text-xs text-blue-500 font-semibold hover:underline"
                  type="button"
                  :disabled="isBackupBusy"
                  @click="handleSyncToLocal"
                >
                  强制同步到本地
                </button>
              </div>
            </div>

            <!-- PANEL 2: SUBSCRIBE CENTER -->
            <div v-else-if="activeSidebarTab === 'subscribe'" class="settings-group-stack">
              <div class="settings-card p-5">
                <h3 class="card-section-title">我的权益</h3>
                <div class="subscription-empty-state">
                  <span class="material-symbols-outlined subscription-empty-icon">workspace_premium</span>
                  <span class="subscription-empty-title">未订阅</span>
                  <span class="subscription-empty-desc">暂无可用权益</span>
                </div>
              </div>

              <!-- Orders button -->
              <button
                class="settings-card p-5 flex justify-between items-center text-left hover:bg-gray-50 transition-colors"
              >
                <span class="font-medium text-[14px] text-gray-800">我的订单</span>
                <span class="material-symbols-outlined text-gray-400">chevron_right</span>
              </button>
            </div>

            <!-- PANEL 3: OPEN METHOD -->
            <div v-else-if="activeSidebarTab === 'openMethod'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <div class="flex justify-between items-center">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-medium text-[14px] text-gray-800">新标签页打开搜索结果</span>
                    <span class="text-xs text-gray-400">在输入搜索词并敲击回车时打开新页面</span>
                  </div>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="newTabSearch" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="card-inner-divider"></div>

                <div class="flex justify-between items-center">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-medium text-[14px] text-gray-800">新标签页打开图标</span>
                    <span class="text-xs text-gray-400">点击主页的图标链接时在独立的标签页打开</span>
                  </div>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="newTabIcon" />
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- PANEL 4: SEARCH BAR SETTINGS -->
            <div v-else-if="activeSidebarTab === 'searchBar'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <!-- Toggle show search -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">显示搜索栏</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="showSearch" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Slider 1 -->
                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">搜索栏高度</span>
                    <span class="slider-val">{{ searchHeight }} px</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="80"
                    v-model="searchHeight"
                    class="settings-range-slider"
                  />
                </div>

                <!-- Slider 2 -->
                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">搜索栏圆角</span>
                    <span class="slider-val">{{ searchRadius }} px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    v-model="searchRadius"
                    class="settings-range-slider"
                  />
                </div>

                <!-- Slider 3 -->
                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">搜索栏透明度</span>
                    <span class="slider-val">{{
                      parseFloat(String(searchOpacity)).toFixed(2)
                    }}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    v-model="searchOpacity"
                    class="settings-range-slider"
                  />
                </div>

                <div class="card-inner-divider"></div>

                <!-- History Toggle -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">搜索历史</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="searchHistory" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Translation Toggle -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">关闭翻译</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="autoTranslate" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Suggestion Toggle -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">开启搜索建议</span>
                  <button
                    class="bg-blue-500 text-white font-semibold text-xs px-4 py-1.5 rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    开启
                  </button>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Language selector -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">默认翻译</span>
                  <div class="select-box-mock">
                    <span>Select</span>
                    <span class="material-symbols-outlined text-[18px] opacity-40">expand_more</span>
                  </div>
                </div>
              </div>

              <button
                class="settings-card p-5 flex justify-between items-center text-left hover:bg-gray-50 transition-colors"
                type="button"
                @click="itabStore.resetSearchBarSettings"
              >
                <span class="font-medium text-[14px] text-gray-800">恢复默认布局</span>
                <span class="material-symbols-outlined text-gray-400">restart_alt</span>
              </button>
            </div>

            <!-- PANEL 5: APP ICONS SETTINGS -->
            <div v-else-if="activeSidebarTab === 'icon'" class="settings-group-stack icon-settings-panel">
              <div class="icon-settings-grid">
                <div class="icon-settings-col">
                  <div class="settings-card p-5 flex flex-col gap-6">
                    <!-- Icon type toggles (Default vs Circular) -->
                    <div class="flex gap-4">
                      <button
                        class="icon-layout-option flex-1 flex items-center justify-center gap-2 p-2 rounded-xl border border-white/5 bg-white/5"
                        :class="{ active: iconStyle === 'default' }"
                        @click="iconStyle = 'default'"
                      >
                        <div class="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                          <span class="material-symbols-outlined text-white/80">pets</span>
                        </div>
                        <span class="text-xs font-semibold">默认</span>
                      </button>

                      <button
                        class="icon-layout-option flex-1 flex items-center justify-center gap-2 p-2 rounded-xl border border-white/5 bg-white/5"
                        :class="{ active: iconStyle === 'circle' }"
                        @click="iconStyle = 'circle'"
                      >
                        <div
                          class="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center"
                        >
                          <span class="material-symbols-outlined text-white/80">pets</span>
                        </div>
                        <span class="text-xs font-semibold">圆形</span>
                      </button>
                    </div>

                    <!-- Sliders for icon styles -->
                    <div class="slider-row-item">
                      <div class="slider-meta">
                        <span class="slider-title">图标大小</span>
                        <span class="slider-val">{{ iconSize }} px</span>
                      </div>
                      <input
                        type="range"
                        min="40"
                        max="96"
                        v-model="iconSize"
                        class="settings-range-slider"
                      />
                    </div>

                    <div class="slider-row-item">
                      <div class="slider-meta">
                        <span class="slider-title">图标圆角</span>
                        <span class="slider-val">{{ iconRadius }} px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="48"
                        v-model="iconRadius"
                        class="settings-range-slider"
                      />
                    </div>

                    <div class="slider-row-item">
                      <div class="slider-meta">
                        <span class="slider-title">不透明度</span>
                        <span class="slider-val"
                          >{{ parseFloat(String(iconOpacity)).toFixed(2) }} %</span
                        >
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        v-model="iconOpacity"
                        class="settings-range-slider"
                      />
                    </div>
                  </div>

                  <div class="settings-card p-5 flex flex-col gap-6">
                    <div class="flex justify-between items-center">
                      <span class="font-medium text-[14px]">间距</span>
                      <div class="flex items-center gap-2">
                        <span class="text-xs text-white/40">同步</span>
                        <label class="switch-toggle">
                          <input type="checkbox" v-model="syncSpacing" />
                          <span class="switch-slider"></span>
                        </label>
                      </div>
                    </div>

                    <div class="slider-row-item">
                      <div class="slider-meta">
                        <span class="slider-title">图标间距</span>
                        <span class="slider-val">{{ iconSpacing }} px</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="64"
                        v-model="iconSpacing"
                        class="settings-range-slider"
                      />
                    </div>
                  </div>

                  <div class="settings-card p-5 flex flex-col gap-6">
                    <div class="flex justify-between items-center">
                      <span class="font-medium text-[14px]">图标名称</span>
                      <label class="switch-toggle">
                        <input type="checkbox" v-model="showIconName" />
                        <span class="switch-slider"></span>
                      </label>
                    </div>

                    <div class="slider-row-item">
                      <div class="slider-meta">
                        <span class="slider-title">文字大小</span>
                        <span class="slider-val">{{ iconTextSize }} px</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="24"
                        v-model="iconTextSize"
                        class="settings-range-slider"
                      />
                    </div>

                    <div class="flex flex-col gap-2">
                      <span class="text-xs text-white/50 font-medium">名称颜色</span>
                      <div class="color-palette-horizontal mt-1">
                        <button
                          v-for="c in iconColors"
                          :key="c"
                          class="color-swatch-item flex items-center justify-center border border-white/10"
                          :style="{ background: c }"
                          @click="iconNameColor = c"
                        >
                          <span
                            v-if="iconNameColor === c"
                            class="material-symbols-outlined text-[14px]"
                            :style="{ color: c === '#ffffff' ? '#000000' : '#ffffff' }"
                            >done</span
                          >
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class="settings-card p-5 flex flex-col gap-6">
                    <span class="font-medium text-[14px]">图标最大宽度</span>

                    <div class="flex items-center justify-between">
                      <span class="text-xs text-white/50">单位</span>
                      <div class="toggle-unit-bar">
                        <button
                          class="unit-btn"
                          :class="{ active: iconUnit === 'px' }"
                          @click="iconUnit = 'px'"
                        >
                          px
                        </button>
                        <button
                          class="unit-btn"
                          :class="{ active: iconUnit === '%' }"
                          @click="iconUnit = '%'"
                        >
                          %
                        </button>
                      </div>
                    </div>

                    <div class="slider-row-item">
                      <input
                        type="range"
                        :min="iconUnit === '%' ? 50 : 600"
                        :max="iconUnit === '%' ? 100 : 1800"
                        :step="iconUnit === '%' ? 5 : 50"
                        v-model="iconMaxWidth"
                        class="settings-range-slider"
                      />
                      <div class="flex justify-between mt-2 text-[12px] text-white/50">
                        <span>{{ iconMaxWidth }} {{ iconUnit }}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    class="settings-card p-5 flex justify-center text-red-500 font-semibold hover:bg-white/5 transition-colors"
                    @click="itabStore.resetIconSettings"
                  >
                    重置图标布局
                  </button>
                </div>
              </div>
            </div>

            <!-- PANEL: DATE TIME -->
            <div v-else-if="activeSidebarTab === 'dateTime'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <!-- Toggle showTime -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">显示时间</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="showTime" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <!-- Fields grid selectors -->
                <div class="grid grid-cols-3 gap-3 p-4 bg-gray-50/50 rounded-xl">
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('date')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('date')"
                  >
                    月日
                  </button>
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('week')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('week')"
                  >
                    周
                  </button>
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('lunar')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('lunar')"
                  >
                    农历
                  </button>
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('hour24')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('hour24')"
                  >
                    24
                  </button>
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('seconds')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('seconds')"
                  >
                    秒
                  </button>
                  <button
                    class="py-2.5 px-4 text-xs font-semibold rounded-lg border transition-all text-center"
                    :class="
                      timeFields.includes('bold')
                        ? 'border-blue-500 bg-blue-50/20 text-blue-500'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    "
                    @click="toggleTimeField('bold')"
                  >
                    粗体
                  </button>
                </div>

                <!-- Text Size Slider -->
                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">大小</span>
                    <span class="slider-val">{{ timeSize }} px</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="150"
                    v-model="timeSize"
                    class="settings-range-slider"
                  />
                </div>

                <!-- Font Select Box -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">字体</span>
                  <div class="relative">
                    <select
                      v-model="timeFont"
                      class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="HarmonyOS">HarmonyOS</option>
                      <option value="system-ui">系统默认</option>
                      <option value="serif">宋体/衬线</option>
                      <option value="monospace">等宽字体</option>
                    </select>
                  </div>
                </div>

                <!-- Time Colors Swatch -->
                <div class="flex flex-col gap-2">
                  <span class="text-xs text-gray-500 font-medium">颜色</span>
                  <div class="color-palette-horizontal">
                    <button
                      v-for="c in timeColors"
                      :key="c"
                      class="color-swatch-item flex items-center justify-center border border-gray-200"
                      :style="{ background: c }"
                      @click="timeColor = c"
                    >
                      <span
                        v-if="timeColor === c"
                        class="material-symbols-outlined text-[14px]"
                        :style="{ color: c === '#ffffff' ? '#000000' : '#ffffff' }"
                        >done</span
                      >
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- PANEL: THEME WALLPAPER -->
            <div v-else-if="activeSidebarTab === 'themeWallpaper'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <!-- darkMode toggles -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">深色模式</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="darkMode" />
                    <span class="switch-slider"></span>
                  </label>
                </div>
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">跟随系统</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="followSystem" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="card-inner-divider"></div>

                <!-- themeColors Swatch -->
                <div class="flex flex-col gap-2">
                  <span class="text-xs text-gray-500 font-medium">主题色</span>
                  <div class="color-palette-horizontal">
                    <button
                      v-for="c in themeColors"
                      :key="c"
                      class="color-swatch-item flex items-center justify-center border border-gray-200"
                      :style="{ background: c }"
                      @click="themeColor = c"
                    >
                      <span
                        v-if="themeColor === c"
                        class="material-symbols-outlined text-[14px]"
                        :style="{ color: c === '#ffffff' ? '#000000' : '#ffffff' }"
                        >done</span
                      >
                    </button>
                  </div>
                </div>
              </div>

              <!-- Wallpaper settings -->
              <div class="settings-card p-5 flex flex-col gap-5">
                <span class="font-medium text-[14px] text-gray-800">壁纸</span>

                <!-- Wallpaper preview card -->
                <div
                  class="relative w-full h-[180px] rounded-xl overflow-hidden bg-slate-900 border border-gray-200/50 flex flex-col justify-end p-4"
                >
                  <img
                    :src="wallpaperPreviewUrl"
                    alt="Wallpaper Preview"
                    class="absolute inset-0 w-full h-full object-cover"
                  />
                  <div class="absolute inset-0 bg-black/20"></div>
                  <input
                    ref="wallpaperFileInputRef"
                    type="file"
                    accept="image/*"
                    class="hidden"
                    @change="handleWallpaperFileChange"
                  />
                  <div class="relative z-10 flex gap-3 w-full">
                    <button
                      class="flex-1 py-2 bg-white/95 hover:bg-white text-gray-800 text-xs font-semibold rounded-lg shadow transition-all text-center"
                      type="button"
                      @click="openWallpaperFilePicker"
                    >
                      更换壁纸
                    </button>
                    <button
                      class="flex-1 py-2 bg-white/95 hover:bg-white text-gray-800 text-xs font-semibold rounded-lg shadow transition-all text-center disabled:opacity-60"
                      type="button"
                      :disabled="isFetchingWallpaper"
                      @click="fetchPexelsWallpaper"
                    >
                      {{ isFetchingWallpaper ? '获取中' : '在线壁纸' }}
                    </button>
                    <button
                      class="flex-1 py-2 bg-white/95 hover:bg-white text-gray-800 text-xs font-semibold rounded-lg shadow transition-all text-center"
                      type="button"
                      @click="downloadWallpaper"
                    >
                      下载壁纸
                    </button>
                  </div>
                </div>
                <div v-if="wallpaperStatus || wallpaperAuthor" class="text-xs text-gray-400">
                  <a
                    v-if="wallpaperAuthor && wallpaperAuthorUrl"
                    :href="wallpaperAuthorUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="hover:text-blue-500"
                    >{{ wallpaperStatus || `来自 Pexels · ${wallpaperAuthor}` }}</a
                  >
                  <span v-else>{{ wallpaperStatus }}</span>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Sliders for mask and blur -->
                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">遮罩浓度</span>
                    <span class="slider-val">{{ (wallpaperMask * 100).toFixed(0) }} %</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    v-model="wallpaperMask"
                    class="settings-range-slider"
                  />
                </div>

                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">模糊度</span>
                    <span class="slider-val">{{ wallpaperBlur }} %</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    v-model="wallpaperBlur"
                    class="settings-range-slider"
                  />
                </div>

                <div class="card-inner-divider"></div>

                <!-- Auto Wallpaper -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">自动壁纸</span>
                  <div>
                    <select
                      v-model="autoWallpaper"
                      class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="none">不自动切换</option>
                      <option value="daily">每日切换</option>
                      <option value="hourly">每小时切换</option>
                    </select>
                  </div>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Wallpaper Switch Button -->
                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px] text-gray-800">桌面显示壁纸切换按钮</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="showWallpaperSwitch" />
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- PANEL: LAYOUT -->
            <div v-else-if="activeSidebarTab === 'layout'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <span class="text-xs text-gray-500 font-semibold text-center mb-1"
                  >点击桌面时间也可以快速切换极简模式</span
                >

                <div class="flex gap-2">
                  <!-- Widget layout card -->
                  <button
                    class="flex-1 flex flex-col items-center gap-3 p-2 rounded-xl border transition-all bg-gray-50/50 min-w-0"
                    :class="
                      layoutMode === 'widget'
                        ? 'border-blue-500 bg-blue-50/20 text-blue-600'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
                    "
                    @click="layoutMode = 'widget'"
                  >
                    <!-- Layout schematic (Widget) -->
                    <div
                      class="w-full h-20 rounded-lg bg-gray-200/50 flex flex-col items-center justify-center gap-1.5 p-2"
                    >
                      <div class="w-12 h-3 bg-gray-400/30 rounded"></div>
                      <div class="grid grid-cols-4 gap-1 w-full mt-1 px-0.5">
                        <div v-for="n in 8" :key="n" class="h-3 bg-gray-400/40 rounded-sm"></div>
                      </div>
                    </div>
                    <span
                      class="px-4 py-1 text-xs font-semibold rounded-full"
                      :class="
                        layoutMode === 'widget'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                      "
                      >组件</span
                    >
                  </button>

                  <!-- Simple layout card -->
                  <button
                    class="flex-1 flex flex-col items-center gap-3 p-2 rounded-xl border transition-all bg-gray-50/50 min-w-0"
                    :class="
                      layoutMode === 'simple'
                        ? 'border-blue-500 bg-blue-50/20 text-blue-600'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
                    "
                    @click="layoutMode = 'simple'"
                  >
                    <!-- Layout schematic (Simple) -->
                    <div
                      class="w-full h-20 rounded-lg bg-gray-200/50 flex flex-col items-center justify-center p-2"
                    >
                      <div class="w-16 h-4.5 bg-gray-400/40 rounded mb-1.5"></div>
                      <div class="w-20 h-0.5 bg-gray-400/30 rounded mt-1"></div>
                    </div>
                    <span
                      class="px-4 py-1 text-xs font-semibold rounded-full"
                      :class="
                        layoutMode === 'simple'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                      "
                      >极简</span
                    >
                  </button>
                </div>

                <div class="card-inner-divider my-2"></div>

                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">底部显示一言</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="showQuote" />
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- PANEL: SIDEBAR -->
            <div v-else-if="activeSidebarTab === 'sidebar'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <div class="flex gap-4">
                  <!-- Left Sidebar Option -->
                  <button
                    class="flex-1 flex flex-col items-center gap-3 p-4 rounded-xl border transition-all bg-gray-50/50"
                    :class="
                      sidebarPosition === 'left'
                        ? 'border-blue-500 bg-blue-50/20 text-blue-600'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
                    "
                    @click="sidebarPosition = 'left'"
                  >
                    <!-- Left Sidebar schematic -->
                    <div class="w-full h-20 rounded-lg bg-gray-200/50 flex p-1.5 gap-2.5">
                      <div
                        class="w-3.5 h-full bg-blue-500/70 rounded-sm flex flex-col gap-1.5 p-1 items-center"
                      >
                        <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                        <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
                        <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
                      </div>
                      <div class="flex-1 h-full bg-gray-400/20 rounded-sm"></div>
                    </div>
                    <span
                      class="px-5 py-1 text-xs font-semibold rounded-full"
                      :class="
                        sidebarPosition === 'left'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                      "
                      >左侧</span
                    >
                  </button>

                  <!-- Right Sidebar Option -->
                  <button
                    class="flex-1 flex flex-col items-center gap-3 p-4 rounded-xl border transition-all bg-gray-50/50"
                    :class="
                      sidebarPosition === 'right'
                        ? 'border-blue-500 bg-blue-50/20 text-blue-600'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
                    "
                    @click="sidebarPosition = 'right'"
                  >
                    <!-- Right Sidebar schematic -->
                    <div class="w-full h-20 rounded-lg bg-gray-200/50 flex p-1.5 gap-2.5">
                      <div class="flex-1 h-full bg-gray-400/20 rounded-sm"></div>
                      <div
                        class="w-3.5 h-full bg-blue-500/70 rounded-sm flex flex-col gap-1.5 p-1 items-center"
                      >
                        <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                        <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
                        <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
                      </div>
                    </div>
                    <span
                      class="px-5 py-1 text-xs font-semibold rounded-full"
                      :class="
                        sidebarPosition === 'right'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                      "
                      >右侧</span
                    >
                  </button>
                </div>

                <div class="card-inner-divider my-1"></div>

                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">自动隐藏</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="sidebarAutoHide" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">记住上次分组</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="sidebarRememberGroup" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="flex justify-between items-center">
                  <span class="font-medium text-[14px]">鼠标滚轮滚动分组</span>
                  <label class="switch-toggle">
                    <input type="checkbox" v-model="sidebarScrollGroup" />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">透明度</span>
                    <span class="slider-val">{{
                      parseFloat(String(sidebarOpacity)).toFixed(2)
                    }}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.9"
                    step="0.05"
                    v-model="sidebarOpacity"
                    class="settings-range-slider"
                  />
                </div>

                <div class="slider-row-item">
                  <div class="slider-meta">
                    <span class="slider-title">宽度</span>
                    <span class="slider-val">{{ sidebarWidth }} px</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="80"
                    v-model="sidebarWidth"
                    class="settings-range-slider"
                  />
                </div>
              </div>
            </div>

            <!-- PANEL: RESET SETTINGS -->
            <div v-else-if="activeSidebarTab === 'reset'" class="settings-group-stack">
              <div class="settings-card p-5 flex flex-col gap-6">
                <!-- Reset config settings -->
                <div class="flex justify-between items-center gap-4">
                  <div class="flex flex-col gap-0.5 flex-1 min-w-0">
                    <span class="font-medium text-[14px] text-gray-800">重置设置</span>
                    <span class="text-xs text-gray-400 leading-normal"
                      >重置成默认配置，如壁纸、布局，但不会重置图标</span
                    >
                  </div>
                  <button
                    class="btn-reset"
                    @click="itabStore.resetConfigSettings"
                  >
                    重置
                  </button>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Reset icon layouts -->
                <div class="flex justify-between items-center gap-4">
                  <div class="flex flex-col gap-0.5 flex-1 min-w-0">
                    <span class="font-medium text-[14px] text-gray-800">重置图标</span>
                    <span class="text-xs text-gray-400 leading-normal">重置您的图标成默认</span>
                  </div>
                  <button
                    class="btn-reset"
                    @click="itabStore.resetIconSettings"
                  >
                    重置
                  </button>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Delete all channels, icons and widgets -->
                <div class="flex justify-between items-center gap-4">
                  <div class="flex flex-col gap-0.5 flex-1 min-w-0">
                    <span class="font-medium text-[14px] text-gray-800">清空与删除频道管理</span>
                    <span class="text-xs text-gray-400 leading-normal"
                      >管理各个频道的分组：可选择清空频道内容或直接删除整个频道</span
                    >
                  </div>
                  <button
                    class="btn-reset"
                    @click="openClearPanel"
                  >
                    管理
                  </button>
                </div>
              </div>
            </div>

            <!-- PANEL 11: ABOUT -->
            <div v-else-if="activeSidebarTab === 'about'" class="settings-group-stack">
              <div class="settings-card p-6 flex flex-col items-center text-center gap-4">
                <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
                  <span class="material-symbols-outlined text-white text-[36px]">rocket_launch</span>
                </div>
                <div class="flex flex-col gap-1">
                  <span class="font-bold text-[18px] text-gray-800">葫芦标签页</span>
                  <span class="text-xs text-gray-400">Version 1.0.2</span>
                </div>
                <p class="text-xs text-gray-500 leading-relaxed max-w-[260px]">
                  一个轻量、高效、极简的主页扩展，支持多端数据同步、小组件布局及高自由度的外观定制。
                </p>
              </div>

              <div class="settings-card p-5 flex flex-col gap-4">
                <div class="flex justify-between items-center text-xs">
                  <span class="text-gray-500 font-medium">项目名称</span>
                  <span class="text-gray-700 font-semibold">vue-itablink</span>
                </div>
                <div class="card-inner-divider"></div>
                <div class="flex justify-between items-center text-xs">
                  <span class="text-gray-500 font-medium">技术栈</span>
                  <span class="text-gray-700 font-semibold">Vue 3 + Vite + Pinia</span>
                </div>
                <div class="card-inner-divider"></div>
                <div class="flex justify-between items-center text-xs">
                  <span class="text-gray-500 font-medium">开源协议</span>
                  <span class="text-gray-700 font-semibold">MIT License</span>
                </div>
              </div>

              <div class="settings-card p-5 flex flex-col gap-4">
                <a
                  href="https://github.com"
                  target="_blank"
                  class="flex justify-between items-center text-xs text-gray-700 hover:text-blue-500 transition-colors"
                >
                  <span class="font-medium">GitHub 仓库</span>
                  <span class="material-symbols-outlined text-[16px] text-gray-400">open_in_new</span>
                </a>
                <div class="card-inner-divider"></div>
                <a
                  href="mailto:support@example.com"
                  class="flex justify-between items-center text-xs text-gray-700 hover:text-blue-500 transition-colors"
                >
                  <span class="font-medium">问题反馈 & 建议</span>
                  <span class="material-symbols-outlined text-[16px] text-gray-400">mail</span>
                </a>
              </div>
            </div>

            <!-- PLACEHOLDERS FOR OTHERS -->
            <div v-else class="settings-card p-8 text-center text-gray-400">
              <span class="material-symbols-outlined text-[48px] opacity-30">construction</span>
              <p class="mt-4 text-[14px]">该面板正在建设中...</p>
            </div>
          </main>
        </div>
      </div>
      <!-- Pop-up clear panel modal overlay -->
      <Transition name="fade">
        <div v-if="isClearPanelOpen" class="clear-panel-overlay" @click.self="isClearPanelOpen = false">
          <div class="clear-panel-modal">
            <header class="clear-panel-header">
              <h3 class="font-bold text-[15px] text-gray-800">清空与删除频道</h3>
              <button class="clear-panel-close-btn" @click="isClearPanelOpen = false">
                <span class="material-symbols-outlined text-[20px]">close</span>
              </button>
            </header>
            <p class="text-xs text-gray-400 mb-4 leading-normal">
              请选择各个频道的操作。清空仅清除图标与组件，删除将连同频道一起移除。
            </p>
            <div class="clear-panel-list">
              <div v-for="item in itabStore.sidebarNavItems" :key="item.id" class="clear-panel-item">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-gray-500">{{ item.icon }}</span>
                  <span class="text-sm text-gray-700 font-medium truncate max-w-[120px]">{{ item.label }}</span>
                </div>
                <div class="flex border border-gray-200/80 rounded-lg overflow-hidden text-[11px] bg-white">
                  <button
                    class="px-3 py-1 transition-colors"
                    :class="clearPanelActions[item.id] === 'clear' ? 'bg-amber-50 text-amber-600 font-bold' : 'text-gray-500 hover:bg-gray-50'"
                    @click="clearPanelActions[item.id] = clearPanelActions[item.id] === 'clear' ? undefined : 'clear'"
                  >
                    清空
                  </button>
                  <button
                    class="px-3 py-1 border-l border-gray-200/80 transition-colors"
                    :class="clearPanelActions[item.id] === 'delete' ? 'bg-red-50 text-red-600 font-bold' : 'text-gray-500 hover:bg-gray-50'"
                    @click="clearPanelActions[item.id] = clearPanelActions[item.id] === 'delete' ? undefined : 'delete'"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
            <footer class="clear-panel-footer">
              <button class="clear-panel-cancel-btn" @click="isClearPanelOpen = false">取消</button>
              <button class="clear-panel-confirm-btn" @click="submitClearPanel">确定执行</button>
            </footer>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.15);
  z-index: 9999;
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
}

/* Overlay close button on the left of the drawer */
.overlay-close-btn {
  position: absolute;
  left: calc(100vw - 520px - 64px);
  top: 24px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #fff;
  cursor: pointer;
  border-radius: 50%;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 200ms ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.overlay-close-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: scale(1.08);
}

.overlay-close-btn .material-symbols-outlined {
  font-size: 22px;
}

@media (max-width: 640px) {
  .overlay-close-btn {
    left: 16px;
    top: 16px;
    background: rgba(0, 0, 0, 0.4);
    z-index: 10001;
  }
}

.modal-container {
  position: relative;
  width: 520px;
  max-width: 100%;
  height: 100vh;
  background: rgba(243, 244, 246, 0.96);
  backdrop-filter: blur(40px);
  border-left: 1px solid rgba(0, 0, 0, 0.08);
  border-top-left-radius: 28px;
  border-bottom-left-radius: 28px;
  box-shadow: -12px 0 48px rgba(0, 0, 0, 0.15);
  display: flex;
  overflow: hidden;
  color: #1f2937;
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
}

/* Sidebar styles */
.modal-sidebar {
  width: 180px;
  background: rgba(255, 255, 255, 0.35);
  border-right: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  height: 100%;
  flex-shrink: 0;
  overflow-x: hidden;
}

.user-profile-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 16px;
  cursor: pointer;
  transition: background 150ms ease;
  border-left: 3px solid transparent;
  color: #1f2937;
}

.user-profile-header:hover {
  background: rgba(0, 0, 0, 0.03);
}

.user-profile-header.active {
  background: rgba(59, 130, 246, 0.08);
  color: #3b82f6;
  font-weight: 600;
  border-left-color: #3b82f6;
}

.user-avatar-wrap {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.08);
}

.user-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-profile-name {
  font-size: 14px;
  font-weight: 600;
  color: inherit;
}

.sidebar-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.06);
  margin: 0 12px;
}

.sidebar-menu-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-menu-list::-webkit-scrollbar {
  width: 4px;
}

.sidebar-menu-list::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-menu-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.06);
  border-radius: 10px;
}

.sidebar-menu-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 10px 12px;
  background: transparent;
  border: 0;
  border-radius: 0 12px 12px 0;
  color: rgba(31, 41, 55, 0.75);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 180ms ease;
  border-left: 3px solid transparent;
}

.sidebar-item:hover {
  background: rgba(0, 0, 0, 0.03);
  color: #000;
}

.sidebar-item.active {
  background: rgba(59, 130, 246, 0.08);
  color: #3b82f6;
  font-weight: 600;
  border-left-color: #3b82f6;
}

.sidebar-item .material-symbols-outlined {
  flex: none;
  font-size: 18px;
}

.sidebar-item span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Right content layouts */
.modal-right-layout {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.modal-top-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 24px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.header-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #111827;
}

.settings-panel-subtitle {
  font-size: 11px;
  color: rgba(17, 24, 39, 0.45);
}

.modal-close-btn {
  background: transparent;
  border: 0;
  color: rgba(0, 0, 0, 0.4);
  cursor: pointer;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms ease;
  display: none;
}

@media (max-width: 640px) {
  .modal-close-btn {
    display: flex;
  }
}

.modal-content-area {
  flex: 1;
  padding: 20px 24px;
  overflow-y: auto;
  background: rgba(235, 237, 241, 0.45);
}

.modal-content-area::-webkit-scrollbar {
  width: 5px;
}

.modal-content-area::-webkit-scrollbar-track {
  background: transparent;
}

.modal-content-area::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.modal-content-area::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

/* Form Styles & Cards */
.settings-group-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.settings-card {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-section-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}

.subscription-empty-state {
  min-height: 110px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: rgba(31, 41, 55, 0.5);
  text-align: center;
}

.subscription-empty-icon {
  font-size: 28px;
  color: rgba(31, 41, 55, 0.24);
}

.subscription-empty-title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(31, 41, 55, 0.72);
}

.subscription-empty-desc {
  font-size: 12px;
  color: rgba(31, 41, 55, 0.42);
}

.rights-list-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
}

.rights-label {
  color: rgba(31, 41, 55, 0.8);
}

.rights-val {
  color: rgba(31, 41, 55, 0.5);
  font-family: monospace;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}

.action-single-card {
  height: 44px;
  width: 100%;
  border: 1px solid rgba(0, 0, 0, 0.04);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  border-radius: 16px;
  background: #ffffff;
  transition: background 150ms;
}

.action-single-card:hover {
  background: rgba(0, 0, 0, 0.02);
}

/* User information fields */
.user-info-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.user-avatar-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.avatar-large-wrap {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.08);
}

.avatar-large {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-more-btn {
  background: transparent;
  border: 0;
  color: rgba(0, 0, 0, 0.4);
  cursor: pointer;
}

.info-row {
  display: flex;
  align-items: center;
  font-size: 13px;
}

.info-label {
  width: 70px;
  color: rgba(31, 41, 55, 0.5);
}

.info-value {
  flex: 1;
  color: #111827;
  font-weight: 500;
}

.info-value.value-dim {
  color: rgba(31, 41, 55, 0.35);
}

.info-action {
  color: #3b82f6;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.info-action.action-dim {
  color: rgba(31, 41, 55, 0.45);
}

.settings-section-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.backup-status-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 8px;
  font-size: 12px;
  color: #2563eb;
}

.backup-status-banner.banner-error {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.15);
  color: #ef4444;
}

.backup-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.backup-input-icon {
  position: absolute;
  left: 12px;
  font-size: 16px !important;
  color: #9ca3af;
  pointer-events: none;
}

.backup-email-input {
  width: 100%;
  height: 36px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.035);
  padding: 0 12px 0 34px;
  color: #111827;
  font-size: 13px;
  outline: none;
  transition: all 150ms ease;
}

.backup-email-input:focus {
  border-color: rgba(59, 130, 246, 0.5);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.backup-action-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.backup-row-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.backup-row-title {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.backup-row-desc {
  font-size: 11px;
  color: #9ca3af;
  line-height: 1.35;
}

.backup-row-btn {
  flex-shrink: 0;
  height: 28px;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  background: #3b82f6;
  color: #ffffff;
  transition: all 150ms ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.backup-row-btn:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
}

.backup-row-btn:active:not(:disabled) {
  transform: translateY(0);
}

.backup-row-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.backup-row-btn.btn-outline {
  background: transparent;
  border: 1px solid rgba(0, 0, 0, 0.08);
  color: #4b5563;
}

.backup-row-btn.btn-outline:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.02);
  border-color: rgba(0, 0, 0, 0.15);
  color: #1f2937;
}

/* Switch toggle element */
.switch-toggle {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
}

.switch-toggle input {
  opacity: 0;
  width: 0;
  height: 0;
}

.switch-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.08);
  transition: 0.2s;
  border-radius: 22px;
}

.switch-slider:before {
  position: absolute;
  content: '';
  height: 16px;
  width: 16px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.2s;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

input:checked + .switch-slider {
  background-color: #3b82f6;
}

input:checked + .switch-slider:before {
  transform: translateX(18px);
}

/* Range input sliders */
.slider-row-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.slider-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 500;
}

.slider-title {
  color: rgba(31, 41, 55, 0.85);
}

.slider-val {
  color: rgba(31, 41, 55, 0.5);
}

.settings-range-slider {
  -webkit-appearance: none;
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.08);
  outline: none;
}

.settings-range-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #3b82f6;
  cursor: pointer;
  box-shadow: 0 1px 4px rgba(59, 130, 246, 0.3);
}

/* Dropdown select box */
.select-box-mock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100px;
  height: 28px;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(0, 0, 0, 0.03);
  border-radius: 6px;
  padding: 0 10px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.7);
  cursor: pointer;
}

/* Icon layout options */
.icon-layout-option {
  cursor: pointer;
  transition: all 180ms;
  background: rgba(0, 0, 0, 0.02);
  color: #4b5563;
}

.icon-layout-option.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.08);
  color: #3b82f6;
}

.modal-content-area:has(.icon-settings-panel) {
  overflow-y: auto;
}

.icon-settings-panel {
  height: auto;
  gap: 10px;
}

.icon-settings-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: stretch;
  width: 100%;
}

.icon-settings-col {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.icon-settings-panel .settings-card {
  border-radius: 14px;
}

.icon-settings-panel .settings-card.p-5 {
  padding: 12px 14px !important;
}

.icon-settings-panel .gap-6 {
  gap: 10px !important;
}

.icon-settings-panel .gap-4 {
  gap: 8px !important;
}

.icon-settings-panel .icon-layout-option {
  min-height: 48px;
  padding: 8px 12px !important;
}

.icon-settings-panel .icon-layout-option .w-12 {
  width: 28px !important;
  height: 28px !important;
}

/* Color swatches inside list label settings */
.color-palette-horizontal {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.color-swatch-item {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 0;
  cursor: pointer;
  transition: transform 120ms;
}

.color-swatch-item:hover {
  transform: scale(1.15);
}

/* Unit button selectors */
.toggle-unit-bar {
  display: flex;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 6px;
  padding: 2px;
}

.unit-btn {
  padding: 3px 10px;
  font-size: 10px;
  font-weight: 600;
  border: 0;
  background: transparent;
  color: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  cursor: pointer;
}

.unit-btn.active {
  background: #ffffff;
  color: #111827;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.btn-reset {
  background: rgba(239, 68, 68, 0.07);
  border: 1px solid rgba(239, 68, 68, 0.15);
  color: #ef4444;
  font-weight: 600;
  font-size: 12px;
  padding: 6px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.btn-reset:hover {
  background: rgba(239, 68, 68, 0.15);
  border-color: rgba(239, 68, 68, 0.3);
  color: #dc2626;
}

.btn-reset:active {
  background: rgba(239, 68, 68, 0.22);
}

/* Drawer Transitions */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 300ms ease;
  pointer-events: none;
}

.drawer-enter-active .modal-container,
.drawer-leave-active .modal-container {
  transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.drawer-enter-from {
  opacity: 0;
}
.drawer-enter-from .modal-container {
  transform: translateX(100%);
}

.drawer-leave-to {
  opacity: 0;
}
.drawer-leave-to .modal-container {
  transform: translateX(100%);
}

/* Pop-up clear panel modal overlay */
.clear-panel-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 10010;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  backdrop-filter: blur(4px);
}

.clear-panel-modal {
  width: 380px;
  max-width: 100%;
  background: #ffffff;
  border-radius: 20px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.clear-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.clear-panel-close-btn {
  background: transparent;
  border: 0;
  color: #9ca3af;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.clear-panel-close-btn:hover {
  color: #4b5563;
}

.clear-panel-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 240px;
  overflow-y: auto;
  margin-bottom: 20px;
  padding-right: 6px;
}

.clear-panel-list::-webkit-scrollbar {
  width: 5px;
}

.clear-panel-list::-webkit-scrollbar-track {
  background: transparent;
}

.clear-panel-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.12);
  border-radius: 10px;
}

.clear-panel-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.22);
}

.clear-panel-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f9fafb;
  border: 1px solid rgba(0, 0, 0, 0.03);
  border-radius: 12px;
}

.clear-panel-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.clear-panel-cancel-btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  font-size: 13px;
  font-weight: 500;
  color: #4b5563;
  background: #ffffff;
  cursor: pointer;
  transition: all 150ms;
}

.clear-panel-cancel-btn:hover {
  background: #f9fafb;
}

.clear-panel-confirm-btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(239, 68, 68, 0.15);
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;
  background: #ef4444;
  cursor: pointer;
  transition: all 150ms;
}

.clear-panel-confirm-btn:hover {
  background: #dc2626;
}

/* Fade Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
