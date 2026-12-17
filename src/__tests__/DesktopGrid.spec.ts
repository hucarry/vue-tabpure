import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import DesktopGrid from '../components/itab/DesktopGrid.vue'
import type { DesktopLayout } from '../types/itab'

const layout: DesktopLayout = [
  { i: 'app:site', x: 0, y: 0, w: 1, h: 1 },
  { i: 'component:notes#1', x: 2, y: 0, w: 2, h: 2 },
]

describe('DesktopGrid', () => {
  it('renders CSS Grid geometry from the layout and responsive grid props', () => {
    const wrapper = mount(DesktopGrid, {
      props: {
        layout,
        colNum: 6,
        rowHeight: 88,
        margin: [24, 32],
        dragging: '',
        group: [],
        folderTarget: '',
        indicator: '',
      },
      slots: {
        default: ({ item }) => h('span', { class: 'grid-content' }, String(item.i)),
      },
    })

    const grid = wrapper.get('.desktop-grid')
    expect(grid.attributes('style')).toContain('--desktop-grid-columns: 6')
    expect(grid.attributes('style')).toContain('--desktop-grid-cell-height: 88px')
    expect(grid.attributes('style')).toContain('--desktop-grid-column-gap: 24px')
    expect(grid.attributes('style')).toContain('--desktop-grid-row-gap: 32px')
    expect(wrapper.get('[data-desktop-item="app:site"]').attributes('style')).toContain(
      'grid-column: 1 / span 1',
    )
    expect(wrapper.get('[data-desktop-item="app:site"]').attributes('style')).toContain(
      'grid-row: 1 / span 1',
    )
    expect(wrapper.get('[data-desktop-item="component:notes#1"]').attributes('style')).toContain(
      'grid-column: 3 / span 2',
    )
    expect(wrapper.get('[data-desktop-item="component:notes#1"]').attributes('style')).toContain(
      'grid-row: 1 / span 2',
    )
    expect(wrapper.text()).toContain('component:notes#1')
  })

  it('keeps drag affordances and emits context menu events for non-add items', async () => {
    const wrapper = mount(DesktopGrid, {
      props: {
        layout,
        colNum: 6,
        rowHeight: 88,
        margin: [24, 32],
        dragging: 'app:site',
        group: ['app:site', 'component:notes#1'],
        folderTarget: 'app:site',
        indicator: '移动',
      },
      slots: {
        default: ({ item }) => h('span', String(item.i)),
      },
    })

    expect(wrapper.get('.desktop-grid').classes()).toContain('drag-active')
    expect(wrapper.get('[data-desktop-item="app:site"]').classes()).toContain('lifted')
    expect(
      wrapper.get('[data-desktop-item="app:site"]').attributes('data-folder-drop-active'),
    ).toBe('true')
    expect(wrapper.get('[data-desktop-item="component:notes#1"]').classes()).toContain('companion')
    expect(wrapper.get('[role="status"]').text()).toContain('移动')

    await wrapper.get('[data-desktop-item="app:site"]').trigger('contextmenu')
    expect(wrapper.emitted('menu')).toHaveLength(1)
    expect(wrapper.emitted('menu')?.[0]?.[1]).toBe('app:site')
  })
})
