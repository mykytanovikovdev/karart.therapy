// Fails when a production dependency has a licence that is not on the list.
import { execFileSync } from 'node:child_process'

const allowed = new Set([
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'ISC',
  'MIT',
  'MIT-0',
  'Python-2.0',
  'Unlicense',
  'WTFPL',
])

// Reviewed one by one: package name (or prefix ending with *) and its licence.
const exceptions = {
  // LGPL binary for local image work in Node. Loaded dynamically, never part of the Worker.
  '@img/sharp-libvips-*': 'LGPL-3.0-or-later',
  // Browser support data under CC-BY, used only while building.
  'caniuse-lite': 'CC-BY-4.0',
}

const isException = (name, licence) =>
  Object.entries(exceptions).some(
    ([key, reviewed]) =>
      licence === reviewed &&
      (key.endsWith('*') ? name.startsWith(key.slice(0, -1)) : name === key),
  )

/** `(MIT OR GPL-3.0)` passes when any option is allowed, `MIT AND X` when all are. */
const isAllowed = (licence) =>
  licence
    .replace(/[()]/g, '')
    .split(' OR ')
    .some((option) => option.split(' AND ').every((id) => allowed.has(id.trim())))

const byLicence = JSON.parse(
  execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }),
)

const packages = Object.entries(byLicence).flatMap(([licence, list]) =>
  list.map(({ name }) => ({ name, licence })),
)
const rejected = packages.filter(
  ({ name, licence }) => !isAllowed(licence) && !isException(name, licence),
)

if (rejected.length > 0) {
  console.error('Licences that need a decision:')
  for (const { name, licence } of rejected) console.error(`  ${name}: ${licence}`)
  process.exit(1)
}
console.log(`Licences: ${packages.length} production packages, all allowed`)
