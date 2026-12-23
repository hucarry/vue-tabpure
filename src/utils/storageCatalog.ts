/**
 * Inventory and policy for persisted key namespaces. Catalog entries preserve
 * current backup and mirror behavior while unknown legacy prefixes remain supported.
 */
export type StorageDriver = 'localStorage' | 'indexedDB' | 'indexedDB-with-localStorage-fallback'
export type BackupGroup = 'settings' | 'desktop' | 'widgets'
export type StorageChannel = 'persistShared' | 'widget-merge' | 'widget-notify' | 'none'
export type StorageSensitivity =
  | 'ordinary'
  | 'cache'
  | 'diagnostic'
  | 'personal'
  | 'credential'
  | 'internal'
// Normal write behavior; fallback means only the localStorage fallback is mirrored.
// Restore reconciliation can also mirror app-owned local values written directly.
export type ExtensionMirrorPolicy = boolean | 'fallback'

export interface StorageNamespace {
  id: string
  owner: string
  key: RegExp
  driver: StorageDriver
  schemaVersion?: number
  backup: BackupGroup | 'excluded'
  extensionMirror: ExtensionMirrorPolicy
  crossTab: StorageChannel
  sensitivity: StorageSensitivity
}

const widget = (key: string) =>
  new RegExp(
    `^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:-component:[^#\\s]+(?:#[^#\\s]+)?)?$`,
  )
const exact = (key: string) => new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)
const prefix = (key: string) => new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)

/**
 * Current channels are recorded for audit only. They intentionally preserve
 * today's prefix-based mirror and backup outcomes until coverage is verified.
 */
