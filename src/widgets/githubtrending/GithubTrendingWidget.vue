<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { useWidgetContext } from '../../composables/useWidgetRuntime'
import {
  FALLBACK_REPOS,
  TRENDING_LANGUAGES,
  fetchTrendingRepos,
  formatStarCount,
  type GithubTrendingCache,
} from './githubTrendingEngine'

defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()

const title = 'GitHub 热榜'
const isPreview = useWidgetContext()?.preview ?? false
const showDetail = ref(false)
const loading = ref(false)
let requestController: AbortController | undefined
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)

const state = useWidgetStorage<GithubTrendingCache>('itab-github-trending', {
  language: 'all',
  repos: [...FALLBACK_REPOS],
  updatedAt: 0,
  isLive: false,
})

const topRepo = computed(() => state.value.repos[0] ?? FALLBACK_REPOS[0]!)

async function refresh(lang: string = state.value.language) {
  if (isPreview) return
  if (loading.value) return
  requestController?.abort()
  const controller = new AbortController()
  requestController = controller
  loading.value = true
  try {
    const repos = await fetchTrendingRepos(lang, controller.signal)
    state.value = { language: lang, repos, updatedAt: Date.now(), isLive: true }
  } catch {
    if (!controller.signal.aborted) {
      state.value = { ...state.value, language: lang }
    }
  } finally {
    if (requestController === controller) {
      requestController = undefined
      loading.value = false
    }
  }
}

function openRepo(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

onMounted(() => {
  if (isPreview) return
  if (!state.value.updatedAt || Date.now() - state.value.updatedAt > 6 * 3600 * 1000) {
    void refresh(state.value.language)
  }
})

onBeforeUnmount(() => requestController?.abort())
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="gh-card" :class="`gh-size-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="gh-1x1">
            <span class="material-symbols-outlined gh-icon" aria-hidden="true">terminal</span>
            <span class="gh-tag">GitHub</span>
          </div>
        </template>
        <template #1x2>
          <div class="gh-1x2">
            <strong class="gh-name">{{ topRepo.fullName }}</strong>
            <span class="gh-star">★ {{ formatStarCount(topRepo.stars) }}</span>
          </div>
        </template>
        <template #2x1>
          <div class="gh-2x1">
            <span class="gh-tag">热榜</span>
            <strong class="gh-name-v">{{
              topRepo.fullName.split('/')[1] || topRepo.fullName
            }}</strong>
            <span class="gh-star">★ {{ formatStarCount(topRepo.stars) }}</span>
          </div>
        </template>
        <template #2x2>
          <div class="gh-2x2">
            <header class="gh-head">
              <span>GitHub 热榜</span>
              <span class="gh-lang">{{ state.language === 'all' ? 'All' : state.language }}</span>
            </header>
            <div class="gh-list">
              <div v-for="r in state.repos.slice(0, 3)" :key="r.id" class="gh-row">
                <span class="gh-row-name">{{ r.fullName }}</span>
                <span class="gh-star">★{{ formatStarCount(r.stars) }}</span>
              </div>
            </div>
          </div>
        </template>
        <template #2x4>
          <div class="gh-2x4">
            <header class="gh-head">
              <span>GitHub 开源热榜</span>
              <span class="gh-lang">{{ state.isLive ? '实时' : '精选' }}</span>
            </header>
            <div class="gh-list">
              <button
                v-for="r in state.repos.slice(0, 3)"
                :key="r.id"
                type="button"
                class="gh-row-btn"
                @click.stop="openRepo(r.url)"
              >
                <strong class="gh-row-name">{{ r.fullName }}</strong>
                <span class="gh-desc">{{ r.description }}</span>
                <span class="gh-star">★ {{ formatStarCount(r.stars) }}</span>
              </button>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <Teleport to="body">
      <div
        v-if="showDetail"
        class="gh-modal-overlay"
        @click.self="showDetail = false"
        @keydown.esc.stop="showDetail = false"
        @keydown="handleDialogKeydown"
      >
        <section
          ref="dialogRef"
          class="gh-modal"
          role="dialog"
          aria-modal="true"
          aria-label="GitHub 热门项目"
          tabindex="-1"
        >
          <header class="gh-modal-head">
            <h2>GitHub 热门项目</h2>
            <button
              type="button"
              class="gh-close-btn"
              aria-label="关闭弹窗"
              data-dialog-initial-focus
              @click="showDetail = false"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <nav class="gh-langs">
            <button
              v-for="lang in TRENDING_LANGUAGES"
              :key="lang"
              type="button"
              class="gh-lang-btn"
              :class="{ active: state.language === lang }"
              :disabled="loading"
              @click="refresh(lang)"
            >
              {{ lang === 'all' ? '全部' : lang }}
            </button>
          </nav>

          <div class="gh-modal-list">
            <button
              v-for="r in state.repos"
              :key="r.id"
              type="button"
              class="gh-repo-item"
              @click="openRepo(r.url)"
            >
              <div class="gh-repo-top">
                <strong>{{ r.fullName }}</strong>
                <span class="gh-star">★ {{ formatStarCount(r.stars) }} · {{ r.language }}</span>
              </div>
              <p class="gh-repo-desc">{{ r.description }}</p>
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.gh-card {
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #0d1117 0%, #161b22 100%);
  color: #f0f6fc;
  cursor: pointer;
  user-select: none;
}
.gh-1x1,
.gh-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  height: 100%;
}
.gh-icon {
  font-size: 24px;
  color: #58a6ff;
}
.gh-tag {
  font-size: 11px;
  color: #8b949e;
}
.gh-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}
.gh-name,
.gh-name-v,
.gh-row-name {
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gh-star {
  font-size: 11.5px;
  color: #facc15;
  flex-shrink: 0;
}
.gh-2x2,
.gh-2x4 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.gh-head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #8b949e;
}
.gh-lang {
  color: #58a6ff;
  font-weight: 600;
}
.gh-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gh-row,
.gh-row-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}
.gh-row-btn {
  border: none;
  background: rgba(255, 255, 255, 0.04);
  color: inherit;
  padding: 5px 8px;
  border-radius: 8px;
  cursor: pointer;
}
.gh-desc {
  flex: 1;
  font-size: 11px;
  color: #8b949e;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}
.gh-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(8px);
}
.gh-modal {
  width: min(600px, 100%);
  max-height: 85vh;
  padding: 20px;
  border-radius: 16px;
  background: #0d1117;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f0f6fc;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  outline: none;
}
.gh-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.gh-modal-head h2 {
  margin: 0;
  font-size: 17px;
}
.gh-close-btn {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #e2e8f0;
  border-radius: 8px;
  padding: 4px;
  cursor: pointer;
}
.gh-langs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.gh-lang-btn {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #c9d1d9;
  font-size: 12px;
  cursor: pointer;
}
.gh-lang-btn.active {
  border-color: #58a6ff;
  background: rgba(88, 166, 255, 0.18);
  color: #79c0ff;
}
.gh-modal-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.gh-repo-item {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.gh-repo-item:hover {
  border-color: #58a6ff;
}
.gh-repo-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 13.5px;
}
.gh-repo-desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: #8b949e;
}
</style>
