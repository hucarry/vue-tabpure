---
name: Lumina Browser UI
colors:
  surface: '#121414'
  surface-dim: '#121414'
  surface-bright: '#37393a'
  surface-container-lowest: '#0c0f0f'
  surface-container-low: '#1a1c1c'
  surface-container: '#1e2020'
  surface-container-high: '#282a2b'
  surface-container-highest: '#333535'
  on-surface: '#e2e2e2'
  on-surface-variant: '#c0c8c7'
  inverse-surface: '#e2e2e2'
  inverse-on-surface: '#2f3131'
  outline: '#8a9291'
  outline-variant: '#404847'
  surface-tint: '#a0d0cb'
  primary: '#a0d0cb'
  on-primary: '#003734'
  primary-container: '#1e4d4a'
  on-primary-container: '#8ebdb8'
  inverse-primary: '#396663'
  secondary: '#bccf78'
  on-secondary: '#2a3500'
  secondary-container: '#404f02'
  on-secondary-container: '#aec16b'
  tertiary: '#a6d47e'
  on-tertiary: '#193700'
  tertiary-container: '#294f06'
  on-tertiary-container: '#94c16d'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#bcece7'
  primary-fixed-dim: '#a0d0cb'
  on-primary-fixed: '#00201e'
  on-primary-fixed-variant: '#1f4e4b'
  secondary-fixed: '#d8ec91'
  secondary-fixed-dim: '#bccf78'
  on-secondary-fixed: '#171e00'
  on-secondary-fixed-variant: '#3e4c00'
  tertiary-fixed: '#c1f197'
  tertiary-fixed-dim: '#a6d47e'
  on-tertiary-fixed: '#0c2000'
  on-tertiary-fixed-variant: '#2a5007'
  background: '#121414'
  on-background: '#e2e2e2'
  surface-variant: '#333535'
typography:
  display-clock:
    fontFamily: Hanken Grotesk
    fontSize: 120px
    fontWeight: '700'
    lineHeight: 120px
    letterSpacing: -0.04em
  display-date:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '500'
    lineHeight: 24px
    letterSpacing: 0.02em
  widget-title:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
  app-label:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  search-text:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  quote-text:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: '300'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  icon-size: 64px
  widget-2x2: 148px
  grid-gutter: 24px
  sidebar-width: 64px
  section-gap: 48px
---

## Brand & Style
The design system focuses on a "healing" aesthetic—a digital sanctuary that feels breathable, tech-chic, and premium. It draws heavy inspiration from the iOS 18 ecosystem, prioritizing high-fidelity glassmorphism and organic shapes.

The visual language is defined by:
- **Glassmorphism:** Multi-layered translucent surfaces with high backdrop-blur (30px-40px) and 1px inner borders to simulate glass edges.
- **Organic Geometry:** Usage of "squircles" (continuous curvature) rather than standard rounded rectangles for icons and widgets.
- **Airy Composition:** Extreme negative space (breathing room) to reduce cognitive load and enhance the "8k Dribbble" aesthetic.
- **Vibrant Depth:** A rich, bokeh-inspired background that provides a dynamic canvas for semi-transparent UI elements.

## Colors
This design system utilizes a "High-End Dark Mode" logic where the background is a lush, multi-tonal radial gradient shifting from deep teal (#1E4D4A) to soft lime (#B5E48C) and pale yellow (#D9ED92).

- **Glass Surfaces:** Elements use a white-tinted transparency (`rgba(255, 255, 255, 0.12)`) to ensure legibility against the vibrant background.
- **Inner Stroke:** Every glass container must have a 1px solid white stroke at 25% opacity on its top and left edges to create a "light catching" effect.
- **Accents:** The "Notes" widget uses a specific deep-emerald gradient to ground the center-left layout and provide a focal point.

## Typography
The typography is centered around **Hanken Grotesk**, chosen for its precision and resemblance to Apple's San Francisco. 

- **The Clock:** A massive, bold display weight acts as the page anchor. It should use tight letter spacing to appear as a singular graphic element.
- **Hierarchy:** Regular and Medium weights are used for labels and secondary information to maintain a clean, "thin-line" aesthetic.
- **Alignment:** All text within widgets should be center-aligned or optical-margin aligned to maintain the symmetry of the squircle containers.

## Layout & Spacing
The layout follows a **Fixed Center-Weighted Grid**. Unlike traditional dashboards, this design system pushes core content to the center-third of the screen to create a "focus zone."

- **Sidebar:** A slim, glass-morphic rail sits on the far left, housing utility icons.
- **Center Stack:** Vertical stack consisting of the Clock (top), Search Bar (middle), and App Grid (bottom).
- **The Grid:** Icons and widgets sit on a 24px gutter. The layout remains centered regardless of screen width, ensuring the "healing" whitespace is preserved at the edges.
- **Search Capsule:** Uses a fixed max-width (520px) to prevent it from feeling over-extended on ultra-wide displays.

## Elevation & Depth
Depth is created through "Backdrop Saturation" and "Luminance Offsets" rather than heavy black shadows.

- **Level 1 (Icons/Labels):** Flat or very subtle 2px drop shadow (10% opacity) to separate from the background.
- **Level 2 (Search Bar/Sidebar):** High backdrop blur (40px) with a semi-transparent white fill.
- **Level 3 (Notes Widget):** Deeply saturated gradient overlay with a 1px "glass highlight" on the inner top edge.
- **Interactive State:** On hover, elements should scale slightly (1.05x) and increase their backdrop-blur intensity rather than darkening.

## Shapes
The "Squircle" is the fundamental primitive of the design system. 

- **App Icons:** 1.2rem (approx 18-20px) radius, utilizing the iOS continuous curvature formula to avoid "dead corners."
- **Search Bar:** A full-pill shape (radius 999px) for the main interaction point.
- **Widgets:** 1.5rem (24px) radius to match the larger physical footprint.
- **Consistency:** All nested elements (like the deep green header within the Notes widget) must share a matching proportional radius to maintain visual harmony.

## Components

### App Icons (Squircles)
Icons should be 64px x 64px. Backgrounds for icons are either solid colors or brand-specific gradients. Each icon is paired with a center-aligned label 8px below the icon.

### Search Bar (Capsule)
A 44px height capsule. It features a search icon on the right and a source-selector (e.g., Baidu/Google icon) on the left. The background is a "Milk-Glass" texture (15% white, 30px blur).

### 2x2 Note Widget
The header area is a darker, more opaque version of the widget's primary color. Content lines are represented by clean, left-aligned text with significant leading.

### Sidebar Utility Rail
Icons are monochromatic (white at 70% opacity), increasing to 100% on hover. The rail itself has no border on the right, relying on the backdrop blur to define its edge.

### Status Indicators
Small, floating glass circles (e.g., for User Profile or Settings) sit in the top corners with a 16px margin from the screen edge.