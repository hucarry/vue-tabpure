import {
  getRawLocalStorageItem,
  removeRawLocalStorageItem,
  setRawLocalStorageItem,
} from './storageAdapter'

export interface StorageRestoreWrite {
  key: string
  value: string | null
  /** User data key to report when this operation fails. */
  failureKey?: string
}

/** Apply ordered localStorage writes and an IndexedDB commit as one recoverable restore. */
export async function runStorageRestoreTransaction(
  writes: readonly StorageRestoreWrite[],
  commitIndexedDB: () => Promise<void>,
  initialFailureKey = '备份标记',
) {
  const undo = new Map<string, string | null>()
  let current = initialFailureKey

  try {
    for (const { key, value, failureKey } of writes) {
      if (failureKey) current = failureKey
      const previous = getRawLocalStorageItem(key)
      if (value === previous) continue
      if (value === null) removeRawLocalStorageItem(key)
      else setRawLocalStorageItem(key, value)
      if (!undo.has(key)) undo.set(key, previous)
      if (getRawLocalStorageItem(key) !== value) throw new Error('写入校验失败')
    }

    current = ''
    await commitIndexedDB()
  } catch (error) {
    const failed: string[] = []
    for (const [key, value] of [...undo].reverse()) {
      try {
        if (value === null) removeRawLocalStorageItem(key)
        else setRawLocalStorageItem(key, value)
      } catch {
        failed.push(key)
      }
    }
    const reason = current
      ? `无法写入本地存储：${current}`
      : error instanceof Error
        ? error.message
        : String(error)
    const recovery = failed.length
      ? `回滚失败：${failed.join('、')}`
      : undo.size
        ? '已回滚本次更改。'
        : ''
    throw new Error(`备份恢复未完成。${reason}。${recovery}`)
  }
}
