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
  // If we have an existing layout and the elements are already set, we can keep their coordinates as long as they fit within the cols width limit.
  // We check if the layout exists and contains items.
  const hasExistingLayout = existingLayout && existingLayout.length > 0

  if (hasExistingLayout) {
    // Return layout based on existing coordinates, but boundary-check x+w <= cols.
    // If some item is out of bounds, we will fallback to standard generation or fix just that item.
    // However, if cols changed (responsive), items might overlap or overflow, so we can adjust or clamp them.
    let needsRegen = false
    const mapped = existingLayout.map((item) => {
      // If the item falls outside the new cols boundary, we mark that we need regeneration or clamping.
      if (item.x + item.w > cols) {
        needsRegen = true
      }
      return { ...item }
    })
    
    if (!needsRegen) {
      // Verify that all actual links (and note widget if needed) are present.
      // If a new link was added to the data file since last save, we might need to append it.
      const expectedIds = new Set<string>()
      if (hasNotes) expectedIds.add('component:notes')
      links.forEach((l) => expectedIds.add(`app:${l.id}`))

      const currentIds = new Set(mapped.map((m) => String(m.i)))
      const missingIds = Array.from(expectedIds).filter((id) => !currentIds.has(id))

      if (missingIds.length === 0) {
        return mapped
      }
    }
  }

  const layoutItems: Layout = []
  const occupied = new Set<string>()

  function getItemSize(id: string, defaultW: number, defaultH: number) {
    const existing = existingLayout?.find((item) => item.i === id)
    if (existing) {
      return { w: existing.w, h: existing.h }
    }
    return { w: defaultW, h: defaultH }
  }

  // Helper to check if a specific position and size is occupied
  function isAreaOccupied(x: number, y: number, w: number, h: number): boolean {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        if (x + dx >= cols || occupied.has(`${x + dx},${y + dy}`)) {
          return true
        }
      }
    }
    return false
  }

  // Helper to mark an area as occupied
  function occupyArea(x: number, y: number, w: number, h: number) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${x + dx},${y + dy}`)
      }
    }
  }

  // First place items that have existing coordinates and fit, to preserve as much as possible
  const itemsToPlace: { id: string; w: number; h: number; defaultW: number; defaultH: number; existingItem?: any }[] = []
  let addItemToPlace: typeof itemsToPlace[number] | null = null

  if (hasNotes) {
    const existing = existingLayout?.find((item) => item.i === 'component:notes')
    itemsToPlace.push({ id: 'component:notes', w: existing?.w ?? 2, h: existing?.h ?? 2, defaultW: 2, defaultH: 2, existingItem: existing })
  }

  links.forEach((link) => {
    const itemId = `app:${link.id}`
    const existing = existingLayout?.find((item) => item.i === itemId)
    const itemData = { id: itemId, w: existing?.w ?? 1, h: existing?.h ?? 1, defaultW: 1, defaultH: 1, existingItem: existing }
    if (link.id === 'add') {
      addItemToPlace = itemData
    } else {
      itemsToPlace.push(itemData)
    }
  } )

  // Let's place items that already have a valid position
  const pendingItems: typeof itemsToPlace = []

  itemsToPlace.forEach((item) => {
    if (item.existingItem && item.existingItem.x >= 0 && item.existingItem.y >= 0 && item.existingItem.x + item.w <= cols && !isAreaOccupied(item.existingItem.x, item.existingItem.y, item.w, item.h)) {
      layoutItems.push({
        i: item.id,
        x: item.existingItem.x,
        y: item.existingItem.y,
        w: item.w,
        h: item.h,
        minW: 1,
        minH: 1,
      })
      occupyArea(item.existingItem.x, item.existingItem.y, item.w, item.h)
    } else {
      pendingItems.push(item)
    }
  })

  // Now pack the pending items into the remaining spaces
  let currentX = 0
  let currentY = 0

  function placePendingItem(item: typeof itemsToPlace[number]) {
    let found = false
    while (!found) {
      if (!isAreaOccupied(currentX, currentY, item.w, item.h)) {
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
      i: item.id,
      x: currentX,
      y: currentY,
      w: item.w,
      h: item.h,
      minW: 1,
      minH: 1,
    })
    occupyArea(currentX, currentY, item.w, item.h)

    currentX += item.w
    if (currentX >= cols) {
      currentX = 0
      currentY++
    }
  }

  pendingItems.forEach(placePendingItem)

  // Finally, place the "Add" button at the very end
  if (addItemToPlace) {
    // If the "Add" button has an existing position that is free, we can preserve it, but to ensure it is at the very end of the list and visual flow:
    // We place it using the remaining flow at the end of all placed items.
    placePendingItem(addItemToPlace)
  }

  return layoutItems
}

export const useItabStore = defineStore('itab', () => {
  const activeTab = ref<TabId>('office')
  const isEditingHomepage = ref(false)
  const showNotes = ref(true)

  const layouts = ref<Record<TabId, Layout>>({
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  })

  const currentCols = ref(12)
  const linksByTab = ref(appLinksByTab)

  function updateLayoutCols(colNum: number) {
    currentCols.value = colNum
    layouts.value = Object.fromEntries(
      Object.entries(linksByTab.value).map(([tabId, links]) => {
        return [tabId, generateLayout(links, colNum, tabId === 'office' && showNotes.value)]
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

  function removeItem(tabId: TabId, itemId: string) {
    if (itemId === 'component:notes') {
      showNotes.value = false
    }
    if (itemId.startsWith('app:')) {
      const appId = itemId.replace('app:', '')
      if (linksByTab.value[tabId]) {
        linksByTab.value[tabId] = linksByTab.value[tabId].filter((link) => link.id !== appId)
      }
    }
    // Regenerate layout to repack all remaining items and place 'add' button at the end
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      tabId === 'office' && showNotes.value
    )
  }

  function updateLinkInTab(
    tabId: TabId,
    linkId: string,
    updatedFields: { label: string; url: string; iconText?: string; symbol?: string; image?: string; imageBgColor?: string }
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
    }
  }

  function addLinkToTab(tabId: TabId, link: { label: string; url: string; iconText?: string; symbol?: string; image?: string; imageBgColor?: string }) {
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
      imageBgColor: link.imageBgColor ?? 'rgba(59, 130, 246, 0.4)'
    }

    // Dynamic import appLinksByTab update:
    // To make sure appLinksByTab persists, we should store custom items in LocalStorage too.
    // However, as a quick approach for now, we add it to the active memory array:
    if (!linksByTab.value[tabId]) {
      linksByTab.value[tabId] = []
    }

    // Insert before 'add' button if it exists
    const addIndex = linksByTab.value[tabId].findIndex(l => l.id === 'add')
    if (addIndex !== -1) {
      linksByTab.value[tabId].splice(addIndex, 0, newLink)
    } else {
      linksByTab.value[tabId].push(newLink)
    }

    // Now append to layout
    if (layouts.value[tabId]) {
      // Find 'add' item in current layout
      const addLayoutItem = layouts.value[tabId].find(item => item.i === 'app:add')
      
      const newLayoutItem = {
        i: `app:${newId}`,
        x: addLayoutItem ? addLayoutItem.x : 0,
        y: addLayoutItem ? addLayoutItem.y : 0,
        w: 1,
        h: 1,
        minW: 1,
        minH: 1
      }

      // If 'add' item was there, move it out of the way or let generateLayout handle the col calculations again:
      // A clean way is calling updateLayoutCols to recalculate correctly preserving coordinates.
      // Or we can just append it:
      const updatedList = linksByTab.value[tabId]
      const colNum = layouts.value[tabId].length > 0 ? (window.innerWidth >= 1340 ? 12 : 8) : 12 // approximate
      layouts.value[tabId] = generateLayout(updatedList, colNum, tabId === 'office' && showNotes.value, layouts.value[tabId])
    }
  }

  return {
    activeTab,
    isEditingHomepage,
    showNotes,
    layouts,
    linksByTab,
    updateLayoutCols,
    setItemSize,
    updateLayout,
    removeItem,
    updateLinkInTab,
    addLinkToTab,
  }
})
