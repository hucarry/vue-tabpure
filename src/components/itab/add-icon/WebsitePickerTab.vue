<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  predefinedWebsites,
  websiteCategories,
  type RecommendedWebsite,
} from '../addIconModalData'

const props = defineProps<{
  searchQuery: string
}>()

const emit = defineEmits<{
  'add-website': [item: RecommendedWebsite]
}>()

const selectedCategory = ref('热门')
const categories = websiteCategories

const displayedWebsites = computed(() => {
  const list = predefinedWebsites[selectedCategory.value] || []
  if (!props.searchQuery) return list
  const query = props.searchQuery.toLowerCase()
  return list.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.desc.toLowerCase().includes(query),
  )
})

function handleAddWebsite(item: RecommendedWebsite) {
  if (!item.url) return
  emit('add-website', item)
}
</script>

<template>
  <div class="website-picker-tab">
    <!-- Horizontal categories tags -->
    <nav class="categories-bar">
      <button
        v-for="cat in categories"
        :key="cat"
        class="category-btn"
        :class="{ active: selectedCategory === cat }"
        type="button"
        @click="selectedCategory = cat"
      >
        {{ cat }}
      </button>
    </nav>

    <!-- Main scroll area -->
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
  </div>
</template>

<style scoped>
.website-picker-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
}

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

.cards-scroll-container {
  flex: 1;
  padding: 24px 32px;
  overflow-y: auto;
  overflow-x: hidden;
}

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
</style>
