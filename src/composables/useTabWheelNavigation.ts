interface UseTabWheelNavigationOptions {
  onSwitchTab: (direction: 1 | -1) => void
  cooldown?: number
  threshold?: number
}

export function useTabWheelNavigation(options: UseTabWheelNavigationOptions) {
  const scrollCooldown = options.cooldown ?? 900
  const switchThreshold = options.threshold ?? 180
  let lastScrollTime = 0
  let accumulatedDelta = 0

  function handleTabStageWheel(event: WheelEvent) {
    const stage = event.currentTarget as HTMLElement | null
    if (!stage) {
      return
    }

    const now = Date.now()
    const scrollingDown = event.deltaY > 0
    const scrollingUp = event.deltaY < 0

    const canScroll = stage.scrollHeight > stage.clientHeight + 1
    const atTop = stage.scrollTop <= 0
    const atBottom = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 1

    let borderReached = false
    let direction: 1 | -1 = 1

    if (!canScroll) {
      borderReached = true
      direction = scrollingDown ? 1 : -1
    } else if (scrollingDown && atBottom) {
      borderReached = true
      direction = 1
    } else if (scrollingUp && atTop) {
      borderReached = true
      direction = -1
    }

    if (borderReached) {
      event.preventDefault()

      if (now - lastScrollTime < scrollCooldown) {
        accumulatedDelta = 0
        return
      }

      accumulatedDelta += event.deltaY

      if ((direction === 1 && accumulatedDelta < 0) || (direction === -1 && accumulatedDelta > 0)) {
        accumulatedDelta = event.deltaY
      }

      if (Math.abs(accumulatedDelta) >= switchThreshold) {
        accumulatedDelta = 0
        lastScrollTime = now
        options.onSwitchTab(direction)
      }
      return
    }

    accumulatedDelta = 0
    if (canScroll && !(atTop && scrollingUp) && !(atBottom && scrollingDown)) {
      event.preventDefault()
      stage.scrollTop += event.deltaY
    }
  }

  return {
    handleTabStageWheel,
  }
}
