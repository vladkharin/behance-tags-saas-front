/// <reference types="vitest" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'check-guest-entry',
    apply: 'build',
    generateBundle(_, bundle) {
      const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry && file.facadeModuleId?.endsWith('/index.html'))
      if (!entry) return // SSR entry
      const initial = new Set([entry.fileName])
      for (const name of initial) {
        const file = bundle[name]
        if (file?.type !== 'chunk') continue
        for (const dependency of file.imports) initial.add(dependency)
        const heavy = file.moduleIds.find(id => /\/(pages\/(Admin)?Dashboard\.tsx$|node_modules\/recharts\/)/.test(id))
        if (heavy) this.error('Unexpected dashboard module in the public entry: ' + heavy)
      }
    },
  }],
  build: {
    // Match the exact immutable asset pattern in deploy/reliability/beranked-network.conf.
    rolldownOptions: { output: { chunkFileNames: 'assets/index-[hash:8].js' } },
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: './src/test/setup.ts',
  },
})
