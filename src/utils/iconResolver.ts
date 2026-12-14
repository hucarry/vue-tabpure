import { findCuratedSiteByKeyword, findCuratedSiteIcon } from '../data/curatedSiteIcons'

export interface WebsiteIconResult {
  domain: string
  displayName: string
  fallbackText: string
  iconUrl?: string
  backgroundColor?: string
  imageFit?: 'contain' | 'cover'
  normalizedUrl: string
}

interface IconCandidate {
  source: string
  url: string
}

export interface ResolveWebsiteIconOptions {
  imageTimeoutMs?: number
}

const defaultImageTimeoutMs = 1200
const totalTimeoutMs = 4500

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
    img.referrerPolicy = 'no-referrer'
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
    { source: 'root-svg', url: `${origin}/favicon.svg` },
    { source: 'root-apple-touch-icon', url: `${origin}/apple-touch-icon.png` },
    {
      source: 'root-apple-touch-icon-precomposed',
      url: `${origin}/apple-touch-icon-precomposed.png`,
    },
    { source: 'root-png', url: `${origin}/favicon.png` },
    { source: 'root-favicon', url: `${origin}/favicon.ico` },
  ]
}

function getProviderCandidates(domain: string, pageUrl: URL): IconCandidate[] {
  const encodedDomain = encodeURIComponent(domain)
  const encodedPageUrl = encodeURIComponent(pageUrl.origin + '/')
  return [
    {
      source: 'faviconim',
      url: `https://favicon.im/${encodedDomain}?larger=true&throw-error-on-404=true`,
    },
    { source: 'faviconso', url: `https://favicon.so/${encodedDomain}` },
    {
      source: 'faviconsnap',
      url: `https://faviconsnap.com/api/favicon?url=${encodedPageUrl}&size=128`,
    },
    { source: 'duckduckgo', url: `https://icons.duckduckgo.com/ip3/${domain}.ico` },
    { source: 'google', url: `https://www.google.com/s2/favicons?sz=128&domain=${encodedDomain}` },
  ]
}

// Load same-origin candidates together but keep the preference order independent of network timing.
async function loadFirstAvailableIcon(
  candidates: IconCandidate[],
  timeoutMs: number,
  deadline: number,
) {
  const remaining = Math.min(deadline - Date.now(), timeoutMs)
  if (remaining <= 0) return
  const requests = candidates.map(({ url }) => loadIconImage(url, remaining).catch(() => undefined))
  for (const request of requests) {
    const result = await request
    if (result) return result
  }
}

async function resolveWebsiteIconUncached(
  inputUrl: string,
  options: ResolveWebsiteIconOptions = {},
) {
  const pageUrl = normalizeWebsiteUrl(inputUrl)
  const domain = pageUrl.hostname
  const fallbackDisplayName = getDomainName(domain)
  const imageTimeoutMs = options.imageTimeoutMs ?? defaultImageTimeoutMs
  const deadline = Date.now() + totalTimeoutMs
  const curated = findCuratedSiteIcon(domain)

  if (curated) {
    const curatedUrl = await loadFirstAvailableIcon(
      [{ source: 'curated', url: curated.iconUrl }],
      imageTimeoutMs,
      deadline,
    )
    if (curatedUrl) {
      return {
        domain,
        displayName: curated.name,
        fallbackText: getFallbackText(curated.name),
        iconUrl: curatedUrl,
        backgroundColor: curated.backgroundColor,
        imageFit: curated.imageFit,
        normalizedUrl: pageUrl.href,
      }
    }
  }

  const rootIcons = getRootIconCandidates(pageUrl)

  let iconUrl = await loadFirstAvailableIcon(rootIcons.slice(0, 1), imageTimeoutMs, deadline)
  iconUrl ??= await loadFirstAvailableIcon(rootIcons.slice(1), imageTimeoutMs, deadline)
  // Third parties are only contacted after the site's own sources fail.
  if (!iconUrl && domain.includes('.') && !/^[\d.]+$|\.(local|internal)$/i.test(domain)) {
    for (const provider of getProviderCandidates(domain, pageUrl)) {
      iconUrl = await loadFirstAvailableIcon([provider], imageTimeoutMs, deadline)
      if (iconUrl) break
    }
  }

  return {
    domain,
    displayName: fallbackDisplayName,
    fallbackText: getFallbackText(fallbackDisplayName),
    iconUrl,
    normalizedUrl: pageUrl.href,
  }
}

export async function resolveProviderFavicon(
  inputUrl: string,
  options: ResolveWebsiteIconOptions = {},
): Promise<string | undefined> {
  const pageUrl = normalizeWebsiteUrl(inputUrl)
  const domain = pageUrl.hostname
  if (!domain.includes('.') || /^[\d.]+$|\.(local|internal)$/i.test(domain)) {
    return undefined
  }
  const imageTimeoutMs = options.imageTimeoutMs ?? defaultImageTimeoutMs
  const deadline = Date.now() + totalTimeoutMs
  for (const provider of getProviderCandidates(domain, pageUrl)) {
    const iconUrl = await loadFirstAvailableIcon([provider], imageTimeoutMs, deadline)
    if (iconUrl) return iconUrl
  }
  return undefined
}

const iconResolveCache = new Map<string, Promise<WebsiteIconResult>>()
const maxIconResolveCacheEntries = 32

/**
 * Resolves an icon once per origin and shares concurrent requests. The cache is
 * intentionally bounded because this runs in a long-lived new-tab page.
 */
export function resolveWebsiteIcon(
  inputUrl: string,
  options: ResolveWebsiteIconOptions = {},
): Promise<WebsiteIconResult> {
  const normalized = normalizeWebsiteUrl(inputUrl)
  const cacheKey = `${normalized.origin}|${options.imageTimeoutMs ?? defaultImageTimeoutMs}`
  const cached = iconResolveCache.get(cacheKey)
  if (cached) return cached.then((result) => ({ ...result, normalizedUrl: normalized.href }))

  const request = resolveWebsiteIconUncached(normalized.href, options)
    .then((result) => {
      if (!result.iconUrl) iconResolveCache.delete(cacheKey)
      return result
    })
    .catch((error) => {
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
