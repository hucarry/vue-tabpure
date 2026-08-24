<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { languages } from './types'
import { useTranslatorEngine } from './composables/useTranslatorEngine'
import TranslatorModal from './components/TranslatorModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '在线翻译'
const showDetailPanel = ref(false)
const quickInputText = ref('')

const engine = useTranslatorEngine(props.widgetId)

function triggerQuickTranslate() {
  const text = quickInputText.value.trim()
  if (!text) return
  engine.sourceText.value = text
  quickInputText.value = ''
  showDetailPanel.value = true
}

function openDetail() {
  showDetailPanel.value = true
}

function onWidgetClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('textarea')
  ) {
    return
  }
  openDetail()
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="onWidgetClick">
    <article class="translator-widget" :class="[`translator-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div class="translator-1x1-card">
            <span class="material-symbols-outlined widget-main-icon">translate</span>
            <span class="widget-main-title">在线翻译</span>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="translator-1x2-card">
            <div class="widget-header-row-mini">
              <span class="material-symbols-outlined header-mini-icon">translate</span>
              <span class="header-mini-title">翻译</span>
            </div>
            <div class="widget-1x2-body">
              <input
                v-model="quickInputText"
                type="text"
                placeholder="输入内容回车翻译..."
                class="mini-search-input"
                @keydown.enter="triggerQuickTranslate"
              />
              <button class="mini-send-btn" type="button" @click="triggerQuickTranslate">
                <span class="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="translator-2x1-card">
            <div class="widget-2x1-header">
              <span class="title-text">在线翻译</span>
              <div class="lang-tag">
                {{ languages.find((l) => l.code === engine.sourceLang.value)?.name }} ⇄
                {{ languages.find((l) => l.code === engine.targetLang.value)?.name }}
              </div>
            </div>
            <div class="widget-2x1-body">
              <input
                v-model="quickInputText"
                type="text"
                placeholder="输入句子或单词..."
                class="mid-search-input"
                @keydown.enter="triggerQuickTranslate"
              />
              <button class="mid-translate-btn" type="button" @click="triggerQuickTranslate">
                立即翻译
              </button>
            </div>
          </div>
        </template>

        <!-- 2x2 Standard Card Layout -->
        <template #2x2>
          <div class="translator-2x2-card">
            <header class="widget-header">
              <div class="header-title-sec">
                <span class="material-symbols-outlined widget-header-icon">translate</span>
                <span class="widget-header-title">在线翻译</span>
              </div>
            </header>

            <div class="widget-body-2x2">
              <div class="lang-bar">
                <select v-model="engine.sourceLang.value" class="lang-select">
                  <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                    {{ lang.name }}
                  </option>
                </select>
                <button class="swap-btn" type="button" @click.stop="engine.swapLanguages">
                  <span class="material-symbols-outlined">sync_alt</span>
                </button>
                <select v-model="engine.targetLang.value" class="lang-select">
                  <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                    {{ lang.name }}
                  </option>
                </select>
              </div>

              <div class="textarea-container">
                <textarea
                  v-model="engine.sourceText.value"
                  placeholder="输入翻译文本..."
                  class="translator-textarea"
                  maxlength="200"
                ></textarea>
                <button
                  v-if="engine.sourceText.value"
                  class="btn-clear-abs"
                  type="button"
                  @click.stop="engine.handleClear"
                >
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>

              <div class="result-container" :class="{ 'has-content': engine.targetText.value }">
                <div v-if="engine.isTranslating.value" class="loader-dots">
                  <span></span><span></span><span></span>
                </div>
                <div v-else class="result-scroll">
                  {{ engine.targetText.value || '翻译结果将在此处显示...' }}
                </div>
                <div
                  v-if="engine.targetText.value && !engine.isTranslating.value"
                  class="result-actions"
                >
                  <button
                    class="action-btn-mini"
                    type="button"
                    @click.stop="
                      engine.handleSpeak(engine.targetText.value, engine.targetLang.value)
                    "
                  >
                    <span class="material-symbols-outlined">volume_up</span>
                  </button>
                  <button
                    class="action-btn-mini"
                    type="button"
                    @click.stop="engine.handleCopy(engine.targetText.value)"
                  >
                    <span class="material-symbols-outlined">content_copy</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="translator-2x4-card">
            <div class="layout-2x4-wrapper">
              <div class="split-side left-side">
                <div class="side-header">
                  <select v-model="engine.sourceLang.value" class="lang-select">
                    <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                      {{ lang.name }}
                    </option>
                  </select>
                  <button class="swap-btn" type="button" @click.stop="engine.swapLanguages">
                    <span class="material-symbols-outlined">sync_alt</span>
                  </button>
                  <div class="header-left-tag">
                    <span class="material-symbols-outlined tag-icon">g_translate</span>
                    <span>离线翻译</span>
                  </div>
                </div>
                <div class="side-content">
                  <textarea
                    v-model="engine.sourceText.value"
                    placeholder="请输入你想翻译的任何词句..."
                    class="side-textarea"
                  ></textarea>
                  <div class="side-footer">
                    <span class="char-count">{{ engine.sourceText.value.length }}/500 字</span>
                    <div class="footer-btns">
                      <button
                        class="footer-action-btn"
                        :class="{ active: engine.isRecording.value }"
                        type="button"
                        title="语音输入"
                        @click.stop="engine.handleVoiceInput"
                      >
                        <span class="material-symbols-outlined">{{
                          engine.isRecording.value ? 'graphic_eq' : 'mic'
                        }}</span>
                      </button>
                      <button
                        v-if="engine.sourceText.value"
                        class="footer-action-btn"
                        type="button"
                        title="清空"
                        @click.stop="engine.handleClear"
                      >
                        <span class="material-symbols-outlined">delete_sweep</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="split-side right-side">
                <div class="side-header">
                  <select v-model="engine.targetLang.value" class="lang-select">
                    <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                      {{ lang.name }}
                    </option>
                  </select>
                  <div class="extra-actions-right">
                    <button class="widget-text-link" type="button" @click.stop="openDetail">
                      <span class="material-symbols-outlined font-sym">settings</span>
                      <span>自定义字典 / 历史</span>
                    </button>
                  </div>
                </div>
                <div class="side-content bg-result">
                  <div v-if="engine.isTranslating.value" class="loader-dots centered-loader">
                    <span></span><span></span><span></span>
                  </div>
                  <div v-else class="side-result-text">
                    {{ engine.targetText.value || '等待翻译...' }}
                  </div>
                  <div
                    v-if="engine.targetText.value && !engine.isTranslating.value"
                    class="side-footer justify-end"
                  >
                    <div class="footer-btns">
                      <button
                        class="footer-action-btn"
                        type="button"
                        title="朗读"
                        @click.stop="
                          engine.handleSpeak(engine.targetText.value, engine.targetLang.value)
                        "
                      >
                        <span class="material-symbols-outlined">volume_up</span>
                      </button>
                      <button
                        class="footer-action-btn"
                        type="button"
                        title="复制结果"
                        @click.stop="engine.handleCopy(engine.targetText.value)"
                      >
                        <span class="material-symbols-outlined">content_copy</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Modal -->
    <TranslatorModal v-if="showDetailPanel" v-model:show="showDetailPanel" :engine="engine" />
  </WidgetShell>
