// @ffm/playground/vite.config.js
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { createViteConfig, createDirectoryProxyPlugin } from '@fuyeor/config';

export default defineConfig(() => {
  const contentDir = resolve(import.meta.dirname, '../../proposal');

  return createViteConfig(
    {
      server: {
        host: '0.0.0.0',
        port: 7820,
        fs: {
          allow: [contentDir],
        },
        proxy: {
          // proxy to back-end
          '/v1': {
            target: 'http://localhost:3000',
            changeOrigin: true,
          },
        },
      },
      plugins: [
        createDirectoryProxyPlugin({
          route: '/v1/proposal',
          dir: contentDir,
        }),
      ],
    },
    import.meta.dirname,
  );
});
