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

  const existingItemsToPlace: {
    id: string
    w: number
    h: number
    idealX: number
    idealY: number
  }[] = []
  const newItemsToPlace: LayoutItemToPlace[] = []
  let addItemToPlace: LayoutItemToPlace | null = null

  widgets.forEach((widget) => {
    const itemId = widget.instanceId ?? widget.id
    const existing = existingLayout?.find((item) => item.i === itemId)
    if (existing) {
      existingItemsToPlace.push({
        id: itemId,
        w: existing.w,
        h: existing.h,
        idealX: Math.max(0, Math.min(cols - existing.w, existing.x)),
        idealY: existing.y,
      })
    } else {
      newItemsToPlace.push({
        id: itemId,
        w: widget.w,
        h: widget.h,
        defaultW: widget.w,
        defaultH: widget.h,
      })
    }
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
      if (existing) {
        existingItemsToPlace.push({
          id: itemId,
          w: existing.w,
          h: existing.h,
          idealX: Math.max(0, Math.min(cols - existing.w, existing.x)),
          idealY: existing.y,
        })
      } else {
        newItemsToPlace.push(itemData)
      }
    }
  })

  // 1. 先排布已有位置的组件，优先保持 Y 轴顺序以防抖动
  existingItemsToPlace.sort((a, b) => a.idealY - b.idealY || a.idealX - b.idealX)

  existingItemsToPlace.forEach((item) => {
    let x = item.idealX
    let y = item.idealY
    while (isAreaOccupied(x, y, item.w, item.h)) {
      y++
    }
    layoutItems.push({
      i: item.id,
      x,
      y,
      w: item.w,
      h: item.h,
      minW: 1,
      minH: 1,
    })
    occupyArea(x, y, item.w, item.h)
  })

  // 2. 排布新增的组件
  let currentX = 0
  let currentY = 0

  function placeNewItem(item: LayoutItemToPlace) {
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

  newItemsToPlace.forEach(placeNewItem)

  // 3. 最后排布 “添加” 按钮
  const addItem = addItemToPlace as LayoutItemToPlace | null
  if (addItem) {
    const existing = addItem.existingItem
    if (existing) {
      let x = Math.max(0, Math.min(cols - addItem.w, existing.x))
      let y = existing.y
      while (isAreaOccupied(x, y, addItem.w, addItem.h)) {
        y++
      }
      layoutItems.push({
        i: addItem.id,
        x,
        y,
        w: addItem.w,
        h: addItem.h,
        minW: 1,
        minH: 1,
      })
      occupyArea(x, y, addItem.w, addItem.h)
    } else {
      placeNewItem(addItem)
    }
  }

  return layoutItems
}
