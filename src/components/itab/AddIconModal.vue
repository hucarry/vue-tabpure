<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { AppLink, WidgetId } from '../../types/itab'
import { widgetDefinitions } from '../../widgets/registry'

type LinkPayload = Pick<AppLink, 'label' | 'url' | 'iconText' | 'symbol' | 'image' | 'imageBgColor'>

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

// Left sidebar tabs
const activeSidebarTab = ref<'widget' | 'nav' | 'custom'>('nav')

const officialIconUrl = ref('')

// Watch opening / editingLink change to prefill custom tab
watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    if (props.editingLink) {
      activeSidebarTab.value = 'custom'
      customName.value = props.editingLink.label || ''
      customUrl.value = props.editingLink.url || ''
      customIconText.value = props.editingLink.iconText || ''
      selectedColor.value = props.editingLink.imageBgColor || '#3b82f6'
      if (props.editingLink.image) {
        officialIconUrl.value = props.editingLink.image
        iconType.value = 'official'
      } else {
        iconType.value = 'text'
        officialIconUrl.value = ''
      }
    } else {
      activeSidebarTab.value = 'nav'
      customName.value = ''
      customUrl.value = ''
      customIconText.value = ''
      selectedColor.value = '#3b82f6'
      iconType.value = 'text'
      officialIconUrl.value = ''
    }
  }
})

// Search & Categories
const searchQuery = ref('')
const selectedCategory = ref('热门')
const categories = ['浏览器', 'AI', '热门', '应用', '新闻', '影音', '科技', '图片', '效率', '学习', '游戏', '购物', '社交', '阅读', '出行', '金融', '其他']

// Custom site form states
const customName = ref('')
const customUrl = ref('')
const customIconText = ref('')
const selectedColor = ref('#3b82f6')
const iconType = ref<'text' | 'image' | 'official'>('text')

const iconColors = [
  '#3b82f6', // Blue
  '#eab308', // Yellow
  '#ef4444', // Red
  '#78350f', // Brown
  '#22c55e', // Green
  '#1e3a8a', // Dark Blue
  '#d97706', // Amber
  '#450a0a', // Dark Red
  '#dc2626', // Crimson
  '#09333f', // Petrol Blue
  '#86efac', // Light Green
  'linear-gradient(135deg, #1e293b, #0f172a)', // Glass dark
  'linear-gradient(135deg, #f43f5e, #10b981)'  // Gradient colorful
]

// Computed icon text fallback (e.g. first character of customName)
const computedIconText = computed(() => {
  if (customIconText.value) return customIconText.value.slice(0, 4)
  return customName.value ? customName.value.slice(0, 1) : 'A'
})

function extractDomain(url: string): string {
  try {
    let cleanUrl = url.trim()
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = 'https://' + cleanUrl
    }
    const parsed = new URL(cleanUrl)
    return parsed.hostname
  } catch (e) {
    const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^\/]+)/i)
    return match?.[1] ?? url
  }
}

function getDomainName(domain: string) {
  const parts = domain.split('.').filter(Boolean)
  const name = (parts.length > 2 ? parts[1] : parts[0]) ?? domain
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : ''
}

