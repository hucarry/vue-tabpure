import { shallowRef, type Ref } from 'vue'
import type { DesktopLayout, TabId } from '../types/itab'
import type { useItabStore } from '../stores/itab'
import { previewDesktopDrop } from '../utils/layout'

type Grid = {
  layout: DesktopLayout
  colNum: number
  spacing: number
  rowHeight: number
  rowGap: number
  activeTab: TabId
  iconSize: number
}

export function useDesktopDrag(
  stage: Ref<HTMLElement | null>,
  selected: Ref<string[]>,
  store: ReturnType<typeof useItabStore>,
  props: Grid,
  commit: (value: DesktopLayout) => void,
) {
  const preview = shallowRef<DesktopLayout>()
  const dragging = shallowRef('')
  const group = shallowRef<string[]>([])
  const indicator = shallowRef('')
  const folderTarget = shallowRef('')
  let timer: ReturnType<typeof setTimeout> | undefined
  let source: HTMLElement | undefined
  let origin: DesktopLayout = []
  let grabX = 0,
    grabY = 0,
    originLeft = 0,
    originTop = 0,
    last = ''
  let canMerge = false
  function cancel() {
    if (!source) return
    clearTimeout(timer)
    source.style.removeProperty('--lift-x')
    source.style.removeProperty('--lift-y')
    source = undefined
    preview.value = undefined
    dragging.value = indicator.value = folderTarget.value = last = ''
    group.value = []
    origin = []
    originLeft = originTop = 0
  }
  function start(tile: HTMLElement, x: number, y: number) {
    const id = tile.dataset.desktopItem!
    const item = props.layout.find((t) => t.i === id)
    if (!item || item.static || item.isDraggable === false) return
    const rect = tile.getBoundingClientRect()
    const gridRect = tile.parentElement?.getBoundingClientRect()
    if (!gridRect) return
    grabX = x - rect.left
    grabY = y - rect.top
    // Keep the CSS Grid item's static cell as its translation origin.
    // Lift offsets are deltas from this base position, not grid-relative coordinates.
    originLeft = rect.left - gridRect.left
    originTop = rect.top - gridRect.top
    source = tile
    dragging.value = id
    origin = props.layout.map((t) => ({ ...t }))
    const ids =
      id.startsWith('app:') && selected.value.includes(id.slice(4))
        ? selected.value.map((i) => 'app:' + i)
        : [id]
    group.value = [id, ...ids.filter((i) => i !== id && origin.some((t) => t.i === i))]
    canMerge = group.value.every((i) => {
      const tile = origin.find((t) => t.i === i)
      return (
        tile?.w === 1 &&
        tile?.h === 1 &&
        i.startsWith('app:') &&
        store.linksByTab[props.activeTab]?.some(
          (l) => l.id === i.slice(4) && !l.children && !l.isAdd,
        )
      )
    })
  }
  function track(px: number, py: number) {
    if (!source?.parentElement) return
    const grid = source.parentElement.getBoundingClientRect()
    source.style.setProperty('--lift-x', px - grid.left - grabX - originLeft + 'px')
    source.style.setProperty('--lift-y', py - grid.top - grabY - originTop + 'px')
  }
  function move(px: number, py: number) {
    const node = stage.value
    if (!node || !source?.parentElement) return
    const bounds = node.getBoundingClientRect()
    const grid = source.parentElement.getBoundingClientRect()
    const { spacing, rowGap, rowHeight, colNum, iconSize } = props
    const dx = px - grid.left,
      dy = py - grid.top
    source.style.setProperty('--lift-x', dx - grabX - originLeft + 'px')
    source.style.setProperty('--lift-y', dy - grabY - originTop + 'px')
    if (
      px < bounds.left ||
      px > bounds.right ||
      py < bounds.top ||
      py > bounds.bottom ||
      grid.width <= spacing
    ) {
      clearTimeout(timer)
      last = folderTarget.value = indicator.value = ''
      preview.value = undefined
      return
    }
    // Hit-test the original slots, so moving neighbours never change the target under a stationary pointer.
    const pitch = (grid.width - spacing) / colNum
    const step = rowHeight + rowGap
    const x = Math.max(0, Math.min(colNum - 1, Math.floor((dx - spacing / 2) / pitch)))
    const y = Math.max(0, Math.floor((dy - rowGap / 2) / step))
    const target = origin.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)
    const tx = target?.x ?? x,
      ty = target?.y ?? y
    const width = ((target?.w ?? 1) - 1) * pitch + Math.min(iconSize * 0.9, pitch)
    const height = ((target?.h ?? 1) - 1) * step + iconSize * 0.9
    const fraction = (dx - spacing - tx * pitch) / width
    const centerY = (dy - rowGap - ty * step) / height
    const edge = fraction < 0.23 ? -1 : fraction > 0.77 ? 1 : 0
    const effectiveEdge = store.freeLayout ? 0 : edge
    const targetId = String(target?.i ?? '')
    const merge =
      canMerge &&
      target?.w === 1 &&
      target?.h === 1 &&
      targetId.startsWith('app:') &&
      targetId !== 'app:add' &&
      !group.value.includes(targetId) &&
      !edge &&
      centerY > 0.18 &&
      centerY < 0.82
    const key = [x, y, effectiveEdge, merge].join('/')
    if (key === last) return
    last = key
    clearTimeout(timer)
    folderTarget.value = ''
    if (merge) {
      // Hold the target icon steady under the pointer so it does not flee before folder merge triggers.
      preview.value = origin
      indicator.value = '移动'
      const isFolder = Boolean(
        store.linksByTab[props.activeTab]?.find((l) => l.id === targetId.slice(4))?.children,
      )
      timer = setTimeout(
        () => {
          folderTarget.value = targetId
          preview.value = origin
          indicator.value = isFolder ? '移入文件夹' : '创建文件夹'
        },
        isFolder ? 120 : 220,
      )
      return
    }
    const next = previewDesktopDrop(
      origin,
      colNum,
      group.value,
      x,
      y,
      effectiveEdge,
      store.freeLayout,
    )
    preview.value = next
    const anchor = origin.find((t) => t.i === dragging.value)!
    const swap =
      target &&
      !effectiveEdge &&
      targetId !== 'app:add' &&
      group.value.length === 1 &&
      target.w === anchor.w &&
      target.h === anchor.h
    indicator.value =
      next === origin
        ? '原位置'
        : swap
          ? '交换'
          : store.freeLayout
            ? '移动'
            : effectiveEdge < 0
              ? '插到前面'
              : '插入'
  }
  function drop() {
    if (!source || !preview.value || store.layoutLocked || store.activeTab !== props.activeTab)
      return
    const tab = props.activeTab
    if (folderTarget.value) {
      const target = folderTarget.value.slice(4)
      const ids = group.value.map((i) => i.slice(4))
      const links = store.linksByTab[tab] ?? []
      const link = links.find((l) => l.id === target)
      if (!link || ids.some((id) => !links.some((l) => l.id === id && !l.children))) return
      if (link.children) store.addToFolder(tab, ids, target)
      else store.createFolder(tab, [target, ...ids], '新建文件夹', target)
      selected.value = []
    } else if (preview.value !== origin) commit(preview.value)
  }
  return { preview, dragging, group, indicator, folderTarget, start, track, move, drop, cancel }
}
