export type WidgetStorageProblem =
  | 'schema-newer'
  | 'schema-invalid'
  | 'data-invalid'
  | 'data-unreadable'
  | 'data-unavailable'

export interface WidgetStorageIssue {
  key: string
  reason: string
  problem: WidgetStorageProblem
}

const issues = new Map<string, WidgetStorageIssue>()

export function protectWidgetStorage(
  key: string,
  error: unknown,
  problem?: WidgetStorageProblem,
): WidgetStorageIssue {
  const detail = error instanceof Error ? error.message : String(error)
  const inferred =
    problem ??
    (detail.includes('newer than this app')
      ? 'schema-newer'
      : detail.includes('schema version')
        ? 'schema-invalid'
        : detail.includes('failed schema validation')
          ? 'data-invalid'
          : 'data-unreadable')
  const action =
    inferred === 'schema-newer'
      ? '此数据由较新版本保存，请升级 TabPure 后再编辑。'
      : inferred === 'schema-invalid' || inferred === 'data-invalid'
        ? '此组件数据无法安全读取，请升级 TabPure，或从有效备份恢复。'
        : '此组件数据暂时无法安全读取，请保留原数据后重试或从有效备份恢复。'
  const issue = Object.freeze({
    key,
    problem: inferred,
    reason: `${action} (${detail})`,
  })
  issues.set(key, issue)
  return issue
}

export function getWidgetStorageIssue(key: string) {
  return issues.get(key)
}

export function clearWidgetStorageIssue(key: string) {
  issues.delete(key)
}
