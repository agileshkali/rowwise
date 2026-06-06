import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: './dist',
  },
  server: {
    host: 'localhost',
    port: 5173,
    watch: {
      ignored: ['**/src-tauri/target/**']
    }
  }
});