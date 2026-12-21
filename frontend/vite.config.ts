import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // ../shared/schemas importa 'zod', pero shared/ no tiene node_modules propio.
    // dedupe obliga a resolverlo desde frontend/node_modules (necesario en Vercel,
    // donde solo se instalan las dependencias de frontend/).
    dedupe: ['zod'],
  },
});
