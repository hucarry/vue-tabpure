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
import WidgetPreviewCard from './WidgetPreviewCard.vue'
import { useItabStore } from '../../stores/itab'
import type { TabId } from '../../types/itab'

const itabStore = useItabStore()
const isDestDropdownOpen = ref(false)

function changeDestTab(tabId: TabId) {
  itabStore.activeTab = tabId
  isDestDropdownOpen.value = false
}

function closeDropdown(e: Event) {
  const target = e.target as HTMLElement
  if (!target.closest('.dest-selector')) {
    isDestDropdownOpen.value = false
  }
}

watch(isDestDropdownOpen, (val) => {
  if (val) {
    document.addEventListener('click', closeDropdown)
  } else {
    document.removeEventListener('click', closeDropdown)
  }
})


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

let reducedMotionCache: boolean | null = null
function prefersReducedMotion() {
  if (reducedMotionCache === null) {
    reducedMotionCache = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  return reducedMotionCache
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
    isDestDropdownOpen.value = false
  },
  { immediate: true },
)

onUnmounted(() => {
  stopTiltListeners()
  document.removeEventListener('click', closeDropdown)
})

// Left sidebar tabs
const activeSidebarTab = ref<'widget' | 'nav' | 'custom'>('widget')

const {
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
} = useCustomIconForm()

const uploadInputRef = ref<HTMLInputElement | null>(null)
const isCustomSubmitDisabled = computed(
  () =>
    !customName.value ||
    !customUrl.value ||
    (iconType.value === 'image' && !uploadedIconUrl.value),
)

function openUploadPicker() {
  uploadInputRef.value?.click()
}

function handleUploadCardClick() {
  iconType.value = 'image'
  if (!uploadedIconUrl.value) {
    openUploadPicker()
  }
}

function handleUploadChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    selectUploadedIcon(file)
  }
  target.value = ''
}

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

function getWidgetStyle(size: LayoutSize) {
  const widgetDimensions: Record<LayoutSize, { w: number; h: number }> = {
    '1x1': { w: 79.2, h: 79.2 },
    '1x2': { w: 199.2, h: 79.2 },
    '2x1': { w: 79.2, h: 199.2 },
    '2x2': { w: 199.2, h: 199.2 },
    '2x4': { w: 439.2, h: 199.2 },
  }

  const previewBounds: Record<LayoutSize, { width: number; height: number }> = {
    '1x1': { width: 66, height: 66 },
    '1x2': { width: 170, height: 66 },
    '2x1': { width: 78, height: 140 },
    '2x2': { width: 140, height: 140 },
    '2x4': { width: 340, height: 140 },
  }

  const { w, h } = widgetDimensions[size]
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
                <div class="dest-select-btn" @click.stop="isDestDropdownOpen = !isDestDropdownOpen">
                  <span>{{ activeTabName }}</span>
                  <span class="material-symbols-outlined expand-icon">expand_more</span>
                </div>

                <!-- Dropdown list -->
                <ul v-if="isDestDropdownOpen" class="dest-dropdown-menu">
                  <li 
                    v-for="item in itabStore.sidebarNavItems" 
                    :key="item.id"
                    class="dest-dropdown-item"
                    :class="{ active: item.id === itabStore.activeTab }"
                    @click.stop="changeDestTab(item.id)"
                  >
                    <span class="material-symbols-outlined dropdown-item-icon">{{ item.icon }}</span>
                    <span class="dropdown-item-label">{{ item.label }}</span>
                  </li>
                </ul>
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
                  <WidgetPreviewCard
                    v-for="widget in widgetDefinitions"
                    :key="widget.id"
                    :widget-id="widget.id"
                    :title="widget.title"
                    :description="widget.description"
                    :widget-component="widgetComponentRegistry[widget.id]"
                    :sizes="sizes"
                    :get-widget-style="getWidgetStyle"
                    @add="handleAddWidget"
                  />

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
                          @click="handleUploadCardClick"
                        >
                          <div
                            class="preview-box upload-box squircle-preview-box"
                            :class="{ 'has-uploaded-image': uploadedIconUrl }"
                            :style="uploadedIconUrl ? { background: selectedColor } : undefined"
                          >
                            <img
                              v-if="uploadedIconUrl"
                              :src="uploadedIconUrl"
                              alt="上传图标"
                              class="uploaded-preview-img"
                              draggable="false"
                            />
                            <span v-else class="material-symbols-outlined">add</span>
                            <span v-if="iconType === 'image'" class="checkmark-badge">✓</span>
                          </div>
                          <span class="preview-label">{{
                            uploadedIconUrl ? '上传图标' : '上传'
                          }}</span>
                          <button
                            v-if="uploadedIconUrl"
                            class="replace-upload-btn"
                            type="button"
                            @click.stop="openUploadPicker"
                          >
                            更换
                          </button>
                        </div>
                      </div>
                      <input
                        ref="uploadInputRef"
                        class="upload-input"
                        type="file"
                        accept="image/*"
                        @change="handleUploadChange"
                      />
                      <p v-if="uploadError" class="upload-error">{{ uploadError }}</p>
                    </div>

                    <!-- Form Submits -->
                    <div class="designer-row submit-actions-row">
                      <button
                        class="designer-btn save-btn"
                        type="button"
                        :disabled="isCustomSubmitDisabled"
                        @click="handleAddCustom(false)"
                      >
                        保存
                      </button>
                      <button
                        v-if="!props.editingLink"
                        class="designer-btn continue-btn"
                        type="button"
                        :disabled="isCustomSubmitDisabled"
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
  position: relative;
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

.upload-box.has-uploaded-image {
  border-style: solid;
  color: #fff;
}

.uploaded-preview-img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
}

.replace-upload-btn {
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.09);
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
  line-height: 22px;
  cursor: pointer;
  transition:
    background 150ms ease,
    color 150ms ease;
}

.replace-upload-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

.upload-input {
  display: none;
}

.upload-error {
  margin: 2px 0 0;
  color: #fca5a5;
  font-size: 12px;
  line-height: 18px;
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

.dest-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  background: rgba(30, 35, 45, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 6px;
  min-width: 140px;
  list-style: none;
  z-index: 100;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dest-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  cursor: pointer;
  transition: all 150ms ease;
}

.dest-dropdown-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.dest-dropdown-item.active {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  font-weight: 500;
}

.dropdown-item-icon {
  font-size: 18px !important;
}

.dropdown-item-label {
  white-space: nowrap;
}

</style>
