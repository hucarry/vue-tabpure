import {
  computed,
  onScopeDispose,
  shallowReactive,
  shallowRef,
  watch,
  type Ref,
  type WritableComputedRef,
} from 'vue'
import type { DesktopLayout as Layout } from '../types/itab'
import type { TabId } from '../types/itab'

type History = { baseline: Layout; undo: Layout[]; redo: Layout[] }
const historyLimit = 50
const debounceMs = 240

function compare(previous: Layout, next: Layout) {
  if (previous.length !== next.length) return 'structural'
  const items = new Map(previous.map((item) => [item.i, item]))
  let moved = false
  for (const { i, x, y, w, h } of next) {
    const old = items.get(i)
    if (!old) return 'structural'
    items.delete(i)
    if (old.x !== x || old.y !== y || old.w !== w || old.h !== h) moved = true
  }
  return moved ? 'moved' : 'same'
}

export function useLayoutHistory(
  activeTab: Readonly<Ref<TabId>>,
  layout: WritableComputedRef<Layout>,
  cols: Readonly<Ref<number>>,
) {
  const histories = new Map<string, History>()
  const current = shallowRef<History>()
  const key = computed(() => `${activeTab.value}:${cols.value}`)
  const capture = () => layout.value.map((item) => ({ ...item }))
  let pending: Layout | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function commit() {
    clearTimeout(timer)
    const history = current.value
    const next = pending
    pending = undefined
    if (!history || !next) return
    const change = compare(history.baseline, next)
    if (change === 'same') return
    if (change === 'structural') history.undo = []
    else history.undo = [...history.undo.slice(1 - historyLimit), history.baseline]
    history.redo = []
    history.baseline = next
  }

  function observe(id: string, snapshot: Layout) {
    const saved = histories.get(id)
    if (!saved || saved !== current.value) {
      // Flush the old grid's last observed positions, never the incoming grid's.
      commit()
      const history =
        saved && compare(saved.baseline, snapshot) === 'same'
          ? saved
          : shallowReactive({ baseline: snapshot, undo: [], redo: [] })
      histories.set(id, history)
      current.value = history
      return
    }
    pending = snapshot
    clearTimeout(timer)
    if (compare(saved.baseline, snapshot) === 'structural') commit()
    else timer = setTimeout(commit, debounceMs)
  }
  watch([key, capture], ([id, snapshot]) => observe(id, snapshot), { immediate: true })
  onScopeDispose(() => clearTimeout(timer))

  function apply(stack: 'undo' | 'redo') {
    observe(key.value, capture())
    commit()
    const history = current.value!
    const target = history[stack][history[stack].length - 1]
    if (!target) return false
    const opposite = stack === 'undo' ? 'redo' : 'undo'
    history[stack] = history[stack].slice(0, -1)
    history[opposite] = [...history[opposite], history.baseline]
    layout.value = target.map((item) => ({ ...item }))
    history.baseline = capture()
    return true
  }
  return {
    recordDrop(next: Layout) {
      observe(key.value, capture())
      commit()
      layout.value = next
      observe(key.value, capture())
      commit()
    },
    canUndo: computed(() => !!current.value?.undo.length),
    canRedo: computed(() => !!current.value?.redo.length),
    undo: () => apply('undo'),
    redo: () => apply('redo'),
  }
}
