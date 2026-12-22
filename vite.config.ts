import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * El TV carga la app desde file://, donde los scripts type="module" fallan.
 * En el build se genera un bundle IIFE y se carga como script clásico.
 */
function classicScript(): Plugin {
  return {
    name: 'spay-classic-script',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, ''),
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), classicScript()],
  // Proxy solo para desarrollo local. En producción hay que crear el mismo
  // reverse proxy /videoapi -> https://videoapi.la en el hosting/backend.
  server: {
    proxy: {
      '/videoapi': {
        target: 'https://videoapi.la',
        changeOrigin: true,
        secure: true,
       rewrite: (path) => path.replace(/^\/videoapi/, ''),
      },
    },
  },
  build: {
    target: 'chrome53', // webOS 4.x
    cssTarget: 'chrome53',
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
