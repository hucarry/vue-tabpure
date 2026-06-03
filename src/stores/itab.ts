import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { TabId, LayoutSize } from '../types/itab'
import { appLinksByTab } from '../data/itab'

const layoutSizeMap: Record<LayoutSize, Pick<Layout[number], 'w' | 'h'>> = {
  '1x1': { w: 1, h: 1 },
  '1x2': { w: 2, h: 1 },
  '2x1': { w: 1, h: 2 },
  '2x2': { w: 2, h: 2 },
  '2x4': { w: 4, h: 2 },
}

function generateLayout(links: any[], cols: number, hasNotes: boolean, existingLayout?: Layout): Layout {
  const layoutItems: Layout = []
  const occupied = new Set<string>()

  function getItemSize(id: string, defaultW: number, defaultH: number) {
    const existing = existingLayout?.find((item) => item.i === id)
    if (existing) {
      return { w: existing.w, h: existing.h }
    }
    return { w: defaultW, h: defaultH }
  }

  if (hasNotes) {
    const { w, h } = getItemSize('component:notes', 2, 2)
    layoutItems.push({ i: 'component:notes', x: 0, y: 0, w, h, minW: 1, minH: 1 })
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${dx},${dy}`)
      }
    }
  }

  let currentX = 0
  let currentY = 0

  links.forEach((link) => {
    const itemId = `app:${link.id}`
    const { w, h } = getItemSize(itemId, 1, 1)

    let found = false
    while (!found) {
      let canPlace = true
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const targetX = currentX + dx
          const targetY = currentY + dy
          if (targetX >= cols || occupied.has(`${targetX},${targetY}`)) {
            canPlace = false
            break
          }
        }
        if (!canPlace) break
      }

      if (canPlace) {
        found = true
      } else {
        currentX++
        if (currentX >= cols) {
          currentX = 0
          currentY++
        }
      }
    }

    layoutItems.push({
      i: itemId,
      x: currentX,
      y: currentY,
      w,
      h,
      minW: 1,
      minH: 1,
    })

    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${currentX + dx},${currentY + dy}`)
      }
    }

    currentX += w
    if (currentX >= cols) {
      currentX = 0
      currentY++
    }
  })

  return layoutItems
}

export const useItabStore = defineStore('itab', () => {
  const activeTab = ref<TabId>('office')

  const getInitialLayouts = (): Record<TabId, Layout> => {
    try {
      const stored = localStorage.getItem('itab-layouts')
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (e) {
      console.error('Failed to parse stored layouts', e)
    }
    return {
      office: [],
      search: [],
      favorite: [],
      games: [],
      shopping: [],
      code: [],
      cloud: [],
      school: [],
    }
  }

  const layouts = ref<Record<TabId, Layout>>(getInitialLayouts())

  watch(
    layouts,
    (newLayouts) => {
      localStorage.setItem('itab-layouts', JSON.stringify(newLayouts))
    },
    { deep: true }
  )

  function updateLayoutCols(colNum: number) {
    layouts.value = Object.fromEntries(
      Object.entries(appLinksByTab).map(([tabId, links]) => {
        const existing = layouts.value ? layouts.value[tabId as TabId] : undefined
        return [tabId, generateLayout(links, colNum, tabId === 'office', existing)]
      })
    ) as Record<TabId, Layout>
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item
      )
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = newLayout
  }

  return {
    activeTab,
    layouts,
    updateLayoutCols,
    setItemSize,
    updateLayout,
  }
})
