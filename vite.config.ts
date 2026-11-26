import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies static assets/js, data/, and any extra root HTML files into dist/
      // so classic script tags and dynamic fetch("data/...") calls resolve in production builds.
      {
        name: 'copy-static-diva-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }
          const assetsJsSrc = path.resolve(__dirname, 'assets/js');
          const assetsJsDist = path.resolve(distDir, 'assets/js');
          if (fs.existsSync(assetsJsSrc)) {
            fs.cpSync(assetsJsSrc, assetsJsDist, {recursive: true, force: true});
          }
          const dataSrc = path.resolve(__dirname, 'data');
          const dataDist = path.resolve(distDir, 'data');
          if (fs.existsSync(dataSrc)) {
            fs.cpSync(dataSrc, dataDist, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          global: path.resolve(__dirname, 'global.html'),
          customize: path.resolve(__dirname, 'customize.html'),
          countries: path.resolve(__dirname, 'countries.html'),
          departments: path.resolve(__dirname, 'departments.html'),
          categories: path.resolve(__dirname, 'categories.html'),
          leaderboard: path.resolve(__dirname, 'leaderboard.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
