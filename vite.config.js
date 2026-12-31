import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react()],
    server: {
      proxy: {
        // The backend rejects unknown browser origins, so in dev the request
        // goes through Vite and the Origin header is dropped.
        '/api': {
          target: env.VITE_PROXY_TARGET || 'https://staging-retail-api.zenxpos.com',
          changeOrigin: true,
          configure: (proxy) => proxy.on('proxyReq', (request) => request.removeHeader('origin')),
        },
        '/uploads': {
          target: env.VITE_PROXY_TARGET || 'https://staging-retail-api.zenxpos.com',
          changeOrigin: true,
          configure: (proxy) => proxy.on('proxyReq', (request) => request.removeHeader('origin')),
        },
      },
    },
  }
})
