import { defineComponent, h } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBackupSettings } from '../composables/useBackupSettings'
import BackupPanel from '../components/itab/BackupPanel.vue'

vi.mock('../utils/backupPoints', () => ({
  listPoints: vi.fn().mockResolvedValue([]),
  readPoint: vi.fn(),
  deletePoint: vi.fn(),
}))
vi.mock('../utils/widgetIndexedDb', () => ({
  collectWidgetIndexedDbData: vi.fn().mockResolvedValue({}),
}))
vi.mock('../utils/backupSync', () => ({
  collectBackupData: vi.fn().mockResolvedValue({
    version: 3,
    schemaVersion: 3,
    exportedAt: '2026-12-16T00:00:00Z',
    localStorage: { 'itab-settings': '{}' },
    indexedDB: {},
  }),
  inspectBackup: vi.fn(),
  exportBackupFile: vi.fn(),
  restoreBackupData: vi.fn(),
  createLocalPoint: vi.fn(),
}))

const wrappers: VueWrapper[] = []
function mountSettings() {
  let api!: ReturnType<typeof useBackupSettings>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useBackupSettings()
        return () => h('div')
      },
    }),
  )
  wrappers.push(wrapper)
  return { api, wrapper }
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(
    'itab-webdav-config',
    JSON.stringify({
      serverUrl: 'https://dav.example.test/',
      username: 'test',
      password: 'test',
      remotePath: 'backup.itablink',
      lastSyncedAt: '',
    }),
  )
})
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('WebDAV operation lifecycle in backup settings', () => {
  it('returns to an idle state after cancellation and can run again', async () => {
    const fetch = vi
      .fn()
      .mockImplementationOnce(() => new Promise<Response>(() => {}))
      .mockResolvedValueOnce(new Response(null, { status: 207 }))
    vi.stubGlobal('fetch', fetch)
    const { api } = mountSettings()
    const first = api.handleTestWebDav()
    await flushPromises()
    expect(api.isWebDavRequestActive.value).toBe(true)
    expect(api.isBackupBusy.value).toBe(true)
    api.cancelWebDavRequest()
    await first
    expect(api.isBackupBusy.value).toBe(false)
    expect(api.isWebDavRequestActive.value).toBe(false)
    expect(api.backupStatusType.value).toBe('info')
    expect(api.backupStatusText.value).toContain('已取消')
    await api.handleTestWebDav()
    expect(api.backupStatusType.value).toBe('success')
    expect(api.isBackupBusy.value).toBe(false)
  })

  it('aborts an in-flight request when the component is destroyed', async () => {
    let signal: AbortSignal | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => {
        signal = init.signal
        return new Promise<Response>(() => {})
      }),
    )
    const { api, wrapper } = mountSettings()
    const operation = api.handleRestoreCloudBackup()
    await flushPromises()
    wrapper.unmount()
    await operation
    expect(signal?.aborted).toBe(true)
    expect(api.isBackupBusy.value).toBe(false)
    expect(api.preview.value).toBeNull()
  })

  it('unblocks the panel after a response body timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new ReadableStream())))
    const { api } = mountSettings()
    const operation = api.handleRestoreCloudBackup()
    await vi.advanceTimersByTimeAsync(12000)
    await operation
    expect(api.backupStatusText.value).toContain('超时')
    expect(api.backupStatusType.value).toBe('error')
    expect(api.isBackupBusy.value).toBe(false)
    expect(api.preview.value).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps the uncertain PUT result in the cancellation message', async () => {
    let started: () => void = () => {}
    const putStarted = new Promise<void>((resolve) => {
      started = resolve
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url, init) => {
        if (init.method === 'HEAD') return new Response(null, { status: 404 })
        started()
        return new Promise<Response>(() => {})
      }),
    )
    const { api } = mountSettings()
    const operation = api.handleUploadBackup()
    await putStarted
    api.cancelWebDavRequest()
    await operation
    expect(api.backupStatusText.value).toContain('服务器可能已保存备份')
    expect(api.backupLastUpdatedAt.value).toBe('')
    expect(api.isBackupBusy.value).toBe(false)
  })

  it('offers a working cancel button during a WebDAV request', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const wrapper = mount(BackupPanel)
    wrappers.push(wrapper)
    await flushPromises()
    const testConnection = wrapper.findAll('button').find((button) => button.text() === '测试连接')!
    await testConnection.trigger('click')
    await flushPromises()
    const cancel = wrapper.get('button[aria-label="取消 WebDAV 操作"]')
    await cancel.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('已取消')
    expect(wrapper.find('button[aria-label="取消 WebDAV 操作"]').exists()).toBe(false)
    expect(testConnection.attributes('disabled')).toBeUndefined()
  })
})
