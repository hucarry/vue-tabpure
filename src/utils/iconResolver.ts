export interface WebsiteIconResult {
  domain: string
  displayName: string
  fallbackText: string
  iconUrl?: string
  normalizedUrl: string
}

interface IconCandidate {
  source: string
  url: string
}

interface DocumentIconInfo {
  icons: IconCandidate[]
  name?: string
}

export interface ResolveWebsiteIconOptions {
  documentTimeoutMs?: number
  imageTimeoutMs?: number
}

const defaultDocumentTimeoutMs = 3500
const defaultImageTimeoutMs = 2500

export function normalizeWebsiteUrl(input: string) {
  const trimmed = input.trim()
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

async function fetchTextWithTimeout(url: string, timeoutMs: number) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      credentials: 'omit',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}`)
    }

    return await response.text()
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function toAbsoluteUrl(href: string | null, baseUrl: string) {
  if (!href) return null

  try {
    return new URL(href, baseUrl).href
  } catch {
    return null
  }
}

function parseLargestSize(sizes: string | null) {
  if (!sizes) return 0
  if (sizes === 'any') return 1024

  return Math.max(
    0,
    ...sizes.split(/\s+/).map((size) => {
      const match = size.match(/^(\d+)x(\d+)$/i)
      if (!match) return 0
      return Number(match[1]) * Number(match[2])
    }),
  )
}

function getLinkIconPriority(link: HTMLLinkElement) {
  const rel = link.rel.toLowerCase()
  if (rel.includes('apple-touch-icon')) return 100
  if (rel.includes('icon')) return 80
  if (rel.includes('mask-icon')) return 40
  return 0
}

function extractDocumentIcons(html: string, pageUrl: string): DocumentIconInfo {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel][href]')]
  const icons = links
    .filter((link) => getLinkIconPriority(link) > 0)
    .map((link) => ({
      priority: getLinkIconPriority(link) + parseLargestSize(link.getAttribute('sizes')),
      source: link.rel,
      url: toAbsoluteUrl(link.getAttribute('href'), pageUrl),
    }))
    .filter((icon): icon is IconCandidate & { priority: number } => Boolean(icon.url))
    .sort((a, b) => b.priority - a.priority)
    .map(({ source, url }) => ({ source, url }))

  const name =
    document.querySelector<HTMLMetaElement>('meta[property="og:site_name"]')?.content?.trim() ||
    document.querySelector<HTMLMetaElement>('meta[name="application-name"]')?.content?.trim() ||
    document.title.trim() ||
    undefined

  return { icons, name }
}

function extractManifestIcons(manifestText: string, manifestUrl: string): IconCandidate[] {
  const manifest = JSON.parse(manifestText) as {
    icons?: Array<{ src?: string; sizes?: string }>
  }

  return (manifest.icons ?? [])
    .map((icon) => ({
      priority: parseLargestSize(icon.sizes ?? null),
      source: 'manifest',
      url: toAbsoluteUrl(icon.src ?? null, manifestUrl),
    }))
    .filter((icon): icon is IconCandidate & { priority: number } => Boolean(icon.url))
    .sort((a, b) => b.priority - a.priority)
    .map(({ source, url }) => ({ source, url }))
}

async function discoverDocumentIcons(pageUrl: URL, timeoutMs: number): Promise<DocumentIconInfo> {
  try {
    const html = await fetchTextWithTimeout(pageUrl.href, timeoutMs)
    const documentInfo = extractDocumentIcons(html, pageUrl.href)
    const document = new DOMParser().parseFromString(html, 'text/html')
    const manifestHref = document
      .querySelector<HTMLLinkElement>('link[rel="manifest"]')
      ?.getAttribute('href')
    const manifestUrl = toAbsoluteUrl(manifestHref ?? null, pageUrl.href)

    if (!manifestUrl) {
      return documentInfo
    }

    try {
      const manifestText = await fetchTextWithTimeout(manifestUrl, timeoutMs)
      return {
        ...documentInfo,
        icons: [...extractManifestIcons(manifestText, manifestUrl), ...documentInfo.icons],
      }
    } catch {
      return documentInfo
    }
  } catch {
    return { icons: [] }
  }
}

function getRootIconCandidates(pageUrl: URL): IconCandidate[] {
  const { origin } = pageUrl
  return [
    { source: 'root-favicon', url: `${origin}/favicon.ico` },
    { source: 'root-svg', url: `${origin}/favicon.svg` },
    { source: 'root-png', url: `${origin}/favicon.png` },
    { source: 'root-apple-touch-icon', url: `${origin}/apple-touch-icon.png` },
    { source: 'root-apple-touch-icon-precomposed', url: `${origin}/apple-touch-icon-precomposed.png` },
  ]
}

function getProviderCandidates(domain: string, pageUrl: URL): IconCandidate[] {
  const encodedDomain = encodeURIComponent(domain)
  const encodedPageUrl = encodeURIComponent(pageUrl.href)
  return [
    { source: 'faviconsnap', url: `https://faviconsnap.com/api/favicon?url=${encodedPageUrl}&size=128` },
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

async function resolveWebsiteIconUncached(inputUrl: string, options: ResolveWebsiteIconOptions = {}) {
  const pageUrl = normalizeWebsiteUrl(inputUrl)
  const domain = pageUrl.hostname
  const fallbackDisplayName = getDomainName(domain)
  const imageTimeoutMs = options.imageTimeoutMs ?? defaultImageTimeoutMs
  const documentTimeoutMs = options.documentTimeoutMs ?? defaultDocumentTimeoutMs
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

  const documentInfo = await discoverDocumentIcons(pageUrl, documentTimeoutMs)
  const displayName = documentInfo.name || fallbackDisplayName
  const iconUrl = await loadFirstAvailableIcon(
    [...documentInfo.icons, ...rootIcons.slice(1), ...getProviderCandidates(domain, pageUrl)],
    imageTimeoutMs,
  )

  return {
    domain,
    displayName,
    fallbackText: getFallbackText(displayName),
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
