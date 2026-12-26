import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pages } from './scripts/pages-plugin.mjs'

export default defineConfig({
  base: '/',
  plugins: [react(), pages()],
  server: {
    port: 3000,
    open: true,
  }
})
