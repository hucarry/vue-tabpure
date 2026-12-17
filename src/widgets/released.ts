import answerbook from './answerbook'
import bookmarks from './bookmarks'
import calendar from './calendar'
import clipboard from './clipboard'
import converter from './converter'
import cutdown from './cutdown'
import devtools from './devtools'
import exchange from './exchange'
import finance from './finance'
import githubtrending from './githubtrending'
import gold from './gold'
import habits from './habits'
import holidays from './holidays'
import hotlist from './hotlist'
import ip from './ip'
import moviecalendar from './moviecalendar'
import music from './music'
import netspeed from './netspeed'
import notes from './notes'
import offwork from './offwork'
import poem from './poem'
import pomodoro from './pomodoro'
import quote from './quote'
import soundscape from './soundscape'
import todo from './todo'
import translator from './translator'
import wallpaper from './wallpaper'
import weather from './weather'
import woodenfish from './woodenfish'
import worldclock from './worldclock'
import type { WidgetModule } from './types'

// Only stable and explicitly reviewed experimental loaders enter production.
export default [
  bookmarks,
  calendar,
  clipboard,
  converter,
  cutdown,
  devtools,
  exchange,
  finance,
  githubtrending,
  gold,
  habits,
  holidays,
  hotlist,
  ip,
  moviecalendar,
  music,
  netspeed,
  notes,
  offwork,
  poem,
  pomodoro,
  quote,
  soundscape,
  todo,
  translator,
  wallpaper,
  worldclock,
  answerbook,
  woodenfish,
  weather,
] satisfies Array<WidgetModule & { status: 'published' | 'experimental' }>
