import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (
            id.includes('react') ||
            id.includes('react-dom') ||
            id.includes('react-router') ||
            id.includes('@mui') ||
            id.includes('@emotion') ||
            id.includes('stylis')
          ) {
            return 'vendor-ui';
          }
          if (id.includes('axios') || id.includes('aos')) {
            return 'vendor-utils';
          }
        },
      },
    },
  },
});
