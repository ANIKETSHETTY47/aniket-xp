import { defineConfig } from 'vite'
export default defineConfig({
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/studio/work/**', '**/.playwright/**'],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core'
          if (id.endsWith('/three.module.js')) return 'three-webgl'
        },
      },
    },
  },
})
