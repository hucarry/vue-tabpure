import { exclusive } from './storageCoordinator'
import { createUniqueId } from './id'
import { getStorageItem, setStorageItem, getSyncMetaKey } from './storageAdapter'
import { linksStorageKey } from './linkStorage'
import {
  getWidgetIndexedDbValue,
  setWidgetIndexedDbValue,
  removeWidgetIndexedDbValues,
} from './widgetIndexedDb'

import type { AppLink, TabId } from '../types/itab'

export const iconImagePrefix = 'itab-icon-image:'
export function isStoredIcon(value?: string) {
  return value?.startsWith(iconImagePrefix) ?? false
}
export async function storeIconImage(value: string) {
  if (!value.startsWith('data:image/')) return value
  const key = iconImagePrefix + createUniqueId('image')
  await setWidgetIndexedDbValue(key, value)
  return key
}
export async function resolveIconImage(value: string) {
  if (!isStoredIcon(value)) return value
  const data = await getWidgetIndexedDbValue<unknown>(value)
  return typeof data === 'string' && data.startsWith('data:image/') ? data : ''
}

export function referencedImages(tabs: Record<TabId, AppLink[]>) {
  const refs = new Set<string>()
  for (const links of Object.values(tabs)) {
    for (const link of links) {
      for (const item of link.children ?? [link]) {
        if (item.image && isStoredIcon(item.image)) refs.add(item.image)
      }
    }
  }
  return refs
}

export async function discardUnusedImages(keys: Iterable<string>) {
  await exclusive(async () => {
    const snapshot = getStorageItem(linksStorageKey)
    if (snapshot === null) return
    const obsolete = [...keys].filter(
      (key) => isStoredIcon(key) && !snapshot.includes(JSON.stringify(key)),
    )
    if (obsolete.length) await removeWidgetIndexedDbValues(obsolete)
  })
}

// Commit references only after every image is durable. Never overwrite a newer tab's changes.
export async function migrateInlineIcons() {
  const marker = 'tabpure:inline-icons:v1'
  const stamp = getStorageItem(getSyncMetaKey(linksStorageKey))
  if (stamp && getStorageItem(marker) === stamp) return
  const original = getStorageItem(linksStorageKey)
  if (!original) return
  if (!original.includes('data:image/')) {
    if (stamp) setStorageItem(marker, stamp)
    return
  }
  const staged: string[] = []
  try {
    const tabs = JSON.parse(original)
    async function migrate(links: unknown) {
      if (!Array.isArray(links)) return
      for (const link of links) {
        if (typeof link?.image === 'string' && link.image.startsWith('data:image/')) {
          link.image = await storeIconImage(link.image)
          staged.push(link.image)
        }
        if (link?.children) await migrate(link.children)
      }
    }
    for (const links of Object.values(tabs)) await migrate(links)
    await exclusive(() => {
      if (getStorageItem(linksStorageKey) === original)
        setStorageItem(linksStorageKey, JSON.stringify(tabs))
    })
  } catch {
    // Legacy images remain usable inline if IndexedDB is unavailable.
  } finally {
    await discardUnusedImages(staged).catch(() => undefined)
  }
}
