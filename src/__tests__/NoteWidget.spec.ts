import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import NoteWidget from '../components/itab/NoteWidget.vue'
import type { LayoutSize } from '../types/itab'

function mountNote(layoutSize: LayoutSize) {
  return mount(NoteWidget, {
    props: {
      layoutSize,
    },
  })
}

describe('NoteWidget', () => {
  beforeEach(() => {
    localStorage.setItem('itab-note-date', '2026-01-14')
    localStorage.setItem('itab-note-content', 'iTab操作小技巧')
  })

  it('renders an external label like app icons', () => {
    const wrapper = mountNote('2x2')

    expect(wrapper.find('.note-widget-label').text()).toBe('\u5907\u5fd8\u5f55')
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
    expect(wrapper.find('.note-row-content').text()).toBe('iTab操...')
  })

  it('renders full note text at larger layout sizes', () => {
    for (const layoutSize of ['2x2', '2x4'] satisfies LayoutSize[]) {
      const wrapper = mountNote(layoutSize)

      expect(wrapper.find('.note-row-date').text()).toBe('2026-01-14')
      expect(wrapper.find('.note-row-content').text()).toBe('iTab操作小技巧')
    }
  })
})
