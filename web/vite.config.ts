import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/lenis')) return 'vendor-scroll'
          if (id.includes('node_modules/react')) return 'vendor-react'
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 8769,
  },
})
