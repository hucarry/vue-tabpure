export type TabId =
  | 'search'
  | 'favorite'
  | 'office'
  | 'games'
  | 'shopping'
  | 'code'
  | 'cloud'
  | 'school'
  | `custom:${string}`

export type LayoutSize = '1x1' | '1x2' | '2x1' | '2x2' | '2x4'
export type WidgetId = `component:${string}`

export interface NavItem {
  id: TabId
  icon: string
  label: string
}

export interface AppLink {
  id: string
  label: string
  url?: string
  iconText?: string
  symbol?: string
  image?: string
  imageBgColor?: string
  imageFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'
  className: string
  isAdd?: boolean
  children?: AppLink[]
}

export interface PlaceholderTab {
  id: Exclude<TabId, 'office'>
  icon: string
  title: string
  description: string
}

export type WidgetDialogSize = 'sm' | 'md' | 'lg' | 'xl'
export type WidgetReleaseStatus = 'published' | 'experimental' | 'unreleased'

export type WidgetCategory = 'productivity' | 'life' | 'tools' | 'relaxation'
export type WidgetNetwork = 'offline' | 'optional' | 'required'

export interface WidgetDefinition {
  archiveOnRemove?: boolean
  category?: WidgetCategory
  network?: WidgetNetwork
  keywords?: string[]
  supportedSizes?: LayoutSize[]
  id: WidgetId
  title: string
  description: string
  icon: string
  defaultSize: LayoutSize
  defaultTabs?: TabId[]
  dialogSize?: WidgetDialogSize
  status?: WidgetReleaseStatus
}

export interface ItabSettings {
  newTabSearch: boolean
  newTabIcon: boolean
  searchEngine: string
  showSearch: boolean
  searchHeight: number
  searchRadius: number
  searchOpacity: number
  searchHistory: boolean
  autoTranslate: boolean
  searchSuggestion: boolean
  iconStyle: 'default' | 'circle'
  iconSize: number
  iconRadius: number
  iconOpacity: number
  syncSpacing: boolean
  iconSpacing: number
  showIconName: boolean
  iconTextSize: number
  iconLabelGap: number
  iconNameColor: string
  iconUnit: 'px' | '%'
  iconMaxWidth: number

  // dateTime
  showTime: boolean
  timeFields: string[]
  timeSize: number
  timeFont: string
  timeColor: string

  // themeWallpaper
  darkMode: boolean
  followSystem: boolean
  themeColor: string
  wallpaperUrl: string
  wallpaperSource: 'default' | 'local' | 'pexels'
  wallpaperAuthor?: string
  wallpaperAuthorUrl?: string
  wallpaperDownloadUrl?: string
  wallpaperMask: number
  wallpaperBlur: number
  autoWallpaper: string
  showWallpaperSwitch: boolean

  // layout
  layoutMode: 'widget' | 'simple'
  showQuote: boolean

  // sidebar
  sidebarPosition: 'left' | 'right'
  sidebarAutoHide: boolean
  sidebarRememberGroup: boolean
  sidebarScrollGroup: boolean
  sidebarOpacity: number
  sidebarWidth: number
}

export interface DesktopLayoutItem {
  i: string | number
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
  maxW?: number
  maxH?: number
  static?: boolean
  moved?: boolean
  isDraggable?: boolean
  isResizable?: boolean
}
export type DesktopLayout = DesktopLayoutItem[]
