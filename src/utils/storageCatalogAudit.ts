import { auditStorageCatalog } from './storageCatalog'
import { getChromeStorageLocal, getRawLocalStorageKeys } from './storageAdapter'
import { collectWidgetIndexedDbKeys } from './widgetIndexedDb'

/** Development diagnostic; read key names only and never affect application writes. */
export async function auditCurrentStorageCatalog() {
  const databaseKeys = await collectWidgetIndexedDbKeys()
  const extensionArea = getChromeStorageLocal()
  const extensionKeys = extensionArea?.getKeys ? await extensionArea.getKeys().catch(() => []) : []
  const localKeys = getRawLocalStorageKeys()
  const audit = auditStorageCatalog([...localKeys, ...databaseKeys, ...extensionKeys])
  if (audit.legacyOwnedUnregistered.length || audit.ambiguous.length) {
    console.info('[TabPure storage catalog shadow audit]', {
      legacyOwnedUnregistered: audit.legacyOwnedUnregistered,
      ambiguous: audit.ambiguous,
    })
  }
  return audit
}
