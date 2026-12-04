
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build stamp: shown in the cloud menu and written to version.txt, so a running
// app can tell whether the server already has a newer build than the one the
// browser is holding on to.
const BUILD_ID = new Date().toLocaleString('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
});

export default defineConfig({
  // Relative asset URLs, so the same build works at a domain root and under a
  // subdirectory (GitHub Pages serves the app from /<repo>/).
  base: './',
  plugins: [
    react(),
    {
      name: 'emit-version-file',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.txt', source: BUILD_ID });
      },
    },
  ],
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  server: {
    port: 3000
  }
});
