import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

const root = fileURLToPath(new URL('../../../', import.meta.url))
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, ['HOSMIND_API', 'PORT'])
  const proxy = {
    '/api': {
      target: env.HOSMIND_API || `http://127.0.0.1:${env.PORT || '8000'}`,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  }
  return {
    envDir: root,
    plugins: [react(), tailwindcss()],
    server: { proxy, strictPort: true },
    preview: { proxy, strictPort: true },
  }
})
