import answerbook from './answerbook'
import woodenfish from './woodenfish'
import calendar from './calendar'
import cutdown from './cutdown'
import exchange from './exchange'
import moviecalendar from './moviecalendar'
import netspeed from './netspeed'
import notes from './notes'
import offwork from './offwork'
import poem from './poem'
import pomodoro from './pomodoro'
import quote from './quote'
import todo from './todo'
import wallpaper from './wallpaper'
import weather from './weather'
import type { WidgetModule } from './types'

// Only stable and explicitly reviewed experimental loaders enter production.
export default [
  calendar,
  cutdown,
  exchange,
  moviecalendar,
  netspeed,
  notes,
  offwork,
  poem,
  pomodoro,
  quote,
  todo,
  wallpaper,
  answerbook,
  woodenfish,
  weather,
] satisfies Array<WidgetModule & { status: 'published' | 'experimental' }>
