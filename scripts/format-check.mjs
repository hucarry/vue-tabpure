import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import prettier from 'prettier'
import { resolve } from 'node:path'

const base = process.env.TABPURE_FORMAT_BASE || process.argv[2] || 'HEAD'
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const gitOptions = { cwd: root, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
// Separate local edits from committed PR changes. Diffing the base directly
// would also inspect unrelated changes made only on the target branch.
const tracked = execFileSync(
  'git',
  ['-c', 'core.safecrlf=false', 'diff', '--name-only', '--diff-filter=ACMR', '-z', 'HEAD'],
  gitOptions,
)
const committed = execFileSync(
  'git',
  ['diff', '--name-only', '--diff-filter=ACMR', '-z', base + '...HEAD'],
  gitOptions,
)
const untracked = execFileSync(
  'git',
  ['ls-files', '--others', '--exclude-standard', '-z'],
  gitOptions,
)
const files = [...new Set((tracked + committed + untracked).split(String.fromCharCode(0)))].filter(
  (file) => /\.(?:ts|vue|css|mjs|json|ya?ml)$/i.test(file),
)
let failures = 0
let checked = 0
for (const file of files) {
  const absolute = resolve(root, file)
  const config = await prettier.resolveConfig(absolute)
  const info = await prettier.getFileInfo(absolute, {
    ignorePath: resolve(root, '.prettierignore'),
  })
  if (info.ignored || !info.inferredParser) continue
  let source
  try {
    source = await readFile(absolute, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') continue
    throw error
  }
  checked++
  // Honor an explicit project choice, otherwise tolerate Git's CRLF checkout
  // conversion on Windows while checking the same formatting on Linux CI.
  if (!(await prettier.check(source, { endOfLine: 'auto', ...config, filepath: absolute }))) {
    console.error('Format required: ' + file)
    failures++
  }
}
console.log('Checked formatting for ' + checked + ' changed files against ' + base)
if (failures) process.exitCode = 1
