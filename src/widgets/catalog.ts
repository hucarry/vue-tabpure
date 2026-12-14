import type { WidgetModule } from './types'

// Development and tests discover scaffolded widgets immediately.
const modules = import.meta.glob<{ default: WidgetModule }>('./*/index.ts', { eager: true })
export default Object.values(modules).map(({ default: widget }) => widget)
