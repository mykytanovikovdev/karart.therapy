import type { KnipConfig } from 'knip'

const config: KnipConfig = {
  // The plugin runs payload.config.ts, which needs Cloudflare bindings.
  payload: false,
  entry: ['open-next.config.ts', 'scripts/*', 'src/payload.config.ts', 'src/migrations/index.ts'],
  ignore: ['src/payload-types.ts'],
  project: ['*.{ts,mts,mjs}', '{scripts,src,tests}/**/*.{ts,tsx,js,mjs}'],
}

export default config
