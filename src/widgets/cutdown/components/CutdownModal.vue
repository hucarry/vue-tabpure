<script setup lang="ts">
import { ref, computed } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { useCutdownEngine } from '../composables/useCutdownEngine'
import {
  PRESET_TEMPLATES,
  formatDateYMD,
  calculateCutdownStats,
} from '../composables/useCutdownEngine'
import type {
  CutdownCategory,
  IllustrationType,
  ThemeType,
  CountMode,
  RepeatType,
  CutdownItem,
} from '../types'
import CutdownIllustration from './CutdownIllustration.vue'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useCutdownEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  items,
  settings,
  activeItem,
  addItem,
  updateItem,
  removeItem,
  setActiveItem,
  resetToDefaults,
} = props.engine

// 导航 Tab
const activeTab = ref<'list' | 'edit' | 'milestones'>('list')
const selectedCategory = ref<'all' | CutdownCategory>('all')

// 编辑/新建表单状态
const editingId = ref<string | null>(null)
const formTitle = ref('')
const formCategory = ref<CutdownCategory>('love')
const formDate = ref(formatDateYMD(new Date()))
const formCountMode = ref<CountMode>('countup')
const formRepeat = ref<RepeatType>('yearly')
const formTheme = ref<ThemeType>('rose')
const formIllustration = ref<IllustrationType>('love-heart')
const formNotes = ref('')

// 分类筛选列表
const categoryFilters: { label: string; value: 'all' | CutdownCategory; icon: string }[] = [
  { label: '全部事件', value: 'all', icon: 'grid_view' },
  { label: '恋爱天数', value: 'love', icon: 'favorite' },
  { label: '考试倒计时', value: 'exam', icon: 'school' },
  { label: '特殊纪念日', value: 'special', icon: 'cake' },
  { label: '自定义', value: 'custom', icon: 'schedule' },
]

// 过滤后的事件列表
const filteredItems = computed(() => {
  if (selectedCategory.value === 'all') return items.value
  return items.value.filter((i) => i.category === selectedCategory.value)
})

// 可用插图列表定义
const illustrationOptions: {
  category: CutdownCategory
  items: { id: IllustrationType; label: string }[]
}[] = [
  {
    category: 'love',
    items: [
      { id: 'love-heart', label: '双心相印' },
      { id: 'love-couple', label: '牵手漫步' },
      { id: 'love-bouquet', label: '浪漫花束' },
      { id: 'love-ring', label: '誓言钻戒' },
    ],
  },
  {
    category: 'exam',
    items: [
      { id: 'exam-study', label: '挑灯夜读' },
      { id: 'exam-grad', label: '学士帽' },
      { id: 'exam-rocket', label: '一飞冲天' },
      { id: 'exam-target', label: '满分靶心' },
    ],
  },
  {
    category: 'special',
    items: [
      { id: 'special-cake', label: '生日蛋糕' },
      { id: 'special-gift', label: '惊喜礼盒' },
      { id: 'special-balloon', label: '欢庆气球' },
      { id: 'special-star', label: '荣耀金星' },
    ],
  },
  {
    category: 'custom',
    items: [
      { id: 'custom-hourglass', label: '流光沙漏' },
      { id: 'custom-compass', label: '人生罗盘' },
      { id: 'custom-calendar', label: '日历翻页' },
    ],
  },
]

