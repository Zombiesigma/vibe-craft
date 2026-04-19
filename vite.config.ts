import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Izinkan akses dari luar container (0.0.0.0) saat di Codespaces
      host: process.env.CODESPACES === 'true' ? true : undefined,
      port: 3000,
      strictPort: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true'
        ? {
            // Di Codespaces, gunakan port klien 443 untuk WebSocket melalui HTTPS
            clientPort: process.env.CODESPACES === 'true' ? 443 : undefined,
          }
        : false,
    },
  };
});