import { computed } from 'vue'
import { useWindowSize } from '@vueuse/core'
import type { ItabSettings } from '../types/itab'

type ResponsiveSettings = Pick<
  ItabSettings,
  | 'iconSize'
  | 'iconSpacing'
  | 'syncSpacing'
  | 'iconMaxWidth'
  | 'iconUnit'
  | 'sidebarAutoHide'
  | 'sidebarWidth'
>

export interface ResponsiveGridMetrics {
  colNum: number
  iconSize: number
  spacing: number
}

const responsiveLayoutBreakpoints = [12, 8, 6, 4, 3] as const

export function calculateResponsiveGridMetrics(
  viewportWidth: number,
  baseColNum: number,
  settings: ResponsiveSettings,
  officeGridGap: number,
): ResponsiveGridMetrics {
  const sidebarSpace = settings.sidebarAutoHide ? 0 : settings.sidebarWidth
  const mainWidth = Math.max(1, viewportWidth - sidebarSpace - 48)
  const configuredMax =
    settings.iconUnit === '%' ? (mainWidth * settings.iconMaxWidth) / 100 : settings.iconMaxWidth
  const availableWidth = Math.max(1, Math.min(mainWidth, configuredMax))

  // Keep the minimum three columns usable when a saved icon size is too large
  // for a narrow window. This only affects the rendered size, not the setting.
  const minReservedGap = viewportWidth <= 720 ? 48 : 0
  const maxIconSize = Math.max(44, Math.floor((availableWidth - minReservedGap) / (3 * 0.9)))
  const mobileCap = viewportWidth <= 720 ? 64 : settings.iconSize
  const iconSize = Math.min(settings.iconSize, maxIconSize, mobileCap)
  const iconWidth = Math.round(iconSize * 0.9)
  const requestedSpacing = settings.syncSpacing ? settings.iconSpacing : officeGridGap
  const targetCols = viewportWidth <= 720 && baseColNum >= 4 ? 4 : 3
  const maxSpacing = Math.max(
    0,
    Math.floor((availableWidth - targetCols * iconWidth) / (targetCols + 1)),
  )
  const spacing = Math.min(requestedSpacing, maxSpacing)
  const maxFitColumns = Math.floor((availableWidth - spacing) / (iconWidth + spacing))
  const colNum =
    responsiveLayoutBreakpoints.find(
      (breakpoint) => breakpoint <= baseColNum && breakpoint <= maxFitColumns,
    ) ?? 3

  return { colNum, iconSize, spacing }
}

export function useResponsive(getSettings?: () => ResponsiveSettings) {
  const { width } = useWindowSize()
  const isMobile = computed(() => width.value <= 720)

  const baseColNum = computed(() => {
    const w = width.value
    if (w >= 1340) return 12
    if (w >= 1080) return 8
    if (w >= 820) return 6
    if (w >= 340) return 4
    return 3
  })

  const officeGridGap = computed(() => {
    const cols = baseColNum.value
    if (cols >= 12) return 32
    if (cols >= 8) return 24
    if (cols >= 6) return 16
    if (isMobile.value) return 10
    return 12
  })

  const metrics = computed(() => {
    const s = getSettings?.()
    if (!s) return { colNum: baseColNum.value, iconSize: 88, spacing: officeGridGap.value }
    const effectiveSettings = isMobile.value ? { ...s, sidebarAutoHide: true } : s
    return calculateResponsiveGridMetrics(
      width.value,
      baseColNum.value,
      effectiveSettings,
      officeGridGap.value,
    )
  })

  return {
    isMobile,
    colNum: computed(() => metrics.value.colNum),
    iconSize: computed(() => metrics.value.iconSize),
    gridSpacing: computed(() => metrics.value.spacing),
    officeGridGap,
  }
}
