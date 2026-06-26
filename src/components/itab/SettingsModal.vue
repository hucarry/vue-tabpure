<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useItabStore } from '../../stores/itab'
import { useBackupSettings } from '../../composables/useBackupSettings'
import { useSettingsClearPanel } from '../../composables/useSettingsClearPanel'
import { useSettingsBindings } from '../../composables/useSettingsBindings'
import { useWallpaperSettings } from '../../composables/useWallpaperSettings'
import { settingsTabMetaMap, type SettingsTab } from './settingsTabs'
import LayoutPanel from './LayoutPanel.vue'
import OpenMethodPanel from './OpenMethodPanel.vue'
import SearchBarPanel from './SearchBarPanel.vue'
import SidebarSettingsPanel from './SidebarSettingsPanel.vue'
import SettingsSidebar from './SettingsSidebar.vue'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const itabStore = useItabStore()

const activeSidebarTab = ref<SettingsTab>('subscribe')

const currentTabMeta = computed(() => settingsTabMetaMap[activeSidebarTab.value])

const {
  newTabSearch,
  newTabIcon,
  showSearch,
  searchHeight,
  searchRadius,
  searchOpacity,
  searchHistory,
  autoTranslate,
  iconStyle,
  iconSize,
  iconRadius,
  iconOpacity,
  syncSpacing,
  iconSpacing,
  showIconName,
  iconTextSize,
  iconNameColor,
  iconUnit,
  iconMaxWidth,
  showTime,
  timeFields,
  timeSize,
  timeFont,
  timeColor,
  toggleTimeField,
  darkMode,
  followSystem,
  themeColor,
  wallpaperMask,
  wallpaperBlur,
  autoWallpaper,
  showWallpaperSwitch,
  wallpaperUrl,
  wallpaperSource,
  wallpaperAuthor,
  wallpaperAuthorUrl,
  wallpaperDownloadUrl,
  layoutMode,
  showQuote,
  sidebarPosition,
  sidebarAutoHide,
  sidebarRememberGroup,
  sidebarScrollGroup,
  sidebarOpacity,
  sidebarWidth,
} = useSettingsBindings()
const {
  wallpaperFileInputRef,
  wallpaperStatus,
  isFetchingWallpaper,
  wallpaperPreviewUrl,
  openWallpaperFilePicker,
  handleWallpaperFileChange,
  fetchPexelsWallpaper,
  downloadWallpaper,
} = useWallpaperSettings()

const {
  backupEmail,
  backupPassword,
  authMode,
  currentUser,
  backupStatusText,
  backupLastUpdatedAt,
  isBackupBusy,
  backupFileInputRef,
  exportBackupFile,
  refreshBackupStatus,
  handleAuthAction,
  handleLogout,
  handleUploadBackup,
  handleRestoreCloudBackup,
  handleSyncToLocal,
  openBackupFilePicker,
  handleImportBackupFile,
  formatBackupTime,
} = useBackupSettings()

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
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      openedAt.value = Date.now()
      if (activeSidebarTab.value === 'backup') {
        void refreshBackupStatus()
      }
    }
  },
  { immediate: true },
)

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

const { isClearPanelOpen, clearPanelActions, openClearPanel, submitClearPanel } =
  useSettingsClearPanel()
</script>

