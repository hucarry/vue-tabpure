import { getStorageItem } from './storageAdapter'

const key = 'tabpure:welcome:v1'
export function needsWelcome() {
  return ![
    key,
    'itab-settings',
    'itab-links-by-tab',
    'itab-layouts-by-tab',
    'itab-layouts-by-tab-responsive',
    'itab-sidebar-nav-items',
    'itab-widgets-by-tab',
  ].some((name) => getStorageItem(name) !== null)
}
export function rememberWelcome() {
  try {
    localStorage.setItem(key, 'done')
  } catch {
    /* Keep the desktop usable if storage is unavailable. */
  }
}
