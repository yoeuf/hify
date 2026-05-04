import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@ui': path.resolve(__dirname, '../packages/ui/src'),
      'l_i18n': path.resolve(__dirname, 'src/lib/lt.tsx'),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
  },
})
