import { listPoints, readPoint, deletePoint } from '../utils/backupPoints'
import { collectAppStorage } from '../utils/storageAdapter'
import { collectWidgetIndexedDbData } from '../utils/widgetIndexedDb'
import { bytes, countGroups, labels, type BackupGroup } from '../utils/backupGroups'
import { computed, reactive, ref, shallowRef, onMounted, onScopeDispose, nextTick } from 'vue'
import {
  exportBackupFile,
  inspectBackup,
  restoreBackupData,
  createLocalPoint,
} from '../utils/backupSync'
import {
  defaultWebDavConfig,
  loadWebDavConfig,
  downloadWebDavBackup,
  saveWebDavConfig,
  testWebDavConnection,
  uploadWebDavBackup,
  WebDavCancelledError,
  type WebDavRequestOptions,
  type WebDavConfig,
} from '../utils/webdavSync'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function reloadAfterRestore() {
  window.setTimeout(() => {
    window.location.reload()
  }, 250)
}

export function useBackupSettings() {
  const webdavConfig = reactive<WebDavConfig>(loadWebDavConfig())
  const backupStatusText = ref('')
  const backupStatusType = ref<'info' | 'success' | 'error'>('info')
  const backupLastUpdatedAt = ref(webdavConfig.lastSyncedAt || '')
  const isBackupBusy = ref(false)
  const isWebDavRequestActive = ref(false)
  let activeWebDavController: AbortController | undefined

  onScopeDispose(() => activeWebDavController?.abort())

  const isWebDavConfigured = computed(() =>
    Boolean(webdavConfig.serverUrl.trim() && webdavConfig.username.trim() && webdavConfig.password),
  )

  function setStatus(text: string, type: 'info' | 'success' | 'error' = 'info') {
    backupStatusText.value = text
    backupStatusType.value = type
  }

  function saveCurrentWebDavConfig() {
    saveWebDavConfig({
      serverUrl: webdavConfig.serverUrl.trim(),
      username: webdavConfig.username.trim(),
      password: webdavConfig.password,
      remotePath: webdavConfig.remotePath.trim() || defaultWebDavConfig.remotePath,
      encryptionPassphrase: webdavConfig.encryptionPassphrase ?? '',
      lastSyncedAt: webdavConfig.lastSyncedAt,
    })
  }

  async function runWebDavRequest<T>(action: (options: WebDavRequestOptions) => Promise<T>) {
    if (isBackupBusy.value) return undefined
    const controller = new AbortController()
    activeWebDavController = controller
    isWebDavRequestActive.value = true
    isBackupBusy.value = true
    try {
      return await action({ signal: controller.signal })
    } catch (error) {
      const cancelled =
        error instanceof WebDavCancelledError ||
        (error !== null &&
          typeof error === 'object' &&
          'name' in error &&
          error.name === 'AbortError')
      setStatus(
        getErrorMessage(error, cancelled ? 'WebDAV 操作已取消' : 'WebDAV 操作失败'),
        cancelled ? 'info' : 'error',
      )
      return undefined
    } finally {
      if (activeWebDavController === controller) {
        activeWebDavController = undefined
        isWebDavRequestActive.value = false
        isBackupBusy.value = false
      }
    }
  }

  function cancelWebDavRequest() {
    activeWebDavController?.abort()
  }

  async function handleTestWebDav() {
    if (isBackupBusy.value) return
    saveCurrentWebDavConfig()
    setStatus('正在测试 WebDAV 连接...', 'info')
    await runWebDavRequest(async (options) => {
      await testWebDavConnection({ ...webdavConfig }, options)
      setStatus('WebDAV 连接成功，账号认证通过', 'success')
    })
  }

  async function handleUploadBackup() {
    if (isBackupBusy.value) return
    saveCurrentWebDavConfig()
    setStatus('正在打包并上传备份至 WebDAV...', 'info')
    await runWebDavRequest(async (options) => {
      const result = await uploadWebDavBackup(
        { ...webdavConfig },
        (warning) => window.confirm(warning),
        options,
      )
      webdavConfig.lastSyncedAt = result.updatedAt
      backupLastUpdatedAt.value = result.updatedAt
      setStatus('已成功备份到 WebDAV 网盘', 'success')
    })
  }

  const points = shallowRef<Awaited<ReturnType<typeof listPoints>>>([])
  const usage = ref({ local: 0, db: 0, points: 0, quota: 0, used: 0 })
  const preview = shallowRef<
    | (Awaited<ReturnType<typeof inspectBackup>> & {
        source: string
        cloud?: boolean
        conflict?: boolean
        modified?: string
      })
    | null
  >(null)
  const selected = ref<BackupGroup[]>([])
  const full = ref(true)
  const counts = computed(() =>
    preview.value ? countGroups(preview.value.payload) : { settings: 0, desktop: 0, widgets: 0 },
  )
  async function refresh() {
    points.value = await listPoints()
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined)
    const local = collectAppStorage()
    delete local['itab-webdav-config']
    usage.value = {
      local: bytes(local),
      db: bytes(await collectWidgetIndexedDbData()),
      points: points.value.reduce((sum, p) => sum + p.size, 0),
      quota: estimate?.quota ?? 0,
      used: estimate?.usage ?? 0,
    }
  }
  async function run(action: () => Promise<void>) {
    if (isBackupBusy.value) return
    isBackupBusy.value = true
    setStatus('')
    try {
      await action()
    } catch (error) {
      setStatus(getErrorMessage(error, '操作失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }
  onMounted(() => {
    void refresh().catch(() => setStatus('无法读取本地存储统计，请检查浏览器存储权限', 'error'))
  })
  function managePoint(id?: string) {
    if (id && !window.confirm('删除这个本地恢复点？删除后无法撤销。')) return
    return run(async () => {
      if (id) await deletePoint(id)
      else await createLocalPoint()
      await refresh()
      setStatus(id ? '恢复点已删除' : '本地恢复点已保存', 'success')
    })
  }
  async function showPreview(value: NonNullable<typeof preview.value>) {
    preview.value = value
    full.value = true
    selected.value = []
    await nextTick()
    document.getElementById('backup-preview')?.focus()
  }
  function previewPoint(id: string) {
    return run(async () =>
      showPreview({ ...(await inspectBackup(await readPoint(id))), source: '本地恢复点' }),
    )
  }
  function handleRestoreCloudBackup() {
    if (isBackupBusy.value) return
    saveCurrentWebDavConfig()
    setStatus('正在从 WebDAV 下载备份...', 'info')
    return runWebDavRequest(async (options) => {
      const result = await downloadWebDavBackup({ ...webdavConfig }, options)
      await showPreview({
        ...result,
        source: 'WebDAV',
        cloud: true,
      })
    })
  }
  function applyPreview() {
    const value = preview.value
    if (!value || (!full.value && !selected.value.length)) return
    const scope = full.value
      ? '全部本机数据'
      : selected.value.map((group) => labels[group]).join('、')
    if (
      !window.confirm(
        `即将替换${scope}，范围内仅本机存在的数据将被移除。保留 WebDAV 配置。恢复前会在本机保存未加密恢复点。确定恢复吗？`,
      )
    )
      return
    return run(async () => {
      const synced = await restoreBackupData(
        value.payload,
        full.value ? undefined : [...selected.value],
      )
      preview.value = null
      setStatus(
        synced ? '恢复完成，正在刷新' : '本地恢复完成，扩展副本待重试',
        synced ? 'success' : 'error',
      )
      reloadAfterRestore()
    })
  }

  async function handleExportBackupFile() {
    if (isBackupBusy.value) return
    isBackupBusy.value = true
    try {
      await exportBackupFile(webdavConfig.encryptionPassphrase ?? '')
      setStatus('已导出本地 .itablink 备份文件', 'success')
    } catch (error) {
      setStatus(getErrorMessage(error, '导出本地备份失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }

  function handleImportBackupFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    return run(async () =>
      showPreview({
        ...(await inspectBackup(await file.arrayBuffer(), webdavConfig.encryptionPassphrase)),
        source: file.name,
      }),
    )
  }

  function formatBackupTime(timestamp: string) {
    if (!timestamp) {
      return '暂无同步记录'
    }

    const parsed = new Date(timestamp)
    if (Number.isNaN(parsed.getTime())) {
      return timestamp
    }

    return parsed.toLocaleString('zh-CN', { hour12: false })
  }

  return {
    points,
    usage,
    preview,
    selected,
    full,
    counts,
    managePoint,
    previewPoint,
    applyPreview,
    refreshUsage: () => run(refresh),
    webdavConfig,
    isWebDavConfigured,
    backupStatusText,
    backupStatusType,
    backupLastUpdatedAt,
    isBackupBusy,
    isWebDavRequestActive,
    cancelWebDavRequest,
    handleExportBackupFile,
    saveCurrentWebDavConfig,
    handleTestWebDav,
    handleUploadBackup,
    handleRestoreCloudBackup,
    handleImportBackupFile,
    formatBackupTime,
  }
}
