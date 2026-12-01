import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from the root of the nexacampus.tech custom domain. To build for a sub-path
// (e.g. a project page at <user>.github.io/<repo>/), override it: BASE=/<repo>/ npm run build
export default defineConfig({
  base: process.env.BASE ?? '/',
  plugins: [react()]
});
