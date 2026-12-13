import { createPinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, expect, it } from 'vitest'
import { useLinkStore } from '../stores/links'
import { useSettingsStore } from '../stores/settings'
import { loadLinksByTab, linksStorageKey } from '../utils/linkStorage'

beforeEach(() => localStorage.clear())
const site = (label: string) => ({ label, url: `https://example.com/${label}` })

it.each(['office', 'search'] as const)(
  'keeps both pages adding sites to office and %s',
  async (tab) => {
    const a = useLinkStore(createPinia()),
      b = useLinkStore(createPinia())
    a.addLinkToTab('office', site('first'))
    b.addLinkToTab(tab, site('second'))
    await nextTick()
    const saved = loadLinksByTab()
    expect(saved.office.some((x) => x.label === 'first')).toBe(true)
    expect(saved[tab].some((x) => x.label === 'second')).toBe(true)
    window.dispatchEvent(new StorageEvent('storage', { key: linksStorageKey }))
    expect(a.linksByTab[tab].some((x) => x.label === 'second')).toBe(true)
  },
)

it('does not resurrect a deleted site from a stale page', async () => {
  const a = useLinkStore(createPinia())
  a.addLinkToTab('office', site('removed'))
  await nextTick()
  const b = useLinkStore(createPinia())
  a.linksByTab.office = a.linksByTab.office.filter((x) => x.label !== 'removed')
  await nextTick()
  b.addLinkToTab('office', site('other'))
  await nextTick()
  expect(loadLinksByTab().office.some((x) => x.label === 'removed')).toBe(false)
})

it('merges settings by field', async () => {
  const a = useSettingsStore(createPinia()),
    b = useSettingsStore(createPinia())
  a.settings.themeColor = '#112233'
  b.settings.sidebarPosition = 'right'
  await nextTick()
  expect(useSettingsStore(createPinia()).settings).toMatchObject({
    themeColor: '#112233',
    sidebarPosition: 'right',
  })
})

it('re-reads changes made while waiting for the browser lock', async () => {
  const { drainWrites } = await import('../utils/storageCoordinator')
  const { vi } = await import('vitest')
  const queue: Array<() => void> = []
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: {
      request: vi.fn(
        (_key, run) =>
          new Promise<void>((resolve) =>
            queue.push(() => {
              run()
              resolve()
            }),
          ),
      ),
    },
  })
  try {
    const a = useLinkStore(createPinia()),
      b = useLinkStore(createPinia())
    a.addLinkToTab('office', site('one'))
    b.addLinkToTab('office', site('two'))
    await nextTick()
    a.addLinkToTab('office', site('three'))
    await nextTick()
    expect(queue).toHaveLength(2)
    queue.forEach((run) => run())
    await drainWrites()
    expect(loadLinksByTab().office.map((x) => x.label)).toEqual(
      expect.arrayContaining(['one', 'two', 'three']),
    )
  } finally {
    Reflect.deleteProperty(navigator, 'locks')
  }
})
