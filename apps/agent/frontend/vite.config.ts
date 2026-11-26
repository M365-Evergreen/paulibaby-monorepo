import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/agents': {
        target: process.env.VITE_WORKER_URL,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
