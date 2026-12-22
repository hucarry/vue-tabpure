import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WebsiteIcon from '../components/itab/WebsiteIcon.vue'
import { isKnownMaterialIcon } from '../data/materialIconNames'

it('recognizes icons included in the bundled font subset', () => {
  expect(isKnownMaterialIcon('search')).toBe(true)
  expect(isKnownMaterialIcon('calendar_month')).toBe(true)
  expect(isKnownMaterialIcon('not_a_material_icon')).toBe(false)
})

it('keeps a readable custom-link fallback for unsupported legacy symbols', () => {
  const wrapper = mount(WebsiteIcon, {
    props: { label: 'Custom Site', iconText: 'C', symbol: 'legacy_unknown_symbol' },
  })

  expect(wrapper.find('.material-symbols-outlined').exists()).toBe(false)
  expect(wrapper.get('.icon-text').text()).toBe('C')
})

it('renders known symbols with the bundled icon font class', () => {
  const wrapper = mount(WebsiteIcon, {
    props: { label: 'Search', symbol: 'search' },
  })

  expect(wrapper.get('.material-symbols-outlined').text()).toBe('search')
})