// 主题颜色选项
const themeOptions: { id: ThemeType; label: string; bg: string }[] = [
  { id: 'rose', label: '浪漫玫瑰粉', bg: 'linear-gradient(135deg, #ff758c 0%, #ff4b2b 100%)' },
  { id: 'sunset', label: '落日暖橘', bg: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)' },
  { id: 'blue', label: '深邃智慧蓝', bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' },
  { id: 'cyan', label: '青空天蓝', bg: 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)' },
  { id: 'emerald', label: '青葱成长绿', bg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)' },
  { id: 'purple', label: '梦幻极光紫', bg: 'linear-gradient(135deg, #a855f7 0%, #6b21a8 100%)' },
  { id: 'amber', label: '璀璨暖金', bg: 'linear-gradient(135deg, #facc15 0%, #d97706 100%)' },
  { id: 'dark', label: '极简暗夜', bg: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)' },
]

// 实时表单预览计算
const formPreviewStats = computed(() => {
  const mockItem: CutdownItem = {
    id: editingId.value || 'preview',
    title: formTitle.value || '事件名称预览',
    category: formCategory.value,
    targetDate: formDate.value,
    countMode: formCountMode.value,
    repeat: formRepeat.value,
    theme: formTheme.value,
    illustration: formIllustration.value,
    notes: formNotes.value,
    createdAt: Date.now(),
  }
  return calculateCutdownStats(mockItem)
})

// 当切换分类时，自动联动插图和计数默认模式
function handleCategoryChange(cat: CutdownCategory) {
  formCategory.value = cat
  if (cat === 'love') {
    formIllustration.value = 'love-heart'
    formTheme.value = 'rose'
    formCountMode.value = 'countup'
    formRepeat.value = 'yearly'
  } else if (cat === 'exam') {
    formIllustration.value = 'exam-study'
    formTheme.value = 'blue'
    formCountMode.value = 'countdown'
    formRepeat.value = 'none'
  } else if (cat === 'special') {
    formIllustration.value = 'special-cake'
    formTheme.value = 'amber'
    formCountMode.value = 'countdown'
    formRepeat.value = 'yearly'
  } else {
    formIllustration.value = 'custom-hourglass'
    formTheme.value = 'purple'
    formCountMode.value = 'auto'
    formRepeat.value = 'none'
  }
}

// 快速应用预设模板
function applyPreset(preset: (typeof PRESET_TEMPLATES)[number]) {
  const target = new Date()
  target.setDate(target.getDate() + preset.dateOffsetDays)

  formTitle.value = preset.title
  formCategory.value = preset.category
  formDate.value = formatDateYMD(target)
  formCountMode.value = preset.countMode
  formRepeat.value = preset.repeat
  formTheme.value = preset.theme
  formIllustration.value = preset.illustration
  formNotes.value = preset.notes
}

// 开始新建事件
function startCreate() {
  editingId.value = null
  formTitle.value = ''
  handleCategoryChange('love')
  activeTab.value = 'edit'
}

// 开始编辑事件
function startEdit(item: CutdownItem) {
  editingId.value = item.id
  formTitle.value = item.title
  formCategory.value = item.category
  formDate.value = item.targetDate
  formCountMode.value = item.countMode
  formRepeat.value = item.repeat
  formTheme.value = item.theme
  formIllustration.value = item.illustration
  formNotes.value = item.notes || ''
  activeTab.value = 'edit'
}

// 提交表单保存
function handleSubmit() {
  if (!formTitle.value.trim()) return

  if (editingId.value) {
    updateItem(editingId.value, {
      title: formTitle.value.trim(),
      category: formCategory.value,
      targetDate: formDate.value,
      countMode: formCountMode.value,
      repeat: formRepeat.value,
      theme: formTheme.value,
      illustration: formIllustration.value,
      notes: formNotes.value.trim(),
    })
  } else {
    addItem({
      title: formTitle.value.trim(),
      category: formCategory.value,
      targetDate: formDate.value,
      countMode: formCountMode.value,
      repeat: formRepeat.value,
      theme: formTheme.value,
      illustration: formIllustration.value,
      notes: formNotes.value.trim(),
    })
  }
  activeTab.value = 'list'
}
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="倒计时与纪念日 · 记录美好时光"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <div class="cutdown-modal-root">
      <!-- 顶部 Tab 导航栏 -->
      <nav class="modal-tabs-header">
        <div class="tab-buttons">
          <button
            type="button"
            class="tab-btn"
            :class="{ active: activeTab === 'list' }"
            @click="activeTab = 'list'"
          >
            <span class="material-symbols-outlined tab-icon">event_note</span>
            <span>纪念日看板 ({{ items.length }})</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            :class="{ active: activeTab === 'edit' }"
            @click="editingId ? (activeTab = 'edit') : startCreate()"
          >
            <span class="material-symbols-outlined tab-icon">edit_calendar</span>
            <span>{{ editingId ? '编辑纪念日' : '新建纪念日' }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            :class="{ active: activeTab === 'milestones' }"
            @click="activeTab = 'milestones'"
          >
            <span class="material-symbols-outlined tab-icon">timeline</span>
            <span>时光里程碑</span>
          </button>
        </div>

        <button
          v-if="activeTab === 'list'"
          type="button"
          class="create-shortcut-btn"
          @click="startCreate"
        >
          <span class="material-symbols-outlined">add</span>
          <span>添加新事件</span>
        </button>
      </nav>

      <!-- TAB 1: 列表总览与当前展示切换 -->
      <div v-if="activeTab === 'list'" class="tab-pane pane-list">
        <!-- 分类筛选器 -->
        <div class="filter-bar">
          <div class="filter-chips">
            <button
              v-for="filter in categoryFilters"
              :key="filter.value"
              type="button"
              class="filter-chip"
              :class="{ active: selectedCategory === filter.value }"
              @click="selectedCategory = filter.value"
            >
              <span class="material-symbols-outlined chip-icon">{{ filter.icon }}</span>
              <span>{{ filter.label }}</span>
            </button>
          </div>
          <button
            type="button"
            class="reset-btn"
            title="恢复预设事件"
            @click="resetToDefaults"
          >
            <span class="material-symbols-outlined">restart_alt</span>
            <span>恢复默认</span>
          </button>
        </div>

        <!-- 空状态 -->
        <div v-if="filteredItems.length === 0" class="empty-state">
          <CutdownIllustration type="custom-calendar" :size="72" />
          <p>当前分类下暂无事件，快去添加一个吧~</p>
          <button type="button" class="btn-primary-small" @click="startCreate">
            立即创建
          </button>
        </div>

        <!-- 卡片网格 -->
        <div v-else class="cards-grid">
          <div
            v-for="item in filteredItems"
            :key="item.id"
            class="event-card"
            :class="[
              `theme-${item.theme}`,
              { 'is-active': settings.activeId === item.id || (!settings.activeId && activeItem.id === item.id) },
            ]"
          >
            <!-- 设为当前磁贴展示指示章 -->
            <div
              v-if="settings.activeId === item.id || (!settings.activeId && activeItem.id === item.id)"
              class="active-ribbon"
            >
              <span class="material-symbols-outlined">done</span>
              <span>磁贴展示中</span>
            </div>

            <div class="card-main">
              <!-- 左侧插画 -->
              <div class="illustration-wrap">
                <CutdownIllustration :type="item.illustration" :size="56" />
              </div>

              <!-- 中间内容 -->
              <div class="info-wrap">
                <div class="title-row">
                  <span class="category-badge">{{ calculateCutdownStats(item).categoryLabel }}</span>
                  <span class="item-title" :title="item.title">{{ item.title }}</span>
                  <span v-if="item.repeat === 'yearly'" class="repeat-tag" title="每年重复">每年</span>
                  <span v-else-if="item.repeat === 'monthly'" class="repeat-tag" title="每月重复">每月</span>
                </div>
                <div class="date-row">
                  <span class="date-text">目标: {{ calculateCutdownStats(item).formattedTargetDate }}</span>
                </div>
                <p v-if="item.notes" class="notes-text" :title="item.notes">
                  {{ item.notes }}
                </p>
              </div>

              <!-- 右侧天数状态 -->
              <div class="count-wrap">
                <span class="prefix-lbl">{{ calculateCutdownStats(item).prefix }}</span>
                <div class="days-display">
                  <span class="days-num">{{ calculateCutdownStats(item).diffDays }}</span>
                  <span class="days-unit">天</span>
                </div>
              </div>
            </div>

            <!-- 底部操作栏 -->
            <div class="card-footer">
              <button
                type="button"
                class="btn-footer set-active-btn"
                :class="{ 'already-active': settings.activeId === item.id }"
                @click="setActiveItem(item.id)"
              >
                <span class="material-symbols-outlined">{{ settings.activeId === item.id ? 'check_circle' : 'radio_button_unchecked' }}</span>
                <span>{{ settings.activeId === item.id ? '当前主磁贴' : '设为磁贴展示' }}</span>
              </button>

              <div class="footer-actions">
                <button
                  type="button"
                  class="action-icon-btn"
                  title="编辑事件"
                  @click="startEdit(item)"
                >
                  <span class="material-symbols-outlined">edit</span>
                </button>
                <button
                  type="button"
                  class="action-icon-btn del-btn"
                  title="删除事件"
                  @click="removeItem(item.id)"
                >
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: 新建 / 编辑事件 -->
      <div v-else-if="activeTab === 'edit'" class="tab-pane pane-edit">
        <div class="edit-layout">
          <!-- 左侧：表单与灵感预设 -->
          <div class="form-container">
            <!-- 预设灵感胶囊 -->
            <div class="presets-section">
              <span class="section-label">一键套用灵感模板：</span>
              <div class="preset-pills-scroll">
                <button
                  v-for="preset in PRESET_TEMPLATES"
                  :key="preset.title"
                  type="button"
                  class="preset-chip"
                  @click="applyPreset(preset)"
                >
                  {{ preset.title }}
                </button>
              </div>
            </div>

            <form class="custom-form" @submit.prevent="handleSubmit">
              <!-- 分类选择 -->
              <div class="form-group">
                <label class="form-label">事件类型</label>
                <div class="category-toggle-group">
                  <button
                    v-for="filter in categoryFilters.filter(f => f.value !== 'all')"
                    :key="filter.value"
                    type="button"
                    class="category-select-btn"
                    :class="{ active: formCategory === filter.value }"
                    @click="handleCategoryChange(filter.value as CutdownCategory)"
                  >
                    <span class="material-symbols-outlined btn-icon">{{ filter.icon }}</span>
                    <span>{{ filter.label }}</span>
                  </button>
                </div>
              </div>

              <!-- 标题与目标日期 -->
              <div class="form-row">
                <div class="form-group flex-2">
                  <label class="form-label">事件名称</label>
                  <input
                    v-model="formTitle"
                    type="text"
                    placeholder="例如：恋爱纪念日、全国高考、我的生日"
                    class="text-input"
                    required
                  />
                </div>
                <div class="form-group flex-1">
                  <label class="form-label">目标日期</label>
                  <input
                    v-model="formDate"
                    type="date"
                    class="text-input date-input"
                    required
                  />
                </div>
              </div>

              <!-- 计数模式与重复周期 -->
              <div class="form-row">
                <div class="form-group flex-1">
                  <label class="form-label">计数规则</label>
                  <select v-model="formCountMode" class="text-input select-input">
                    <option value="countup">累计日 (已过去 / 已相恋多少天)</option>
                    <option value="countdown">倒数日 (距离目标还有多少天)</option>
                    <option value="auto">自动 (根据目标日期智能判断)</option>
                  </select>
                </div>
                <div class="form-group flex-1">
                  <label class="form-label">重复周期</label>
                  <select v-model="formRepeat" class="text-input select-input">
                    <option value="none">不重复 (单次)</option>
                    <option value="yearly">每年重复 (如生日/恋爱纪念日)</option>
                    <option value="monthly">每月重复 (如发薪日/每月纪念)</option>
                  </select>
                </div>
              </div>

              <!-- 插图选择 -->
              <div class="form-group">
                <label class="form-label">对应主题插图</label>
                <div class="illustrations-picker-grid">
                  <template v-for="group in illustrationOptions" :key="group.category">
                    <button
                      v-for="illu in group.items"
                      :key="illu.id"
                      type="button"
                      class="illustration-picker-item"
                      :class="{ active: formIllustration === illu.id }"
                      @click="formIllustration = illu.id"
                    >
                      <CutdownIllustration :type="illu.id" :size="36" />
                      <span class="illu-label">{{ illu.label }}</span>
                    </button>
                  </template>
                </div>
              </div>

              <!-- 主题配色 -->
              <div class="form-group">
                <label class="form-label">卡片主题配色</label>
                <div class="themes-picker-row">
                  <button
                    v-for="th in themeOptions"
                    :key="th.id"
                    type="button"
                    class="theme-color-dot"
                    :class="{ active: formTheme === th.id }"
                    :style="{ background: th.bg }"
                    :title="th.label"
                    @click="formTheme = th.id"
                  ></button>
                </div>
              </div>

              <!-- 备注/寄语 -->
              <div class="form-group">
                <label class="form-label">备忘寄语 / 鼓励语 (可选)</label>
                <input
                  v-model="formNotes"
                  type="text"
                  placeholder="例如：遇见你，是所有故事的美好开端 ✨"
                  class="text-input"
                />
              </div>

              <!-- 操作按钮 -->
              <div class="form-actions-row">
                <button type="button" class="btn-cancel" @click="activeTab = 'list'">
                  取消
                </button>
                <button type="submit" class="btn-submit" :disabled="!formTitle.trim()">
                  <span class="material-symbols-outlined">save</span>
                  <span>{{ editingId ? '保存修改' : '立即创建' }}</span>
                </button>
              </div>
            </form>
          </div>

          <!-- 右侧：实时外观预览卡片 -->
          <div class="preview-container">
            <h4 class="preview-title">实时卡片效果预览</h4>
            <div class="preview-card-wrap" :class="[`theme-${formTheme}`]">
              <div class="preview-header">
                <span class="category-chip">{{ formPreviewStats.categoryLabel }}</span>
                <span v-if="formRepeat !== 'none'" class="repeat-chip">{{ formRepeat === 'yearly' ? '每年重复' : '每月重复' }}</span>
              </div>
              <div class="preview-center">
                <CutdownIllustration :type="formIllustration" :size="80" />
                <div class="preview-digits-box">
                  <span class="preview-prefix">{{ formPreviewStats.prefix }}</span>
                  <div class="digits-row">
                    <span class="digits-number">{{ formPreviewStats.diffDays }}</span>
                    <span class="digits-unit">天</span>
                  </div>
                </div>
              </div>
              <div class="preview-footer">
                <h3 class="preview-event-name">{{ formTitle || '纪念日标题' }}</h3>
                <span class="preview-date-str">目标: {{ formPreviewStats.formattedTargetDate }}</span>
                <p v-if="formNotes" class="preview-notes-str">{{ formNotes }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: 时光里程碑与足迹 -->
      <div v-else-if="activeTab === 'milestones'" class="tab-pane pane-milestones">
        <div class="milestones-hero">
          <div class="active-item-summary">
            <CutdownIllustration :type="activeItem.illustration" :size="64" />
            <div class="summary-text">
              <span class="cur-tag">当前聚焦：{{ activeItem.title }}</span>
              <h2 class="cur-title">
                {{ activeItem.category === 'love' ? '已相爱' : '已记录' }}
                <span class="highlight-days">{{ calculateCutdownStats(activeItem).diffDays }}</span> 天
              </h2>
              <p class="cur-date">始于 {{ calculateCutdownStats(activeItem).formattedTargetDate }}</p>
            </div>
          </div>
        </div>

        <div class="milestones-timeline-section">
          <h3 class="section-title">
            <span class="material-symbols-outlined">auto_awesome</span>
            <span>时光里程碑预测与达成</span>
          </h3>

          <div v-if="calculateCutdownStats(activeItem).nextMilestones.length === 0" class="empty-milestones">
            <p>该事件类型暂无固定天数里程碑。可在「编辑」中切换为恋爱天数或累计日模式体验里程碑功能。</p>
          </div>

          <div v-else class="timeline-grid">
            <div
              v-for="ms in calculateCutdownStats(activeItem).nextMilestones"
              :key="ms.label"
              class="timeline-card"
              :class="{ 'is-achieved': ms.isAchieved }"
            >
              <div class="milestone-badge-icon">
                <span class="material-symbols-outlined">
                  {{ ms.isAchieved ? 'verified' : 'hourglass_top' }}
                </span>
              </div>
              <div class="milestone-info">
                <span class="milestone-label">{{ ms.label }}</span>
                <span class="milestone-date">{{ ms.targetDateStr }}</span>
              </div>
              <div class="milestone-status">
                <span v-if="ms.isAchieved" class="achieved-tag">已达成 🎉</span>
                <span v-else class="pending-tag">还剩 {{ ms.daysDiff }} 天</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.cutdown-modal-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  box-sizing: border-box;
  background: #f8fafc;
  color: #1e293b;
}

/* 顶部 Tab 导航 */
.modal-tabs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: #ffffff;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.tab-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 999px;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 180ms ease;
}

