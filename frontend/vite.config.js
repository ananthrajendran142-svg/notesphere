import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // SockJS client references 'global', which doesn't exist natively in ES module environments
    global: 'window',
  },
  server: {
    port: 5173
  }
})
