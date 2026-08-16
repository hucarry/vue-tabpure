import type { Component } from 'vue'
import type { LayoutSize, TabId, WidgetDefinition } from '../types/itab'

export type WidgetPermission = 'storage' | 'network' | 'audio' | 'clipboard' | 'geolocation'

export interface WidgetPluginManifest extends WidgetDefinition {
  version?: string
  author?: string
  supportedSizes?: LayoutSize[]
  permissions?: WidgetPermission[]
  component: Component
}

export interface WidgetModule extends WidgetDefinition {
  component: Component
}
