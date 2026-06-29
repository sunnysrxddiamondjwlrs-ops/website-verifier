import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The shared config lives in the repo-root .env, one level above frontend/.
const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, '..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, '');
  const backendPort = env.PORT ?? '4000';

  return {
    plugins: [react()],
    // Load VITE_* vars from the repo root instead of frontend/.
    envDir: rootDir,
    resolve: {
      alias: { '@': path.resolve(here, 'src') },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
        },
      },
    },
  };
});
