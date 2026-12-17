import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import NoteWidget from '../widgets/notes/NotesWidget.vue'
import type { LayoutSize } from '../types/itab'

function mountNote(layoutSize: LayoutSize) {
  return mount(NoteWidget, {
    props: {
      layoutSize,
    },
  })
}

async function openDetailPanel(wrapper: ReturnType<typeof mountNote>) {
  const widget = wrapper.find('.note-widget').element

  for (let clickCount = 0; clickCount < 2; clickCount += 1) {
    widget.dispatchEvent(
      new PointerEvent('pointerdown', {
        button: 0,
        clientX: 10,
        clientY: 10,
        bubbles: true,
      }),
    )
    widget.dispatchEvent(
      new PointerEvent('pointerup', {
        button: 0,
        clientX: 10,
        clientY: 10,
        bubbles: true,
      }),
    )
  }

  await nextTick()
}

describe('NoteWidget', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    localStorage.clear()
    localStorage.setItem('itab-note-date', '2026-01-14')
    localStorage.setItem('itab-note-content', 'iTab操作小技巧')
  })

  it('renders an external label like app icons', () => {
    const wrapper = mountNote('2x2')

    expect(wrapper.find('.widget-shell-label').text()).toBe('\u5907\u5fd8\u5f55')
  })

  it('renders a title-only card at the 1x1 layout size', () => {
    const wrapper = mountNote('1x1')

    expect(wrapper.find('.note-widget-1x1').exists()).toBe(true)
    expect(wrapper.find('.note-row-date').exists()).toBe(false)
    expect(wrapper.find('.note-row-content').exists()).toBe(false)
    expect(wrapper.findAll('.note-rule')).toHaveLength(2)
  })

  it('renders a wide title-only card at the 1x2 layout size', () => {
    const wrapper = mountNote('1x2')

    expect(wrapper.find('.note-widget-1x2').exists()).toBe(true)
    expect(wrapper.find('.note-row-date').exists()).toBe(false)
    expect(wrapper.find('.note-row-content').exists()).toBe(false)
    expect(wrapper.findAll('.note-rule')).toHaveLength(2)
  })

  it('renders truncated note text at the 2x1 layout size', () => {
    const wrapper = mountNote('2x1')

    expect(wrapper.find('.note-row-date').text()).toBe('2026-01-14')
    expect(wrapper.findAll('.note-row-date')).toHaveLength(1)
  })

  it('renders note count at larger layout sizes', () => {
    for (const layoutSize of ['2x2', '2x4'] satisfies LayoutSize[]) {
      const wrapper = mountNote(layoutSize)

      expect(wrapper.find('.note-row-date').text()).toBe('2026-01-14')
      expect(wrapper.findAll('.note-row-date')).toHaveLength(1)
    }
  })

  it('adds and selects a new note from the detail panel add button', async () => {
    const wrapper = mountNote('2x2')

    await openDetailPanel(wrapper)
    document.body.querySelector<HTMLButtonElement>('.note-add-btn')?.click()
    await nextTick()

    expect(document.body.querySelectorAll('.note-list-card')).toHaveLength(2)
    expect(document.body.querySelector('.note-list-card.active strong')?.textContent).not.toBe(
      '2026-01-14',
    )
    expect(document.body.querySelector<HTMLTextAreaElement>('.note-editor-content')?.value).toBe('')
  })

  it('pins and deletes notes from list actions', async () => {
    localStorage.setItem(
      'itab-notes',
      JSON.stringify([
        {
          id: 'note_a',
          title: '2026-06-04',
          content: 'A',
          createdAt: '2026-06-05 15:32:00',
          updatedAt: '2026-06-05 15:32:00',
          pinned: false,
        },
        {
          id: 'note_b',
          title: '2026-06-05',
          content: 'B',
          createdAt: '2026-06-05 15:33:00',
          updatedAt: '2026-06-05 15:33:00',
          pinned: false,
        },
      ]),
    )
    localStorage.setItem('itab-active-note-id', 'note_a')
    const wrapper = mountNote('2x2')

    await openDetailPanel(wrapper)

    const pinButtons = document.body.querySelectorAll<HTMLButtonElement>(
      '.note-list-action-btn[aria-label="置顶备忘"]',
    )
    pinButtons[1]?.click()
    await nextTick()

    expect(document.body.querySelector('.note-list-card strong')?.textContent).toBe('2026-06-05')

    document.body
      .querySelector<HTMLButtonElement>('.note-list-action-btn[aria-label="删除备忘"]')
      ?.click()
    await nextTick()

    expect(document.body.querySelectorAll('.note-list-card')).toHaveLength(1)
    expect(document.body.querySelector('.note-list-card strong')?.textContent).toBe('2026-06-04')
  })

  it('opens and selects the clicked note directly from 2x4 quick list', async () => {
    localStorage.setItem(
      'itab-notes',
      JSON.stringify([
        {
          id: 'note_a',
          title: '第一条备忘',
          content: '内容 A',
          createdAt: '2026-06-05 15:32:00',
          updatedAt: '2026-06-05 15:32:00',
          pinned: false,
        },
        {
          id: 'note_b',
          title: '第二条备忘',
          content: '内容 B',
          createdAt: '2026-06-05 15:33:00',
          updatedAt: '2026-06-05 15:33:00',
          pinned: false,
        },
      ]),
    )
    localStorage.setItem('itab-active-note-id', 'note_a')
    const wrapper = mountNote('2x4')

    const moreItem = wrapper.find('.note-more-item')
    expect(moreItem.exists()).toBe(true)
    await moreItem.trigger('click')
    await nextTick()

    expect(document.body.querySelector('.note-list-card.active strong')?.textContent).toBe(
      '第二条备忘',
    )
  })
})
