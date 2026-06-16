import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { TabId } from '../types/itab'
import { loadLinksByTab, saveLinksByTab } from '../utils/linkStorage'

export const useLinkStore = defineStore('itab-links', () => {
  const linksByTab = ref(loadLinksByTab())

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
    },
  ) {
    if (linksByTab.value[tabId]) {
      linksByTab.value[tabId] = linksByTab.value[tabId].map((l) => {
        if (l.id === linkId) {
          return {
            ...l,
            label: updatedFields.label,
            url: updatedFields.url,
            iconText: updatedFields.iconText,
            symbol: updatedFields.symbol,
            image: updatedFields.image,
            imageBgColor: updatedFields.imageBgColor,
          }
        }
        return l
      })
      saveLinksByTab(linksByTab.value)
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
    },
  ) {
    const newId = `custom_${Date.now()}`
    const newLink = {
      id: newId,
      label: link.label,
      url: link.url,
      iconText: link.iconText,
      symbol: link.symbol,
      image: link.image,
      className: 'icon-image',
      imageBgColor: link.imageBgColor ?? 'rgba(59, 130, 246, 0.4)',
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
    saveLinksByTab(linksByTab.value)
  }

  function initializeCustomTab(tabId: TabId) {
    linksByTab.value[tabId] = [
      { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
    ]
    saveLinksByTab(linksByTab.value)
  }

  return {
    linksByTab,
    updateLinkInTab,
    addLinkToTab,
    initializeCustomTab,
  }
})
