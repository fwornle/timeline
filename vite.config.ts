import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001, // Use a different port for the frontend
    proxy: {
      // KB commit history lives in the coding obs-api (GET /history/*).
      '/history': {
        target: process.env.OBS_API_URL ?? 'http://localhost:12436',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'http://localhost:3030',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  publicDir: 'public',
  build: {
    assetsDir: 'assets',
    outDir: 'dist',
  }
})
