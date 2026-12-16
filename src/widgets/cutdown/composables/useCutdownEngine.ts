import { computed, ref, getCurrentScope, onScopeDispose, watch } from 'vue'
import { useWidgetStorageState } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import { calculateCutdownStats, formatDateYMD, parseDate } from '../dates'
import type { CutdownItem, CutdownSettings } from '../types'
import { removeWidgetIndexedDbValues } from '../../../utils/widgetIndexedDb'
export { calculateCutdownStats, formatDateYMD }

export function useCutdownEngine(widgetId?: string, preview = false) {
  const options = { widgetId, preview, syncTabs: true }
  const {
    data: items,
    status,
    flush,
  } = useWidgetStorageState<CutdownItem[]>('itab-cutdown-items', [], {
    ...options,
    migrate: (raw) =>
      Array.isArray(raw)
        ? raw.filter(
            (i) =>
              typeof i?.id === 'string' && typeof i.title === 'string' && parseDate(i.targetDate),
          )
        : [],
  })
  const { data: settings } = useWidgetStorageState<CutdownSettings>(
    'itab-cutdown-settings',
    {},
    { ...options, migrate: (v) => (v && typeof v === 'object' ? v : {}) },
  )
  const today = ref(formatDateYMD(new Date()))
  const dialog = ref(false)
  const rotated = ref('')
  const activeItem = computed(
    () =>
      items.value.find((i) => i.id === (rotated.value || settings.value.activeId)) ??
      items.value.find((i) => i.isPinned) ??
      items.value[0],
  )
  function stats(item: CutdownItem) {
    try {
      return calculateCutdownStats(item, parseDate(today.value)!)
    } catch {
      return null
    }
  }
  const activeStats = computed(() => (activeItem.value ? stats(activeItem.value) : null))
  function setActiveItem(id: string) {
    if (items.value.some((i) => i.id === id)) {
      rotated.value = ''
      settings.value.activeId = id
    }
  }
  function addItem(data: Omit<CutdownItem, 'id' | 'createdAt'>) {
    const item = { ...data, id: createUniqueId('cutdown'), createdAt: Date.now() }
    items.value = [item, ...items.value]
    setActiveItem(item.id)
    return item
  }
  async function cleanPhoto(key?: string) {
    if (!key?.startsWith('itab-cutdown-photo:')) return
    await flush()
    if (status.value === '已保存' && !items.value.some((i) => i.photo === key))
      await removeWidgetIndexedDbValues([key]).catch(() => undefined)
  }
  function updateItem(id: string, changes: Partial<CutdownItem>) {
    const old = items.value.find((i) => i.id === id)
    if (!old) return
    items.value = items.value.map((i) => (i.id === id ? { ...i, ...changes, id } : i))
    void cleanPhoto(old.photo)
  }
  function removeItem(id: string) {
    const old = items.value.find((i) => i.id === id)
    items.value = items.value.filter((i) => i.id !== id)
    if (rotated.value === id) rotated.value = ''
    if (settings.value.activeId === id) settings.value.activeId = items.value[0]?.id ?? ''
    void cleanPhoto(old?.photo)
  }
  function togglePin(id: string) {
    const target = items.value.find((i) => i.id === id)
    if (!target) return
    const nextPinned = !target.isPinned
    items.value = items.value.map((i) => ({
      ...i,
      isPinned: i.id === id ? nextPinned : false,
    }))
    if (nextPinned) setActiveItem(id)
  }
  function step(direction: number, auto = false) {
    const size = items.value.length
    if (size < 2) return
    const index = items.value.findIndex((i) => i.id === activeItem.value?.id)
    const id = items.value[(index + direction + size) % size]!.id
    if (auto) rotated.value = id
    else setActiveItem(id)
  }
  if (!preview && getCurrentScope()) {
    let midnight: number
    const refresh = () => {
      const now = new Date()
      today.value = formatDateYMD(now)
      window.clearTimeout(midnight)
      midnight = window.setTimeout(
        refresh,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
          now.getTime() +
          50,
      )
    }
    refresh()
    const handleVisibility = () => {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', refresh)
    onScopeDispose(() => {
      window.clearTimeout(midnight)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', refresh)
    })
    watch(
      () => settings.value.rotateSeconds,
      (seconds, _, cleanup) => {
        rotated.value = ''
        if (!seconds || ![5, 10, 30, 60].includes(seconds)) return
        const timer = window.setInterval(() => {
          if (!dialog.value && !document.hidden) step(1, true)
        }, seconds * 1000)
        cleanup(() => window.clearInterval(timer))
      },
      { immediate: true },
    )
  }
  return {
    items,
    settings,
    dialog,
    today,
    status,
    stats,
    activeItem,
    activeStats,
    setActiveItem,
    addItem,
    updateItem,
    removeItem,
    togglePin,
    switchNextItem: () => step(1),
    switchPrevItem: () => step(-1),
  }
}
export type CutdownEngine = ReturnType<typeof useCutdownEngine>
