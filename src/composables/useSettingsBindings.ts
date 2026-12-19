import { computed } from 'vue'
import { useItabStore } from '../stores/itab'

export function useSettingsBindings() {
  const itabStore = useItabStore()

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
  const iconLabelGap = computed({
    get: () => itabStore.settings.iconLabelGap,
    set: (val) => {
      itabStore.settings.iconLabelGap = Number(val)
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

  const darkMode = computed({
    get: () => itabStore.settings.darkMode,
    set: (val) => {
      // A manual choice should always take precedence over the system theme.
      itabStore.settings.followSystem = false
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
      if (/^#[\da-f]{6}$/i.test(val.trim())) {
        itabStore.settings.themeColor = val.trim()
      }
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

  return {
    newTabSearch,
    newTabIcon,
    showSearch,
    searchHeight,
    searchRadius,
    searchOpacity,
    searchHistory,
    autoTranslate,
    searchSuggestion,
    iconStyle,
    iconSize,
    iconRadius,
    iconOpacity,
    syncSpacing,
    iconSpacing,
    showIconName,
    iconTextSize,
    iconLabelGap,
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
  }
}
