import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Flask keeps the API, photos, and thumbnails on port 5000 during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:5000',
      '/photos': 'http://127.0.0.1:5000',
      '/thumbnails': 'http://127.0.0.1:5000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
