import { prepareDatabase } from '../prepare-database'

export default function setup(): void {
  prepareDatabase('.wrangler/state-int', 'integration-tests-only')
}
