import { computed, ref } from 'vue'
import type { AppLink } from '../types/itab'

export type LinkPayload = Pick<
  AppLink,
  'label' | 'url' | 'iconText' | 'symbol' | 'image' | 'imageBgColor'
>

export function useCustomIconForm() {
  const officialIconUrl = ref('')
  const customName = ref('')
  const customUrl = ref('')
  const customIconText = ref('')
  const selectedColor = ref('#3b82f6')
  const iconType = ref<'text' | 'image' | 'official'>('text')
  const isFetchingIcon = ref(false)

  const computedIconText = computed(() => {
    if (customIconText.value) return customIconText.value.slice(0, 4)
    return customName.value ? customName.value.slice(0, 1) : 'A'
  })

  function resetForAdd() {
    customName.value = ''
    customUrl.value = ''
    customIconText.value = ''
    selectedColor.value = '#3b82f6'
    iconType.value = 'text'
    officialIconUrl.value = ''
  }

  function resetForEdit(link: AppLink) {
    customName.value = link.label || ''
    customUrl.value = link.url || ''
    customIconText.value = link.iconText || ''
    selectedColor.value = link.imageBgColor || '#3b82f6'

    if (link.image) {
      officialIconUrl.value = link.image
      iconType.value = 'official'
    } else {
      iconType.value = 'text'
      officialIconUrl.value = ''
    }
  }

  function extractDomain(url: string): string {
    try {
      let cleanUrl = url.trim()
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        cleanUrl = 'https://' + cleanUrl
      }
      const parsed = new URL(cleanUrl)
      return parsed.hostname
    } catch {
      const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^/]+)/i)
      return match?.[1] ?? url
    }
  }

  function getDomainName(domain: string) {
    const parts = domain.split('.').filter(Boolean)
    const name = (parts.length > 2 ? parts[1] : parts[0]) ?? domain
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : ''
  }

  function fetchIcon() {
    if (!customUrl.value) return
    isFetchingIcon.value = true

    const domain = extractDomain(customUrl.value)
    const targetIcon = `https://www.google.com/s2/favicons?sz=128&domain=${domain}`

    const img = new Image()
    img.onload = () => {
      officialIconUrl.value = targetIcon
      iconType.value = 'official'
      isFetchingIcon.value = false

      if (!customName.value) {
        customName.value = getDomainName(domain)
      }
    }
    img.onerror = () => {
      officialIconUrl.value = `https://icons.duckduckgo.com/ip3/${domain}.ico`
      iconType.value = 'official'
      isFetchingIcon.value = false

      if (!customName.value) {
        customName.value = getDomainName(domain)
      }
    }
    img.src = targetIcon
  }

  function buildPayload(): LinkPayload | null {
    if (!customName.value || !customUrl.value) return null

    const payload: LinkPayload = {
      label: customName.value,
      url: customUrl.value.startsWith('http') ? customUrl.value : `https://${customUrl.value}`,
    }

    if (iconType.value === 'text') {
      payload.iconText = computedIconText.value
      payload.imageBgColor = selectedColor.value
      payload.image = undefined
    } else if (iconType.value === 'official') {
      payload.image = officialIconUrl.value
      payload.imageBgColor = selectedColor.value
      payload.iconText = undefined
    } else {
      payload.imageBgColor = selectedColor.value
    }

    return payload
  }

  return {
    officialIconUrl,
    customName,
    customUrl,
    customIconText,
    selectedColor,
    iconType,
    isFetchingIcon,
    computedIconText,
    resetForAdd,
    resetForEdit,
    fetchIcon,
    buildPayload,
  }
}
