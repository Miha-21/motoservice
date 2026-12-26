import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Zaledje dovoli samo ta izvor (CORS_ORIGIN), zato se vrata ne smejo spremeniti.
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    env: { VITE_API_URL: 'http://api.test/api/v1' },
    unstubGlobals: true,
  },
});
