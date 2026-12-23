import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // On your computer, /api requests are passed to the backend.
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:4000' } },
});