.tab-btn:hover {
  color: #0f172a;
  background: rgba(0, 0, 0, 0.04);
}

.tab-btn.active {
  color: #e11d48;
  background: rgba(225, 29, 72, 0.1);
  border-color: rgba(225, 29, 72, 0.2);
  font-weight: 600;
}

.tab-icon {
  font-size: 18px;
}

.create-shortcut-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #e11d48 0%, #be123c 100%);
  border: none;
  border-radius: 999px;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 16px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.3);
  transition: all 150ms ease;
}

.create-shortcut-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(225, 29, 72, 0.4);
}

/* 面板内容主体 */
.tab-pane {
  flex: 1;
  padding: 20px 24px;
  overflow-y: auto;
  min-height: 0;
  box-sizing: border-box;
}

/* ================= TAB 1: 列表与看板 ================= */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.filter-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  font-size: 12px;
  color: #475569;
  cursor: pointer;
  transition: all 150ms ease;
}

.filter-chip.active {
  background: #e11d48;
  border-color: #e11d48;
  color: #ffffff;
  font-weight: 600;
}

.chip-icon {
  font-size: 15px;
}

.reset-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 8px;
}

.reset-btn:hover {
  color: #e11d48;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #94a3b8;
  gap: 12px;
}

.btn-primary-small {
  background: #e11d48;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 8px 18px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
}

