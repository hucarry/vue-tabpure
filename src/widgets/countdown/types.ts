export interface CountdownSettings {
  title: string
  eventName: string
  targetDate: string
  repeat: 'none' | 'yearly' | 'monthly' | 'weekly'
  fontColor: string
  backgroundType: 'color' | 'image'
  backgroundColor: string
  backgroundImage: string
  fontFamily: string
  themeType?: 'memorial' | 'countdown' | 'love'
}

export interface PresetTemplate {
  name: string
  label: string
  settings: CountdownSettings
}

export interface BgImageOption {
  name: string
  value: string
}

export interface FontFamilyOption {
  name: string
  value: string
}
