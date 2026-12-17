import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, expect, it } from 'vitest'
import DesktopManager from '../components/itab/DesktopManager.vue'
import DesktopTools from '../components/itab/DesktopTools.vue'
import { useItabStore } from '../stores/itab'

afterEach(() => localStorage.clear())
it('manages layout lock and persistent snapshots from an accessible panel', async () => {
  const pinia = createPinia(),
    store = useItabStore(pinia)
  const wrapper = mount(DesktopManager, {
    props: { open: true },
    global: { plugins: [pinia], stubs: { teleport: true } },
  })
  const button = (text: string) => wrapper.findAll('button').find((b) => b.text() === text)!
  await button('锁定布局').trigger('click')
  expect(store.layoutLocked).toBe(true)
  expect(button('一键整理').attributes('disabled')).toBeDefined()
  await button('解锁布局').trigger('click')
  await wrapper.get('input').setValue('my layout')
  await wrapper.get('form').trigger('submit')
  expect(store.layoutRecoveryPoints[0]?.label).toBe('my layout')
  await button('一键整理').trigger('click')
  expect(store.layoutRecoveryPoints[0]?.label).toBe('整理前自动保存')
  expect(wrapper.text()).toContain('Ctrl / ⌘ + Shift + K')
  await wrapper.get('section').trigger('keydown', { key: 'Escape' })
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
})
it('filters, reorders, and transfers a folder intact', async () => {
  const pinia = createPinia(),
    store = useItabStore(pinia)
  store.activeTab = 'search'
  const id = store.createFolder('search', ['google', 'baidu'], 'my folder')!
  const wrapper = mount(DesktopTools, {
    props: { selected: [], folderId: id },
    global: { plugins: [pinia], stubs: { teleport: true } },
  })
  await wrapper.get('[aria-label="管理文件夹"]').trigger('click')
  await wrapper.get('[aria-label="后移Google"]').trigger('click')
  expect(wrapper.findAll('.ios-folder-item')[0]?.text()).toContain('百度')
  expect(wrapper.get('[aria-label="前移百度"]').attributes('disabled')).toBeDefined()
  await wrapper.get('[aria-label="搜索文件夹内网站"]').setValue('google')
  expect(wrapper.findAll('.ios-folder-item')).toHaveLength(1)
  await wrapper.get('[aria-label="文件夹目标频道"]').setValue('favorite')
  await wrapper
    .findAll('button')
    .find((b) => b.text() === '移动文件夹')!
    .trigger('click')
  expect(store.linksByTab.search.some((l) => l.id === id)).toBe(false)
  expect(store.linksByTab.favorite.find((l) => l.id === id)?.children?.map((l) => l.id)).toEqual([
    'baidu',
    'google',
  ])
  wrapper.unmount()
})
