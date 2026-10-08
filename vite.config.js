import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Root-absolute assets: prerendered routes (/projects/, /writings/slug/)
  // reference the same bundles. Requires hosting at a domain root
  // (GitHub Pages user site / custom domain / Netlify / Vercel).
  base: '/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
})
