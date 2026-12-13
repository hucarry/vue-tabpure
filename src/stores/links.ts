import { persistShared } from '../utils/storageCoordinator'
import { discardUnusedImages, referencedImages } from '../utils/iconImages'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { TabId } from '../types/itab'
import { loadLinksByTab, linksStorageKey } from '../utils/linkStorage'
import { createUniqueId } from '../utils/id'

export const useLinkStore = defineStore('itab-links', () => {
  const linksByTab = ref(loadLinksByTab())

  let savedImages = referencedImages(linksByTab.value)
  persistShared(linksStorageKey, linksByTab, loadLinksByTab, (newVal) => {
    const current = referencedImages(newVal)
    const removed = [...savedImages].filter((key) => !current.has(key))
    savedImages = current
    if (removed.length) void discardUnusedImages(removed).catch(() => undefined)
  })

  function updateLinkInTab(
    tabId: TabId,
    linkId: string,
    updatedFields: {
      label: string
      url?: string
      iconText?: string
      symbol?: string
      image?: string
      imageBgColor?: string
      imageFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'
    },
  ) {
    if (linksByTab.value[tabId]) {
      linksByTab.value[tabId] = linksByTab.value[tabId].map((l) => {
        if (l.id === linkId) {
          return {
            ...l,
            className: 'icon-image',
            label: updatedFields.label,
            url: updatedFields.url,
            iconText: updatedFields.iconText,
            symbol: updatedFields.symbol,
            image: updatedFields.image,
            imageBgColor: updatedFields.imageBgColor,
            imageFit: updatedFields.imageFit,
          }
        }
        return l
      })
    }
  }

  function addLinkToTab(
    tabId: TabId,
    link: {
      label: string
      url?: string
      iconText?: string
      symbol?: string
      image?: string
      imageBgColor?: string
      imageFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'
    },
  ) {
    const newId = createUniqueId('custom')
    const newLink = {
      id: newId,
      label: link.label,
      url: link.url,
      iconText: link.iconText,
      symbol: link.symbol,
      image: link.image,
      className: 'icon-image',
      imageBgColor: link.imageBgColor ?? 'rgba(59, 130, 246, 0.4)',
      imageFit: link.imageFit,
    }

    if (!linksByTab.value[tabId]) {
      linksByTab.value[tabId] = []
    }

    const addIndex = linksByTab.value[tabId].findIndex((l) => l.id === 'add')
    if (addIndex !== -1) {
      linksByTab.value[tabId].splice(addIndex, 0, newLink)
    } else {
      linksByTab.value[tabId].push(newLink)
    }
  }

  function removeLinkFromTab(tabId: TabId, linkId: string) {
    if (linksByTab.value[tabId]) {
      linksByTab.value[tabId] = linksByTab.value[tabId].filter((l) => l.id !== linkId)
    }
  }

  function initializeCustomTab(tabId: TabId) {
    linksByTab.value[tabId] = [
      { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
    ]
  }

  return {
    linksByTab,
    updateLinkInTab,
    addLinkToTab,
    removeLinkFromTab,
    initializeCustomTab,
  }
})
