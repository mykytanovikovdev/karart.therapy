// Runs on `pnpm install`. Copies hooks from scripts/git-hooks to .git/hooks without touching
// the git configuration, and never replaces a hook that came from somewhere else.
import { chmodSync, copyFileSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const source = path.join(import.meta.dirname, 'git-hooks')
const target = path.join(import.meta.dirname, '..', '.git', 'hooks')
const marker = 'Installed by scripts/install-git-hooks.mjs'

// No hooks in CI, in archives and in git worktrees, where .git is a file.
if (!process.env.CI && existsSync(target) && statSync(target).isDirectory()) {
  for (const name of readdirSync(source)) {
    const destination = path.join(target, name)
    if (existsSync(destination) && !readFileSync(destination, 'utf8').includes(marker)) {
      console.warn(`Skipped ${name}: .git/hooks already has another one`)
      continue
    }
    copyFileSync(path.join(source, name), destination)
    chmodSync(destination, 0o755)
  }
}
