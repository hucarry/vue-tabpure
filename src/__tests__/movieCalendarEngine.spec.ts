import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MovieCalendarWidget from '../widgets/moviecalendar/MovieCalendarWidget.vue'
import {
  MOVIE_CALENDAR_LIST,
  buildFallbackPosterSvg,
  getMovieDateInfo,
  getMovieForDate,
  getRatingStars,
} from '../widgets/moviecalendar/movieCalendarEngine'

describe('movieCalendarEngine', () => {
  it('formats month, day, weekday, and dateKey consistently', () => {
    const info = getMovieDateInfo(new Date(2026, 11, 17))
    expect(info).toEqual({
      month: 12,
      day: 17,
      weekday: '周四',
      dateKey: '2026-12-17',
    })
  })

  it('returns 异形3 on the 17th of the month and covers all days', () => {
    expect(MOVIE_CALENDAR_LIST.length).toBeGreaterThanOrEqual(31)
    const movie17 = getMovieForDate(new Date(2026, 11, 17))
    expect(movie17.title).toBe('异形3')
    expect(movie17.rating).toBe(7.3)
    expect(movie17.director).toBe('大卫·芬奇')

    for (let day = 1; day <= 31; day++) {
      const entry = getMovieForDate(new Date(2026, 0, day))
      expect(entry.title).toBeTruthy()
      expect(entry.quote).toBeTruthy()
      expect(entry.synopsis).toBeTruthy()
    }
  })

  it('computes 5-star rating breakdown accurately', () => {
    expect(getRatingStars(7.3)).toEqual(['full', 'full', 'full', 'half', 'empty'])
    expect(getRatingStars(9.7)).toEqual(['full', 'full', 'full', 'full', 'full'])
    expect(getRatingStars(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty'])
  })

  it('generates valid SVG data URLs with XML escaping', () => {
    const svgUrl = buildFallbackPosterSvg({
      ...MOVIE_CALENDAR_LIST[0]!,
      originalTitle: 'A & B <Test>',
    })
    expect(svgUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    expect(decodeURIComponent(svgUrl)).toContain('A &amp; B &lt;Test&gt;')
  })
})

describe('MovieCalendarWidget', () => {
  it.each(['1x1', '1x2', '2x1', '2x2', '2x4'] as const)(
    'renders %s layout cleanly',
    (layoutSize) => {
      const wrapper = mount(MovieCalendarWidget, {
        props: { layoutSize },
        global: {
          stubs: {
            Teleport: true,
          },
        },
      })
      expect(wrapper.find(`.movie-size-${layoutSize}`).exists()).toBe(true)
      wrapper.unmount()
    },
  )

  it('opens detail dialog with movie info and toggles fullscreen', async () => {
    const wrapper = mount(MovieCalendarWidget, {
      props: { layoutSize: '2x2' },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })

    await wrapper.find('.widget-shell').trigger('pointerdown', { button: 0, clientX: 10, clientY: 10 })
    await wrapper.find('.widget-shell').trigger('pointerup', { button: 0, clientX: 10, clientY: 10 })

    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('每日电影')
    expect(dialog.text()).toContain('豆瓣评分')
    expect(dialog.text()).toContain('剧情简介')
    expect(dialog.text()).toContain('查看电影源')

    await wrapper.find('button[aria-label="全屏查看"]').trigger('click')
    expect(dialog.classes()).toContain('is-fullscreen')

    await wrapper.find('button[aria-label="关闭弹窗"]').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
