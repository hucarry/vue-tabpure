import { computed, ref } from 'vue'
import { useWidgetStorageState } from '../../../composables/useWidgetStorage'
import { getStorageItem, setStorageItem } from '../../../utils/storageAdapter'
import { createUniqueId } from '../../../utils/id'
import { timestamp, migrateNotes, type NoteEntry } from '../types'
import { notesStorageSchema } from '../storageSchema'

function legacyNotes() {
  if (getStorageItem('itab-notes') !== null) return []
  const title = getStorageItem('itab-note-date')
  const content = getStorageItem('itab-note-content')
  if (!title && !content) return []
  return migrateNotes([
    {
      title: title ?? '',
      content: content ?? '',
      createdAt: getStorageItem('itab-note-created-at'),
      updatedAt: getStorageItem('itab-note-updated-at'),
    },
  ])
}
export function useNotesEngine(widgetId?: string, preview = false) {
  const {
    data: notes,
    loading,
    status,
    flush,
  } = useWidgetStorageState<NoteEntry[]>('itab-notes', widgetId || preview ? [] : legacyNotes(), {
    widgetId,
    driver: 'indexedDB',
    debounce: 250,
    preview,
    syncTabs: true,
    schema: notesStorageSchema,
  })
  const activeKey = widgetId ? `itab-active-note-id-${widgetId}` : 'itab-active-note-id'
  const selected = ref(preview ? '' : (getStorageItem(activeKey) ?? ''))
  const search = ref('')
  const trash = ref(false)
  const selectedTrash = ref('')
  const newest = ref(false)
  const live = computed(() => notes.value.filter((n) => n.deletedAt === undefined))
  const deleted = computed(() =>
    notes.value
      .filter((n) => n.deletedAt !== undefined)
      .sort((a, b) => b.deletedAt! - a.deletedAt!),
  )
  const ordered = computed(() =>
    [...live.value].sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (newest.value ? b.updatedAt.localeCompare(a.updatedAt) : 0),
    ),
  )
  const current = computed(
    () => live.value.find((n) => n.id === selected.value) ?? ordered.value[0],
  )
  const visible = computed(() => {
    const q = search.value.trim().toLowerCase()
    return (trash.value ? deleted.value : ordered.value).filter(
      (n) => !q || `${n.title}\n${n.content}`.toLowerCase().includes(q),
    )
  })
  const active = computed(
    () =>
      visible.value.find((n) => n.id === (trash.value ? selectedTrash.value : selected.value)) ??
      visible.value[0],
  )
  function select(id: string) {
    if (trash.value) {
      selectedTrash.value = id
      return
    }
    selected.value = id
    if (!preview && !trash.value) setStorageItem(activeKey, id, true)
  }
  function add() {
    if (loading.value || preview) return
    const time = timestamp()
    const note: NoteEntry = {
      id: createUniqueId('note'),
      title: time.slice(0, 10),
      content: '',
      createdAt: time,
      updatedAt: time,
      pinned: false,
      color: 'cream',
    }
    notes.value = [note, ...notes.value]
    trash.value = false
    search.value = ''
    select(note.id)
  }
  function update(
    note: NoteEntry,
    changes: Partial<Pick<NoteEntry, 'title' | 'content' | 'color' | 'pinned'>>,
  ) {
    if (preview || loading.value || note.deletedAt !== undefined) return
    if ('title' in changes || 'content' in changes) {
      if (search.value) search.value = ''
      if (selected.value !== note.id) select(note.id)
    }
    Object.assign(note, changes, { updatedAt: timestamp() })
  }
  function remove(note: NoteEntry) {
    if (loading.value || preview) return
    note.deletedAt = Date.now()
    if (selected.value === note.id) select(ordered.value[0]?.id ?? '')
  }
  function restore(note: NoteEntry) {
    delete note.deletedAt
    trash.value = false
    search.value = ''
    select(note.id)
  }
  function purge(note: NoteEntry) {
    if (note.deletedAt === undefined) return
    notes.value = notes.value.filter((n) => n.id !== note.id)
  }
  return {
    loading,
    status,
    flush,
    live,
    deleted,
    ordered,
    current,
    active,
    search,
    visible,
    trash,
    newest,
    select,
    add,
    update,
    remove,
    restore,
    purge,
  }
}
export type NotesEngine = ReturnType<typeof useNotesEngine>