// Fetch icon action using Scheme A (Google Favicon API with DuckDuckGo fallback)
const isFetchingIcon = ref(false)
function handleFetchIcon() {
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

function handleAddCustom(keepOpen = false) {
  if (!customName.value || !customUrl.value) return
  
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

  if (props.editingLink) {
    emit('update-link', {
      id: props.editingLink.id,
      ...payload
    })
  } else {
    emit('add-link', payload)
  }

  if (!keepOpen) {
    emit('close')
  }

  // Reset custom form if not keeping open or not editing
  if (!props.editingLink) {
    customName.value = ''
    customUrl.value = ''
    customIconText.value = ''
    officialIconUrl.value = ''
  }
}

// Predefined recommendations data
const predefinedWebsites: Record<string, { name: string; desc: string; url: string; iconText?: string; symbol?: string; category: string }[]> = {
  '热门': [
    { name: '添加图标', desc: '添加到桌面后，可以通过此图标快速打开添加图标功能', url: '', symbol: 'add', category: '热门' },
    { name: '书签', desc: '快速打开浏览器书签管理', url: 'chrome://bookmarks/', symbol: 'bookmarks', category: '热门' },
    { name: '组件商城', desc: '添加至桌面后，快速打开iTab组件商店', url: '', symbol: 'storefront', category: '热门' },
    { name: '历史记录', desc: '快速打开浏览器历史记录', url: 'chrome://history/', symbol: 'history', category: '热门' },
    { name: '下载管理', desc: '快速打开浏览器的下载管理', url: 'chrome://downloads/', symbol: 'download', category: '热门' },
    { name: '设置', desc: 'iTab设置，iTab设置的快捷访问图标', url: '', symbol: 'settings', category: '热门' },
    { name: '扩展管理', desc: '浏览器扩展中心', url: 'chrome://extensions/', symbol: 'extension', category: '热门' },
    { name: '抖音', desc: '抖音-记录美好生活', url: 'https://www.douyin.com/', iconText: '音', category: '热门' },
    { name: '哔哩哔哩', desc: 'bilibili是国内知名的视频弹幕网站', url: 'https://www.bilibili.com/', iconText: 'B', category: '热门' },
    { name: '腾讯视频', desc: '腾讯视频致力于打造中国领先的在线视频媒体平台', url: 'https://v.qq.com/', iconText: '腾', category: '热门' },
    { name: 'DeepSeek', desc: '智能 AI 助手，解答疑问与创作支持', url: 'https://chat.deepseek.com/', iconText: 'D', category: '热门' },
    { name: 'YouTube', desc: 'YouTube', url: 'https://www.youtube.com/', iconText: 'Y', category: '热门' },
  ],
  'AI': [
    { name: 'ChatGPT', desc: 'OpenAI 旗下自然语言处理工具', url: 'https://chatgpt.com/', symbol: 'smart_toy', category: 'AI' },
    { name: 'DeepSeek', desc: '探索未知的 AI 智能助手', url: 'https://chat.deepseek.com/', iconText: 'D', category: 'AI' },
    { name: 'Claude', desc: 'Anthropic 开发的下一代 AI 助手', url: 'https://claude.ai/', iconText: 'C', category: 'AI' },
    { name: 'Kimi', desc: '支持超长文本的智能助手', url: 'https://kimi.moonshot.cn/', iconText: 'K', category: 'AI' },
  ]
}

// Filtered list of websites based on selected category & search
const displayedWebsites = computed(() => {
  const list = predefinedWebsites[selectedCategory.value] || []
  if (!searchQuery.value) return list
  return list.filter(item =>
    item.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    item.desc.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

function handleAddWebsite(item: typeof predefinedWebsites['热门'][0]) {
  if (!item.url) return
  emit('add-link', {
    label: item.name,
    url: item.url,
    iconText: item.iconText,
    symbol: item.symbol
  })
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
        <!-- Close button top-right -->
        <button class="modal-close-btn" type="button" @click="emit('close')">
          <span class="material-symbols-outlined">close</span>
        </button>

        <!-- Left Sidebar Navigation -->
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

        <!-- Main Content Area -->
        <main class="modal-content-area">
          
          <!-- Category 1: Web Navigation -->
          <template v-if="activeSidebarTab === 'nav'">
            <!-- Top search and select tools -->
            <header class="content-header">
              <div class="search-box-wrapper">
                <span class="material-symbols-outlined search-icon">search</span>
                <input 
                  v-model="searchQuery" 
                  type="text" 
                  placeholder="输入并搜索..." 
                  class="modal-search-input"
                />
              </div>
              <div class="target-tab-indicator">
                添加到：<span class="tab-highlight">{{ activeTabName }}</span>
              </div>
            </header>

            <!-- Horizontal Categories -->
            <nav class="categories-bar">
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

            <!-- Cards Grid -->
            <div class="cards-scroll-container">
              <div class="cards-grid">
                <div v-for="item in displayedWebsites" :key="item.name" class="website-card">
                  <div class="card-left">
                    <span 
                      class="card-icon"
                      :class="{ 'has-bg': !item.symbol }"
                    >
                      <span v-if="item.symbol" class="material-symbols-outlined">{{ item.symbol }}</span>
                      <span v-else class="card-icon-text">{{ item.iconText }}</span>
                    </span>
                    <div class="card-info">
                      <h4 class="card-title">{{ item.name }}</h4>
                      <p class="card-desc">{{ item.desc }}</p>
                    </div>
                  </div>
                  <button 
                    class="card-add-btn" 
                    type="button" 
                    :disabled="!item.url"
                    @click="handleAddWebsite(item)"
                  >
                    添加
                  </button>
                </div>
                <div v-if="displayedWebsites.length === 0" class="empty-state">
                  暂无相关推荐，建议使用侧边栏「自定义图标」来手动创建
                </div>
              </div>
            </div>
          </template>

          <!-- Category 2: Custom Site -->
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
                    <button class="fetch-btn" type="button" @click="handleFetchIcon" :disabled="isFetchingIcon">
                      {{ isFetchingIcon ? '获取中...' : '获取图标' }}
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
                    <div class="preview-option-card" :class="{ selected: iconType === 'text' }" @click="iconType = 'text'">
                      <div class="preview-box text-preview" :style="{ background: selectedColor }">
                        {{ computedIconText }}
                      </div>
                      <span class="preview-label">文字图标</span>
                      <span v-if="iconType === 'text'" class="checkmark-badge">✓</span>
                    </div>

                    <div v-if="officialIconUrl" class="preview-option-card" :class="{ selected: iconType === 'official' }" @click="iconType = 'official'">
                      <div class="preview-box official-preview" :style="{ background: selectedColor, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }">
                        <img :src="officialIconUrl" alt="官方图标" style="max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: none;" />
                      </div>
                      <span class="preview-label">官方图标</span>
                      <span v-if="iconType === 'official'" class="checkmark-badge">✓</span>
                    </div>

                    <div class="preview-option-card upload-trigger" :class="{ selected: iconType === 'image' }" @click="iconType = 'image'">
                      <div class="preview-box upload-box">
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

          <!-- Category 3: Widgets (Placeholder) -->
          <template v-else>
            <div class="widgets-list-view">
              <button
                v-for="widget in widgetDefinitions"
                :key="widget.id"
                class="widget-card"
                type="button"
                @click="handleAddWidget(widget.id)"
              >
                <span class="material-symbols-outlined widget-card-icon">{{ widget.icon }}</span>
                <span class="widget-card-copy">
                  <span class="widget-card-title">{{ widget.title }}</span>
                  <span class="widget-card-desc">{{ widget.description }}</span>
                </span>
                <span class="material-symbols-outlined widget-card-action">add</span>
              </button>
            </div>
          </template>

        </main>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-container {
  position: relative;
  width: min(960px, 92vw);
  height: min(580px, 85vh);
  background: rgba(26, 32, 44, 0.72);
  backdrop-filter: blur(40px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  box-shadow: 
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 24px 64px rgba(0, 0, 0, 0.5);
  display: grid;
  grid-template-columns: 160px 1fr;
  overflow: hidden;
  color: #f3f4f6;
}

.modal-close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  z-index: 10;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 150ms ease, color 150ms ease;
}

.modal-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.modal-sidebar {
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

.modal-content-area {
  padding: 24px;
  display: flex;
  flex-direction: column;
  min-height: 0; /* Important for flex child height calculations */
}

/* Navigation Style */
.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 16px;
}

.search-box-wrapper {
  position: relative;
  flex: 1;
  max-width: 320px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.35);
  font-size: 20px;
}

.modal-search-input {
  width: 100%;
  padding: 8px 12px 8px 38px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 999px;
  color: #fff;
  outline: none;
  font-size: 13px;
  transition: all 180ms ease;
}

.modal-search-input:focus {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.2);
}

.target-tab-indicator {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.tab-highlight {
  color: #a0d0cb;
  font-weight: 600;
}

/* Horizontal Categories */
.categories-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 8px;
  margin-bottom: 16px;
  scrollbar-width: none;
}

.categories-bar::-webkit-scrollbar {
  display: none;
}

.category-btn {
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 150ms ease;
}

.category-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.category-btn.active {
  background: #3b82f6;
  border-color: #2563eb;
  color: #fff;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

/* Cards layout */
.cards-scroll-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.website-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  transition: all 180ms ease;
}

.website-card:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.card-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.card-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.85);
  flex-shrink: 0;
}

.card-icon.has-bg {
  background: #3b82f6;
  font-weight: 700;
  font-size: 14px;
}

.card-icon-text {
  font-size: 14px;
  font-weight: 800;
}

.card-info {
  min-width: 0;
}

.card-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-desc {
  margin: 2px 0 0 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-add-btn {
  padding: 4px 10px;
  border: 0;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 150ms ease;
  margin-left: 8px;
}

.card-add-btn:hover:not(:disabled) {
  background: #10b981;
  color: #fff;
}

.card-add-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Custom site designer styling */
.custom-icon-designer {
  max-width: 600px;
  margin: 10px auto 0;
  display: flex;
  flex-direction: column;
}

.designer-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.designer-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.row-label {
  width: 70px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.65);
  font-weight: 500;
  flex-shrink: 0;
}

.input-container, .input-with-action {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 0 14px;
  height: 42px;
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
  padding: 6px 12px;
  border-radius: 8px;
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
  gap: 8px;
  flex: 1;
}

.color-swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 150ms ease, border-color 150ms ease;
}

