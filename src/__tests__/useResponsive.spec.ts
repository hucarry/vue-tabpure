import { describe, expect, it } from 'vitest'
import { calculateResponsiveGridMetrics } from '../composables/useResponsive'
import type { ItabSettings } from '../types/itab'

const settings = (
  overrides: Partial<ItabSettings> = {},
): Pick<
  ItabSettings,
  | 'iconSize'
  | 'iconSpacing'
  | 'syncSpacing'
  | 'iconMaxWidth'
  | 'iconUnit'
  | 'sidebarAutoHide'
  | 'sidebarWidth'
> => ({
  iconSize: 72,
  iconSpacing: 30,
  syncSpacing: true,
  iconMaxWidth: 1350,
  iconUnit: 'px',
  sidebarAutoHide: false,
  sidebarWidth: 64,
  ...overrides,
})

describe('responsive desktop grid metrics', () => {
  it.each([375, 560, 820, 1080, 1340, 1920])(
    'keeps three or more icon cells within the available width at %i px',
    (viewportWidth) => {
      const config = settings({ iconSize: 240, iconSpacing: 120 })
      const metrics = calculateResponsiveGridMetrics(viewportWidth, 12, config, 32)
      const availableWidth = Math.min(viewportWidth - config.sidebarWidth - 48, config.iconMaxWidth)
      const iconWidth = Math.round(metrics.iconSize * 0.9)
      const requiredWidth = metrics.colNum * iconWidth + (metrics.colNum + 1) * metrics.spacing

      expect(metrics.colNum).toBeGreaterThanOrEqual(3)
      expect(metrics.colNum).toBeLessThanOrEqual(12)
      expect(requiredWidth).toBeLessThanOrEqual(availableWidth)
      expect(metrics.iconSize).toBeLessThanOrEqual(config.iconSize)
      expect(metrics.spacing).toBeLessThanOrEqual(config.iconSpacing)
    },
  )

  it('uses the office gap when spacing is not synchronized and honors percentage width', () => {
    const config = settings({
      iconSize: 72,
      iconSpacing: 120,
      syncSpacing: false,
      iconUnit: '%',
      iconMaxWidth: 60,
      sidebarAutoHide: true,
    })
    const metrics = calculateResponsiveGridMetrics(1200, 8, config, 24)
    const availableWidth = 1200 * 0.6
    const requiredWidth =
      metrics.colNum * Math.round(metrics.iconSize * 0.9) + (metrics.colNum + 1) * metrics.spacing

    expect(metrics.spacing).toBe(24)
    expect(requiredWidth).toBeLessThanOrEqual(availableWidth)
  })

  it('returns only stored layout breakpoints and reaches the 3 and 12 column limits', () => {
    const narrow = calculateResponsiveGridMetrics(
      375,
      3,
      settings({ iconSize: 72, iconSpacing: 120 }),
      12,
    )
    const wide = calculateResponsiveGridMetrics(
      1920,
      12,
      settings({ iconSize: 32, iconSpacing: 0, iconMaxWidth: 2400, sidebarAutoHide: true }),
      32,
    )
    const intermediate = calculateResponsiveGridMetrics(
      820,
      6,
      settings({ iconSize: 32, iconSpacing: 90, sidebarWidth: 0 }),
      32,
    )

    expect(narrow.colNum).toBe(3)
    expect(intermediate.colNum).toBe(4)
    expect(wide.colNum).toBe(12)
    for (const cols of [narrow.colNum, intermediate.colNum, wide.colNum])
      expect([3, 4, 6, 8, 12]).toContain(cols)
  })
})
