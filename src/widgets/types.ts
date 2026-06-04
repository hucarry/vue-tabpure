import type { Component } from 'vue'
import type { WidgetDefinition } from '../types/itab'

export interface WidgetModule extends WidgetDefinition {
  component: Component
}
