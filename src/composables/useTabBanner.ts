import { onUnmounted, shallowRef, unref, type MaybeRef } from 'vue'
import type { NavItem, TabId } from '../types/itab'

export function useTabBanner(navItems: MaybeRef<NavItem[]>) {
  const showTabBanner = shallowRef(false)
  const bannerTabName = shallowRef('')
  const bannerTabIcon = shallowRef('')
  let bannerTimeoutId: number | undefined

  function triggerTabBanner(tabId: TabId) {
    const navItem = unref(navItems).find((item) => item.id === tabId)
    if (!navItem) return

    bannerTabName.value = navItem.label
    bannerTabIcon.value = navItem.icon
    showTabBanner.value = true

    if (bannerTimeoutId) {
      clearTimeout(bannerTimeoutId)
    }
    bannerTimeoutId = window.setTimeout(() => {
      showTabBanner.value = false
    }, 550)
  }

  onUnmounted(() => {
    if (bannerTimeoutId) {
      clearTimeout(bannerTimeoutId)
    }
  })

  return {
    showTabBanner,
    bannerTabName,
    bannerTabIcon,
    triggerTabBanner,
  }
}