<template>
  <Transition name="drawer">
    <div v-if="isOpen" class="modal-overlay" @click.self="handleClose">
      <!-- Left overlay close button -->
      <button class="overlay-close-btn" type="button" @click="handleClose" aria-label="关闭设置">
        <span class="material-symbols-outlined">close</span>
      </button>

      <div class="modal-container">
        <SettingsSidebar :active-tab="activeSidebarTab" @select="selectSettingsTab" />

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
                    <span class="material-symbols-outlined text-[22px] text-blue-500 mt-0.5"
                      >cloud_queue</span
                    >
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="font-semibold text-[14px] text-gray-800"
                        >Supabase 账号云同步</span
                      >
                      <span class="text-xs text-gray-400">使用账号和密码进行安全云同步</span>
                    </div>
                  </div>

                  <!-- Warning/Error Notice banner if config is invalid or login failed -->
                  <div
                    v-if="backupStatusText"
                    class="backup-status-banner"
                    :class="{
                      'banner-error':
                        backupStatusText.includes('失败') ||
                        backupStatusText.includes('输入') ||
                        backupStatusText.includes('至少'),
                    }"
                  >
                    <span class="material-symbols-outlined text-[16px]">{{
                      backupStatusText.includes('失败') ||
                      backupStatusText.includes('输入') ||
                      backupStatusText.includes('至少')
                        ? 'error'
                        : 'info'
                    }}</span>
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
                    <div
                      class="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 gap-3"
                    >
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="material-symbols-outlined text-[18px] text-green-500 shrink-0"
                          >account_circle</span
                        >
                        <span
                          class="text-xs font-semibold text-gray-700 truncate"
                          :title="currentUser.email"
                          >{{ currentUser.email }}</span
                        >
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
                        <span class="backup-row-desc"
                          >将当前配置、小组件及图标布局安全备份到云数据库</span
                        >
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
                      <span class="backup-row-desc"
                        >下载当前浏览器中的所有配置、图标与小组件数据为备份文件</span
                      >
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
                      <span class="backup-row-desc"
                        >选择之前导出的本地数据文件以覆盖当前浏览器的配置</span
                      >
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
                  <span class="material-symbols-outlined subscription-empty-icon"
                    >workspace_premium</span
                  >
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

            <OpenMethodPanel
              v-else-if="activeSidebarTab === 'openMethod'"
              v-model:new-tab-search="newTabSearch"
              v-model:new-tab-icon="newTabIcon"
            />

            <SearchBarPanel
              v-else-if="activeSidebarTab === 'searchBar'"
              v-model:show-search="showSearch"
              v-model:search-height="searchHeight"
              v-model:search-radius="searchRadius"
              v-model:search-opacity="searchOpacity"
              v-model:search-history="searchHistory"
              v-model:auto-translate="autoTranslate"
              @reset="itabStore.resetSearchBarSettings"
            />

            <!-- PANEL 5: APP ICONS SETTINGS -->
            <div
              v-else-if="activeSidebarTab === 'icon'"
              class="settings-group-stack icon-settings-panel"
            >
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
                        <div
                          class="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center"
                        >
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

            <LayoutPanel
              v-else-if="activeSidebarTab === 'layout'"
              v-model:layout-mode="layoutMode"
              v-model:show-quote="showQuote"
            />

            <SidebarSettingsPanel
              v-else-if="activeSidebarTab === 'sidebar'"
              v-model:sidebar-position="sidebarPosition"
              v-model:sidebar-auto-hide="sidebarAutoHide"
              v-model:sidebar-remember-group="sidebarRememberGroup"
              v-model:sidebar-scroll-group="sidebarScrollGroup"
              v-model:sidebar-opacity="sidebarOpacity"
              v-model:sidebar-width="sidebarWidth"
            />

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
                  <button class="btn-reset" @click="itabStore.resetConfigSettings">重置</button>
                </div>

                <div class="card-inner-divider"></div>

                <!-- Reset icon layouts -->
                <div class="flex justify-between items-center gap-4">
                  <div class="flex flex-col gap-0.5 flex-1 min-w-0">
                    <span class="font-medium text-[14px] text-gray-800">重置图标</span>
                    <span class="text-xs text-gray-400 leading-normal">重置您的图标成默认</span>
                  </div>
                  <button class="btn-reset" @click="itabStore.resetIconSettings">重置</button>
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
                  <button class="btn-reset" @click="openClearPanel">管理</button>
                </div>
              </div>
            </div>

            <!-- PANEL 11: ABOUT -->
            <div v-else-if="activeSidebarTab === 'about'" class="settings-group-stack">
              <div class="settings-card p-6 flex flex-col items-center text-center gap-4">
                <div
                  class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center shadow-md"
                >
                  <span class="material-symbols-outlined text-white text-[36px]"
                    >rocket_launch</span
                  >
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
                  <span class="material-symbols-outlined text-[16px] text-gray-400"
                    >open_in_new</span
                  >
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
        <div
          v-if="isClearPanelOpen"
          class="clear-panel-overlay"
          @click.self="isClearPanelOpen = false"
        >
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
              <div
                v-for="item in itabStore.sidebarNavItems"
                :key="item.id"
                class="clear-panel-item"
              >
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-gray-500">{{
                    item.icon
                  }}</span>
                  <span class="text-sm text-gray-700 font-medium truncate max-w-[120px]">{{
                    item.label
                  }}</span>
                </div>
                <div
                  class="flex border border-gray-200/80 rounded-lg overflow-hidden text-[11px] bg-white"
                >
                  <button
                    class="px-3 py-1 transition-colors"
                    :class="
                      clearPanelActions[item.id] === 'clear'
                        ? 'bg-amber-50 text-amber-600 font-bold'
                        : 'text-gray-500 hover:bg-gray-50'
                    "
                    @click="
                      clearPanelActions[item.id] =
                        clearPanelActions[item.id] === 'clear' ? undefined : 'clear'
                    "
                  >
                    清空
                  </button>
                  <button
                    class="px-3 py-1 border-l border-gray-200/80 transition-colors"
                    :class="
                      clearPanelActions[item.id] === 'delete'
                        ? 'bg-red-50 text-red-600 font-bold'
                        : 'text-gray-500 hover:bg-gray-50'
                    "
                    @click="
                      clearPanelActions[item.id] =
                        clearPanelActions[item.id] === 'delete' ? undefined : 'delete'
                    "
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
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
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
