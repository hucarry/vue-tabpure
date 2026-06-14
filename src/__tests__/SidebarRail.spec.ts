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
})
