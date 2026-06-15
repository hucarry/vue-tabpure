<script setup lang="ts">
import { ref, computed, onUnmounted, watch } from 'vue'
import type { AppLink, LayoutSize, WidgetId } from '../../types/itab'
import { widgetDefinitions, widgetComponentRegistry } from '../../widgets/registry'
import {
  iconColors,
  predefinedWebsites,
  websiteCategories,
  type RecommendedWebsite,
} from './addIconModalData'
import { useCustomIconForm, type LinkPayload } from '../../composables/useCustomIconForm'

const props = defineProps<{
  isOpen: boolean
  activeTabName: string
  editingLink?: AppLink | null
}>()

const emit = defineEmits<{
  close: []
  'add-link': [payload: LinkPayload]
  'update-link': [payload: LinkPayload & { id: string }]
  'add-component': [widgetId: WidgetId]
}>()

function resetTiltPreview(preview: HTMLElement) {
  preview.style.setProperty('--preview-tilt-rotate-x', '0deg')
  preview.style.setProperty('--preview-tilt-rotate-y', '0deg')
}

function resetTiltPreviews() {
  document.querySelectorAll<HTMLElement>('.live-widget-inner').forEach(resetTiltPreview)
}

function getTiltPreviewFromEvent(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Element)) return null
  return target.closest<HTMLElement>('.live-widget-inner')
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function handleTiltPointerMove(event: PointerEvent) {
  if (prefersReducedMotion()) return

  const preview = getTiltPreviewFromEvent(event)
  if (!preview) {
    return
  }

  const rect = preview.getBoundingClientRect()
  const offsetX = (event.clientX - rect.left) / rect.width - 0.5
  const offsetY = (event.clientY - rect.top) / rect.height - 0.5
  const maxRotate = 9

  preview.style.setProperty('--preview-tilt-rotate-x', `${(-offsetY * maxRotate).toFixed(2)}deg`)
  preview.style.setProperty('--preview-tilt-rotate-y', `${(offsetX * maxRotate).toFixed(2)}deg`)
}

function handleTiltPointerOut(event: PointerEvent) {
  const preview = getTiltPreviewFromEvent(event)
  if (!preview) return
  if (event.relatedTarget instanceof Node && preview.contains(event.relatedTarget)) return

  resetTiltPreview(preview)
}

let isTiltListening = false

function startTiltListeners() {
  if (isTiltListening) return
  if (typeof document === 'undefined' || typeof window === 'undefined' || prefersReducedMotion())
    return

  document.addEventListener('pointermove', handleTiltPointerMove)
  document.addEventListener('pointerout', handleTiltPointerOut)
  isTiltListening = true
}

function stopTiltListeners() {
  if (!isTiltListening) return
  document.removeEventListener('pointermove', handleTiltPointerMove)
  document.removeEventListener('pointerout', handleTiltPointerOut)
  resetTiltPreviews()
  isTiltListening = false
}

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      startTiltListeners()
      return
    }
    stopTiltListeners()
  },
  { immediate: true },
)

onUnmounted(stopTiltListeners)

// Left sidebar tabs
const activeSidebarTab = ref<'widget' | 'nav' | 'custom'>('widget')

const {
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
} = useCustomIconForm()

// Watch opening / editingLink change to prefill custom tab
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      if (props.editingLink) {
        activeSidebarTab.value = 'custom'
        resetForEdit(props.editingLink)
      } else {
        activeSidebarTab.value = 'widget'
        resetForAdd()
      }
    }
  },
)

// Search & Categories
const searchQuery = ref('')
const selectedCategory = ref('热门')
const categories = websiteCategories

function handleAddCustom(keepOpen = false) {
  const payload = buildPayload()
  if (!payload) return

  if (props.editingLink) {
    emit('update-link', {
      id: props.editingLink.id,
      ...payload,
    })
  } else {
    emit('add-link', payload)
  }

  if (!keepOpen) {
    emit('close')
  }

  // Reset custom form if not keeping open or not editing
  if (!props.editingLink) {
    resetForAdd()
  }
}

// Filtered list of websites based on selected category & search
const displayedWebsites = computed(() => {
  const list = predefinedWebsites[selectedCategory.value] || []
  if (!searchQuery.value) return list
  return list.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchQuery.value.toLowerCase()),
  )
})

function handleAddWebsite(item: RecommendedWebsite) {
  if (!item.url) return
  emit('add-link', {
    label: item.name,
    url: item.url,
    iconText: item.iconText,
    symbol: item.symbol,
  })
}

const sizes: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
const notesSizeIndex = ref(3) // default to '2x2'
const weatherSizeIndex = ref(3) // default to '2x2'
const countdownSizeIndex = ref(3) // default to '2x2'
const ipSizeIndex = ref(3) // default to '2x2'

