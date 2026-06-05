# itab Optimization Roadmap

## Current State

- The project is a Vite + Vue 3 + TypeScript app using Pinia for shared state.
- The main desktop grid is powered by `grid-layout-plus`.
- Widgets are discovered automatically from `src/widgets/*/index.ts` through `import.meta.glob`.
- Links are persisted in localStorage through `src/utils/linkStorage.ts`.
- Unit tests and type checks are already in place and currently pass.

## Core Issues

- Widget add/remove state needs first-class persistence so user changes survive refreshes.
- `AddIconModal.vue` mixes website recommendations, custom icon form state, widget picking, and modal shell UI.
- Widget-local storage is currently owned directly by each widget; this is acceptable for now, but should become a shared widget storage pattern later.
- `App.vue` should stay focused on page composition and orchestration instead of accumulating feature details.

## Optimization Phases

### Phase 1: Architecture And Persistence

- Add widget storage utilities that mirror the existing link storage shape.
- Load widgets from default definitions plus saved user choices.
- Persist widget add/remove actions from the Pinia store.
- Add unit tests for widget storage and store persistence behavior.
- Extract modal data/form logic out of `AddIconModal.vue` without changing the public props/events.

### Phase 2: Component Boundaries

- Split modal sections into focused components for website picking, custom icon editing, and widget picking.
- Keep parent/child contracts explicit through typed props and emits.
- Leave `App.vue` as the composition surface for the desktop shell.

### Phase 3: Widget Storage Pattern

- Introduce a small reusable storage helper for widget-owned localStorage state.
- Migrate notes, todo, and weather widgets gradually.
- Keep existing storage keys compatible.

## Execution Checklist

- [x] Capture the optimization plan in a dedicated document.
- [x] Persist widget add/remove state.
- [x] Add widget persistence tests.
- [x] Extract modal logic from the SFC.
- [x] Run type checks and unit tests.

## Test Strategy

- Run `npm run type-check` after structural changes.
- Run `npm run test:unit -- --run` after storage/store changes.
- Cover invalid localStorage payloads with fallback-to-default tests.
- Cover saved widget state merging with current default widget definitions.

## Completion Notes

- This document should be updated as each optimization phase is completed.
- The current priority is Phase 1: architecture and persistence.
- Phase 1 persistence and modal logic extraction were completed with type checks and unit tests passing.