</template>

<style scoped>
.translator-widget {
  width: 100%;
  height: 100%;
  background: #ffffff;
  color: #1e293b;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
}

/* 1x1 Minimal Layout */
.translator-1x1-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 12px;
}
.widget-main-icon {
  font-size: 36px;
  color: #2563eb;
  margin-bottom: 6px;
}
.widget-main-title {
  font-size: 12px;
  font-weight: 500;
  color: #1e293b;
}

/* 1x2 Horizontal Layout */
.translator-1x2-card {
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.widget-header-row-mini {
  display: flex;
  align-items: center;
  gap: 6px;
}
.header-mini-icon {
  color: #2563eb;
  font-size: 18px;
}
.header-mini-title {
  font-size: 13px;
  font-weight: 600;
}
.widget-1x2-body {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f1f5f9;
  border-radius: 8px;
  padding: 4px 8px;
}
.mini-search-input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 12px;
  flex: 1;
  color: #1e293b;
}
.mini-send-btn {
  border: none;
  background: #2563eb;
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.mini-send-btn .material-symbols-outlined {
  font-size: 14px;
}

/* 2x1 Vertical Layout */
.translator-2x1-card {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.widget-2x1-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.widget-2x1-header .title-text {
  font-size: 13px;
  font-weight: 600;
}
.lang-tag {
  font-size: 11px;
  background: #e0f2fe;
  color: #0369a1;
  padding: 2px 6px;
  border-radius: 4px;
}
.widget-2x1-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mid-search-input {
  background: #f1f5f9;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  outline: none;
  color: #1e293b;
}
.mid-translate-btn {
  background: #2563eb;
  border: none;
  color: white;
  padding: 8px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.mid-translate-btn:hover {
  background: #1d4ed8;
}

/* 2x2 Standard Layout */
.translator-2x2-card {
  padding: 12px;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.header-title-sec {
  display: flex;
  align-items: center;
  gap: 6px;
}
.widget-header-icon {
  color: #2563eb;
}
.widget-header-title {
  font-weight: 600;
  font-size: 14px;
}
.widget-body-2x2 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.lang-bar {
  display: flex;
  align-items: center;
  gap: 4px;
}
.lang-select {
  flex: 1;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  font-size: 11px;
  padding: 4px 6px;
  border-radius: 6px;
  outline: none;
  cursor: pointer;
}
.swap-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 50%;
}
.swap-btn:hover {
  background: #f1f5f9;
}
.swap-btn .material-symbols-outlined {
  font-size: 16px;
  color: #64748b;
}
.textarea-container {
  position: relative;
  flex: 1.2;
}
.translator-textarea {
  width: 100%;
  height: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 24px 6px 8px;
  font-size: 12px;
  outline: none;
  resize: none;
  box-sizing: border-box;
}
.btn-clear-abs {
  position: absolute;
  top: 6px;
  right: 6px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: #64748b;
}
.btn-clear-abs .material-symbols-outlined {
  font-size: 14px;
}
.result-container {
  flex: 1;
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px;
  font-size: 12px;
  color: #64748b;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.result-container.has-content {
  color: #1e293b;
  background: #f0fdf4;
  border: 1px solid #dcfce7;
}
.result-scroll {
  flex: 1;
  overflow-y: auto;
  word-break: break-all;
}
.result-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
.action-btn-mini {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
}
.action-btn-mini:hover {
  background: #e2e8f0;
  color: #1e293b;
}
.action-btn-mini .material-symbols-outlined {
  font-size: 16px;
}

/* 2x4 Wide Layout */
.translator-2x4-card {
  background: #ffffff;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.layout-2x4-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
}
.split-side {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px;
  box-sizing: border-box;
}
.left-side {
  border-right: 1px solid #e2e8f0;
}
.side-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  justify-content: space-between;
}
.header-left-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #2563eb;
  font-weight: 500;
}
.tag-icon {
  font-size: 16px;
}
.side-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
}
.side-textarea {
  width: 100%;
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  font-size: 13px;
  color: #1e293b;
  line-height: 1.5;
  background: transparent;
}
.side-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
  border-top: 1px dashed #e2e8f0;
  padding-top: 6px;
}
.char-count {
  font-size: 11px;
  color: #64748b;
}
.footer-btns {
  display: flex;
  gap: 8px;
}
.footer-action-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #64748b;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.footer-action-btn:hover,
.footer-action-btn.active {
  background: #f1f5f9;
  color: #2563eb;
}
.bg-result {
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px;
}
.side-result-text {
  flex: 1;
  font-size: 13px;
  color: #1e293b;
  line-height: 1.5;
  overflow-y: auto;
  word-break: break-all;
}
.extra-actions-right {
  display: flex;
  align-items: center;
}
.widget-text-link {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 11px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 4px;
}
.widget-text-link:hover {
  color: #2563eb;
}
.font-sym {
  font-size: 14px;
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