const notesSize = computed(() => sizes[notesSizeIndex.value] as LayoutSize)
const weatherSize = computed(() => sizes[weatherSizeIndex.value] as LayoutSize)
const countdownSize = computed(() => sizes[countdownSizeIndex.value] as LayoutSize)
const ipSize = computed(() => sizes[ipSizeIndex.value] as LayoutSize)
const converterSizeIndex = ref(3) // default to '2x2'
const converterSize = computed(() => sizes[converterSizeIndex.value] as LayoutSize)
const bookmarksSizeIndex = ref(3) // default to '2x2'
const bookmarksSize = computed(() => sizes[bookmarksSizeIndex.value] as LayoutSize)
const calendarSizeIndex = ref(3) // default to '2x2'
const calendarSize = computed(() => sizes[calendarSizeIndex.value] as LayoutSize)
const pomodoroSizeIndex = ref(3) // default to '2x2'
const pomodoroSize = computed(() => sizes[pomodoroSizeIndex.value] as LayoutSize)
const financeSizeIndex = ref(3) // default to '2x2'
const financeSize = computed(() => sizes[financeSizeIndex.value] as LayoutSize)
const poemSizeIndex = ref(3) // default to '2x2'
const poemSize = computed(() => sizes[poemSizeIndex.value] as LayoutSize)
const quoteSizeIndex = ref(3) // default to '2x2'
const quoteSize = computed(() => sizes[quoteSizeIndex.value] as LayoutSize)
const todoSizeIndex = ref(3) // default to '2x2'
const todoSize = computed(() => sizes[todoSizeIndex.value] as LayoutSize)
const offworkSizeIndex = ref(3) // default to '2x2'
const offworkSize = computed(() => sizes[offworkSizeIndex.value] as LayoutSize)
const musicSizeIndex = ref(3) // default to '2x2'
const musicSize = computed(() => sizes[musicSizeIndex.value] as LayoutSize)

const woodenfishSizeIndex = ref(3) // default to '2x2'
const woodenfishSize = computed(() => sizes[woodenfishSizeIndex.value] as LayoutSize)

const translatorSizeIndex = ref(3) // default to '2x2'
const translatorSize = computed(() => sizes[translatorSizeIndex.value] as LayoutSize)

const soundscapeSizeIndex = ref(3) // default to '2x2'
const soundscapeSize = computed(() => sizes[soundscapeSizeIndex.value] as LayoutSize)

const netspeedSizeIndex = ref(3) // default to '2x2'
const netspeedSize = computed(() => sizes[netspeedSizeIndex.value] as LayoutSize)

const clipboardSizeIndex = ref(3) // default to '2x2'
const clipboardSize = computed(() => sizes[clipboardSizeIndex.value] as LayoutSize)

const answersSizeIndex = ref(3) // default to '2x2'
const answersSize = computed(() => sizes[answersSizeIndex.value] as LayoutSize)

const hotlistSizeIndex = ref(3) // default to '2x2'
const hotlistSize = computed(() => sizes[hotlistSizeIndex.value] as LayoutSize)

function cycleSize(currentIndex: number, direction: number): number {
  const next = currentIndex + direction
  if (next < 0) {
    return sizes.length - 1
  } else if (next >= sizes.length) {
    return 0
  } else {
    return next
  }
}

function getWidgetStyle(size: LayoutSize) {
  let w = 79.2
  let h = 79.2
  if (size === '1x2') {
    w = 199.2
    h = 79.2
  } else if (size === '2x1') {
    w = 79.2
    h = 199.2
  } else if (size === '2x2') {
    w = 199.2
    h = 199.2
  } else if (size === '2x4') {
    w = 439.2
    h = 199.2
  }

  const previewBounds: Record<LayoutSize, { width: number; height: number }> = {
    '1x1': { width: 66, height: 66 },
    '1x2': { width: 170, height: 66 },
    '2x1': { width: 78, height: 140 },
    '2x2': { width: 140, height: 140 },
    '2x4': { width: 340, height: 140 },
  }
  const { width: maxW, height: maxH } = previewBounds[size]
  const scale = Math.min(maxW / w, maxH / h)

  return {
    width: `${w}px`,
    height: `${h}px`,
    transform: `rotateX(var(--preview-tilt-rotate-x, 0deg)) rotateY(var(--preview-tilt-rotate-y, 0deg)) scale(${scale}) translateZ(0)`,
    transformOrigin: 'center center',
  }
}

function handleAddWidget(widgetId: WidgetId) {
  emit('add-component', widgetId)
  emit('close')
}
</script>

