import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (name) => readFileSync(name, 'utf8')
const { output } = await build({
  mode: 'demo',
  build: {
    write: false,
    assetsInlineLimit: 2000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const js = output
  .find((x) => x.type === 'chunk')
  .code
  .replace(/<\/script/gi, '<\\/script')
const css = output
  .filter((x) => x.fileName.endsWith('.css'))
  .map((x) => x.source)
  .join('\n')
const licenses = ['vue', 'vue-router', 'pinia']
  .map((n) => n + '\n' + read('node_modules/' + n + '/LICENSE'))
  .concat(read('public/lucide-LICENSE.txt'))
  .join('\n')
const html = read('index.html')
  .replace(/<link[^>]*>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      js +
      '</script>\n<!--\n' +
      licenses.replaceAll('--', '—') +
      '\n-->',
  )
writeFileSync('moment-seoul.html', html)

