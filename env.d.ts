/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Development only. Production builds always disable demo authentication. */
  readonly VITE_ENABLE_AUTH_DEMO?: string
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'solarlunar' {
  export interface SolarLunarResult {
    lYear: number
    lMonth: number
    lDay: number
    animal: string
    yearCn: string
    monthCn: string
    dayCn: string
    cYear: number
    cMonth: number
    cDay: number
    gzYear: string
    gzMonth: string
    gzDay: string
    isToday: boolean
    isLeap: boolean
    nWeek: number
    ncWeek: string
    isTerm: boolean
    term: string
  }
  const solarLunar: {
    solar2lunar(year?: number, month?: number, day?: number): SolarLunarResult | -1
    lunar2solar(
      year: number,
      month: number,
      day: number,
      isLeapMonth?: boolean,
    ): SolarLunarResult | -1
  }
  export default solarLunar
}

declare const __APP_VERSION__: string
