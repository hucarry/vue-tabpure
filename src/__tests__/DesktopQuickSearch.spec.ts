import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import { useItabStore } from '../stores/itab'
import DesktopQuickSearch from '../components/itab/DesktopQuickSearch.vue'
import * as navigation from '../utils/url'

function boot() {
  localStorage.clear()
  setActivePinia(createPinia())
  const store = useItabStore()
  store.sidebarNavItems = [
    { id: 'office', label: '办公', icon: 'work' },
    { id: 'search', label: '其他', icon: 'search' },
  ]
  store.linksByTab.office = [
    { id: 'google', label: 'Google', className: '' },
    { id: 'add', label: '添加', isAdd: true, className: '' },
  ]
  store.linksByTab.search = [
    {
      id: 'f',
      label: '收藏夹',
      className: '',
      children: [{ id: 'a', label: '工具', url: 'https://example.org/', className: '' }],
    },
  ]
  store.settings.newTabIcon = false
  const open = vi.spyOn(navigation, 'safeOpenUrl').mockReturnValue(null)
  const wrapper = mount(DesktopQuickSearch, {
    props: { open: true },
    global: { stubs: { teleport: true } },
  })
  return { wrapper, open, input: wrapper.get('input') }
}
afterEach(() => {
  vi.restoreAllMocks()
})
it('searches default sites and nested URLs across channels and respects opening preferences', async () => {
  const { wrapper, open, input } = boot()
  expect(wrapper.findAll('li')).toHaveLength(3)
  await input.setValue('GOOGLE')
  expect(wrapper.get('li').text()).toContain('Google')
  await input.setValue('EXAMPLE')
  expect(wrapper.get('li').text()).toContain('其他 / 收藏夹')
  expect(wrapper.get('.match').text()).toBe('example')
  await input.trigger('keydown', { key: 'Enter', isComposing: true })
  expect(open).not.toHaveBeenCalled()
  await input.trigger('keydown', { key: 'Enter' })
  expect(open).toHaveBeenCalledWith('https://example.org/', '_self')
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
})
it('navigates folders, wraps selections, handles empty results and closes on Escape', async () => {
  const { wrapper, input, open } = boot()
  await input.trigger('keydown', { key: 'ArrowUp' })
  expect(wrapper.get('[aria-selected=true]').text()).toContain('工具')
  await input.setValue('收藏')
  await input.trigger('keydown', { key: 'Enter' })
  expect(wrapper.findAll('li')).toHaveLength(1)
  expect(wrapper.get('li').text()).toContain('工具')
  await input.setValue('missing')
  await input.trigger('keydown', { key: 'Enter' })
  expect(open).not.toHaveBeenCalled()
  expect(wrapper.text()).toContain('没有匹配项')
  await input.trigger('keydown', { key: 'Escape' })
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
})
