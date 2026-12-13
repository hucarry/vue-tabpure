import { websiteUrl, websiteUrls } from '../data/websites'
import { appLinksByTab } from '../data/itab'
import type { AppLink, TabId } from '../types/itab'
import { getJsonStorage, setJsonStorage } from './storageAdapter'

export const linksStorageKey = 'itab-links-by-tab'

export function cloneLinksByTab(linksByTab: Record<TabId, AppLink[]>) {
  return Object.fromEntries(
    Object.entries(linksByTab).map(([tabId, links]) => [tabId, links.map((link) => ({ ...link }))]),
  ) as Record<TabId, AppLink[]>
}

function isValidImageFit(value: unknown): value is NonNullable<AppLink['imageFit']> {
  return (
    value === 'contain' ||
    value === 'cover' ||
    value === 'fill' ||
    value === 'none' ||
    value === 'scale-down'
  )
}

function sanitizeLink(value: unknown, allowFolder = true): AppLink | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  const link = value as Partial<Record<keyof AppLink, unknown>>
  if (
    typeof link.id !== 'string' ||
    typeof link.label !== 'string' ||
    typeof link.className !== 'string'
  ) {
    return null
  }

  const children =
    allowFolder && Array.isArray(link.children)
      ? link.children
          .map((item) => sanitizeLink(item, false))
          .filter((item): item is AppLink => Boolean(item && !item.isAdd && item.id !== 'add'))
      : undefined
  const url =
    typeof link.url === 'string' && link.url
      ? link.url
      : link.id === 'aliyun' && link.label === '阿里云盘'
        ? websiteUrls.aliyundrive
        : websiteUrl({ id: link.id })
  return {
    ...(children ? { children } : url ? { url } : {}),
    id: link.id,
    label: link.label,
    className: link.className,
    ...(typeof link.iconText === 'string' ? { iconText: link.iconText } : {}),
    ...(typeof link.symbol === 'string' ? { symbol: link.symbol } : {}),
    ...(typeof link.image === 'string' ? { image: link.image } : {}),
    ...(typeof link.imageBgColor === 'string' ? { imageBgColor: link.imageBgColor } : {}),
    ...(isValidImageFit(link.imageFit) ? { imageFit: link.imageFit } : {}),
    ...(typeof link.isAdd === 'boolean' ? { isAdd: link.isAdd } : {}),
  }
}

function sanitizeSavedLinks(value: unknown) {
  if (!value || typeof value !== 'object') {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, links]) => Array.isArray(links))
      .map(([tabId, links]) => [
        tabId,
        (links as unknown[])
          .map((item) => sanitizeLink(item))
          .filter((link): link is AppLink => Boolean(link)),
      ]),
  ) as Partial<Record<TabId, AppLink[]>>
}

export function loadLinksByTab() {
  const saved = getJsonStorage<unknown>(linksStorageKey, null)
  if (!saved) {
    return cloneLinksByTab(appLinksByTab)
  }

  return {
    ...cloneLinksByTab(appLinksByTab),
    ...sanitizeSavedLinks(saved),
  } as Record<TabId, AppLink[]>
}

export function saveLinksByTab(linksByTab: Record<TabId, AppLink[]>) {
  return setJsonStorage(linksStorageKey, linksByTab)
}
