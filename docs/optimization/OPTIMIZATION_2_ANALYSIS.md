# Optimization 2 Analysis: Supabase Lazy Loading

## Current State

### Bundle Analysis
- **Current Supabase bundle**: vendor-supabase-BXKlfPRk.js = 209.84 KB (gzip: 55.12 KB)
- **Issue**: Loads for all users, even those who never use sync/auth features

### Import Analysis
All Supabase imports already follow best practices:

**1. Type-only imports (no runtime bundle)**:
```typescript
// These don't add to bundle - TypeScript types only
import type { User } from '@supabase/supabase-js'           // 3 files
import type { SupabaseClient } from '@supabase/supabase-js' // 1 file
```

**2. Already lazy-loaded**:
```typescript
// src/lib/supabase.ts line 18
const { createClient } = await import('@supabase/supabase-js')
```

### Files Using Supabase
1. `src/lib/supabase.ts` - Already uses dynamic import
2. `src/composables/useAccountProfile.ts` - Type-only import
3. `src/composables/useBackupSettings.ts` - Type-only import
4. `src/components/itab/UserProfilePanel.vue` - Type-only import
5. `src/components/itab/BackupPanel.vue` - Uses composables
6. `src/utils/backupSync.ts` - Uses getSupabaseClient()

## Why 209.84 KB Still Loads

### Root Cause: Eager Component Loading Despite defineAsyncComponent

**Finding 1**: BackupPanel and UserProfilePanel ARE lazy-loaded
```typescript
// src/components/itab/SettingsModal.vue:7-8
const UserProfilePanel = defineAsyncComponent(() => import('./UserProfilePanel.vue'))
const BackupPanel = defineAsyncComponent(() => import('./BackupPanel.vue'))
```

**Finding 2**: Both components call Supabase on mount
```typescript
// Both BackupPanel.vue and UserProfilePanel.vue
onMounted(() => {
  void refreshBackupStatus()  // This calls getSupabaseClient()
})
```

**Finding 3**: Vite manually chunks Supabase into vendor-supabase
```typescript
// vite.config.ts:47
if (id.includes('@supabase')) return 'vendor-supabase'
```

### The Real Issue

The vendor-supabase chunk EXISTS (209.84 KB) but should NOT be loaded until:
1. User opens Settings Modal AND
2. User switches to Backup or Profile tab

**However**, the chunk appears in build output because:
- Vite creates it during build (expected)
- But we need to verify it's NOT loaded on initial page load

### Verification Needed

Check browser Network tab to confirm:
- Does vendor-supabase load on app start?
- Or only when Settings Modal opens?

If it loads on app start, the issue is likely:
- Some other module importing Supabase directly
- Or prefetching being too aggressive

## Solution Strategy

**Option A**: If chunk loads too early
- Ensure no eager imports of BackupPanel/UserProfilePanel exist
- Check for any other direct Supabase usage

**Option B**: If already optimized
- The 209.84 KB is CREATED but not LOADED until needed
- This would mean Optimization 2 is already complete
- Just need to verify with runtime testing
