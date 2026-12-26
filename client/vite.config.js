import path from 'path';
import { fileURLToPath } from 'url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(projectRoot, 'src'),
    },
  },

  optimizeDeps: {
    include: ["lucide-react"],
  },

  server: {
    port: 5173,
    open: false,
    host: true,
  },
});
