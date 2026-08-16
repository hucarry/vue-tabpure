<script setup lang="ts">
import { ref } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import { languages } from '../types'
import type { useTranslatorEngine } from '../composables/useTranslatorEngine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useTranslatorEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  sourceText,
  targetText,
  sourceLang,
  targetLang,
  isTranslating,
  isRecording,
  historyList,
  glossaryList,
  swapLanguages,
  handleCopy,
  handleClear,
  handleSpeak,
  handleVoiceInput,
  addGlossaryItem,
  deleteGlossaryItem,
} = props.engine

const activeTab = ref<'translate' | 'glossary' | 'history'>('translate')

const glossaryForm = ref({
  sourceText: '',
  targetText: '',
  sourceLang: 'zh',
  targetLang: 'en',
})

function submitGlossary() {
  if (!glossaryForm.value.sourceText || !glossaryForm.value.targetText) return
  addGlossaryItem(
    glossaryForm.value.sourceText,
    glossaryForm.value.targetText,
    glossaryForm.value.sourceLang,
    glossaryForm.value.targetLang
  )
  glossaryForm.value.sourceText = ''
  glossaryForm.value.targetText = ''
}
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="在线翻译"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <template #header>
      <div class="modal-header-left">
        <span class="material-symbols-outlined header-brand-icon">translate</span>
        <h2>智能翻译面板</h2>
      </div>
    </template>

    <nav class="modal-tabs">
      <button
        class="tab-link"
        :class="{ active: activeTab === 'translate' }"
        type="button"
        @click="activeTab = 'translate'"
      >
        <span class="material-symbols-outlined">g_translate</span>
        <span>全文翻译</span>
      </button>
      <button
        class="tab-link"
        :class="{ active: activeTab === 'glossary' }"
        type="button"
        @click="activeTab = 'glossary'"
      >
        <span class="material-symbols-outlined">book</span>
        <span>自定义词汇 ({{ glossaryList.length }})</span>
      </button>
      <button
        class="tab-link"
        :class="{ active: activeTab === 'history' }"
        type="button"
        @click="activeTab = 'history'"
      >
        <span class="material-symbols-outlined">history</span>
        <span>历史记录 ({{ historyList.length }})</span>
      </button>
    </nav>

    <main class="modal-main-content">
      <!-- TAB 1: Translate -->
      <div v-if="activeTab === 'translate'" class="translate-tab-layout">
        <div class="translate-columns">
          <!-- Source Box -->
          <div class="col-box">
            <div class="box-header">
              <span class="box-header-title">源语言</span>
              <select v-model="sourceLang" class="modal-lang-select">
                <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                  {{ lang.name }}
                </option>
              </select>
            </div>
            <div class="box-body">
              <textarea
                v-model="sourceText"
                placeholder="输入需要翻译的内容..."
                class="modal-textarea"
                maxlength="1000"
              ></textarea>
            </div>
            <div class="box-footer">
              <span>{{ sourceText.length }}/1000 字</span>
              <div class="box-actions">
                <button
                  class="btn-box-action"
                  :class="{ active: isRecording }"
                  type="button"
                  title="语音输入"
                  @click="handleVoiceInput"
                >
                  <span class="material-symbols-outlined">{{
                    isRecording ? 'graphic_eq' : 'mic'
                  }}</span>
                </button>
                <button
                  v-if="sourceText"
                  class="btn-box-action"
                  type="button"
                  title="复制"
                  @click="handleCopy(sourceText)"
                >
                  <span class="material-symbols-outlined">content_copy</span>
                </button>
                <button
                  v-if="sourceText"
                  class="btn-box-action"
                  type="button"
                  title="清除"
                  @click="handleClear"
                >
                  <span class="material-symbols-outlined">clear</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Swap column separator -->
          <div class="swap-col">
            <button
              class="circle-swap-btn"
              type="button"
              title="切换语言"
              @click="swapLanguages"
            >
              <span class="material-symbols-outlined">swap_horiz</span>
            </button>
          </div>

          <!-- Target Box -->
          <div class="col-box bg-slate-50">
            <div class="box-header">
              <span class="box-header-title">翻译结果</span>
              <select v-model="targetLang" class="modal-lang-select">
                <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                  {{ lang.name }}
                </option>
              </select>
            </div>
            <div class="box-body position-relative">
              <div v-if="isTranslating" class="loader-dots centered-loader">
                <span></span><span></span><span></span>
              </div>
              <div v-else class="modal-result-view">
                {{ targetText || '等待翻译...' }}
              </div>
            </div>
            <div class="box-footer justify-end">
              <div v-if="targetText && !isTranslating" class="box-actions">
                <button
                  class="btn-box-action"
                  type="button"
                  title="朗读"
                  @click="handleSpeak(targetText, targetLang)"
                >
                  <span class="material-symbols-outlined">volume_up</span>
                </button>
                <button
                  class="btn-box-action"
                  type="button"
                  title="复制结果"
                  @click="handleCopy(targetText)"
                >
                  <span class="material-symbols-outlined">content_copy</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: Custom Glossary -->
      <div v-else-if="activeTab === 'glossary'" class="glossary-tab-layout">
        <div class="glossary-form-row">
          <input
            v-model="glossaryForm.sourceText"
            type="text"
            placeholder="源语言词汇 (例如: apple)"
            class="glossary-input"
          />
          <span class="material-symbols-outlined">arrow_right_alt</span>
          <input
            v-model="glossaryForm.targetText"
            type="text"
            placeholder="目标语言翻译 (例如: 苹果)"
            class="glossary-input"
          />

          <select v-model="glossaryForm.sourceLang" class="glossary-select">
            <option v-for="lang in languages" :key="lang.code" :value="lang.code">
              {{ lang.name }}
            </option>
          </select>
          <span class="lang-to-indicator">至</span>
          <select v-model="glossaryForm.targetLang" class="glossary-select">
            <option v-for="lang in languages" :key="lang.code" :value="lang.code">
              {{ lang.name }}
            </option>
          </select>

          <button class="glossary-add-btn" type="button" @click="submitGlossary">
            添加词汇
          </button>
        </div>

        <div class="glossary-list-container">
          <div v-if="glossaryList.length === 0" class="empty-state">
            <span class="material-symbols-outlined empty-icon">menu_book</span>
            <p>暂无自定义词汇。您可以添加自定义词汇对，离线状态下将优先采用它们！</p>
          </div>
          <div v-else class="glossary-items-grid">
            <div
              v-for="item in glossaryList"
              :key="item.id"
              class="glossary-item-card"
            >
              <div class="glossary-card-words">
                <span class="word-source">{{ item.sourceText }}</span>
                <span class="word-arrow">➔</span>
                <span class="word-target">{{ item.targetText }}</span>
              </div>
              <div class="glossary-card-meta">
                <span class="meta-lang-tag"
                  >{{ item.sourceLang.toUpperCase() }} ➔ {{ item.targetLang.toUpperCase() }}</span
                >
                <button
                  class="btn-delete"
                  type="button"
                  @click="deleteGlossaryItem(item.id)"
                >
                  <span class="material-symbols-outlined icon-del">delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: History -->
      <div v-else-if="activeTab === 'history'" class="history-tab-layout">
        <div class="history-top-bar">
          <span>历史记录最多保留 50 条</span>
          <button
            v-if="historyList.length > 0"
            class="clear-history-btn"
            type="button"
            @click="historyList = []"
          >
            清空全部记录
          </button>
        </div>

        <div class="history-list-container">
          <div v-if="historyList.length === 0" class="empty-state">
            <span class="material-symbols-outlined empty-icon">history</span>
            <p>暂无历史翻译记录</p>
          </div>
          <div v-else class="history-list">
            <div
              v-for="item in historyList"
              :key="item.id"
              class="history-list-item"
              @click="
                sourceText = item.sourceText;
                sourceLang = item.sourceLang;
                targetLang = item.targetLang;
                activeTab = 'translate';
              "
            >
              <div class="history-item-langs">
                <span class="hist-lang-name">{{
                  languages.find((l) => l.code === item.sourceLang)?.name
                }}</span>
                <span class="material-symbols-outlined font-sm">arrow_right_alt</span>
                <span class="hist-lang-name">{{
                  languages.find((l) => l.code === item.targetLang)?.name
                }}</span>
              </div>
              <div class="history-item-content">
                <div class="hist-src">{{ item.sourceText }}</div>
                <div class="hist-tgt">{{ item.targetText }}</div>
              </div>
              <span class="material-symbols-outlined auto-load-icon">open_in_new</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </WidgetPanel>
