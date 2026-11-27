import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = `http://localhost:${env.PORT || 3001}`;
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': api, '/uploads': api },
      // gravações no banco não devem recarregar a página
      watch: { ignored: ['**/data/**'] },
    },
    build: { outDir: 'dist', emptyOutDir: true },
  };
});