.color-swatch:hover {
  transform: scale(1.15);
}

.color-swatch.active {
  border-color: #fff;
  transform: scale(1.1);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

/* Icon Text input restriction */
.icon-text-input-wrap {
  max-width: 140px;
}

/* Preview Area */
.select-preview-row {
  margin-top: 8px;
  padding-left: 86px; /* Offset the width of label + gap */
}

.previews-group {
  display: flex;
  gap: 16px;
}

.preview-option-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
}

.preview-box {
  width: 72px;
  height: 72px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
  transition: border 150ms ease;
}

.preview-option-card.selected .preview-box {
  outline: 2px solid #fff;
  outline-offset: 3px;
}

.upload-box {
  background: rgba(255, 255, 255, 0.08);
  border: 2px dashed rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.4);
}

.upload-box:hover {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.7);
}

.preview-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 8px;
  text-align: center;
}

.checkmark-badge {
  position: absolute;
  right: -2px;
  bottom: 22px;
  background: #3b82f6;
  color: #fff;
  font-size: 10px;
  font-weight: bold;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #fff;
}

/* Actions */
.submit-actions-row {
  margin-top: 14px;
  padding-left: 86px;
  gap: 12px;
}

.designer-btn {
  height: 38px;
  padding: 0 24px;
  border: 0;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 180ms ease;
}

.save-btn {
  background: #3b82f6;
  color: #fff;
}

.save-btn:hover:not(:disabled) {
  background: #2563eb;
}

.continue-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.9);
}

.continue-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.designer-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Widgets center */
.widgets-list-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 10px;
}

.widget-card {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 24px;
  align-items: center;
  gap: 12px;
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
  cursor: pointer;
  text-align: left;
  transition: background 150ms ease, border-color 150ms ease;
}

.widget-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.12);
}

.widget-card-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 10px;
  background: rgba(160, 208, 203, 0.16);
  color: #a0d0cb;
  font-size: 24px;
}

.widget-card-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}

.widget-card-title {
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-card-desc {
  overflow: hidden;
  color: rgba(255, 255, 255, 0.48);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-card-action {
  color: rgba(255, 255, 255, 0.55);
  font-size: 20px;
}

.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 250ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
