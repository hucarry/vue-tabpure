import { findCuratedSiteByKeyword, findCuratedSiteIcon } from '../data/curatedSiteIcons'

export interface WebsiteIconResult {
  domain: string
  displayName: string
  fallbackText: string
  iconUrl?: string
  backgroundColor?: string
  normalizedUrl: string
}

interface IconCandidate {
  source: string
  url: string
}

export interface ResolveWebsiteIconOptions {
  imageTimeoutMs?: number
}

const defaultImageTimeoutMs = 2500

export function normalizeWebsiteUrl(input: string) {
  const trimmed = input.trim()
  const keywordMatch = findCuratedSiteByKeyword(trimmed)
  if (keywordMatch && keywordMatch.domains[0]) {
    return new URL(`https://${keywordMatch.domains[0]}`)
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  return new URL(withProtocol)
}

export function getDomainName(domain: string) {
  const cleanDomain = domain.replace(/^www\./i, '')
  const parts = cleanDomain.split('.').filter(Boolean)
  const name = parts[0] ?? cleanDomain
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : ''
}

function getFallbackText(name: string) {
  return name ? name.slice(0, 1) : 'A'
}

function loadIconImage(src: string, timeoutMs: number) {
  return new Promise<string>((resolve, reject) => {
    const img = new Image()
    let isSettled = false

    function settle(callback: () => void) {
      if (isSettled) return
      isSettled = true
      window.clearTimeout(timeoutId)
      img.onload = null
      img.onerror = null
      callback()
    }

    const timeoutId = window.setTimeout(() => {
      settle(() => {
        img.src = ''
        reject(new Error('icon load timeout'))
      })
    }, timeoutMs)

    img.onload = () => {
      settle(() => resolve(src))
    }
    img.onerror = () => {
      settle(() => reject(new Error('icon load failed')))
    }
    img.src = src
  })
}

function getRootIconCandidates(pageUrl: URL): IconCandidate[] {
  const { origin } = pageUrl
  return [
    { source: 'root-favicon', url: `${origin}/favicon.ico` },
    { source: 'root-svg', url: `${origin}/favicon.svg` },
    { source: 'root-png', url: `${origin}/favicon.png` },
    { source: 'root-apple-touch-icon', url: `${origin}/apple-touch-icon.png` },
    {
      source: 'root-apple-touch-icon-precomposed',
      url: `${origin}/apple-touch-icon-precomposed.png`,
    },
  ]
}

function getProviderCandidates(domain: string, pageUrl: URL): IconCandidate[] {
  const encodedDomain = encodeURIComponent(domain)
  const encodedPageUrl = encodeURIComponent(pageUrl.href)
  return [
    {
      source: 'faviconsnap',
      url: `https://faviconsnap.com/api/favicon?url=${encodedPageUrl}&size=128`,
    },
    { source: 'duckduckgo', url: `https://icons.duckduckgo.com/ip3/${domain}.ico` },
    { source: 'google', url: `https://www.google.com/s2/favicons?sz=128&domain=${encodedDomain}` },
  ]
}

function uniqueCandidates(candidates: IconCandidate[]) {
  const seen = new Set<string>()
  return candidates.filter((candidate) => {
    if (seen.has(candidate.url)) return false
    seen.add(candidate.url)
    return true
  })
}

async function loadFirstAvailableIcon(candidates: IconCandidate[], timeoutMs: number) {
  for (const candidate of uniqueCandidates(candidates)) {
    try {
      return await loadIconImage(candidate.url, timeoutMs)
    } catch {
      // Continue through lower-priority icon candidates.
    }
  }

  return undefined
}

async function resolveWebsiteIconUncached(
  inputUrl: string,
  options: ResolveWebsiteIconOptions = {},
) {
  const pageUrl = normalizeWebsiteUrl(inputUrl)
  const domain = pageUrl.hostname
  const fallbackDisplayName = getDomainName(domain)
  const imageTimeoutMs = options.imageTimeoutMs ?? defaultImageTimeoutMs
  const curated = findCuratedSiteIcon(domain)

  if (curated) {
    const curatedUrl = await loadFirstAvailableIcon(
      [{ source: 'curated', url: curated.iconUrl }],
      imageTimeoutMs,
    )
    if (curatedUrl) {
      return {
        domain,
        displayName: curated.name,
        fallbackText: getFallbackText(curated.name),
        iconUrl: curatedUrl,
        backgroundColor: curated.backgroundColor,
        normalizedUrl: pageUrl.href,
      }
    }
  }

  const rootIcons = getRootIconCandidates(pageUrl)

  const rootFaviconUrl = await loadFirstAvailableIcon(rootIcons.slice(0, 1), imageTimeoutMs)
  if (rootFaviconUrl) {
    return {
      domain,
      displayName: fallbackDisplayName,
      fallbackText: getFallbackText(fallbackDisplayName),
      iconUrl: rootFaviconUrl,
      normalizedUrl: pageUrl.href,
    }
  }

  const iconUrl = await loadFirstAvailableIcon(
    [...rootIcons.slice(1), ...getProviderCandidates(domain, pageUrl)],
    imageTimeoutMs,
  )

  return {
    domain,
    displayName: fallbackDisplayName,
    fallbackText: getFallbackText(fallbackDisplayName),
    iconUrl,
    normalizedUrl: pageUrl.href,
  }
}

const iconResolveCache = new Map<string, Promise<WebsiteIconResult>>()
const maxIconResolveCacheEntries = 32

/**
 * Resolves an icon once per URL and shares concurrent requests. The cache is
 * intentionally bounded because this runs in a long-lived new-tab page.
 */
export function resolveWebsiteIcon(
  inputUrl: string,
  options: ResolveWebsiteIconOptions = {},
): Promise<WebsiteIconResult> {
  const cacheKey = normalizeWebsiteUrl(inputUrl).href
  const cached = iconResolveCache.get(cacheKey)
  if (cached) return cached

  const request = resolveWebsiteIconUncached(cacheKey, options).catch((error) => {
    iconResolveCache.delete(cacheKey)
    throw error
  })
  iconResolveCache.set(cacheKey, request)

  if (iconResolveCache.size > maxIconResolveCacheEntries) {
    const oldestKey = iconResolveCache.keys().next().value
    if (oldestKey) iconResolveCache.delete(oldestKey)
  }

  return request
}
