import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useItabStore } from '../stores/itab'
import App from '../App.vue'
vi.mock('grid-layout-plus', () => ({
  GridLayout: { template: '<div><slot /></div>' },
  GridItem: { template: '<div><slot /></div>' },
}))
function boot() {
  setActivePinia(createPinia())
  const store = useItabStore()
  store.updateLayoutCols(12)
  return store
}
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{}')),
  )
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('groups, merges, renames, transfers and unpacks without overwriting duplicates', async () => {
  const s = boot()
  const id = s.createFolder('office', ['google', 'baidu', 'add'], '工具')!
  s.addToFolder('office', ['github'], id)
  s.renameFolder('office', id, '常用')
  expect(s.createFolder('office', [id], 'nested')).toBeUndefined()
  s.moveLinks('office', [id], 'search')
  s.updateLayoutCols(4)
  await nextTick()
  const restored = boot()
  const folder = restored.linksByTab.search.find((i) => i.id === id)!
  expect(folder.label).toBe('常用')
  expect(folder.children).toHaveLength(3)
  expect(restored.layouts.office.some((i) => i.i === 'app:' + id)).toBe(false)
  restored.extractFromFolder('search', id, 'github')
  expect(folder.children).toHaveLength(2)
  restored.extractFromFolder('search', id)
  await nextTick()
  const links = boot().linksByTab.search
  expect(links.filter((l) => l.label === 'Google')).toHaveLength(2)
  expect(new Set(links.map((l) => l.id)).size).toBe(links.length)
  expect(links[links.length - 1]?.isAdd).toBe(true)
})
it('keeps channels ordered and cleans up deleted custom channels', async () => {
  const s = boot()
  s.createSidebarNavItem({ icon: 'home', label: '活动' })
  const tab = s.activeTab
  s.moveChannel(tab, -1)
  s.moveLinks('office', ['baidu', 'google'], tab)
  await nextTick()
  const restored = boot()
  expect(restored.sidebarNavItems[restored.sidebarNavItems.length - 2]?.id).toBe(tab)
  expect(restored.linksByTab[tab]).toHaveLength(3)
  restored.deleteSidebarNavItem(tab)
  await nextTick()
  const after = boot()
  expect(after.linksByTab[tab]).toBeUndefined()
  expect(after.layouts[tab]).toBeUndefined()
  expect(after.widgetsByTab[tab]).toBeUndefined()
})
it('opens default sites from click and context menu, suppresses drag clicks and supports keyboard-assisted selection', async () => {
  const pinia = createPinia()
  const s = useItabStore(pinia)
  s.activeTab = 'search'
  const open = vi.spyOn(window, 'open').mockReturnValue(null)
  const wrapper = mount(App, { attachTo: document.body, global: { plugins: [pinia] } })
  try {
    await flushPromises()
    const google = wrapper.get('button[aria-label="Google"]')
    google.element.dispatchEvent(new MouseEvent('pointerdown', { clientX: 0, clientY: 0 }))
    google.element.dispatchEvent(new MouseEvent('click', { clientX: 50, clientY: 10 }))
    expect(open).not.toHaveBeenCalled()
    await google.trigger('click')
    expect(open).toHaveBeenCalledWith(
      'https://www.google.com/',
      expect.any(String),
      'noopener,noreferrer',
    )
    await google.trigger('contextmenu')
    await wrapper.get('.itab-context-menu button').trigger('click')
    expect(open).toHaveBeenCalledTimes(2)
    await google.trigger('click', { ctrlKey: true })
    await wrapper.get('button[aria-label="百度"]').trigger('click')
    expect(open).toHaveBeenCalledTimes(2)
    const tools = () => document.querySelector('.desktop-tools')!
    expect(tools().textContent).toContain('已选 2 项')
    const click = async (text: string) => {
      Array.from(tools().querySelectorAll('button'))
        .find((b) => b.textContent?.trim() === text)!
        .click()
      await nextTick()
    }
    await click('新建文件夹')
    const input = tools().querySelector('input')!
    input.value = '搜索组合'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    await click('创建')
    await click('完成')
    await wrapper.get('button[aria-label="搜索组合"]').trigger('click')
    expect(tools().querySelectorAll('.folder-row')).toHaveLength(2)
    await click('解散文件夹并保留网站')
    expect(wrapper.find('button[aria-label="Google"]').exists()).toBe(true)
  } finally {
    wrapper.unmount()
  }
})

it('batch resize and delete preserve the add tile and sibling channels', async () => {
  const s = boot()
  s.resizeLinks('search', ['google', 'bing', 'add'], '2x2')
  s.updateLayoutCols(6)
  const dims = (id: string) => s.layouts.search.find((item) => item.i === `app:${id}`)
  expect(dims('add')?.w).toBe(1)
  expect(dims('google')?.w).toBe(2)
  expect(dims('bing')?.h).toBe(2)
  s.deleteLinks('search', ['google', 'bing', 'add'])
  await nextTick()
  const r = boot()
  expect(r.linksByTab.search.map((l) => l.id)).toEqual(['baidu', 'add'])
  expect(r.linksByTab.office.some((l) => l.id === 'google')).toBe(true)
})

it('moves links without overwriting a different site that has the same original id', async () => {
  const s = boot()
  s.updateLinkInTab('office', 'google', { label: 'Custom Google', url: 'https://example.org/' })
  s.moveLinks('office', ['google', 'baidu'], 'search')
  await nextTick()
  const restored = boot()
  const sites = restored.linksByTab.search
  expect(sites.find((i) => i.id === 'google')?.url).toBe('https://www.google.com/')
  expect(sites.find((i) => i.label === 'Custom Google')?.url).toBe('https://example.org/')
  expect(new Set(sites.map((i) => i.id)).size).toBe(sites.length)
  expect(restored.linksByTab.office.some((i) => i.id === 'google')).toBe(false)
})
