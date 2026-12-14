import 'fake-indexeddb/auto'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'
import { useItabStore } from '../stores/itab'
import { beforeEach, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { linksStorageKey, loadLinksByTab } from '../utils/linkStorage'
import {
  migrateInlineIcons,
  resolveIconImage,
  storeIconImage,
  isStoredIcon,
} from '../utils/iconImages'
import { collectBackupData, restoreBackupData } from '../utils/backupSync'
import { setWidgetIndexedDbValue } from '../utils/widgetIndexedDb'
import CustomIconTab from '../components/itab/add-icon/CustomIconTab.vue'
import WebsiteIcon from '../components/itab/WebsiteIcon.vue'

const image = 'data:image/png;base64,AAAA'
beforeEach(() => localStorage.clear())
it('migrates legacy images, preserves references across backup and restores the actual image', async () => {
  localStorage.setItem(
    linksStorageKey,
    JSON.stringify({ office: [{ id: 'x', label: 'x', className: 'icon-image', image }] }),
  )
  await migrateInlineIcons()
  const key = loadLinksByTab().office[0]!.image!
  expect(isStoredIcon(key)).toBe(true)
  expect(localStorage.getItem(linksStorageKey)).not.toContain('base64')
  const replaced = await storeIconImage(image)
  const backup = await collectBackupData()
  expect(backup.indexedDB[replaced]).toBeUndefined()
  expect(backup.indexedDB[key]).toBe(image)
  await setWidgetIndexedDbValue(key, '')
  localStorage.clear()
  await restoreBackupData(backup)
  expect(await resolveIconImage(loadLinksByTab().office[0]!.image!)).toBe(image)
})
it('keeps the inline source when an IndexedDB write fails', async () => {
  const raw = JSON.stringify({ office: [{ image }] })
  localStorage.setItem(linksStorageKey, raw)
  const failure = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
    throw new Error('full')
  })
  try {
    await migrateInlineIcons()
    expect(localStorage.getItem(linksStorageKey)).toBe(raw)
  } finally {
    failure.mockRestore()
  }
})
it('renders a stored image and falls back to text on error', async () => {
  const key = await storeIconImage(image)
  const wrapper = mount(WebsiteIcon, { props: { image: key, imageFit: 'cover', label: 'TabPure' } })
  await vi.waitFor(() => expect(wrapper.find('img').exists()).toBe(true))
  expect(wrapper.get('img').attributes('src')).toBe(image)
  await wrapper.get('img').trigger('error')
  await flushPromises()
  expect(wrapper.text()).toBe('T')
  wrapper.unmount()
})

it('keeps the edited image on failed save and emits only the stored reference after retry', async () => {
  const editingLink = {
    id: 'upload',
    label: '我的图标',
    url: 'https://example.org/',
    image,
    className: 'icon-image',
  }
  const wrapper = mount(CustomIconTab, { props: { isOpen: true, editingLink } })
  const failure = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
    throw new Error('full')
  })
  try {
    await wrapper.get('.save-btn').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('update-custom')).toBeUndefined()
    expect(wrapper.get('.upload-error').text()).toContain('图片保存失败')
    expect(wrapper.get('.upload-box img').attributes('src')).toBe(image)
    failure.mockRestore()
    await wrapper.get('.save-btn').trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('update-custom')).toHaveLength(1))
    const payload = wrapper.emitted('update-custom')![0]![0] as { image: string }
    expect(isStoredIcon(payload.image)).toBe(true)
    expect(await resolveIconImage(payload.image)).toBe(image)
  } finally {
    failure.mockRestore()
    wrapper.unmount()
  }
})

it('retains images while moving and grouping and releases the last saved reference', async () => {
  const s = useItabStore(createPinia())
  const key = await storeIconImage(image)
  s.addLinkToTab('office', { label: '上传', image: key })
  await nextTick()
  const id = s.linksByTab.office.find((l) => l.image === key)!.id
  const folder = s.createFolder('office', [id], '收藏')!
  await nextTick()
  s.moveLinks('office', [folder], 'search')
  await nextTick()
  expect(await resolveIconImage(key)).toBe(image)
  s.deleteLinks('search', [folder])
  await nextTick()
  await vi.waitFor(async () => expect(await resolveIconImage(key)).toBe(''))
})

it('skips scanned revisions and migrates inline images after a restore', async () => {
  const { setJsonStorage } = await import('../utils/storageAdapter')
  setJsonStorage(linksStorageKey, { office: [] })
  await migrateInlineIcons()
  const read = vi.spyOn(Storage.prototype, 'getItem')
  try {
    await migrateInlineIcons()
    expect(read).not.toHaveBeenCalledWith(linksStorageKey)
  } finally {
    read.mockRestore()
  }
  await restoreBackupData({
    version: 1,
    localStorage: {
      [linksStorageKey]: JSON.stringify({
        office: [{ id: 'x', className: 'icon', label: 'x', image }],
      }),
    },
  })
  await migrateInlineIcons()
  expect(isStoredIcon(loadLinksByTab().office[0]?.image)).toBe(true)
})
