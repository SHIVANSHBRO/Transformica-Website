import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { content } from './scripts/content.mjs'
import { pages } from './scripts/pages-plugin.mjs'

export default defineConfig({
  base: '/',
  plugins: [react(), content(), pages()],
  server: {
    port: 3000,
    open: true,
  }
})