</template>

<style scoped>
.modal-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.header-brand-icon {
  font-size: 28px;
  color: #2563eb;
}

.modal-tabs {
  display: flex;
  background: #ffffff;
  padding: 0 24px;
  border-bottom: 1px solid #e2e8f0;
}
.tab-link {
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}
.tab-link:hover {
  color: #1e293b;
}
.tab-link.active {
  color: #2563eb;
  border-bottom-color: #2563eb;
}

.modal-main-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  box-sizing: border-box;
}

.translate-tab-layout {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.translate-columns {
  display: flex;
  flex: 1;
  gap: 16px;
  height: 100%;
}
.col-box {
  flex: 1;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
}
.box-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 12px 12px 0 0;
}
.box-header-title {
  font-weight: 600;
  font-size: 13px;
  color: #475569;
}
.modal-lang-select {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 12px;
  outline: none;
  cursor: pointer;
}
.box-body {
  flex: 1;
  padding: 12px;
}
.modal-textarea {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  resize: none;
  font-size: 14px;
  line-height: 1.6;
}
.modal-result-view {
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
.box-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid #e2e8f0;
  font-size: 12px;
  color: #94a3b8;
}
.box-actions {
  display: flex;
  gap: 8px;
}
.btn-box-action {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #64748b;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-box-action:hover,
.btn-box-action.active {
  background: #f1f5f9;
  color: #2563eb;
}

.swap-col {
  display: flex;
  align-items: center;
  justify-content: center;
}
.circle-swap-btn {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.2s;
}
.circle-swap-btn:hover {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
  transform: rotate(180deg);
}

.glossary-tab-layout {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}
.glossary-form-row {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}
.glossary-input {
  flex: 1.5;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
}
.glossary-select {
  flex: 0.8;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 8px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
}
.lang-to-indicator {
  font-size: 12px;
  color: #64748b;
}
.glossary-add-btn {
  background: #2563eb;
  border: none;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.glossary-add-btn:hover {
  background: #1d4ed8;
}

.glossary-list-container {
  flex: 1;
  overflow-y: auto;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  text-align: center;
  color: #94a3b8;
}
.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}
.glossary-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.glossary-item-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
}
.glossary-card-words {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.word-source {
  font-weight: 600;
  color: #1e293b;
}
.word-arrow {
  color: #94a3b8;
}
.word-target {
  color: #10b981;
  font-weight: 500;
}
.glossary-card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #f1f5f9;
  padding-top: 8px;
}
.meta-lang-tag {
  font-size: 10px;
  background: #f1f5f9;
  color: #475569;
  padding: 2px 6px;
  border-radius: 4px;
}
.btn-delete {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #ef4444;
  padding: 2px;
  border-radius: 4px;
}
.btn-delete:hover {
  background: #fee2e2;
}
.icon-del {
  font-size: 18px;
}

