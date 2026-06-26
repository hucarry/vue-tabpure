<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5">
      <h3 class="card-section-title">我的权益</h3>
      <div class="subscription-empty-state">
        <span class="material-symbols-outlined subscription-empty-icon">workspace_premium</span>
        <span class="subscription-empty-title">未订阅</span>
        <span class="subscription-empty-desc">暂无可用权益</span>
      </div>
    </div>

    <button class="settings-card order-card" type="button">
      <span class="font-medium text-[14px] text-gray-800">我的订单</span>
      <span class="material-symbols-outlined text-gray-400">chevron_right</span>
    </button>
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 12px;
}

.settings-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-section-title {
  color: #111827;
  font-size: 14px;
  font-weight: 600;
}

.subscription-empty-state {
  display: flex;
  min-height: 110px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: rgba(31, 41, 55, 0.5);
  text-align: center;
}

.subscription-empty-icon {
  color: rgba(31, 41, 55, 0.24);
  font-size: 28px;
}

.subscription-empty-title {
  color: rgba(31, 41, 55, 0.72);
  font-size: 14px;
  font-weight: 600;
}

.subscription-empty-desc {
  color: rgba(31, 41, 55, 0.42);
  font-size: 12px;
}

.order-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 0;
  cursor: pointer;
  padding: 20px;
  text-align: left;
  transition: background 150ms;
}

.order-card:hover {
  background: #f9fafb;
}
</style>
