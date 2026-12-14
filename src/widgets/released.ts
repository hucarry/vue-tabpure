import calendar from './calendar'
import cutdown from './cutdown'
import notes from './notes'
import offwork from './offwork'
import pomodoro from './pomodoro'
import todo from './todo'
import wallpaper from './wallpaper'
import type { WidgetModule } from './types'

// Explicit imports keep unpublished async loaders out of the production graph.
export default [calendar, cutdown, notes, offwork, pomodoro, todo, wallpaper] satisfies Array<
  WidgetModule & { status: 'published' }
>
