import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const frontend = resolve(root, 'frontend')

const changed = execFileSync('git', [
  'diff', '--name-only', '--diff-filter=ACMRT', '-z', 'HEAD', '--', 'frontend',
], { cwd: root, encoding: 'utf8' })

const untracked = execFileSync('git', [
  'ls-files', '--others', '--exclude-standard', '-z', '--', 'frontend',
], { cwd: root, encoding: 'utf8' })

const files = [...new Set([...changed.split('\0'), ...untracked.split('\0')])]
  .filter(path => /^frontend\/(?:src|tests)\/.+\.tsx?$/.test(path))
  .map(path => path.slice('frontend/'.length))

if (files.length === 0) process.exit(0)

const eslint = resolve(frontend, 'node_modules/eslint/bin/eslint.js')
if (!existsSync(eslint)) {
  console.log(JSON.stringify({
    systemMessage: 'ESLint ni nameščen. Najprej namesti frontend odvisnosti.',
  }))
  process.exit(0)
}

const result = spawnSync(process.execPath, [eslint, '--', ...files], {
  cwd: frontend,
  encoding: 'utf8',
})

console.log(JSON.stringify({
  systemMessage: result.status === 0
    ? `ESLint uspešen za ${files.length} spremenjenih datotek.`
    : `ESLint ni uspel:\n${result.stdout || result.stderr || result.error?.message}`,
}))