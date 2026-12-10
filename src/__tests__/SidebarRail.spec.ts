import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { NavItem } from '../types/itab'
import SidebarRail from '../components/itab/SidebarRail.vue'

const items: NavItem[] = [
  { id: 'office', icon: 'home', label: '主页' },
  { id: 'search', icon: 'search', label: '搜索' },
]

describe('SidebarRail', () => {
  it('forwards fallthrough attrs to the visual sidebar root', () => {
    const wrapper = mount(SidebarRail, {
      props: {
        activeTab: 'office',
        items,
      },
      attrs: {
        style: {
          order: 1,
          '--sidebar-opacity': 0.4,
        },
        'data-testid': 'sidebar',
      },
    })

    const sidebar = wrapper.find('.sidebar-rail')

    expect(sidebar.attributes('data-testid')).toBe('sidebar')
    expect(sidebar.attributes('style')).toContain('order: 1')
    expect(sidebar.attributes('style')).toContain('--sidebar-opacity: 0.4')
  })

  it('supports roving keyboard navigation between tabs', async () => {
    const wrapper = mount(SidebarRail, {
      attachTo: document.body,
      props: {
        activeTab: 'office',
        items,
      },
    })
    const tabs = wrapper.findAll('[role="tab"]')

    expect(tabs[0]?.attributes('tabindex')).toBe('0')
    expect(tabs[1]?.attributes('tabindex')).toBe('-1')

    await tabs[0]?.trigger('keydown', { key: 'ArrowDown' })

    expect(wrapper.emitted('selectTab')).toEqual([['search']])
    expect(document.activeElement).toBe(tabs[1]?.element)
    wrapper.unmount()
  })

  it('reveals and hides automatically when autoHide is enabled', async () => {
    const wrapper = mount(SidebarRail, {
      props: {
        activeTab: 'office',
        items,
        autoHide: true,
        position: 'left',
      },
    })

    const sidebar = wrapper.find('.sidebar-rail')
    const hotspot = wrapper.find('.sidebar-edge-hotspot')

    expect(hotspot.exists()).toBe(true)
    expect(sidebar.classes()).toContain('sidebar-auto-hide')
    expect(sidebar.classes()).not.toContain('is-revealed')

    await hotspot.trigger('mouseenter')
    expect(sidebar.classes()).toContain('is-revealed')

    await sidebar.trigger('mouseleave')
    expect(sidebar.classes()).not.toContain('is-revealed')
    wrapper.unmount()
  })
})
