export type TabId =
  | 'search'
  | 'favorite'
  | 'office'
  | 'games'
  | 'shopping'
  | 'code'
  | 'cloud'
  | 'school'

export interface NavItem {
  id: TabId
  icon: string
}

export interface AppLink {
  id: string
  label: string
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
