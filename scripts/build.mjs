import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = { absWorkingDir: root, bundle: true, logLevel: 'info' };
await Promise.all([
  build({
    ...config,
    entryPoints: {
      main: 'src/ui/main.tsx',
      'theme-init': 'src/ui/shared/theme-init.ts',
      theme: 'src/ui/styles/theme.css',
      app: 'src/ui/styles/app.css',
      home: 'src/ui/styles/home.css',
      status: 'src/ui/styles/status.css',
      workspace: 'src/ui/shared/workspace.css',
      'status-history': 'src/ui/pages/status-history.ts',
      'geist-mono-LICENSE': 'src/ui/assets/geist-mono-LICENSE.txt',
      'down-bad': 'src/ui/assets/down-bad.svg',
    },
    outdir: 'public/assets',
    splitting: true,
    format: 'esm',
    minify: true,
    external: ['/assets/down-bad.svg'],
    loader: { '.woff2': 'file', '.svg': 'copy', '.txt': 'copy' },
    assetNames: '[name]-[hash]',
    chunkNames: 'chunks/[name]-[hash]',
    define: { 'process.env.NODE_ENV': '"production"' },
  }),
  build({
    ...config,
    entryPoints: ['src/ui/render.tsx'],
    outfile: 'dist/render.mjs',
    platform: 'node',
    format: 'esm',
    packages: 'external',
  }),
]);
