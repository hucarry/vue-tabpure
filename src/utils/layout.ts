import type { Layout } from 'grid-layout-plus'
import type { AppLink, WidgetId } from '../types/itab'

export interface WidgetLayoutDefinition {
  id: WidgetId
  instanceId?: string
  w: number
  h: number
}

interface LayoutItemToPlace {
  id: string
  w: number
  h: number
  defaultW: number
  defaultH: number
  existingItem?: Layout[number]
}

export function generateLayout(
  links: AppLink[],
  cols: number,
  widgets: WidgetLayoutDefinition[] = [],
  existingLayout?: Layout,
): Layout {
  const hasExistingLayout = existingLayout && existingLayout.length > 0

  if (hasExistingLayout) {
    let needsRegen = false
    const mapped = existingLayout.map((item) => {
      if (item.x + item.w > cols) {
        needsRegen = true
      }
      return { ...item }
    })

    if (!needsRegen) {
      const expectedIds = new Set<string>()
      widgets.forEach((widget) => expectedIds.add(widget.id))
      links.forEach((link) => expectedIds.add(`app:${link.id}`))

      const currentIds = new Set(mapped.map((item) => String(item.i)))
      const missingIds = Array.from(expectedIds).filter((id) => !currentIds.has(id))
      const extraIds = Array.from(currentIds).filter((id) => !expectedIds.has(id))

      if (missingIds.length === 0 && extraIds.length === 0) {
        return mapped
      }
    }
  }

  const layoutItems: Layout = []
  const occupied = new Set<string>()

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

  function occupyArea(x: number, y: number, w: number, h: number) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${x + dx},${y + dy}`)
      }
    }
  }

  const itemsToPlace: LayoutItemToPlace[] = []
  let addItemToPlace: LayoutItemToPlace | null = null

  widgets.forEach((widget) => {
    const itemId = widget.instanceId ?? widget.id
    const existing = existingLayout?.find((item) => item.i === itemId)
    itemsToPlace.push({
      id: itemId,
      w: existing?.w ?? widget.w,
      h: existing?.h ?? widget.h,
      defaultW: widget.w,
      defaultH: widget.h,
      existingItem: existing,
    })
  })

  links.forEach((link) => {
    const itemId = `app:${link.id}`
    const existing = existingLayout?.find((item) => item.i === itemId)
    const itemData: LayoutItemToPlace = {
      id: itemId,
      w: existing?.w ?? 1,
      h: existing?.h ?? 1,
      defaultW: 1,
      defaultH: 1,
      existingItem: existing,
    }

    if (link.id === 'add') {
      addItemToPlace = itemData
    } else {
      itemsToPlace.push(itemData)
    }
  })

  const pendingItems: LayoutItemToPlace[] = []

  itemsToPlace.forEach((item) => {
    const existing = item.existingItem
    if (
      existing &&
      existing.x >= 0 &&
      existing.y >= 0 &&
      existing.x + item.w <= cols &&
      !isAreaOccupied(existing.x, existing.y, item.w, item.h)
    ) {
      layoutItems.push({
        i: item.id,
        x: existing.x,
        y: existing.y,
        w: item.w,
        h: item.h,
        minW: 1,
        minH: 1,
      })
      occupyArea(existing.x, existing.y, item.w, item.h)
    } else {
      pendingItems.push(item)
    }
  })

  let currentX = 0
  let currentY = 0

  function placePendingItem(item: LayoutItemToPlace) {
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

  if (addItemToPlace) {
    placePendingItem(addItemToPlace)
  }

  return layoutItems
}
