export type TabId =
  | 'search'
  | 'favorite'
  | 'office'
  | 'games'
  | 'shopping'
  | 'code'
  | 'cloud'
  | 'school'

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
}

export interface PlaceholderTab {
  id: Exclude<TabId, 'office'>
  icon: string
  title: string
  description: string
}

export interface WidgetDefinition {
  id: WidgetId
  title: string
  description: string
  icon: string
  defaultSize: LayoutSize
  defaultTabs?: TabId[]
}
