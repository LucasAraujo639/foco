import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: 'localhost',
    port: 5317,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.PORT ?? 4317}` },
    watch: { ignored: ['**/vault/**'] },
  },
})
