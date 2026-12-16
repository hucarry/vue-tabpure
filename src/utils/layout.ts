/**
 * 优化的布局生成算法
 * 性能改进：
 * 1. 使用Map代替Set存储占用信息，减少字符串拼接
 * 2. 提前计算并缓存常用值
 * 3. 减少不必要的数组操作
 */
import type { DesktopLayout as Layout } from '../types/itab'
import { sizeFromGrid } from '../constants/itab'
import type { AppLink, WidgetId, LayoutSize } from '../types/itab'

export interface WidgetLayoutDefinition {
  id: WidgetId
  instanceId?: string
  supportedSizes?: LayoutSize[]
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

// 使用二维数组替代Set，性能更好
class OccupancyGrid {
  private grid: boolean[][]
  private cols: number

  constructor(cols: number) {
    this.cols = cols
    this.grid = []
  }

  isAreaOccupied(x: number, y: number, w: number, h: number): boolean {
    if (x + w > this.cols) return true

    for (let dy = 0; dy < h; dy++) {
      const row = this.grid[y + dy]
      if (!row) continue
      for (let dx = 0; dx < w; dx++) {
        if (row[x + dx]) return true
      }
    }
    return false
  }

  occupyArea(x: number, y: number, w: number, h: number): void {
    for (let dy = 0; dy < h; dy++) {
      const rowIndex = y + dy
      if (!this.grid[rowIndex]) {
        this.grid[rowIndex] = new Array(this.cols).fill(false)
      }
      for (let dx = 0; dx < w; dx++) {
        this.grid[rowIndex][x + dx] = true
      }
    }
  }
}

export function generateLayout(
  links: AppLink[],
  cols: number,
  widgets: WidgetLayoutDefinition[] = [],
  existingLayout?: Layout,
): Layout {
  if (!Number.isInteger(cols) || cols <= 0) return []
  // Preserve valid positions, but never trust stale or overlapping breakpoint caches.
  const expected = new Set([
    ...widgets.map((widget) => widget.instanceId ?? widget.id),
    ...links.map((link) => `app:${link.id}`),
  ])
  const definitions = new Map<string, WidgetLayoutDefinition>(
    widgets.map((w) => [w.instanceId ?? w.id, w]),
  )
  const seen = new Set<string>()
  const occupiedBefore = new OccupancyGrid(cols)
  let needsReflow = false
  existingLayout = (existingLayout ?? [])
    .filter((item) => {
      const id = String(item.i)
      if (
        !expected.has(id) ||
        seen.has(id) ||
        ![item.x, item.y, item.w, item.h].every(Number.isSafeInteger) ||
        item.x < 0 ||
        item.y < 0 ||
        item.y > 100000 ||
        item.w < 1 ||
        item.h < 1 ||
        item.h > 100
      )
        return false
      seen.add(id)
      return true
    })
    .map((item) => {
      const widget = definitions.get(String(item.i))
      if (widget?.supportedSizes) {
        const size = sizeFromGrid(item)
        if (!size || !widget.supportedSizes.includes(size))
          item = { ...item, w: widget.w, h: widget.h }
        else if (size === '2x4' && cols > 3) item = { ...item, w: 4 }
      }
      const w = Math.min(item.w, cols)
      const x = Math.min(item.x, cols - w)
      if (x !== item.x || w !== item.w || occupiedBefore.isAreaOccupied(x, item.y, w, item.h))
        needsReflow = true
      occupiedBefore.occupyArea(x, item.y, w, item.h)
      return { ...item, x, w }
    })
  if (!needsReflow && seen.size === expected.size) return existingLayout
  const existingById = new Map(existingLayout.map((item) => [String(item.i), item]))

  const layoutItems: Layout = []
  const occupied = new OccupancyGrid(cols)

  const existingItemsToPlace: {
    id: string
    w: number
    h: number
    idealX: number
    idealY: number
  }[] = []
  const newItemsToPlace: LayoutItemToPlace[] = []
  let addItemToPlace: LayoutItemToPlace | null = null
  const collectedIds = new Set<string>()

  widgets.forEach((widget) => {
    const itemId = widget.instanceId ?? widget.id
    if (collectedIds.has(itemId)) return
    collectedIds.add(itemId)
    const existing = existingById.get(itemId)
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
        w: Math.min(widget.w, cols),
        h: widget.h,
        defaultW: widget.w,
        defaultH: widget.h,
      })
    }
  })

  links.forEach((link) => {
    const itemId = `app:${link.id}`
    if (collectedIds.has(itemId)) return
    collectedIds.add(itemId)
    const existing = existingById.get(itemId)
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
    while (occupied.isAreaOccupied(x, y, item.w, item.h)) {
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
    occupied.occupyArea(x, y, item.w, item.h)
  })

  // 2. 排布新增的组件
  let currentX = 0
  let currentY = 0

  function placeNewItem(item: LayoutItemToPlace) {
    let found = false
    while (!found) {
      if (!occupied.isAreaOccupied(currentX, currentY, item.w, item.h)) {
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
    occupied.occupyArea(currentX, currentY, item.w, item.h)

    currentX += item.w
    if (currentX >= cols) {
      currentX = 0
      currentY++
    }
  }

  newItemsToPlace.forEach(placeNewItem)

  // 3. 最后排布 "添加" 按钮
  const addItem = addItemToPlace as LayoutItemToPlace | null
  if (addItem) {
    const existing = addItem.existingItem
    if (existing) {
      let x = Math.max(0, Math.min(cols - addItem.w, existing.x))
      let y = existing.y
      while (occupied.isAreaOccupied(x, y, addItem.w, addItem.h)) {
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
      occupied.occupyArea(x, y, addItem.w, addItem.h)
    } else {
      placeNewItem(addItem)
    }
  }

  return layoutItems
}

/**
 * 流式顺序补位：按视觉阅读顺序（先上后下、先左后右，app:add 始终置于末尾）
 * 重新紧凑排布网格，消除删除图标或小组件后留下的空洞。
 */

function packLayoutFlow(ordered: Layout, cols: number): Layout {
  if (ordered.length === 0 || cols <= 0) return []
  const occupied = new OccupancyGrid(cols)
  const compacted: Layout = []
  const cursors = new Map<string, number>()
  ordered.forEach((item) => {
    const w = Math.max(1, Math.min(cols, item.w))
    const h = Math.max(1, item.h)
    const key = w + 'x' + h
    const cursor = cursors.get(key) ?? 0
    let targetX = cursor % cols
    let targetY = Math.floor(cursor / cols)
    while (occupied.isAreaOccupied(targetX, targetY, w, h)) {
      targetX++
      if (targetX + w > cols) {
        targetX = 0
        targetY++
      }
    }
    cursors.set(key, targetY * cols + targetX + 1)
    occupied.occupyArea(targetX, targetY, w, h)
    compacted.push({ ...item, x: targetX, y: targetY, w, h })
  })
  return compacted
}

export function compactLayoutFlow(layout: Layout, cols: number): Layout {
  const ordered = [...layout].sort((a, b) => {
    const aIsAdd = String(a.i) === 'app:add'
    const bIsAdd = String(b.i) === 'app:add'
    if (aIsAdd !== bIsAdd) return aIsAdd ? 1 : -1
    return a.y - b.y || a.x - b.x
  })
  return packLayoutFlow(ordered, cols)
}

export function reorderLayoutFlow(
  layout: Layout,
  cols: number,
  movingIds: string[],
  targetId: string,
  after: boolean,
): Layout {
  const ordered = [...layout].sort(
    (a, b) => Number(a.i === 'app:add') - Number(b.i === 'app:add') || a.y - b.y || a.x - b.x,
  )
  const moving = new Set(movingIds)
  moving.delete('app:add')
  const group = ordered.filter((item) => moving.has(String(item.i)))
  if (!group.length || moving.has(targetId)) return layout.map((item) => ({ ...item }))
  const remaining = ordered.filter((item) => !moving.has(String(item.i)))
  const targetIndex = remaining.findIndex((item) => String(item.i) === targetId)
  if (targetIndex < 0) return layout.map((item) => ({ ...item }))
  remaining.splice(targetIndex + (after && targetId !== 'app:add' ? 1 : 0), 0, ...group)
  return packLayoutFlow(remaining, cols)
}

// Free placement reserves the moving tiles first. Only displaced neighbours move.
export function placeDesktopGroup(
  layout: Layout,
  cols: number,
  ids: string[],
  x: number,
  y: number,
): Layout {
  const moving = new Set(ids)
  const ordered = [...layout].sort((a, b) => a.y - b.y || a.x - b.x)
  const occupied = new OccupancyGrid(cols)
  const placed = new Map<string | number, Layout[number]>()
  function place(item: Layout[number], start: number) {
    let slot = start
    while (occupied.isAreaOccupied(slot % cols, Math.floor(slot / cols), item.w, item.h)) slot++
    const tile = { ...item, x: slot % cols, y: Math.floor(slot / cols) }
    occupied.occupyArea(tile.x, tile.y, tile.w, tile.h)
    placed.set(item.i, tile)
    return slot + tile.w
  }
  if (cols < 1 || layout.some((i) => i.w > cols)) return layout
  let slot = y * cols + x
  for (const item of ordered) if (moving.has(String(item.i))) slot = place(item, slot)
  for (const item of ordered)
    if (!moving.has(String(item.i)) && !occupied.isAreaOccupied(item.x, item.y, item.w, item.h))
      place(item, item.y * cols + item.x)
  for (const item of ordered) if (!placed.has(item.i)) place(item, item.y * cols + item.x)
  return layout.map((item) => placed.get(item.i)!)
}

export function previewDesktopDrop(
  layout: Layout,
  cols: number,
  ids: string[],
  x: number,
  y: number,
  edge: -1 | 0 | 1,
  free: boolean,
) {
  const target = layout.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)
  const first = layout.find((t) => String(t.i) === ids[0])
  if (
    !first ||
    !ids.length ||
    (target && ids.includes(String(target.i)) && (!free || (first.x === x && first.y === y)))
  )
    return layout
  if (
    target &&
    !edge &&
    ids.length === 1 &&
    target.i !== 'app:add' &&
    first.w === target.w &&
    first.h === target.h
  )
    return layout.map((t) =>
      t === target
        ? { ...t, x: first.x, y: first.y }
        : t === first
          ? { ...t, x: target.x, y: target.y }
          : t,
    )
  if (free) return placeDesktopGroup(layout, cols, ids, Math.min(x, cols - first.w), y)
  const last = layout.reduce((a, b) =>
    a.i === 'app:add' || (b.i !== 'app:add' && a.y * cols + a.x > b.y * cols + b.x) ? a : b,
  )
  const hit = target ?? last
  return reorderLayoutFlow(
    layout,
    cols,
    ids,
    String(hit.i),
    !target || edge > 0 || (!edge && first.y * cols + first.x < hit.y * cols + hit.x),
  )
}
