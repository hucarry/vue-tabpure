import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { AppLink, LayoutSize, NavItem, TabId, WidgetId, ItabSettings } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { navItems } from '../data/itab'
import { generateLayout } from '../utils/layout'
import { loadLayoutsByTab, saveLayoutsByTab } from '../utils/layoutStorage'
import { loadLinksByTab, saveLinksByTab } from '../utils/linkStorage'
import { loadWidgetsByTab, saveWidgetsByTab } from '../utils/widgetStorage'
import { getWidgetLayoutDefinition } from '../widgets/registry'

export const useItabStore = defineStore('itab', () => {
  const sidebarNavStorageKey = 'itab-sidebar-nav-items'
  const settingsStorageKey = 'itab-settings'
  const wallpaperSwitchMigrationKey = 'itab-wallpaper-switch-default-enabled'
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
    iconOpacity: 0.47,
    syncSpacing: true,
    iconSpacing: 30,
    showIconName: true,
    iconTextSize: 12,
    iconNameColor: '#ffffff',
    iconUnit: 'px',
    iconMaxWidth: 1350,

    // dateTime defaults
    showTime: true,
    timeFields: ['date', 'week', 'lunar', 'hour24', 'bold'],
    timeSize: 120,
    timeFont: 'HarmonyOS',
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
    sidebarWidth: 42,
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

      if (typeof savedValue === typeof defaultValue) {
        assignSetting(key, savedValue)
      }
    })

    return merged
  }

  function loadSettings(): ItabSettings {
    try {
      const raw = localStorage.getItem(settingsStorageKey)
      const loadedSettings = raw ? mergeSavedSettings(JSON.parse(raw)) : cloneDefaultSettings()

      if (localStorage.getItem(wallpaperSwitchMigrationKey) !== '1') {
        loadedSettings.showWallpaperSwitch = true
        localStorage.setItem(wallpaperSwitchMigrationKey, '1')
      }

      return loadedSettings
    } catch {
      return cloneDefaultSettings()
    }
  }

  const settings = ref<ItabSettings>(loadSettings())

  watch(
    settings,
    (newVal) => {
      localStorage.setItem(settingsStorageKey, JSON.stringify(newVal))
    },
    { deep: true },
  )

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
    settings.value.iconNameColor = defaultSettings.iconNameColor
    settings.value.iconUnit = defaultSettings.iconUnit
    settings.value.iconMaxWidth = defaultSettings.iconMaxWidth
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

  const activeTab = ref<TabId>('office')
  const isEditingHomepage = ref(false)
  const sidebarNavItems = ref<NavItem[]>(loadSidebarNavItems())
  const widgetsByTab = ref<Record<TabId, WidgetId[]>>(loadWidgetsByTab())

  const defaultLayouts = {
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  } as Record<TabId, Layout>
  const layouts = ref<Record<TabId, Layout>>(loadLayoutsByTab(defaultLayouts))

  const currentCols = ref(12)
  const linksByTab = ref(loadLinksByTab())

  watch(
    layouts,
    (newLayouts) => {
      saveLayoutsByTab(newLayouts)
    },
    { deep: true },
  )

  function loadSidebarNavItems() {
    try {
      const raw = localStorage.getItem(sidebarNavStorageKey)
      if (!raw) {
        return navItems.map((item) => ({ ...item }))
      }

      const savedItems = JSON.parse(raw) as Partial<NavItem>[]
      const validItems = savedItems
        .filter((item): item is NavItem =>
          Boolean(
            item &&
            (navItems.some((defaultItem) => defaultItem.id === item.id) ||
              (typeof item.id === 'string' && item.id.startsWith('custom:'))) &&
            typeof item.icon === 'string' &&
            typeof item.label === 'string',
          ),
        )
        .map((item) => ({
          id: item.id,
          icon:
            item.icon.trim() ||
            navItems.find((defaultItem) => defaultItem.id === item.id)?.icon ||
            'apps',
          label:
            item.label.trim() ||
            navItems.find((defaultItem) => defaultItem.id === item.id)?.label ||
            item.id,
        }))

      return validItems.length > 0 ? validItems : navItems.map((item) => ({ ...item }))
    } catch {
      return navItems.map((item) => ({ ...item }))
    }
  }

  function saveSidebarNavItems() {
    localStorage.setItem(sidebarNavStorageKey, JSON.stringify(sidebarNavItems.value))
  }

  function updateSidebarNavItem(tabId: TabId, fields: { icon: string; label: string }) {
    sidebarNavItems.value = sidebarNavItems.value.map((item) =>
      item.id === tabId
        ? {
            ...item,
            icon: fields.icon.trim() || item.icon,
            label: fields.label.trim() || item.label,
          }
        : item,
    )
    saveSidebarNavItems()
  }

  function deleteSidebarNavItem(tabId: TabId) {
    if (sidebarNavItems.value.length <= 1) {
      return
    }

    sidebarNavItems.value = sidebarNavItems.value.filter((item) => item.id !== tabId)
    if (activeTab.value === tabId) {
      activeTab.value = sidebarNavItems.value[0]?.id || 'office'
    }
    saveSidebarNavItems()
  }

  function addSidebarNavItem(tabId: TabId) {
    if (sidebarNavItems.value.some((item) => item.id === tabId)) {
      return
    }

    const defaultItem = navItems.find((item) => item.id === tabId)
    if (!defaultItem) {
      return
    }

    sidebarNavItems.value = [...sidebarNavItems.value, { ...defaultItem }]
    saveSidebarNavItems()
  }

  function createSidebarNavItem(fields: { icon: string; label: string }) {
    const label = fields.label.trim() || '常用'
    const icon = fields.icon.trim() || 'favorite'
    const tabId = `custom:${Date.now()}` as TabId

    sidebarNavItems.value = [...sidebarNavItems.value, { id: tabId, icon, label }]
    linksByTab.value[tabId] = [
      { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
    ]
    widgetsByTab.value[tabId] = []
    layouts.value[tabId] = generateLayout(linksByTab.value[tabId], currentCols.value)
    saveLayoutsByTab(layouts.value)
    saveSidebarNavItems()
    saveLinksByTab(linksByTab.value)
    saveWidgetsByTab(widgetsByTab.value)
    activeTab.value = tabId
  }

  function getWidgetLayouts(tabId: TabId) {
    return (widgetsByTab.value[tabId] ?? [])
      .map((widgetId) => getWidgetLayoutDefinition(widgetId))
      .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget))
  }

  function updateLayoutCols(colNum: number) {
    currentCols.value = colNum
    layouts.value = Object.fromEntries(
      Object.entries(linksByTab.value).map(([tabId, links]) => {
        const typedTabId = tabId as TabId
        return [
          typedTabId,
          generateLayout(links, colNum, getWidgetLayouts(typedTabId), layouts.value[typedTabId]),
        ]
      }),
    ) as Record<TabId, Layout>
    saveLayoutsByTab(layouts.value)
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item,
      )
      saveLayoutsByTab(layouts.value)
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = newLayout
    saveLayoutsByTab(layouts.value)
  }

  function removeItem(tabId: TabId, itemId: string) {
    const preservedLayout = (layouts.value[tabId] ?? []).filter((item) => item.i !== itemId)

    if (itemId.startsWith('component:')) {
      widgetsByTab.value[tabId] = (widgetsByTab.value[tabId] ?? []).filter(
        (widgetId) => widgetId !== itemId,
      )
      saveWidgetsByTab(widgetsByTab.value)
    }
    if (itemId.startsWith('app:')) {
      const appId = itemId.replace('app:', '')
      if (linksByTab.value[tabId]) {
        linksByTab.value[tabId] = linksByTab.value[tabId].filter((link) => link.id !== appId)
        saveLinksByTab(linksByTab.value)
      }
    }
    // Regenerate layout to repack all remaining items and place 'add' button at the end
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      preservedLayout,
    )
    saveLayoutsByTab(layouts.value)
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    const instanceId = `${widgetId}#${Date.now()}`
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId as WidgetId]
    saveWidgetsByTab(widgetsByTab.value)

    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      layouts.value[tabId],
    )
    saveLayoutsByTab(layouts.value)
  }

  function updateLinkInTab(
    tabId: TabId,
    linkId: string,
    updatedFields: {
      label: string
      url?: string
      iconText?: string
      symbol?: string
      image?: string
      imageBgColor?: string
    },
  ) {
    if (linksByTab.value[tabId]) {
      linksByTab.value[tabId] = linksByTab.value[tabId].map((l) => {
        if (l.id === linkId) {
          return {
            ...l,
            label: updatedFields.label,
            url: updatedFields.url,
            iconText: updatedFields.iconText,
            symbol: updatedFields.symbol,
            image: updatedFields.image,
            imageBgColor: updatedFields.imageBgColor,
          }
        }
        return l
      })
      saveLinksByTab(linksByTab.value)
    }
  }

  function addLinkToTab(
    tabId: TabId,
    link: {
      label: string
      url?: string
      iconText?: string
      symbol?: string
      image?: string
      imageBgColor?: string
    },
  ) {
    // Generate a unique ID
    const newId = `custom_${Date.now()}`

    // Create AppLink object
    const newLink = {
      id: newId,
      label: link.label,
      url: link.url,
      iconText: link.iconText,
      symbol: link.symbol,
      image: link.image,
      className: 'icon-image',
      imageBgColor: link.imageBgColor ?? 'rgba(59, 130, 246, 0.4)',
    }

    // Dynamic import appLinksByTab update:
    // To make sure appLinksByTab persists, we should store custom items in LocalStorage too.
    // However, as a quick approach for now, we add it to the active memory array:
    if (!linksByTab.value[tabId]) {
      linksByTab.value[tabId] = []
    }

    // Insert before 'add' button if it exists
    const addIndex = linksByTab.value[tabId].findIndex((l) => l.id === 'add')
    if (addIndex !== -1) {
      linksByTab.value[tabId].splice(addIndex, 0, newLink)
    } else {
      linksByTab.value[tabId].push(newLink)
    }
    saveLinksByTab(linksByTab.value)

    // Now append to layout
    if (layouts.value[tabId]) {
      const updatedList = linksByTab.value[tabId]
      layouts.value[tabId] = generateLayout(
        updatedList,
        currentCols.value,
        getWidgetLayouts(tabId),
        layouts.value[tabId],
      )
      saveLayoutsByTab(layouts.value)
    }
  }

  return {
    activeTab,
    isEditingHomepage,
    sidebarNavItems,
    widgetsByTab,
    layouts,
    linksByTab,
    settings,
    resetSettings,
    resetIconSettings,
    resetConfigSettings,
    updateSidebarNavItem,
    deleteSidebarNavItem,
    addSidebarNavItem,
    createSidebarNavItem,
    updateLayoutCols,
    setItemSize,
    updateLayout,
    removeItem,
    addWidgetToTab,
    updateLinkInTab,
    addLinkToTab,
  }
})
