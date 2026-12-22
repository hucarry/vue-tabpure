import { describe, expect, it } from 'vitest'
import {
  auditStorageCatalog,
  findStorageNamespace,
  findStorageNamespaces,
  isBackupIncludedKey,
  isExtensionMirrorEnabled,
  storageCatalog,
} from '../utils/storageCatalog'
import { groupOf } from '../utils/backupGroups'

describe('shadow storage catalog', () => {
  it('classifies fixed and per-widget-instance keys', () => {
    expect(findStorageNamespace('itab-settings')?.id).toBe('settings')
    expect(findStorageNamespace('itab-todo-list-component:todo#instance-1')?.id).toBe('widget-todo')
    expect(findStorageNamespace('itab-wallpaper-favorites')?.id).toBe('wallpaper-custom-lists')
    expect(findStorageNamespace('itab-icon-image:image-1')?.driver).toBe('indexedDB')
  })

  it('reports uncovered legacy keys without changing their current ownership', () => {
    expect(
      auditStorageCatalog([
        'itab-settings',
        'itab-new-feature-state',
        'tabpure:pending:itab-notes',
      ]),
    ).toEqual({
      registered: ['itab-settings', 'tabpure:pending:itab-notes'],
      legacyOwnedUnregistered: ['itab-new-feature-state'],
      registeredOutsideLegacy: ['tabpure:pending:itab-notes'],
      ambiguous: [],
    })
  })

  it('covers the persisted namespace families found in source', () => {
    const sourceNamespaces = [
      'itab-settings',
      'itab-wallpaper-last-switch',
      'itab-wallpaper-favorites',
      'itab-wallpaper-custom-items',
      'itab-bing-wallpapers-cache-v2',
      'itab-sidebar-nav-items',
      'itab-links-by-tab',
      'itab-layout-free',
      'itab-layouts-by-tab-responsive',
      'itab-widgets-by-tab',
      'itab-removed-organizers',
      'itab-widget-preferences',
      'itab-todo-list-component:todo#one',
      'itab-notes-component:notes#one',
      'itab-note-created-at',
      'itab-active-note-id-component:notes#one',
      'itab-clipboard-items-component:clipboard#one',
      'itab-cutdown-items',
      'itab-cutdown-settings',
      'itab-cutdown-photo:one',
      'itab-icon-image:one',
      'itab-pomodoro-state-component:pomodoro#one',
      'itab-pomodoro-history-component:pomodoro#one',
      'pomodoro-focus-time-component:pomodoro#one',
      'itab-bookmarks-folders-component:bookmarks#one',
      'itab-calendar-events',
      'itab-weather-city-component:weather#one',
      'itab-offwork-config-component:offwork#one',
      'itab-woodenfish-stats-component:woodenfish#one',
      'itab-finance-watchlist-component:finance#one',
      'itab-gold-holdings-weight-component:gold#one',
      'itab-answerbook-history-component:answerbook#one',
      'itab-widget-translator-glossary-component:translator#one',
      'itab-soundscape-rain-vol-component:soundscape#one',
      'itab-exchange-widget-component:exchange#one',
      'itab:netspeed:settings',
      'itab:netspeed:settings-component:netspeed#one',
      'itab-habits-widget-component:habits#one',
      'itab-worldclock-widget-component:worldclock#one',
      'itab-cache:weather',
      'itab-local-profile',
      'itab-web-session',
      'itab-webdav-config',
      'itab-error-logs',
      'itab-schema-version:itab-todo-list',
      'itab-widget-local:itab-notes',
      'itab-sync-meta:itab-settings',
      'tabpure:restore-generation',
      'tabpure:pending:itab-notes',
    ]

    expect(auditStorageCatalog(sourceNamespaces).legacyOwnedUnregistered).toEqual([])
    for (const key of sourceNamespaces) {
      const matches = findStorageNamespaces(key)
      expect(matches, key).toHaveLength(1)
      if (matches[0]!.backup !== 'excluded') {
        expect(matches[0]!.backup, key).toBe(groupOf(key))
      }
    }
  })

  it('leaves new keys and malformed instance suffixes unregistered', () => {
    for (const key of [
      'itab-wallpaper-new-feature',
      'itab-todo-list-extra',
      'itab-todo-list-component:todo#',
      'itab-todo-list-component:todo#one#two',
      'itab-todo-list-component:todo with spaces',
      'third-party-settings',
    ]) {
      expect(findStorageNamespace(key), key).toBeUndefined()
    }
  })

  it('reports each key once when it exists in both storage drivers', () => {
    expect(auditStorageCatalog(['itab-notes', 'itab-notes']).registered).toEqual(['itab-notes'])
  })

  it('reports overlapping namespace patterns', () => {
    const overlapping = [...storageCatalog, { ...storageCatalog[0]!, id: 'duplicate-settings' }]
    expect(auditStorageCatalog(['itab-settings'], overlapping).ambiguous).toEqual([
      { key: 'itab-settings', namespaces: ['settings', 'duplicate-settings'] },
    ])
  })

  it('records the current mirror and cross-tab behavior per namespace', () => {
    expect(findStorageNamespace('itab-todo-list')?.crossTab).toBe('widget-merge')
    expect(findStorageNamespace('itab-pomodoro-state')?.crossTab).toBe('widget-notify')
    expect(findStorageNamespace('itab-notes')?.extensionMirror).toBe('fallback')
    expect(findStorageNamespace('itab-clipboard-items')?.extensionMirror).toBe('fallback')
    expect(findStorageNamespace('itab-error-logs')?.extensionMirror).toBe(false)
    expect(findStorageNamespace('itab-webdav-config')?.backup).toBe('excluded')
    expect(findStorageNamespace('itab-todo-list')?.schemaVersion).toBe(2)
    expect(isExtensionMirrorEnabled('itab-error-logs')).toBe(false)
    expect(isExtensionMirrorEnabled('itab-notes')).toBe(false)
    expect(isExtensionMirrorEnabled('itab-notes', true)).toBe(true)
    expect(isExtensionMirrorEnabled('itab-unknown-legacy')).toBe(true)
  })

  it('keeps stored session credentials out of new backups', () => {
    expect(findStorageNamespace('itab-web-session')).toMatchObject({
      backup: 'excluded',
      sensitivity: 'credential',
    })
    expect(isBackupIncludedKey('itab-web-session')).toBe(false)
    expect(isBackupIncludedKey('itab-local-profile')).toBe(true)
  })

  it('keeps legacy grouping for keys outside the catalog', () => {
    expect(groupOf('itab-layout-new-record')).toBe('desktop')
    expect(groupOf('itab-unregistered-feature')).toBe('widgets')
    expect(groupOf('tabpure:legacy-marker')).toBe('widgets')
  })

  it('has unique namespace IDs', () => {
    const ids = storageCatalog.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