.event-card {
  position: relative;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  transition: all 200ms ease;
}

.event-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.event-card.is-active {
  border-color: #e11d48;
  box-shadow: 0 6px 20px rgba(225, 29, 72, 0.15);
}

.active-ribbon {
  position: absolute;
  top: 10px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  font-weight: 600;
  color: #e11d48;
  background: rgba(225, 29, 72, 0.1);
  padding: 3px 8px;
  border-radius: 999px;
}

.active-ribbon span {
  font-size: 13px;
}

.card-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.illustration-wrap {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.03);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.info-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.category-badge {
  font-size: 10px;
  font-weight: 600;
  color: #e11d48;
  background: rgba(225, 29, 72, 0.08);
  padding: 2px 6px;
  border-radius: 4px;
  white-space: nowrap;
}

.repeat-tag {
  font-size: 10px;
  color: #3b82f6;
  background: #eff6ff;
  padding: 1px 5px;
  border-radius: 4px;
}

.item-title {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.date-row {
  font-size: 11px;
  color: #64748b;
}

.notes-text {
  font-size: 11px;
  color: #94a3b8;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.count-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
}

.prefix-lbl {
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
}

.days-display {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.days-num {
  font-size: 24px;
  font-weight: 900;
  color: #e11d48;
  font-family: monospace;
}

.days-unit {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
}

.set-active-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #475569;
  cursor: pointer;
  transition: all 150ms;
}

.set-active-btn:hover {
  background: #f8fafc;
  color: #0f172a;
}

.set-active-btn.already-active {
  color: #e11d48;
  border-color: rgba(225, 29, 72, 0.3);
  background: rgba(225, 29, 72, 0.05);
}

.set-active-btn span {
  font-size: 14px;
}

.footer-actions {
  display: flex;
  gap: 6px;
}

.action-icon-btn {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms;
}

.action-icon-btn:hover {
  background: #f1f5f9;
  color: #1e293b;
}

.action-icon-btn.del-btn:hover {
  color: #ef4444;
  background: #fee2e2;
}

/* ================= TAB 2: 编辑 / 新建 ================= */
.edit-layout {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 24px;
  align-items: start;
}

.form-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.presets-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.section-label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

.preset-pills-scroll {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.preset-chip {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 11px;
  color: #475569;
  white-space: nowrap;
  cursor: pointer;
  transition: all 150ms;
}

.preset-chip:hover {
  background: #f1f5f9;
  color: #e11d48;
  border-color: #e11d48;
}

.custom-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: #ffffff;
  padding: 18px;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-row {
  display: flex;
  gap: 12px;
}

.flex-1 { flex: 1; }
.flex-2 { flex: 2; }

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}

.text-input {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  color: #1e293b;
  outline: none;
  transition: all 150ms;
}

.text-input:focus {
  border-color: #e11d48;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.1);
}

.category-toggle-group {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.category-select-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 0;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  color: #475569;
  cursor: pointer;
  transition: all 150ms;
}

.category-select-btn.active {
  background: rgba(225, 29, 72, 0.1);
  border-color: #e11d48;
  color: #e11d48;
  font-weight: 600;
}

.illustrations-picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  gap: 6px;
  max-height: 140px;
  overflow-y: auto;
  padding: 4px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.illustration-picker-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px 4px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  gap: 2px;
  transition: all 150ms;
}

