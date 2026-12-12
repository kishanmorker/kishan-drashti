// Vite config for the Dec 2026 redesign sites (web/mockups/<id>/).
// Dev: HMR off, so editing one site never reloads the pages of another (reliable headless QA while
// several sites are worked on at once). Reload the page to see a change.
// Build: every site plus the chooser page into web/dist-mockups/ (static files; works from any sub-path,
// because kit.ts asset() resolves images relative to /mockups/).
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const mockupsDir = path.resolve(__dirname, 'mockups')
const sites = readdirSync(mockupsDir).filter(
  (d) => !d.startsWith('_') && existsSync(path.join(mockupsDir, d, 'index.html')),
)
const input: Record<string, string> = { chooser: path.join(mockupsDir, 'index.html') }
for (const s of sites) input[s] = path.join(mockupsDir, s, 'index.html')

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
    hmr: false,
  },
  build: {
    outDir: 'dist-mockups',
    emptyOutDir: true,
    rollupOptions: { input },
  },
})
