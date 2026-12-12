import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/ZooZone/',
  server: {
    watch: {
      ignored: ['**/backend/**', '**/node_modules/**']
    }
  }
})
