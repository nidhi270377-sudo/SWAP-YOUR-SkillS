import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('framer-motion') || id.includes('motion-')) return 'vendor-motion';
          if (id.includes('recharts')) return 'vendor-recharts';
          if (id.includes('d3-') || id.includes('victory-vendor') || id.includes('lodash')) {
            return 'vendor-charts-deps';
          }
          if (id.includes('lucide-react')) return 'vendor-icons';
          return undefined;
        },
      },
    },
  },
});
