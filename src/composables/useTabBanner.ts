import { onUnmounted, shallowRef } from 'vue'
import { tabDisplayNames } from '../constants/itab'
import type { NavItem, TabId } from '../types/itab'

export function useTabBanner(navItems: NavItem[]) {
  const showTabBanner = shallowRef(false)
  const bannerTabName = shallowRef('')
  const bannerTabIcon = shallowRef('')
  let bannerTimeoutId: number | undefined

  function triggerTabBanner(tabId: TabId) {
    const navItem = navItems.find((item) => item.id === tabId)
    if (!navItem) return

    bannerTabName.value = tabDisplayNames[tabId] || tabId
    bannerTabIcon.value = navItem.icon
    showTabBanner.value = true

    if (bannerTimeoutId) {
      clearTimeout(bannerTimeoutId)
    }
    bannerTimeoutId = window.setTimeout(() => {
      showTabBanner.value = false
    }, 900)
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