.illustration-picker-item.active {
  border-color: #e11d48;
  background: rgba(225, 29, 72, 0.08);
}

.illu-label {
  font-size: 9px;
  color: #64748b;
  text-align: center;
}

.themes-picker-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.theme-color-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1px #cbd5e1;
  cursor: pointer;
  transition: transform 150ms;
}

.theme-color-dot.active {
  transform: scale(1.2);
  box-shadow: 0 0 0 2px #e11d48;
}

.form-actions-row {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.btn-cancel {
  flex: 1;
  padding: 10px;
  background: #f1f5f9;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
}

.btn-submit {
  flex: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  background: linear-gradient(135deg, #e11d48 0%, #be123c 100%);
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.3);
}

.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 预览卡片容器 */
.preview-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview-title {
  font-size: 13px;
  font-weight: 700;
  color: #334155;
  margin: 0;
}

.preview-card-wrap {
  width: 100%;
  aspect-ratio: 1 / 1;
  max-width: 320px;
  border-radius: 24px;
  padding: 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #ffffff;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.2);
  user-select: none;
  position: relative;
  overflow: hidden;
}

/* 主题渐变样式 */
.theme-rose { background: linear-gradient(135deg, #ff758c 0%, #ff4b2b 100%); }
.theme-sunset { background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); }
.theme-blue { background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); }
.theme-cyan { background: linear-gradient(135deg, #06b6d4 0%, #0284c7 100%); }
.theme-emerald { background: linear-gradient(135deg, #10b981 0%, #047857 100%); }
.theme-purple { background: linear-gradient(135deg, #a855f7 0%, #6b21a8 100%); }
.theme-amber { background: linear-gradient(135deg, #facc15 0%, #d97706 100%); }
.theme-dark { background: linear-gradient(135deg, #334155 0%, #0f172a 100%); }

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-chip, .repeat-chip {
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  backdrop-filter: blur(8px);
}

.preview-center {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 8px 0;
}

.preview-digits-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-prefix {
  font-size: 13px;
  opacity: 0.85;
}

.digits-row {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.digits-number {
  font-size: 42px;
  font-weight: 900;
  font-family: monospace;
  line-height: 1;
}

.digits-unit {
  font-size: 14px;
  font-weight: 600;
}

.preview-footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.preview-event-name {
  font-size: 16px;
  font-weight: 800;
  margin: 0;
}

.preview-date-str {
  font-size: 11px;
  opacity: 0.75;
}

.preview-notes-str {
  font-size: 11px;
  opacity: 0.85;
  margin: 2px 0 0;
}

/* ================= TAB 3: 时光里程碑 ================= */
.milestones-hero {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
}

.active-item-summary {
  display: flex;
  align-items: center;
  gap: 16px;
}

.cur-tag {
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
}

.cur-title {
  font-size: 22px;
  font-weight: 800;
  margin: 4px 0;
  color: #0f172a;
}

.highlight-days {
  color: #e11d48;
  font-family: monospace;
  font-size: 28px;
}

.cur-date {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 14px;
}

.timeline-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.timeline-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 16px;
  transition: all 150ms;
}

.timeline-card.is-achieved {
  background: #fff1f2;
  border-color: #fecdd3;
}

.milestone-badge-icon {
  color: #94a3b8;
  display: flex;
  align-items: center;
}

.timeline-card.is-achieved .milestone-badge-icon {
  color: #e11d48;
}

.milestone-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.milestone-label {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
}

.milestone-date {
  font-size: 11px;
  color: #94a3b8;
}

.achieved-tag {
  font-size: 11px;
  font-weight: 700;
  color: #e11d48;
}

.pending-tag {
  font-size: 11px;
  font-weight: 600;
  color: #3b82f6;
}

.empty-milestones {
  padding: 40px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}
</style>
