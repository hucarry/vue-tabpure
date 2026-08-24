import { ref, computed } from 'vue'
import { useClipboard } from '@vueuse/core'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import { defaultClipboardItems, type ClipboardItem } from '../types'

export function useClipboardEngine(widgetId?: string) {
  const items = useWidgetStorage<ClipboardItem[]>('itab-clipboard-items', defaultClipboardItems, {
    driver: 'indexedDB',
    debounce: 300,
    widgetId,
  })

  const searchQuery = ref('')
  const filteredItems = computed(() => {
    if (!searchQuery.value.trim()) return items.value
    const query = searchQuery.value.toLowerCase()
    return items.value.filter(
      (item) =>
        item.text.toLowerCase().includes(query) ||
        (item.label && item.label.toLowerCase().includes(query)),
    )
  })

  const newItemText = ref('')
  const newItemLabel = ref('')

  const toastMessage = ref('')
  const showToast = ref(false)
  let toastTimeoutId: number | null = null

  function triggerToast(message: string) {
    toastMessage.value = message
    showToast.value = true
    if (toastTimeoutId) clearTimeout(toastTimeoutId)
    toastTimeoutId = window.setTimeout(() => {
      showToast.value = false
    }, 1500)
  }

  function addItem() {
    if (!newItemText.value.trim()) return
    const item: ClipboardItem = {
      id: createUniqueId('clip'),
      text: newItemText.value.trim(),
      label: newItemLabel.value.trim() || undefined,
      createdAt: Date.now(),
    }
    items.value.unshift(item)
    newItemText.value = ''
    newItemLabel.value = ''
    triggerToast('添加成功')
  }

  function deleteItem(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
    triggerToast('已删除')
  }

  function clearAll() {
    if (confirm('确认清空所有剪贴板记录吗？')) {
      items.value = []
      triggerToast('已全部清空')
    }
  }

  const copiedItemId = ref<string | null>(null)
  let copiedTimeoutId: number | null = null

  const { copy: vueUseCopy } = useClipboard({ legacy: true })

  async function copyText(text: string, id?: string) {
    try {
      await vueUseCopy(text)
      triggerToast('复制成功')
      if (id) {
        copiedItemId.value = id
        if (copiedTimeoutId) clearTimeout(copiedTimeoutId)
        copiedTimeoutId = window.setTimeout(() => {
          copiedItemId.value = null
        }, 1000)
      }
    } catch {
      triggerToast('复制失败')
    }
  }

  return {
    items,
    searchQuery,
    filteredItems,
    newItemText,
    newItemLabel,
    toastMessage,
    showToast,
    copiedItemId,
    addItem,
    deleteItem,
    clearAll,
    triggerToast,
    copyText,
  }
}
