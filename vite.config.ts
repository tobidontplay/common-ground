import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import generouted from '@generouted/react-router/plugin'
import { cloudflare } from '@cloudflare/vite-plugin'
import { deepspaceBuild } from 'deepspace/build'
import { prerender } from './prerender.ts'

const appDir = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ command }) => {
  const isBuild = command === 'build'

  return {
    plugins: [
      react(),
      generouted(),
      // The Cloudflare plugin otherwise searches for a free inspector port by
      // enumerating every network interface. Restricted agent containers can
      // reject that OS call (`uv_interface_addresses`) even when loopback is
      // available. Inspector debugging is optional, so disable that probe in
      // the generated app and keep local dev/test startup deterministic.
      cloudflare({
        inspectorPort: false,
      }),
      // The app id `define`, the preview-secret cleanup, and the client dedupe
      // hint — all shipped by the SDK so a fix to any of them arrives with a
      // version bump, not an app edit. The app id is read from the wrangler
      // config THIS build targets (wrangler.toml, or the env-flattened config
      // `deepspace deploy --env` generates); src/constants.ts is the only
      // consumer.
      deepspaceBuild({ appDir }),
      // Prerendering is a production build concern. Keeping it out of the dev
      // config avoids watching prerender.ts while the Worker server starts.
      ...(isBuild ? [prerender()] : []),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      // Tailwind v4 emits `source(none)` in its generated layer import. The
      // current Lightning CSS minifier rejects that valid modern syntax, while
      // Vite's esbuild minifier handles the generated stylesheet correctly.
      cssMinify: 'esbuild',
    },
    optimizeDeps: {
      // generouted loads routes via `import.meta.glob`, which Vite's esbuild dep-scanner
      // does not evaluate — so every dep reachable only through the page tree (UI libs,
      // and deepspace via _app.tsx) is invisible to the cold scan, discovered late, and
      // triggers a re-optimize + full reload on first `dev` boot. That reload is where a
      // transient "Cannot read properties of null (reading 'useState')" can surface before
      // the error boundary recovers. Point the scanner at the route files (plus the html
      // entry) so the first optimize pass is complete and no late re-optimize fires.
      // Scoped to src/pages (NOT all of src) so worker-only modules — actions, cron, jobs,
      // ai, which import deepspace/worker — are not dragged into the client optimizer.
      // Dev-only; `vite build` ignores optimizeDeps.
      entries: ['./index.html', './src/pages/**/*.tsx'],
    },
  }
})
