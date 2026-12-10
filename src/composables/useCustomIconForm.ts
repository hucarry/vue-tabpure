import { computed, ref } from 'vue'
import { findCuratedSiteByKeyword } from '../data/curatedSiteIcons'
import type { AppLink } from '../types/itab'
import { normalizeWebsiteUrl, resolveWebsiteIcon } from '../utils/iconResolver'

export type LinkPayload = Pick<
  AppLink,
  'label' | 'url' | 'iconText' | 'symbol' | 'image' | 'imageBgColor' | 'imageFit'
>

const maxUploadSize = 1024 * 1024

export function useCustomIconForm() {
  const officialIconUrl = ref('')
  const uploadedIconUrl = ref('')
  const uploadError = ref('')
  const customName = ref('')
  const customUrl = ref('')
  const customIconText = ref('')
  const selectedColor = ref('#3b82f6')
  const iconType = ref<'text' | 'image' | 'official'>('text')
  const isFetchingIcon = ref(false)
  let iconFetchToken = 0

  const computedIconText = computed(() => {
    if (customIconText.value) return customIconText.value.slice(0, 4)
    return customName.value ? customName.value.slice(0, 1) : 'A'
  })

  function resetForAdd() {
    iconFetchToken += 1
    isFetchingIcon.value = false
    customName.value = ''
    customUrl.value = ''
    customIconText.value = ''
    selectedColor.value = '#3b82f6'
    iconType.value = 'text'
    officialIconUrl.value = ''
    uploadedIconUrl.value = ''
    uploadError.value = ''
  }

  function resetForEdit(link: AppLink) {
    iconFetchToken += 1
    isFetchingIcon.value = false
    customName.value = link.label || ''
    customUrl.value = link.url || ''
    customIconText.value = link.iconText || ''
    selectedColor.value = link.imageBgColor || '#3b82f6'

    if (link.image) {
      const isUploadedImage = link.image.startsWith('data:')
      officialIconUrl.value = isUploadedImage ? '' : link.image
      uploadedIconUrl.value = isUploadedImage ? link.image : ''
      iconType.value = isUploadedImage ? 'image' : 'official'
    } else {
      iconType.value = 'text'
      officialIconUrl.value = ''
      uploadedIconUrl.value = ''
    }

    uploadError.value = ''
  }

  function extractDomain(url: string): string {
    try {
      return normalizeWebsiteUrl(url).hostname
    } catch {
      const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^/]+)/i)
      return match?.[1] ?? url
    }
  }

  async function fetchIcon() {
    if (!customUrl.value) return
    const currentToken = iconFetchToken + 1
    iconFetchToken = currentToken
    isFetchingIcon.value = true
    uploadError.value = ''

    try {
      const iconResult = await resolveWebsiteIcon(customUrl.value)
      if (currentToken !== iconFetchToken) return

      customUrl.value = iconResult.normalizedUrl

      if (!customName.value) {
        customName.value = iconResult.displayName
      }

      if (iconResult.iconUrl) {
        officialIconUrl.value = iconResult.iconUrl
        if (iconResult.backgroundColor) {
          selectedColor.value = iconResult.backgroundColor
        }
        iconType.value = 'official'
        uploadError.value = ''
      } else {
        officialIconUrl.value = ''
        iconType.value = 'text'
        uploadError.value = '无法获取网站图标，已使用文字图标'
        customIconText.value = customIconText.value || iconResult.fallbackText
      }
    } finally {
      finishFetchIfCurrent(currentToken)
    }
  }

  function finishFetchIfCurrent(token: number) {
    if (token === iconFetchToken) {
      isFetchingIcon.value = false
    }
  }

  function selectUploadedIcon(file: File) {
    uploadError.value = ''

    if (!file.type.startsWith('image/')) {
      uploadError.value = '请选择图片文件'
      return
    }

    if (file.size > maxUploadSize) {
      uploadError.value = '图片不能超过 1MB'
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        uploadError.value = '图片读取失败'
        return
      }

      uploadedIconUrl.value = reader.result
      iconType.value = 'image'
      uploadError.value = ''
    }
    reader.onerror = () => {
      uploadError.value = '图片读取失败'
    }
    reader.readAsDataURL(file)
  }

  function buildPayload(): LinkPayload | null {
    if (!customName.value || !customUrl.value) return null

    const keywordMatch = findCuratedSiteByKeyword(customUrl.value)
    const normalizedHref = keywordMatch?.domains[0]
      ? `https://${keywordMatch.domains[0]}/`
      : customUrl.value.startsWith('http')
        ? customUrl.value
        : `https://${customUrl.value}`

    const payload: LinkPayload = {
      label: customName.value,
      url: normalizedHref,
    }

    if (iconType.value === 'text') {
      payload.iconText = computedIconText.value
      payload.imageBgColor = selectedColor.value
      payload.image = undefined
      payload.imageFit = undefined
    } else if (iconType.value === 'official') {
      payload.image = officialIconUrl.value
      payload.imageBgColor = selectedColor.value
      payload.imageFit = 'contain'
      payload.iconText = undefined
    } else {
      if (!uploadedIconUrl.value) {
        uploadError.value = '请先上传图片'
        return null
      }

      payload.image = uploadedIconUrl.value
      payload.imageBgColor = selectedColor.value
      payload.imageFit = 'cover'
      payload.iconText = undefined
    }

    return payload
  }

  return {
    officialIconUrl,
    uploadedIconUrl,
    uploadError,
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
    selectUploadedIcon,
    buildPayload,
  }
}