<template>
  <Transition name="fade">
    <div v-if="isOpen" class="modal-overlay" @click.self="emit('close')">
      <div class="modal-container">
        <!-- Split body layout: Left sidebar separately, Right layout houses Top Header & Main Content -->
        <div class="modal-body-layout">
          <!-- Left Sidebar Navigation (Standalone, no header above it) -->
          <aside class="modal-sidebar">
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'widget' }"
              @click="activeSidebarTab = 'widget'"
            >
              <span class="material-symbols-outlined">widgets</span>
              <span>小组件</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'nav' }"
              @click="activeSidebarTab = 'nav'"
            >
              <span class="material-symbols-outlined">explore</span>
              <span>网址导航</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'custom' }"
              @click="activeSidebarTab = 'custom'"
            >
              <span class="material-symbols-outlined">edit</span>
              <span>自定义图标</span>
            </button>
          </aside>

          <!-- Right Content Area: Top Header + Dynamic Filters + Main scroll panel -->
          <div class="modal-right-layout">
            <!-- Header: Search bar & Added destination (Sits inside the right panel only) -->
            <header class="modal-top-header">
              <div class="search-box-wrapper">
                <span class="material-symbols-outlined search-icon">search</span>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="输入并搜索"
                  class="modal-search-input"
                />
              </div>
              <div class="dest-selector">
                <span>添加到：</span>
                <div class="dest-select-btn">
                  <span>{{ activeTabName }}</span>
                  <span class="material-symbols-outlined expand-icon">expand_more</span>
                </div>
              </div>
              <!-- Close button -->
              <button class="modal-close-btn" type="button" @click="emit('close')">
                <span class="material-symbols-outlined">close</span>
              </button>
            </header>

            <!-- Horizontal navigation filter bar -->
            <nav v-if="activeSidebarTab === 'widget'" class="categories-bar">
              <button class="category-btn active">探索</button>
              <button class="category-btn">全部</button>
              <button class="category-btn">效率</button>
              <button class="category-btn">工具</button>
              <button class="category-btn">开发</button>
              <button class="category-btn">设计</button>
              <button class="category-btn">创意</button>
              <button class="category-btn">娱乐</button>
              <button class="category-btn">其他</button>
            </nav>

            <nav v-else-if="activeSidebarTab === 'nav'" class="categories-bar">
              <button
                v-for="cat in categories"
                :key="cat"
                class="category-btn"
                :class="{ active: selectedCategory === cat }"
                @click="selectedCategory = cat"
              >
                {{ cat }}
              </button>
            </nav>

            <!-- Main section divider / Title (Only for widget tab) -->
            <div v-if="activeSidebarTab === 'widget'" class="section-title-row">
              <span class="title-primary">今日推荐</span>
              <span class="title-secondary">最近更新</span>
              <span class="title-secondary">最受欢迎</span>
              <button class="refresh-btn" type="button">
                <span class="material-symbols-outlined refresh-icon">refresh</span>
                <span>换一批</span>
              </button>
            </div>

            <!-- Scrollable widgets/nav/custom content areas -->
            <main class="modal-content-area">
              <!-- Category 1: Widgets Panel -->
              <template v-if="activeSidebarTab === 'widget'">
                <div class="widgets-cards-grid">
                  <!-- Widget 1: 备忘录 (Notes) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">备忘录</h4>
                      <p class="promo-desc">记录日期、提示和临时想法 (预览尺寸: {{ notesSize }})</p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="notesSizeIndex = cycleSize(notesSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(notesSize)">
                            <component
                              :is="widgetComponentRegistry['component:notes']"
                              :layout-size="notesSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="notesSizeIndex = cycleSize(notesSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: notesSizeIndex === idx }"
                        @click="notesSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:notes')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 2: 天气预报 (Weather) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">天气预报</h4>
                      <p class="promo-desc">
                        实时天气预报、多尺寸磁贴及详细气象面板 (预览尺寸: {{ weatherSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="weatherSizeIndex = cycleSize(weatherSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(weatherSize)">
                            <component
                              :is="widgetComponentRegistry['component:weather']"
                              :layout-size="weatherSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="weatherSizeIndex = cycleSize(weatherSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: weatherSizeIndex === idx }"
                        @click="weatherSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:weather')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 3: 倒数日 (Countdown) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">倒数日</h4>
                      <p class="promo-desc">
                        记录日期、纪念日与倒数日，支持多种模板与日历展示 (预览尺寸:
                        {{ countdownSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="countdownSizeIndex = cycleSize(countdownSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(countdownSize)">
                            <component
                              :is="widgetComponentRegistry['component:countdown']"
                              :layout-size="countdownSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="countdownSizeIndex = cycleSize(countdownSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: countdownSizeIndex === idx }"
                        @click="countdownSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:countdown')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 4: IP地址 (IP) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">IP地址</h4>
                      <p class="promo-desc">
                        显示公网IP、地理位置、运营商及网络延迟诊断 (预览尺寸: {{ ipSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="ipSizeIndex = cycleSize(ipSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(ipSize)">
                            <component
                              :is="widgetComponentRegistry['component:ip']"
                              :layout-size="ipSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="ipSizeIndex = cycleSize(ipSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: ipSizeIndex === idx }"
                        @click="ipSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:ip')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 5: 换算器 (Converter) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">换算器</h4>
                      <p class="promo-desc">
                        汇集计算器、房贷、个税、单位换算等多种实用工具 (预览尺寸:
                        {{ converterSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="converterSizeIndex = cycleSize(converterSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(converterSize)">
                            <component
                              :is="widgetComponentRegistry['component:converter']"
                              :layout-size="converterSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="converterSizeIndex = cycleSize(converterSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: converterSizeIndex === idx }"
                        @click="converterSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:converter')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 6: 书签管理 (Bookmarks) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">书签管理</h4>
                      <p class="promo-desc">
                        集中管理您的网页书签，并支持批量导入到桌面导航 (预览尺寸:
                        {{ bookmarksSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="bookmarksSizeIndex = cycleSize(bookmarksSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(bookmarksSize)">
                            <component
                              :is="widgetComponentRegistry['component:bookmarks']"
                              :layout-size="bookmarksSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="bookmarksSizeIndex = cycleSize(bookmarksSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: bookmarksSizeIndex === idx }"
                        @click="bookmarksSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:bookmarks')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 7: 万年历 (Calendar) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">万年历</h4>
                      <p class="promo-desc">
                        提供公农历转换、节气、黄历宜忌查询以及日程代办管理 (预览尺寸:
                        {{ calendarSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="calendarSizeIndex = cycleSize(calendarSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(calendarSize)">
                            <component
                              :is="widgetComponentRegistry['component:calendar']"
                              :layout-size="calendarSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="calendarSizeIndex = cycleSize(calendarSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: calendarSizeIndex === idx }"
                        @click="calendarSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:calendar')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 8: 番茄时钟 (Pomodoro) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">番茄时钟</h4>
                      <p class="promo-desc">
                        经典番茄工作法时钟，支持自定义专注与休息时间，并自带白噪音控制与历史专注统计
                        (预览尺寸:
                        {{ pomodoroSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="pomodoroSizeIndex = cycleSize(pomodoroSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(pomodoroSize)">
                            <component
                              :is="widgetComponentRegistry['component:pomodoro']"
                              :layout-size="pomodoroSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="pomodoroSizeIndex = cycleSize(pomodoroSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: pomodoroSizeIndex === idx }"
                        @click="pomodoroSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:pomodoro')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 9: 股市基金 (Finance) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">股市基金</h4>
                      <p class="promo-desc">
                        自选股票与基金的实时看板，包含大盘指数走势与自选组管理 (预览尺寸:
                        {{ financeSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="financeSizeIndex = cycleSize(financeSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(financeSize)">
                            <component
                              :is="widgetComponentRegistry['component:finance']"
                              :layout-size="financeSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="financeSizeIndex = cycleSize(financeSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: financeSizeIndex === idx }"
                        @click="financeSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:finance')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 10: 今日诗词 (Poem) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">今日诗词</h4>
                      <p class="promo-desc">
                        精选古诗词，支持查阅全诗与翻译赏析 (预览尺寸: {{ poemSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="poemSizeIndex = cycleSize(poemSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(poemSize)">
                            <component
                              :is="widgetComponentRegistry['component:poem']"
                              :layout-size="poemSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="poemSizeIndex = cycleSize(poemSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: poemSizeIndex === idx }"
                        @click="poemSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:poem')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 11: 每日一言 (Quote) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">每日一言</h4>
                      <p class="promo-desc">
                        中英文励志名言及文学金句，支持卡片分享导出 (预览尺寸: {{ quoteSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="quoteSizeIndex = cycleSize(quoteSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(quoteSize)">
                            <component
                              :is="widgetComponentRegistry['component:quote']"
                              :layout-size="quoteSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="quoteSizeIndex = cycleSize(quoteSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: quoteSizeIndex === idx }"
                        @click="quoteSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:quote')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 12: 待办事项 (Todo) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">待办事项</h4>
                      <p class="promo-desc">
                        轻量好用的待办清单，支持优先级分类与历史打卡统计 (预览尺寸: {{ todoSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="todoSizeIndex = cycleSize(todoSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(todoSize)">
                            <component
                              :is="widgetComponentRegistry['component:todo']"
                              :layout-size="todoSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="todoSizeIndex = cycleSize(todoSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: todoSizeIndex === idx }"
                        @click="todoSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:todo')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 13: 下班倒计时 (Offwork) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">下班倒计时</h4>
                      <p class="promo-desc">
                        摸鱼达人专属的下班与发薪倒计时看板，带动态工资计算器 (预览尺寸:
                        {{ offworkSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="offworkSizeIndex = cycleSize(offworkSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(offworkSize)">
                            <component
                              :is="widgetComponentRegistry['component:offwork']"
                              :layout-size="offworkSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="offworkSizeIndex = cycleSize(offworkSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: offworkSizeIndex === idx }"
                        @click="offworkSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:offwork')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 14: 电子木鱼 (WoodenFish) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">电子木鱼</h4>
                      <p class="promo-desc">
                        敲电子木鱼，积赛博功德。支持敲击动画、音效、功德计数与修行统计 (预览尺寸: {{ woodenfishSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="woodenfishSizeIndex = cycleSize(woodenfishSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(woodenfishSize)">
                            <component
                              :is="widgetComponentRegistry['component:woodenfish']"
                              :layout-size="woodenfishSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="woodenfishSizeIndex = cycleSize(woodenfishSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: woodenfishSizeIndex === idx }"
                        @click="woodenfishSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:woodenfish')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 15: 音乐播放器 (Music) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">音乐播放器</h4>
                      <p class="promo-desc">
                        精致的音乐卡片，支持黑胶唱片旋转、播放控制与歌词同步 (预览尺寸: {{ musicSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="musicSizeIndex = cycleSize(musicSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(musicSize)">
                            <component
                              :is="widgetComponentRegistry['component:music']"
                              :layout-size="musicSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="musicSizeIndex = cycleSize(musicSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: musicSizeIndex === idx }"
                        @click="musicSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:music')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 16: 在线翻译 (Translator) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">在线翻译</h4>
                      <p class="promo-desc">
                        多语言离线互译，支持自定义个性化词典、翻译历史管理、以及语音朗读 (预览尺寸: {{ translatorSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="translatorSizeIndex = cycleSize(translatorSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(translatorSize)">
                            <component
                              :is="widgetComponentRegistry['component:translator']"
                              :layout-size="translatorSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="translatorSizeIndex = cycleSize(translatorSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: translatorSizeIndex === idx }"
                        @click="translatorSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:translator')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 17: 白噪音空间 (Soundscape) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">白噪音空间</h4>
                      <p class="promo-desc">
                        高品质 Web Audio 合成白噪音（雨声、海浪、篝火），支持独立音量微调、自然音效混合与睡眠定时 (预览尺寸: {{ soundscapeSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="soundscapeSizeIndex = cycleSize(soundscapeSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(soundscapeSize)">
                            <component
                              :is="widgetComponentRegistry['component:soundscape']"
                              :layout-size="soundscapeSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="soundscapeSizeIndex = cycleSize(soundscapeSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <!-- Dots indicators -->
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: soundscapeSizeIndex === idx }"
                        @click="soundscapeSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:soundscape')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 18: 网速及网络诊断 (NetSpeed) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">网络测速</h4>
                      <p class="promo-desc">
                        实时网速测速与网络诊断工具，支持常用网址延迟检测 (预览尺寸: {{ netspeedSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="netspeedSizeIndex = cycleSize(netspeedSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(netspeedSize)">
                            <component
                              :is="widgetComponentRegistry['component:netspeed']"
                              :layout-size="netspeedSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="netspeedSizeIndex = cycleSize(netspeedSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: netspeedSizeIndex === idx }"
                        @click="netspeedSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:netspeed')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 19: 快捷剪贴板 (Clipboard) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">快捷剪贴板</h4>
                      <p class="promo-desc">
                        轻量高效的快捷剪贴板工具，支持一键复制与多列表自定义管理 (预览尺寸: {{ clipboardSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="clipboardSizeIndex = cycleSize(clipboardSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(clipboardSize)">
                            <component
                              :is="widgetComponentRegistry['component:clipboard']"
                              :layout-size="clipboardSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="clipboardSizeIndex = cycleSize(clipboardSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: clipboardSizeIndex === idx }"
                        @click="clipboardSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:clipboard')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 20: 答案之书 (Answers) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">答案之书</h4>
                      <p class="promo-desc">
                        解答之书与禅意建议，在3D翻牌中指引你的方向 (预览尺寸: {{ answersSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="answersSizeIndex = cycleSize(answersSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(answersSize)">
                            <component
                              :is="widgetComponentRegistry['component:answers']"
                              :layout-size="answersSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="answersSizeIndex = cycleSize(answersSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: answersSizeIndex === idx }"
                        @click="answersSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:answers')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                  <!-- Widget 21: 热搜榜单 (Hotlist) -->
                  <div class="widget-promo-card">
                    <div class="promo-card-info">
                      <h4 class="promo-title">热搜榜单</h4>
                      <p class="promo-desc">
                        聚合微博、知乎、百度等平台实时热搜，支持多种卡片布局 (预览尺寸: {{ hotlistSize }})
                      </p>
                    </div>
                    <div class="promo-card-preview-area">
                      <button
                        class="arrow-btn left-arrow"
                        type="button"
                        @click="hotlistSizeIndex = cycleSize(hotlistSizeIndex, -1)"
                      >
                        <span class="material-symbols-outlined">chevron_left</span>
                      </button>
                      <div class="preview-device-mock live-widget-preview">
                        <div class="live-widget-wrapper">
                          <div class="live-widget-inner" :style="getWidgetStyle(hotlistSize)">
                            <component
                              :is="widgetComponentRegistry['component:hotlist']"
                              :layout-size="hotlistSize"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        class="arrow-btn right-arrow"
                        type="button"
                        @click="hotlistSizeIndex = cycleSize(hotlistSizeIndex, 1)"
                      >
                        <span class="material-symbols-outlined">chevron_right</span>
                      </button>
                    </div>
                    <div class="carousel-dots">
                      <span
                        v-for="(sz, idx) in sizes"
                        :key="sz"
                        class="dot"
                        :class="{ active: hotlistSizeIndex === idx }"
                        @click="hotlistSizeIndex = idx"
                        :title="sz"
                        style="cursor: pointer"
                      ></span>
                    </div>
                    <div class="promo-footer">
                      <span class="fire-hot">
                        <span class="material-symbols-outlined fire-icon"
                          >local_fire_department</span
                        >
                        <span>999+</span>
                      </span>
                      <button
                        class="add-widget-promo-btn"
                        type="button"
                        @click="handleAddWidget('component:hotlist')"
                      >
                        添加
                      </button>
                    </div>
                  </div>

                </div>
              </template>

              <!-- Category 2: Web Navigation Panel -->
              <template v-else-if="activeSidebarTab === 'nav'">
                <div class="cards-scroll-container">
                  <div class="cards-grid navigation-cards-grid">
                    <div
                      v-for="item in displayedWebsites"
                      :key="item.name"
                      class="nav-website-card"
                    >
                      <!-- Icon wrapper with solid colored background -->
                      <div
                        class="nav-card-icon-wrapper"
                        :style="{ background: item.symbol ? '#ef4444' : '#3b82f6' }"
                      >
                        <span v-if="item.symbol" class="material-symbols-outlined nav-card-icon">{{
                          item.symbol
                        }}</span>
                        <span v-else class="nav-card-icon-text">{{
                          item.iconText || item.name[0]
                        }}</span>
                      </div>
                      <!-- Right content layout -->
                      <div class="nav-card-main-content">
                        <div class="nav-card-title-row">
                          <h4 class="nav-card-title">{{ item.name }}</h4>
                          <span class="material-symbols-outlined nav-card-link-icon">link</span>
                        </div>
                        <p class="nav-card-desc">{{ item.desc }}</p>
                        <div class="nav-card-footer">
                          <button
                            class="nav-card-add-btn"
                            type="button"
                            @click="handleAddWebsite(item)"
                          >
                            添加
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <!-- Load more button at the bottom center -->
                  <div class="load-more-row">
                    <button class="load-more-btn" type="button">加载更多</button>
                  </div>
                </div>
              </template>

              <!-- Category 3: Custom Icon Designer -->
              <template v-else-if="activeSidebarTab === 'custom'">
                <div class="custom-icon-designer">
                  <!-- Form Fields -->
                  <div class="designer-form">
                    <div class="designer-row">
                      <label class="row-label">地址</label>
                      <div class="input-with-action">
                        <span class="material-symbols-outlined input-prefix-icon">link</span>
                        <input
                          v-model="customUrl"
                          type="text"
                          placeholder="https://"
                          class="designer-input"
                        />
                        <button
                          class="fetch-btn"
                          type="button"
                          @click="fetchIcon"
                          :disabled="isFetchingIcon"
                        >
                          {{ isFetchingIcon ? '获取中' : '获取图标' }}
                        </button>
                      </div>
                    </div>

                    <div class="designer-row">
                      <label class="row-label">名称</label>
                      <div class="input-container">
                        <span class="material-symbols-outlined input-prefix-icon">edit</span>
                        <input
                          v-model="customName"
                          type="text"
                          placeholder="网站名称"
                          class="designer-input"
                        />
                      </div>
                    </div>

                    <div class="designer-row">
                      <label class="row-label">图标颜色</label>
                      <div class="color-palette">
                        <button
                          v-for="color in iconColors"
                          :key="color"
                          class="color-swatch"
                          :style="{ background: color }"
                          :class="{ active: selectedColor === color }"
                          type="button"
                          @click="selectedColor = color"
                        />
                      </div>
                    </div>

                    <div class="designer-row">
                      <label class="row-label">图标文字</label>
                      <div class="input-container icon-text-input-wrap">
                        <span class="material-symbols-outlined input-prefix-icon">edit_note</span>
                        <input
                          v-model="customIconText"
                          type="text"
                          placeholder="A"
                          class="designer-input"
                          maxlength="4"
                        />
                      </div>
                    </div>

                    <!-- Preview Options -->
                    <div class="designer-row select-preview-row">
                      <div class="previews-group">
                        <div
                          class="preview-option-card"
                          :class="{ selected: iconType === 'text' }"
                          @click="iconType = 'text'"
                        >
                          <div
                            class="preview-box text-preview squircle-preview-box"
                            :style="{ background: selectedColor }"
                          >
                            {{ computedIconText }}
                            <span v-if="iconType === 'text'" class="checkmark-badge">✓</span>
                          </div>
                          <span class="preview-label">文字图标</span>
                        </div>

                        <div
                          v-if="officialIconUrl"
                          class="preview-option-card"
                          :class="{ selected: iconType === 'official' }"
                          @click="iconType = 'official'"
                        >
                          <div
                            class="preview-box official-preview squircle-preview-box"
                            :style="{ background: selectedColor }"
                          >
                            <img
                              :src="officialIconUrl"
                              alt="官方图标"
                              style="
                                max-width: 60%;
                                max-height: 60%;
                                object-fit: contain;
                                pointer-events: none;
                              "
                            />
                            <span v-if="iconType === 'official'" class="checkmark-badge">✓</span>
                          </div>
                          <span class="preview-label">官方图标</span>
                        </div>

                        <div
                          class="preview-option-card upload-trigger"
                          :class="{ selected: iconType === 'image' }"
                          @click="iconType = 'image'"
                        >
                          <div class="preview-box upload-box squircle-preview-box">
                            <span class="material-symbols-outlined">add</span>
                          </div>
                          <span class="preview-label">上传</span>
                        </div>
                      </div>
                    </div>

                    <!-- Form Submits -->
                    <div class="designer-row submit-actions-row">
                      <button
                        class="designer-btn save-btn"
                        type="button"
                        :disabled="!customName || !customUrl"
                        @click="handleAddCustom(false)"
                      >
                        保存
                      </button>
                      <button
                        v-if="!props.editingLink"
                        class="designer-btn continue-btn"
                        type="button"
                        :disabled="!customName || !customUrl"
                        @click="handleAddCustom(true)"
                      >
                        保存并继续
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </main>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(20px);
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-container {
  position: relative;
  width: min(1100px, 96vw);
  height: min(720px, 90vh);
  background: rgba(30, 35, 45, 0.65);
  backdrop-filter: blur(50px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 28px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 30px 70px rgba(0, 0, 0, 0.55);
  color: #f3f4f6;
  overflow: hidden;
}

.modal-body-layout {
  display: flex;
  width: 100%;
  height: 100%;
}

.modal-right-layout {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.modal-sidebar {
  width: 160px;
  background: rgba(255, 255, 255, 0.02);
  border-right: 1px solid rgba(255, 255, 255, 0.04);
  padding: 24px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  background: transparent;
  border: 0;
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 200ms ease;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.9);
}

.sidebar-item.active {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

/* Header styling */
.modal-top-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 24px 32px 12px;
}

.search-box-wrapper {
  position: relative;
  flex: 1;
  max-width: 380px;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.4);
  font-size: 20px;
}

.modal-search-input {
  width: 100%;
  height: 42px;
  padding: 8px 12px 8px 42px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 999px;
  color: #fff;
  outline: none;
  font-size: 14px;
  transition: all 180ms ease;
}

.modal-search-input:focus {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
}

.dest-selector {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
}

.dest-select-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 6px 14px;
  border-radius: 10px;
  color: #fff;
  cursor: pointer;
}

.expand-icon {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.5);
}

.modal-close-btn {
  margin-left: auto;
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms ease;
}

.modal-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

/* Horizontal Categories tags */
.categories-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 32px 16px;
  overflow-x: auto;
  scrollbar-width: none;
}

.categories-bar::-webkit-scrollbar {
  display: none;
}

.category-btn {
  padding: 6px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 150ms ease;
}

.category-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.category-btn.active {
  background: #3b82f6;
  border-color: #2563eb;
  color: #fff;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
}

/* Section Title Row */
.section-title-row {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 8px 32px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.title-primary {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.title-secondary {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  transition: color 150ms ease;
}

.title-secondary:hover {
  color: rgba(255, 255, 255, 0.85);
}

.refresh-btn {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  cursor: pointer;
  transition: color 150ms;
}

.refresh-btn:hover {
  color: #fff;
}

.refresh-icon {
  font-size: 18px;
}

/* Scroll Area */
.modal-content-area {
  flex: 1;
  padding: 24px 32px;
  overflow-y: auto;
  overflow-x: hidden;
}

/* Cards grid layout */
.widgets-cards-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: 290px;
  align-items: stretch;
  gap: 24px;
}

/* Individual Promo Cards */
.widget-promo-card {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  background:
    radial-gradient(circle at 18% 20%, rgba(222, 244, 246, 0.72), transparent 34%),
    radial-gradient(circle at 92% 86%, rgba(88, 181, 255, 0.42), transparent 36%),
    linear-gradient(135deg, rgba(239, 244, 247, 0.86), rgba(190, 200, 209, 0.78));
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-radius: 14px;
  padding: 14px 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: all 250ms ease;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.52),
    0 18px 45px rgba(4, 13, 22, 0.16);
}

.widget-promo-card:hover {
  border-color: rgba(255, 255, 255, 0.64);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.66),
    0 22px 55px rgba(4, 13, 22, 0.22);
}

.promo-card-info {
  display: flex;
  flex: 0 0 50px;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  align-items: center;
  text-align: center;
}

.promo-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #17212b;
  line-height: 1.25;
}

.promo-desc {
  margin: 0;
  max-width: 420px;
  font-size: 13px;
  color: rgba(38, 48, 58, 0.62);
  line-height: 1.25;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Inner preview container */
.promo-card-preview-area {
  flex: 1 1 auto;
  background: transparent;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 34px;
  position: relative;
  min-height: 0;
  overflow: visible;
}

.preview-device-mock {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  overflow: visible;
}

.mock-bg {
  width: 140px;
  height: 140px;
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.plus-overlay-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  background: #22c55e;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  border: 1.5px solid #fff;
}

.plus-overlay-badge span {
  font-size: 14px;
  font-weight: bold;
}

.app-mock-icon {
  margin-bottom: 8px;
}

.mock-label-copy {
  text-align: center;
}

.mock-title {
  font-size: 11px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
}

.mock-desc {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 1px;
}

.mock-title-large {
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  letter-spacing: 1px;
}

/* Habit tracker simulated widget */
.habit-circle-indicator {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 4px solid rgba(255, 255, 255, 0.1);
  position: relative;
  margin-bottom: 12px;
}

.progress-dot {
  position: absolute;
  top: -4px;
  left: 50%;
  transform: translateX(-50%);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3b82f6;
  box-shadow: 0 0 8px #3b82f6;
}

/* Sports match simulation */
.sports-schedule-card {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px;
  text-align: center;
}

.schedule-title {
  font-size: 11px;
  color: #fff;
  font-weight: 500;
}

.schedule-time {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 2px;
}

/* Bubble badge */
.sub-bubble-icon {
  position: absolute;
  bottom: 6px;
  right: 6px;
  background: #ea580c;
  width: 14px;
  height: 14px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Arrows */
.arrow-btn {
  background: rgba(43, 53, 62, 0.18);
  border: 0;
  color: rgba(255, 255, 255, 0.86);
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 150ms;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
}

.arrow-btn .material-symbols-outlined {
  font-size: 22px !important;
}

.left-arrow {
  left: 4px;
}

.right-arrow {
  right: 4px;
}

.arrow-btn:hover {
  background: rgba(43, 53, 62, 0.32);
  color: #fff;
  transform: translateY(-50%) scale(1.05);
}

/* Dots */
.carousel-dots {
  display: flex;
  flex: 0 0 10px;
  justify-content: center;
  gap: 8px;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: rgba(61, 71, 79, 0.2);
}

.dot.active {
  background: rgba(31, 38, 45, 0.72);
}

/* Footer widget action */
.promo-footer {
  display: flex;
  flex: 0 0 28px;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}

.fire-hot {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 15px;
  color: rgba(20, 27, 34, 0.82);
}

.fire-icon {
  font-size: 19px;
  color: #ff6b00;
}

.add-widget-promo-btn {
  min-width: 56px;
  padding: 6px 15px;
  background: #2094ff;
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 180ms ease;
}

.add-widget-promo-btn:hover {
  background: #0877e8;
  transform: scale(1.05);
}

/* Navigation cards layout (Redesigned matching screenshot) */
.navigation-cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.nav-website-card {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 24px;
  padding: 16px;
  gap: 16px;
  min-height: 120px;
  transition: all 200ms ease;
  position: relative;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
}

.nav-website-card:hover {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.12);
  transform: translateY(-2px);
}

.nav-card-icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
}

.nav-card-icon {
  font-size: 30px !important;
}

.nav-card-icon-text {
  font-size: 20px;
  font-weight: 700;
}

.nav-card-main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.nav-card-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.nav-card-title {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-card-link-icon {
  font-size: 16px !important;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  transition: color 150ms;
}

.nav-card-link-icon:hover {
  color: #fff;
}

.nav-card-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  margin-top: 4px;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-card-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

.nav-card-add-btn {
  padding: 4px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms ease;
}

.nav-card-add-btn:hover {
  background: #3b82f6;
  border-color: #2563eb;
  color: #fff;
  box-shadow: 0 4px 10px rgba(59, 130, 246, 0.25);
}

/* Load more row */
.load-more-row {
  display: flex;
  justify-content: center;
  margin-top: 32px;
  padding-bottom: 16px;
}

.load-more-btn {
  padding: 8px 24px;
  background: #fff;
  border: 0;
  border-radius: 10px;
  color: #1f2937;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.1);
  transition: all 180ms ease;
}

.load-more-btn:hover {
  transform: scale(1.03);
  box-shadow: 0 6px 20px rgba(255, 255, 255, 0.18);
}

/* Custom site designer styling (Redesigned matching screenshot 4) */
.custom-icon-designer {
  max-width: 680px;
  margin: 20px auto 0;
  display: flex;
  flex-direction: column;
}

.designer-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.designer-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.row-label {
  width: 80px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.65);
  font-weight: 500;
  flex-shrink: 0;
}

.input-container,
.input-with-action {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  padding: 0 16px;
  height: 44px;
}

.input-prefix-icon {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.35);
  margin-right: 10px;
}

.designer-input {
  flex: 1;
  background: transparent;
  border: 0;
  color: #fff;
  outline: none;
  font-size: 14px;
  height: 100%;
}

.designer-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.input-with-action {
  padding-right: 6px;
}

.fetch-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 0;
  color: #fff;
  padding: 6px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 150ms ease;
}

.fetch-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.color-palette {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
}

.color-swatch {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition:
    transform 150ms ease,
    border-color 150ms ease;
}

.color-swatch:hover {
  transform: scale(1.15);
}

.color-swatch.active {
  border-color: #fff;
  transform: scale(1.1);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

.icon-text-input-wrap {
  max-width: 180px;
}

/* Preview Area */
.select-preview-row {
  margin-top: 10px;
  padding-left: 96px;
}

.previews-group {
  display: flex;
  gap: 20px;
}

.preview-option-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.squircle-preview-box {
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 180ms ease;
}

.preview-option-card.selected .squircle-preview-box {
  outline: 2.5px solid #fff;
  outline-offset: 3px;
}

.upload-box {
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px dashed rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.4);
}

.upload-box:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  border-color: rgba(255, 255, 255, 0.25);
}

.preview-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
}

.checkmark-badge {
  position: absolute;
  right: -4px;
  bottom: -4px;
  background: #3b82f6;
  color: #fff;
  font-size: 10px;
  font-weight: bold;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #fff;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

/* Actions */
.submit-actions-row {
  margin-top: 20px;
  padding-left: 96px;
  gap: 16px;
}

.designer-btn {
  height: 40px;
  padding: 0 28px;
  border: 0;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 180ms ease;
}

.save-btn {
  background: #3b82f6;
  color: #fff;
  box-shadow: 0 4px 10px rgba(59, 130, 246, 0.25);
}

.save-btn:hover:not(:disabled) {
  background: #2563eb;
}

.continue-btn {
  background: #fff;
  color: #1f2937;
  box-shadow: 0 4px 10px rgba(255, 255, 255, 0.1);
}

.continue-btn:hover:not(:disabled) {
  transform: scale(1.02);
}

.designer-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Live widget preview scaling and layout styles */
.live-widget-preview {
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
  height: 100% !important;
  width: 100% !important;
  overflow: visible !important;
}

.live-widget-wrapper {
  --icon-unit-size: 88px;
  --grid-row-gap: 32px;
  --col-w: 88px;
  --col-num: 12;
  --icon-base-w: 88px;
  --icon-w: 79.2px;
  --widget-w-2: 199.2px;
  --widget-w-4: 439.2px;
  --widget-h-2: 199.2px;
  --widget-h-4: 439.2px;
  --tile-scale: 0.9;

  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  flex-shrink: 0;
  perspective: 900px;
}

.live-widget-inner {
  --preview-tilt-rotate-x: 0deg;
  --preview-tilt-rotate-y: 0deg;

  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transform-style: preserve-3d;
  transition: transform 160ms ease-out;
  will-change: transform;
}

.live-widget-inner:hover {
  transition-duration: 80ms;
}

.live-widget-inner > :deep(*) {
  width: 100% !important;
  height: 100% !important;
  pointer-events: none; /* Disable interaction in preview */
}

@media (prefers-reduced-motion: reduce) {
  .live-widget-inner {
    transition: none;
    will-change: auto;
  }
}

/* Force static dimensions inside widget shells in the preview area to prevent cqw container query breakdown */
.live-widget-inner :deep(.weather-widget-shell),
.live-widget-inner :deep(.note-widget-shell),
.live-widget-inner :deep(.countdown-widget-shell),
.live-widget-inner :deep(.converter-widget-shell),
.live-widget-inner :deep(.bookmarks-widget-shell),
.live-widget-inner :deep(.finance-widget-shell),
.live-widget-inner :deep(.poem-widget-shell),
.live-widget-inner :deep(.quote-widget-shell),
.live-widget-inner :deep(.todo-widget-shell),
.live-widget-inner :deep(.offwork-widget-shell),
.live-widget-inner :deep(.netspeed-widget-shell),
.live-widget-inner :deep(.clipboard-widget-shell),
.live-widget-inner :deep(.answers-widget-shell),
.live-widget-inner :deep(.hotlist-widget-shell),
.live-widget-inner :deep(.translator-widget-shell),
.live-widget-inner :deep(.soundscape-widget-shell),
.live-widget-inner :deep(.woodenfish-widget-shell),
.live-widget-inner :deep(.music-widget-shell),
.live-widget-inner :deep(.ip-widget-shell) {
  --col-w: 88px !important;
  --widget-w-2: 199.2px !important;
  --widget-w-4: 439.2px !important;
  --widget-h-2: 199.2px !important;
  --widget-h-4: 439.2px !important;
  --tile-w: 100% !important;
  --tile-h: 100% !important;
}

/* Hide desktop labels below widgets in the preview cards */
.live-widget-inner :deep(.note-widget-label),
.live-widget-inner :deep(.weather-widget-label),
.live-widget-inner :deep(.countdown-widget-label),
.live-widget-inner :deep(.converter-widget-label),
.live-widget-inner :deep(.bookmarks-widget-label),
.live-widget-inner :deep(.finance-widget-label),
.live-widget-inner :deep(.poem-widget-label),
.live-widget-inner :deep(.quote-widget-label),
.live-widget-inner :deep(.todo-widget-label),
.live-widget-inner :deep(.offwork-widget-label),
.live-widget-inner :deep(.clipboard-widget-label),
.live-widget-inner :deep(.netspeed-widget-label),
.live-widget-inner :deep(.answers-widget-label),
.live-widget-inner :deep(.hotlist-widget-label),
.live-widget-inner :deep(.translator-widget-label),
.live-widget-inner :deep(.soundscape-widget-label),
.live-widget-inner :deep(.woodenfish-widget-label),
.live-widget-inner :deep(.music-widget-label),
.live-widget-inner :deep(.ip-widget-label) {
  display: none !important;
}
</style>
