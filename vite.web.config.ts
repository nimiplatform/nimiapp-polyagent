import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nimiAppVitePlugin } from '@nimiplatform/app-tools/vite';

const appRoot = import.meta.dirname;
const webOutDir = path.join(appRoot, 'dist-web');

export default defineConfig(({ mode }) => ({
  root: path.join(appRoot, 'web'),
  cacheDir: path.join(appRoot, '.vite'),
  plugins: [
    nimiAppVitePlugin({
      root: appRoot,
      env: { ...loadEnv(mode, appRoot, ''), ...process.env },
      release: mode === 'web-release',
    }),
    react(),
    tailwindcss(),
  ],
  build: {
    outDir: webOutDir,
    emptyOutDir: true,
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  },
  server: {
    fs: { allow: ['web', 'src', 'node_modules'].map((dir) => path.join(appRoot, dir)) },
    watch: { ignored: ['**/.nimi/local/**', '**/dist-web/**'] },
  },
}));
