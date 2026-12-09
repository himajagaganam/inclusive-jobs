import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { resources } from './src/i18n/resources.js';

const localePrefix = 'virtual:inclusivejobs-locale-';
const localeResources = {
  name: 'inclusivejobs-locales',
  resolveId(id) {
    return id.startsWith(localePrefix) && Object.hasOwn(resources,id.slice(localePrefix.length)) ? '\0'+id : undefined;
  },
  load(id) {
    if (id.startsWith('\0'+localePrefix)) return 'export default '+JSON.stringify(resources[id.slice(localePrefix.length+1)]);
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), localeResources],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:5000',
    },
  },
});
