import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const {output}=await build({
 mode:'skeleton-test',
 build:{write:false,assetsInlineLimit:2000000,rollupOptions:{input:'dev/skeleton-test.html',output:{inlineDynamicImports:true}}}
})
const js=output.find(x=>x.type==='chunk'&&x.isEntry).code.replace(/<\/script/gi,'<\\/script')
const css=output.filter(x=>x.fileName.endsWith('.css')).map(x=>x.source).join('\n')
const html=readFileSync('dev/skeleton-test.html','utf8')
 .replace(/<link[^>]*>/g,'')
 .replace('</head>',()=>'<style>'+css+'</style></head>')
 .replace(/<script[^>]*><\/script>/,()=>'<script type="module">'+js+'</script>')
mkdirSync('dist-skeleton',{recursive:true})
writeFileSync('dist-skeleton/skeleton-test.html',html)
console.log('Standalone preview: dist-skeleton/skeleton-test.html')
