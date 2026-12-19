import { persistShared } from '../utils/storageCoordinator'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ItabSettings } from '../types/itab'
import { getJsonStorage, getStorageItem, setStorageItem } from '../utils/storageAdapter'

export const useSettingsStore = defineStore('itab-settings', () => {
  const settingsStorageKey = 'itab-settings'
  const wallpaperSwitchMigrationKey = 'itab-wallpaper-switch-default-enabled'

  const numericBounds: Partial<Record<keyof ItabSettings, readonly [number, number]>> = {
    searchHeight: [24, 120],
    searchRadius: [0, 60],
    searchOpacity: [0, 1],
    iconSize: [32, 240],
    iconRadius: [0, 120],
    iconOpacity: [0, 1],
    iconSpacing: [0, 120],
    iconTextSize: [8, 32],
    iconLabelGap: [0, 32],
    iconMaxWidth: [320, 2400],
    timeSize: [24, 240],
    wallpaperMask: [0, 1],
    wallpaperBlur: [0, 40],
    sidebarOpacity: [0, 1],
    sidebarWidth: [32, 320],
  }

  const supportedSearchEngines = new Set([
    'bing',
    'baidu',
    'google',
    'sogou',
    'so360',
    'duckduckgo',
  ])

  const defaultSettings: ItabSettings = {
    newTabSearch: false,
    newTabIcon: false,
    searchEngine: 'bing',
    showSearch: true,
    searchHeight: 48,
    searchRadius: 25,
    searchOpacity: 0.7,
    searchHistory: false,
    autoTranslate: false,
    searchSuggestion: true,
    iconStyle: 'default',
    iconSize: 72,
    iconRadius: 23,
    iconOpacity: 1,
    syncSpacing: true,
    iconSpacing: 30,
    showIconName: true,
    iconTextSize: 12,
    iconLabelGap: 6,
    iconNameColor: '#ffffff',
    iconUnit: 'px',
    iconMaxWidth: 1350,

    // dateTime defaults
    showTime: true,
    timeFields: ['date', 'week', 'lunar', 'hour24', 'bold'],
    timeSize: 120,
    timeFont: 'system-ui',
    timeColor: '#ffffff',

    // themeWallpaper defaults
    darkMode: false,
    followSystem: true,
    themeColor: '#3b82f6',
    wallpaperUrl: '',
    wallpaperSource: 'default',
    wallpaperAuthor: '',
    wallpaperAuthorUrl: '',
    wallpaperDownloadUrl: '',
    wallpaperMask: 0.28,
    wallpaperBlur: 2,
    autoWallpaper: 'none',
    showWallpaperSwitch: true,

    // layout defaults
    layoutMode: 'widget',
    showQuote: true,

    // sidebar defaults
    sidebarPosition: 'left',
    sidebarAutoHide: false,
    sidebarRememberGroup: false,
    sidebarScrollGroup: true,
    sidebarOpacity: 0.13,
    sidebarWidth: 64,
  }

  function cloneDefaultSettings(): ItabSettings {
    return {
      ...defaultSettings,
      timeFields: [...defaultSettings.timeFields],
    }
  }

  function mergeSavedSettings(value: unknown): ItabSettings {
    const merged = cloneDefaultSettings()
    if (!value || typeof value !== 'object') {
      return merged
    }

    const saved = value as Partial<Record<keyof ItabSettings, unknown>>
    const assignSetting = (key: keyof ItabSettings, savedValue: unknown) => {
      ;(merged as Record<keyof ItabSettings, unknown>)[key] = savedValue
    }

    ;(Object.keys(defaultSettings) as (keyof ItabSettings)[]).forEach((key) => {
      const savedValue = saved[key]
      const defaultValue = defaultSettings[key]

      if (key === 'timeFields') {
        if (Array.isArray(savedValue)) {
          merged.timeFields = savedValue.filter(
            (field): field is string => typeof field === 'string',
          )
        }
        return
      }

      if (key === 'iconStyle') {
        if (savedValue === 'default' || savedValue === 'circle') {
          merged.iconStyle = savedValue
        }
        return
      }

      if (key === 'searchEngine') {
        if (typeof savedValue === 'string' && supportedSearchEngines.has(savedValue)) {
          merged.searchEngine = savedValue
        }
        return
      }

      if (key === 'themeColor') {
        if (typeof savedValue === 'string' && /^#[\da-f]{6}$/i.test(savedValue.trim())) {
          merged.themeColor = savedValue.trim()
        }
        return
      }

      if (key === 'iconUnit') {
        if (savedValue === 'px' || savedValue === '%') {
          merged.iconUnit = savedValue
        }
        return
      }

      if (key === 'wallpaperSource') {
        if (savedValue === 'default' || savedValue === 'local' || savedValue === 'pexels') {
          merged.wallpaperSource = savedValue
        }
        return
      }

      if (key === 'layoutMode') {
        if (savedValue === 'widget' || savedValue === 'simple') {
          merged.layoutMode = savedValue
        }
        return
      }

      if (key === 'sidebarPosition') {
        if (savedValue === 'left' || savedValue === 'right') {
          merged.sidebarPosition = savedValue
        }
        return
      }

      const bounds = numericBounds[key]
      if (bounds && typeof savedValue === 'number' && Number.isFinite(savedValue)) {
        assignSetting(key, Math.min(bounds[1], Math.max(bounds[0], savedValue)))
        return
      }

      if (!bounds && typeof savedValue === typeof defaultValue) {
        assignSetting(key, savedValue)
      }
    })

    return merged
  }

  function loadSettings(): ItabSettings {
    const loadedSettings = mergeSavedSettings(getJsonStorage<unknown>(settingsStorageKey, null))

    if (getStorageItem(wallpaperSwitchMigrationKey) !== '1') {
      loadedSettings.showWallpaperSwitch = true
      setStorageItem(wallpaperSwitchMigrationKey, '1')
    }

    return loadedSettings
  }

  const settings = ref<ItabSettings>(loadSettings())

  persistShared(settingsStorageKey, settings, loadSettings)

  function resetSettings() {
    settings.value = cloneDefaultSettings()
  }

  function resetIconSettings() {
    settings.value.iconStyle = defaultSettings.iconStyle
    settings.value.iconSize = defaultSettings.iconSize
    settings.value.iconRadius = defaultSettings.iconRadius
    settings.value.iconOpacity = defaultSettings.iconOpacity
    settings.value.syncSpacing = defaultSettings.syncSpacing
    settings.value.iconSpacing = defaultSettings.iconSpacing
    settings.value.showIconName = defaultSettings.showIconName
    settings.value.iconTextSize = defaultSettings.iconTextSize
    settings.value.iconLabelGap = defaultSettings.iconLabelGap
    settings.value.iconNameColor = defaultSettings.iconNameColor
    settings.value.iconUnit = defaultSettings.iconUnit
    settings.value.iconMaxWidth = defaultSettings.iconMaxWidth
  }

  function resetSearchBarSettings() {
    settings.value.showSearch = defaultSettings.showSearch
    settings.value.searchHeight = defaultSettings.searchHeight
    settings.value.searchRadius = defaultSettings.searchRadius
    settings.value.searchOpacity = defaultSettings.searchOpacity
    settings.value.searchHistory = defaultSettings.searchHistory
    settings.value.autoTranslate = defaultSettings.autoTranslate
    settings.value.searchSuggestion = defaultSettings.searchSuggestion
  }

  function resetConfigSettings() {
    settings.value.newTabSearch = defaultSettings.newTabSearch
    settings.value.newTabIcon = defaultSettings.newTabIcon
    settings.value.searchEngine = defaultSettings.searchEngine
    settings.value.showSearch = defaultSettings.showSearch
    settings.value.searchHeight = defaultSettings.searchHeight
    settings.value.searchRadius = defaultSettings.searchRadius
    settings.value.searchOpacity = defaultSettings.searchOpacity
    settings.value.searchHistory = defaultSettings.searchHistory
    settings.value.autoTranslate = defaultSettings.autoTranslate
    settings.value.searchSuggestion = defaultSettings.searchSuggestion

    settings.value.showTime = defaultSettings.showTime
    settings.value.timeFields = [...defaultSettings.timeFields]
    settings.value.timeSize = defaultSettings.timeSize
    settings.value.timeFont = defaultSettings.timeFont
    settings.value.timeColor = defaultSettings.timeColor

    settings.value.darkMode = defaultSettings.darkMode
    settings.value.followSystem = defaultSettings.followSystem
    settings.value.themeColor = defaultSettings.themeColor
    settings.value.wallpaperUrl = defaultSettings.wallpaperUrl
    settings.value.wallpaperSource = defaultSettings.wallpaperSource
    settings.value.wallpaperAuthor = defaultSettings.wallpaperAuthor
    settings.value.wallpaperAuthorUrl = defaultSettings.wallpaperAuthorUrl
    settings.value.wallpaperDownloadUrl = defaultSettings.wallpaperDownloadUrl
    settings.value.wallpaperMask = defaultSettings.wallpaperMask
    settings.value.wallpaperBlur = defaultSettings.wallpaperBlur
    settings.value.autoWallpaper = defaultSettings.autoWallpaper
    settings.value.showWallpaperSwitch = defaultSettings.showWallpaperSwitch

    settings.value.layoutMode = defaultSettings.layoutMode
    settings.value.showQuote = defaultSettings.showQuote

    settings.value.sidebarPosition = defaultSettings.sidebarPosition
    settings.value.sidebarAutoHide = defaultSettings.sidebarAutoHide
    settings.value.sidebarRememberGroup = defaultSettings.sidebarRememberGroup
    settings.value.sidebarScrollGroup = defaultSettings.sidebarScrollGroup
    settings.value.sidebarOpacity = defaultSettings.sidebarOpacity
    settings.value.sidebarWidth = defaultSettings.sidebarWidth
  }

  return {
    settings,
    resetSettings,
    resetIconSettings,
    resetSearchBarSettings,
    resetConfigSettings,
  }
})
