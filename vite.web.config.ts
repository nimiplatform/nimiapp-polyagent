import path from 'node:path';
import { defineConfig, loadEnv, mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nimiWebViteConfig } from '@nimiplatform/app-tools/web';

const appRoot = import.meta.dirname;
export default defineConfig(({ command, mode }) =>
  mergeConfig(
    {
      root: path.join(appRoot, 'web'),
      build: { outDir: path.join(appRoot, 'dist-web'), emptyOutDir: true },
      plugins: [react(), tailwindcss()],
      resolve: { dedupe: ['react', 'react-dom', 'react/jsx-runtime'] },
      server: {
        fs: { allow: ['web', 'src', 'node_modules'].map(dir => path.join(appRoot, dir)) },
        watch: { ignored: ['**/.nimi/local/**', '**/dist-web/**'] },
      },
    },
    nimiWebViteConfig({
      root: appRoot,
      env: { ...loadEnv(mode, appRoot, ''), ...process.env },
      serve: command === 'serve',
      release: mode === 'web-release',
    }),
  ),
);
