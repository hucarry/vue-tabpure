<script setup lang="ts">
import WebsiteIcon from '../WebsiteIcon.vue'
import { brandImage } from '../../../data/websites'
import { ref, computed } from 'vue'
import { predefinedWebsites, websiteCategories, type RecommendedWebsite } from '../addIconModalData'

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
  const query = props.searchQuery.toLowerCase().trim()
  const unique = new Map(
    Object.values(predefinedWebsites)
      .flat()
      .map((site) => [site.url, site]),
  )
  return [...unique.values()].filter(
    (item) =>
      item.url.toLowerCase().includes(query) ||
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
        <div v-for="item in displayedWebsites" :key="item.name" class="nav-website-card">
          <!-- Icon wrapper with solid colored background -->
          <div
            class="nav-card-icon-wrapper"
            :style="{
              background:
                brandImage(item.url).imageBgColor ?? (item.symbol ? '#ef4444' : '#3b82f6'),
            }"
          >
            <WebsiteIcon
              v-bind="brandImage(item.url)"
              :label="item.name"
              :symbol="item.symbol"
              :icon-text="item.iconText"
            />
          </div>

          <!-- Right content layout -->
          <div class="nav-card-main-content">
            <div class="nav-card-title-row">
              <h4 class="nav-card-title">{{ item.name }}</h4>
              <span class="material-symbols-outlined nav-card-link-icon">link</span>
            </div>
            <p class="nav-card-desc">{{ item.desc }}</p>
            <div class="nav-card-footer">
              <button class="nav-card-add-btn" type="button" @click="handleAddWebsite(item)">
                添加
              </button>
            </div>
          </div>
        </div>
      </div>

      <p v-if="!displayedWebsites.length" role="status">没有匹配的网站，可在自定义图标中添加。</p>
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
  gap: 8px;
  padding: 6px 32px 12px;
  overflow-x: auto;
  scrollbar-width: none;
}

.categories-bar::-webkit-scrollbar {
  display: none;
}

.category-btn {
  padding: 3px 11px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 999px;
  color: #374151;
  font-size: 12px;
  line-height: 1.45;
  cursor: pointer;
  white-space: nowrap;
  transition: all 150ms ease;
}

.category-btn:hover {
  background: rgba(255, 255, 255, 0.85);
  color: #111827;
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
  background: rgba(255, 255, 255, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 24px;
  padding: 16px;
  gap: 16px;
  min-height: 120px;
  transition: all 200ms ease;
  position: relative;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.05);
}

.nav-website-card:hover {
  background: rgba(255, 255, 255, 0.82);
  border-color: #fff;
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
  color: #111827;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-card-link-icon {
  font-size: 16px !important;
  color: #9ca3af;
  cursor: pointer;
  transition: color 150ms;
}

.nav-card-link-icon:hover {
  color: #374151;
}

.nav-card-desc {
  font-size: 12px;
  color: #6b7280;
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
  background: rgba(0, 0, 0, 0.06);
  border: 1px solid transparent;
  border-radius: 999px;
  color: #374151;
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

@media (max-width: 840px) {
  .navigation-cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 560px) {
  .navigation-cards-grid {
    grid-template-columns: 1fr;
  }
}
</style>
