import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base` debe coincidir con el nombre del repositorio para GitHub Pages.
export default defineConfig({
  base: '/merycrisma/',
  plugins: [react()],
  build: {
    target: 'es2020',
  },
});
