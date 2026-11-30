import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site under /nexa-campus/. Override with BASE=/ for a custom domain.
export default defineConfig({
  base: process.env.BASE ?? '/nexa-campus/',
  plugins: [react()]
});
