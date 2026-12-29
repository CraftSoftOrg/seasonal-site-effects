import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    lib: { entry: { index: 'src/index.ts', auto: 'src/auto.ts' }, formats: ['es'] },
    rollupOptions: {
      output: {
        chunkFileNames(chunk) {
          // Pictures get readable names: art/tet-frame.js.
          const art = /occasions\/([^/]+)\/(\w+)\.ts$/.exec(chunk.facadeModuleId ?? '');
          return art ? `art/${art[1]}-${art[2]}.js` : 'core.js';
        },
      },
    },
  },
});
