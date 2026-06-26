import { ref } from 'vue'
import type { TabId } from '../types/itab'
import { useItabStore } from '../stores/itab'

type ClearPanelAction = 'clear' | 'delete'

export function useSettingsClearPanel() {
  const itabStore = useItabStore()
  const isClearPanelOpen = ref(false)
  const clearPanelActions = ref<Record<string, ClearPanelAction | undefined>>({})

  function openClearPanel() {
    const actions: Record<string, ClearPanelAction | undefined> = {}
    itabStore.sidebarNavItems.forEach((item) => {
      actions[item.id] = undefined
    })
    clearPanelActions.value = actions
    isClearPanelOpen.value = true
  }

  function submitClearPanel() {
    const tabIds = Object.keys(clearPanelActions.value) as TabId[]
    const actions = {} as Record<TabId, ClearPanelAction>
    const hasActions = tabIds.some((id) => clearPanelActions.value[id] !== undefined)
    if (!hasActions) {
      isClearPanelOpen.value = false
      return
    }

    if (window.confirm('确定要对选中的频道执行清空/删除操作吗？该操作不可撤销！')) {
      tabIds.forEach((id) => {
        const act = clearPanelActions.value[id]
        if (act) {
          actions[id] = act
        }
      })
      itabStore.resetSelectedTabs(
        tabIds.filter((id) => clearPanelActions.value[id] !== undefined),
        actions,
      )
      isClearPanelOpen.value = false
    }
  }

  return {
    isClearPanelOpen,
    clearPanelActions,
    openClearPanel,
    submitClearPanel,
  }
}
