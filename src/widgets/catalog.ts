import type { WidgetModule } from './types'

// Development and tests discover every widget, including experimental entries.
const modules = import.meta.glob<{ default: WidgetModule }>('./*/index.ts', { eager: true })
export default Object.values(modules).map(({ default: widget }) => widget)
