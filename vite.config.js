import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export default defineConfig(({ mode }) => ({
  resolve: { alias: mode === 'demo' ? [] : [{find:/^\.\/demo\/data$/, replacement:fileURLToPath(new URL('./src/demo/disabled.js',import.meta.url))},{find:/^\.\/demo\/gps$/,replacement:fileURLToPath(new URL('./src/demo/gps-disabled.js',import.meta.url))}] },
  plugins: [
    vue(),
    {
      name: 'moment-app-shell',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = [
          '/',
          '/index.html',
          '/icon.png',
          '/icon512.png',
          '/manifest.webmanifest',
          ...Object.keys(bundle)
            .filter((x) => x.startsWith('assets/'))
            .map((x) => '/' + x),
        ]
        const version = createHash('sha256')
          .update(mode + JSON.stringify(files))
          .digest('hex')
          .slice(0, 14)
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source:
            'const CACHE="moment-' +
            version +
            '", FILES=' +
            JSON.stringify(files) +
            ';\n' +
            readFileSync('sw-template.js', 'utf8'),
        })
      },
    },
  ],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8080' },
    port: 3000,
    strictPort: true,
    host: 'localhost',
  },
  preview: { host: '127.0.0.1', port: 3000, strictPort: true },
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist' },
}))



