import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:4000',
    changeOrigin: true,
  },
  '/uploads': {
    target: 'http://127.0.0.1:4000',
    changeOrigin: true,
  },
  '/video-uploads': {
    target: 'http://127.0.0.1:4000',
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
})
