import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Sends /api requests to the Express backend (npm run backend)
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
