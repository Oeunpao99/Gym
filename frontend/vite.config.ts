import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 5173,
      // Used when VITE_API_BASE_URL is empty, so phones on the same network can reach the API.
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:8000' },
    },
  }
})