export const storageCatalog: readonly StorageNamespace[] = [
  {
    id: 'settings',
    owner: 'settings',
    key: exact('itab-settings'),
    driver: 'localStorage',
    backup: 'settings',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'wallpaper-custom-lists',
    owner: 'wallpaper',
    key: /^itab-wallpaper-(?:favorites|custom-items)$/,
    driver: 'indexedDB-with-localStorage-fallback',
    backup: 'settings',
    extensionMirror: 'fallback',
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'wallpaper-settings',
    owner: 'settings',
    key: /^itab-wallpaper-(?:last-switch|switch-default-enabled)$/,
    driver: 'localStorage',
    backup: 'settings',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'wallpaper-bing-cache',
    owner: 'wallpaper',
    key: exact('itab-bing-wallpapers-cache-v2'),
    driver: 'localStorage',
    backup: 'settings',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'sidebar',
    owner: 'sidebar',
    key: exact('itab-sidebar-nav-items'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'links',
    owner: 'desktop-links',
    key: exact('itab-links-by-tab'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'desktop-active-tab-legacy',
    owner: 'desktop-layout',
    key: exact('itab-active-tab'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'desktop-layouts',
    owner: 'desktop-layout',
    key: /^itab-layout(?:s-by-tab(?:-responsive)?|-(?:free|locked|recovery-points))$/,
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'desktop-widget-membership',
    owner: 'desktop-layout',
    key: exact('itab-widgets-by-tab'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'desktop-removed-widgets',
    owner: 'desktop-layout',
    key: exact('itab-removed-organizers'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-preferences',
    owner: 'widget-preferences',
    key: exact('itab-widget-preferences'),
    driver: 'localStorage',
    backup: 'desktop',
    extensionMirror: true,
    crossTab: 'persistShared',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-todo',
    owner: 'todo',
    key: widget('itab-todo-list'),
    driver: 'localStorage',
    schemaVersion: 2,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'widget-merge',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-notes',
    owner: 'notes',
    key: widget('itab-notes'),
    driver: 'indexedDB-with-localStorage-fallback',
    schemaVersion: 2,
    backup: 'widgets',
    extensionMirror: 'fallback',
    crossTab: 'widget-merge',
    sensitivity: 'personal',
  },
  {
    id: 'widget-notes-legacy',
    owner: 'notes-migration',
    key: /^itab-note-(?:date|content|created-at|updated-at)$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-notes-selection',
    owner: 'notes',
    key: /^itab-active-note-id(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-clipboard',
    owner: 'clipboard',
    key: widget('itab-clipboard-items'),
    driver: 'indexedDB-with-localStorage-fallback',
    backup: 'widgets',
    extensionMirror: 'fallback',
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-cutdown-items',
    owner: 'cutdown',
    key: widget('itab-cutdown-items'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'widget-merge',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-cutdown-settings',
    owner: 'cutdown',
    key: widget('itab-cutdown-settings'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'widget-merge',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-cutdown-photos',
    owner: 'cutdown',
    key: prefix('itab-cutdown-photo:'),
    driver: 'indexedDB',
    backup: 'widgets',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-icons',
    owner: 'desktop-links',
    key: prefix('itab-icon-image:'),
    driver: 'indexedDB',
    backup: 'desktop',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'remote-icon-cache',
    owner: 'desktop-links',
    key: prefix('itab-icon-cache:'),
    driver: 'indexedDB',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-pomodoro-state',
    owner: 'pomodoro',
    key: widget('itab-pomodoro-state'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'widget-notify',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-pomodoro-history',
    owner: 'pomodoro',
    key: widget('itab-pomodoro-history'),
    driver: 'localStorage',
    schemaVersion: 1,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-pomodoro-settings',
    owner: 'pomodoro',
    key: /^pomodoro-(?:focus|rest)-time(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-bookmarks',
    owner: 'bookmarks',
    key: /^itab-bookmarks-(?:folders|items)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    schemaVersion: 1,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-calendar',
    owner: 'calendar',
    key: widget('itab-calendar-events'),
    driver: 'localStorage',
    schemaVersion: 1,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-weather',
    owner: 'weather',
    key: /^itab-weather-(?:city|live-cache)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-offwork',
    owner: 'offwork',
    key: widget('itab-offwork-config'),
    driver: 'localStorage',
    schemaVersion: 1,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-finance',
    owner: 'finance',
    key: /^itab-finance-(?:api-source|watchlist)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-gold',
    owner: 'gold',
    key: /^itab-gold-(?:market-data|api-source|holdings-weight|holdings-buyprice)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-woodenfish',
    owner: 'woodenfish',
    key: /^itab-woodenfish-(?:config|stats)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    schemaVersion: 1,
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-answerbook',
    owner: 'answerbook',
    key: /^itab-answerbook-(?:history|custom-answers)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-translator',
    owner: 'translator',
    key: /^itab-widget-translator-(?:history|glossary)(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-soundscape',
    owner: 'soundscape',
    key: /^itab-soundscape-(?:master|rain|wave|fire)-vol(?:-component:[^#\s]+(?:#[^#\s]+)?)?$/,
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-exchange',
    owner: 'exchange',
    key: widget('itab-exchange-widget'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'widget-github-trending',
    owner: 'githubtrending',
    key: widget('itab-github-trending'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'widget-quote',
    owner: 'quote',
    key: widget('itab-quote-widget'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'widget-poem',
    owner: 'poem',
    key: widget('itab-poem-widget'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'widget-habits',
    owner: 'habits',
    key: widget('itab-habits-widget'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'widget-worldclock',
    owner: 'worldclock',
    key: widget('itab-worldclock-widget'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-net-speed',
    owner: 'netspeed',
    key: widget('itab:netspeed:settings'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'ordinary',
  },
  {
    id: 'widget-generic-cache',
    owner: 'cached-fetch',
    key: prefix('itab-cache:'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'cache',
  },
  {
    id: 'local-profile',
    owner: 'auth-session',
    key: exact('itab-local-profile'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'personal',
  },
  {
    id: 'web-session',
    owner: 'auth-session',
    key: exact('itab-web-session'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'credential',
  },
  {
    id: 'webdav-config',
    owner: 'webdav',
    key: exact('itab-webdav-config'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'credential',
  },
  {
    id: 'error-logs',
    owner: 'error-tracking',
    key: exact('itab-error-logs'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'diagnostic',
  },
  {
    id: 'schema-version-sidecar',
    owner: 'storage-runtime',
    key: prefix('itab-schema-version:'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'widget-local-fallback-sidecar',
    owner: 'storage-runtime',
    key: prefix('itab-widget-local:'),
    driver: 'localStorage',
    backup: 'widgets',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'sync-metadata',
    owner: 'storage-runtime',
    key: prefix('itab-sync-meta:'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: true,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'restore-generation',
    owner: 'storage-runtime',
    key: exact('tabpure:restore-generation'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'restore-mirror-marker',
    owner: 'storage-runtime',
    key: exact('tabpure:restore-mirror-pending'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'widget-write-journal',
    owner: 'storage-runtime',
    key: prefix('tabpure:pending:'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'widget-change-signal',
    owner: 'storage-runtime',
    key: prefix('tabpure:changed:'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'welcome-marker',
    owner: 'onboarding',
    key: exact('tabpure:welcome:v1'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
  {
    id: 'inline-icon-migration-marker',
    owner: 'desktop-links',
    key: exact('tabpure:inline-icons:v1'),
    driver: 'localStorage',
    backup: 'excluded',
    extensionMirror: false,
    crossTab: 'none',
    sensitivity: 'internal',
  },
] as const satisfies readonly StorageNamespace[]

export const appStoragePrefixes = ['itab-', 'itab:', 'pomodoro-'] as const
const legacyPrefixes = appStoragePrefixes

export function isAppStorageKey(key: string) {
  return appStoragePrefixes.some((prefix) => key.startsWith(prefix))
}

export function findStorageNamespace(key: string) {
  return findStorageNamespaces(key)[0]
}

export function findStorageNamespaces(key: string) {
  return storageCatalog.filter((entry) => entry.key.test(key))
}

/** Resolve backup group in one place while old unregistered keys remain supported. */
export function backupGroupForKey(key: string): 'settings' | 'desktop' | 'widgets' {
  const registeredGroup = findStorageNamespace(key)?.backup
  if (registeredGroup && registeredGroup !== 'excluded') return registeredGroup

  const schemaPrefix = 'itab-schema-version:'
  if (key.startsWith(schemaPrefix)) return backupGroupForKey(key.slice(schemaPrefix.length))
  if (/^itab-(settings$|wallpaper-|bing-wallpapers-)/.test(key)) return 'settings'
  if (
    /^itab-(active-tab$|sidebar-|links-by-tab$|layout|icon-image:|widgets-by-tab$|removed-organizers$|widget-preferences$)/.test(
      key,
    )
  )
    return 'desktop'
  return 'widgets'
}

/** Catalog-first backup policy with the legacy prefix rule as a compatibility fallback. */
export function isBackupIncludedKey(key: string, includeSchemaVersions = false) {
  const namespace = findStorageNamespace(key)
  if (namespace) {
    if (namespace.backup !== 'excluded') return true
    return includeSchemaVersions && namespace.id === 'schema-version-sidecar'
  }
  return legacyPrefixes.some((prefix) => key.startsWith(prefix))
}

/** Catalog-first extension mirror policy; unknown legacy prefixes keep legacy behavior. */
export function isExtensionMirrorEnabled(key: string, fallbackActive = false) {
  const namespace = findStorageNamespace(key)
  if (!namespace) return legacyPrefixes.some((prefix) => key.startsWith(prefix))
  if (namespace.extensionMirror === 'fallback') return fallbackActive
  return namespace.extensionMirror === true
}

export interface StorageCatalogAudit {
  registered: string[]
  legacyOwnedUnregistered: string[]
  registeredOutsideLegacy: string[]
  ambiguous: Array<{ key: string; namespaces: string[] }>
}

/** Compare a live key list with both the explicit shadow catalog and old prefix rule. */
export function auditStorageCatalog(
  keys: Iterable<string>,
  catalog: readonly StorageNamespace[] = storageCatalog,
): StorageCatalogAudit {
  const result: StorageCatalogAudit = {
    registered: [],
    legacyOwnedUnregistered: [],
    registeredOutsideLegacy: [],
    ambiguous: [],
  }
  for (const key of new Set(keys)) {
    const matches = catalog.filter((entry) => entry.key.test(key))
    const namespace = matches[0]
    const legacyOwned = legacyPrefixes.some((prefix) => key.startsWith(prefix))
    if (namespace) {
      result.registered.push(key)
      if (matches.length > 1)
        result.ambiguous.push({
          key,
          namespaces: matches.map((entry) => entry.id),
        })
      if (!legacyOwned) result.registeredOutsideLegacy.push(key)
    } else if (legacyOwned) {
      result.legacyOwnedUnregistered.push(key)
    }
  }
  return result
}
