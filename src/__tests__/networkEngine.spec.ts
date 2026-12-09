import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { useNetworkEngine } from '../widgets/netspeed/composables/useNetworkEngine'
import { defaultSettings } from '../widgets/netspeed/types'

describe('network engine lifecycle', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('aborts active node requests when the widget unmounts', async () => {
    let requestSignal: AbortSignal | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, options?: RequestInit) => {
        requestSignal = options?.signal as AbortSignal
        return new Promise<Response>((_resolve, reject) => {
          requestSignal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'))
          })
        })
      }),
    )

    let engine: ReturnType<typeof useNetworkEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useNetworkEngine(ref({ ...defaultSettings }))
          return () => h('div')
        },
      }),
    )

    const request = engine!.pingNode(engine!.nodes.value[0]!)
    wrapper.unmount()

    expect(requestSignal?.aborted).toBe(true)
    await expect(request).resolves.toBeNull()
  })

  it('cancels pending diagnostics delays when the widget unmounts', async () => {
    vi.useFakeTimers()
    let engine: ReturnType<typeof useNetworkEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useNetworkEngine(ref({ ...defaultSettings }))
          return () => h('div')
        },
      }),
    )

    const diagnostics = engine!.diagnostics
    const run = engine!.runDiagnostics()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(2_000)
    await run

    expect(diagnostics.value.every((item) => item.status === 'checking')).toBe(true)
  })

  it('stops a pending speed test when the widget unmounts', async () => {
    vi.useFakeTimers()
    let engine: ReturnType<typeof useNetworkEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useNetworkEngine(ref({ ...defaultSettings }))
          return () => h('div')
        },
      }),
    )

    const progress = engine!.testProgress
    const run = engine!.startSpeedTest()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(2_000)
    await flushPromises()
    await run

    expect(progress.value).toBe(0)
  })
})