.history-tab-layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}
.history-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #64748b;
}
.clear-history-btn {
  background: transparent;
  border: 1px solid #ef4444;
  color: #ef4444;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}
.clear-history-btn:hover {
  background: #ef4444;
  color: white;
}
.history-list-container {
  flex: 1;
  overflow-y: auto;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.history-list-item {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s;
}
.history-list-item:hover {
  border-color: #2563eb;
  background: #f0fdf4;
}
.history-item-langs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  background: #f1f5f9;
  padding: 4px 8px;
  border-radius: 6px;
  color: #475569;
}
.hist-lang-name {
  font-weight: 500;
}
.history-item-content {
  flex: 1;
  margin: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.hist-src {
  font-weight: 500;
  font-size: 13px;
  color: #1e293b;
}
.hist-tgt {
  font-size: 12px;
  color: #64748b;
}
.auto-load-icon {
  color: #94a3b8;
  font-size: 18px;
}
.history-list-item:hover .auto-load-icon {
  color: #2563eb;
}

.loader-dots {
  display: flex;
  gap: 4px;
  padding: 4px;
}
.loader-dots span {
  width: 6px;
  height: 6px;
  background: #2563eb;
  border-radius: 50%;
  animation: bounce 0.6s infinite alternate;
}
.loader-dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.loader-dots span:nth-child(3) {
  animation-delay: 0.4s;
}
.centered-loader {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

@keyframes bounce {
  to {
    opacity: 0.3;
    transform: translateY(-4px);
  }
}
</style>
