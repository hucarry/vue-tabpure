import { beforeEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useWidgetPreferencesStore, sanitizeWidgetPreferences } from '../stores/widgetPreferences'
import { useItabStore } from '../stores/itab'
import { getAvailableWidget, getPublishedWidget } from '../widgets/registry'
import WidgetPickerTab from '../components/itab/add-icon/WidgetPickerTab.vue'
import WidgetInstanceSettings from '../components/itab/WidgetInstanceSettings.vue'
import catalog from '../widgets/catalog'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
it('declares metadata for every built-in and isolates experimental admission from stable releases', async () => {
  expect(catalog).toHaveLength(25)
  expect(
    catalog.every((w) => w.category && w.network && w.supportedSizes?.includes(w.defaultSize)),
  ).toBe(true)
  const store = useItabStore(),
    preferences = useWidgetPreferencesStore()
  store.addWidgetToTab('office', 'component:answerbook')
  expect(store.widgetsByTab.office.some((id) => id.startsWith('component:answerbook'))).toBe(false)
  preferences.preferences.experimentalEnabled = true
  store.addWidgetToTab('office', 'component:answerbook')
  const id = store.widgetsByTab.office.find((id) => id.startsWith('component:answerbook'))!
  expect(id).toBeTruthy()
  expect(getPublishedWidget(id)).toBeUndefined()
  expect(getAvailableWidget(id, true)).toBeDefined()
  preferences.setDisabled(id, true)
  await nextTick()
  const fresh = useWidgetPreferencesStore(createPinia())
  expect(fresh.experimentalEnabled).toBe(true)
  expect(fresh.preferences.disabled[id]).toBe(true)
  preferences.preferences.experimentalEnabled = false
  expect(getAvailableWidget(id, preferences.experimentalEnabled)).toBeUndefined()
  expect(store.widgetsByTab.office).toContain(id)
})
it('sanitizes untrusted preferences', () => {
  expect(
    sanitizeWidgetPreferences({
      experimentalEnabled: 'yes',
      disabled: { 'component:notes#1': true, bad: true, 'component:todo': false },
    }),
  ).toEqual({ experimentalEnabled: false, disabled: { 'component:notes#1': true } })
})
it('filters catalog by category, offline capability, text and maturity without loading experimental previews', async () => {
  const wrapper = mount(WidgetPickerTab, {
    props: { searchQuery: '' },
    global: {
      stubs: {
        WidgetPreviewCard: {
          props: ['title', 'widgetId', 'available', 'widgetComponent'],
          template:
            '<button class="card" :widgetid="widgetId" :disabled="!available" @click="$emit(\'add\',widgetId)">{{title}}</button>',
        },
      },
    },
  })
  expect(wrapper.findAll('.card')).toHaveLength(11)
  const offline = wrapper
    .findAll('input')
    .find((i) => i.element.parentElement?.textContent?.includes('仅离线'))!
  await offline.setValue(true)
  expect(wrapper.findAll('.card')).toHaveLength(7)
  await wrapper.setProps({ searchQuery: '番茄' })
  expect(wrapper.findAll('.card')).toHaveLength(1)
  await wrapper.setProps({ searchQuery: '' })
  await offline.setValue(false)
  await wrapper.get('select').setValue('实验性')
  expect(
    wrapper
      .findAll('.card')
      .map((card) => card.attributes('widgetid'))
      .sort(),
  ).toEqual([
    'component:answerbook',
    'component:netspeed',
    'component:weather',
    'component:woodenfish',
  ])
  expect(wrapper.findAll('.card').every((c) => c.attributes('disabled') !== undefined)).toBe(true)
  const experimental = wrapper
    .findAll('input')
    .find((i) => i.element.parentElement?.textContent?.includes('启用实验'))!
  await experimental.setValue(true)
  await wrapper.findAll('.card')[0]!.trigger('click')
  expect(wrapper.emitted('add-widget')).toHaveLength(1)
  wrapper.unmount()
})
it('instance settings pause only one widget and respect layout locking', async () => {
  const store = useItabStore(),
    preferences = useWidgetPreferencesStore()
  store.activeTab = 'office'
  store.addWidgetToTab('office', 'component:notes')
  store.addWidgetToTab('office', 'component:notes')
  const instances = store.widgetsByTab.office.filter((id) => id.startsWith('component:notes#'))
  const id = instances[instances.length - 1]!
  const wrapper = mount(WidgetInstanceSettings, {
    props: { widgetId: id },
    global: { stubs: { teleport: true } },
  })
  await wrapper.get('input').setValue(true)
  expect(preferences.preferences.disabled[id]).toBe(true)
  expect(preferences.preferences.disabled[instances[0]!]).toBeUndefined()
  await wrapper.get('select').setValue('1x1')
  expect(store.layouts.office.find((tile) => tile.i === id)?.w).toBe(1)
  store.layoutLocked = true
  await nextTick()
  expect(wrapper.get('select').attributes('disabled')).toBeDefined()
  wrapper.unmount()
})
