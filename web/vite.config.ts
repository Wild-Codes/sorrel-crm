import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const webPort = Number(process.env.SORREL_WEB_PORT) || 4310;
const apiPort = Number(process.env.SORREL_API_PORT) || 4311;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    proxy: {
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
});
