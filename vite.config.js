import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Dev-only same-origin proxy. With VITE_API_BASE_URL=/api/v1 the browser talks only to Vite, and
  // Vite forwards /api/* to the backend — so no CORS setup is needed while developing. Override the
  // target with DEV_PROXY_TARGET (default: the team backend / the stub on port 8000).
  const target = env.DEV_PROXY_TARGET || 'http://127.0.0.1:8000'
  return {
    plugins: [react()],
    server: { proxy: { '/api': { target, changeOrigin: true } } },
  }
})
