import { describe, it, expect } from 'vitest'
import { useClipboardEngine } from '../widgets/clipboard/composables/useClipboardEngine'

describe('Clipboard Engine Tests', () => {
  it('manages clipboard history items and triggers toast', () => {
    const engine = useClipboardEngine('test-clipboard-id')
    const initialCount = engine.items.value.length

    engine.newItemLabel.value = '测试标签'
    engine.newItemText.value = 'https://example.com/test'
    engine.addItem()

    expect(engine.items.value.length).toBe(initialCount + 1)
    expect(engine.items.value[0]?.label).toBe('测试标签')
    expect(engine.items.value[0]?.text).toBe('https://example.com/test')
    expect(engine.showToast.value).toBe(true)

    engine.deleteItem(engine.items.value[0]!.id)
    expect(engine.items.value.length).toBe(initialCount)
  })

  it('filters items correctly when searching query is entered', () => {
    const engine = useClipboardEngine('test-clipboard-id')
    engine.searchQuery.value = 'github'

    const matches = engine.filteredItems.value
    expect(
      matches.every(
        (item) =>
          item.text.toLowerCase().includes('github') ||
          item.label?.toLowerCase().includes('github'),
      ),
    ).toBe(true)
  })
})
