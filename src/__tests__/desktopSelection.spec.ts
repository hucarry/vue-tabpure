import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, h, ref, nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useDesktopSelection } from '../composables/useDesktopSelection'
import { useItabStore } from '../stores/itab'

function boot() {
  localStorage.clear()
  const store = useItabStore(createPinia())
  store.isEditingHomepage = true
  const selected = ref<string[]>([])
  const wrapper = mount(
    defineComponent({
      setup() {
        const node = ref<HTMLElement | null>(null)
        useDesktopSelection(node, selected, store)
        return () =>
          h('section', { ref: node }, [
            h('div', { 'data-desktop-item': 'app:google' }),
            h('div', { 'data-desktop-item': 'app:add' }),
          ])
      },
    }),
    { attachTo: document.body },
  )
  const rect = (x: number, y: number, w: number, h: number) => ({
    left: x,
    top: y,
    right: x + w,
    bottom: y + h,
    width: w,
    height: h,
    x,
    y,
    toJSON: () => null,
  })
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 600, 500))
  vi.spyOn(
    wrapper.get('[data-desktop-item="app:google"]').element,
    'getBoundingClientRect',
  ).mockReturnValue(rect(20, 20, 60, 60))
  const pointer = (target: EventTarget, type: string, x: number, y: number, extra = {}) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      ...extra,
    })
    Object.defineProperty(event, 'pointerId', { value: 1 })
    target.dispatchEvent(event)
  }
  return { wrapper, store, selected, pointer }
}
afterEach(() => vi.restoreAllMocks())
it('box selects websites (not add), supports additive selection and ignores lock', async () => {
  const { wrapper, store, selected, pointer } = boot()
  await nextTick()
  pointer(wrapper.element, 'pointerdown', 5, 5)
  pointer(window, 'pointermove', 100, 100)
  pointer(window, 'pointerup', 100, 100)
  expect(selected.value).toEqual(['google'])
  selected.value = ['other']
  pointer(wrapper.element, 'pointerdown', 5, 5, { ctrlKey: true })
  pointer(window, 'pointermove', 100, 100)
  pointer(window, 'pointerup', 100, 100)
  expect(selected.value).toEqual(['other', 'google'])
  store.layoutLocked = true
  pointer(wrapper.element, 'pointerdown', 0, 0)
  pointer(window, 'pointermove', 100, 100)
  pointer(window, 'pointerup', 100, 100)
  expect(selected.value).toEqual(['other', 'google'])
  wrapper.unmount()
})
it('moves selected websites to a hovered channel and removes hover on cancel/unmount', async () => {
  const { wrapper, store, selected, pointer } = boot()
  await nextTick()
  const target = document.createElement('button')
  target.dataset.desktopChannel = 'search'
  document.body.append(target)
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: vi.fn(() => target),
  })
  const move = vi.spyOn(store, 'moveLinks')
  selected.value = ['google', 'baidu']
  pointer(wrapper.get('[data-desktop-item="app:google"]').element, 'pointerdown', 30, 30)
  pointer(window, 'pointermove', 500, 100)
  expect(target.hasAttribute('data-desktop-drop-active')).toBe(true)
  pointer(window, 'pointerup', 500, 100)
  expect(move).toHaveBeenCalledWith('office', ['google', 'baidu'], 'search')
  expect(selected.value).toEqual([])
  expect(target.hasAttribute('data-desktop-drop-active')).toBe(false)
  wrapper.unmount()
  target.remove()
  Reflect.deleteProperty(document, 'elementFromPoint')
})
