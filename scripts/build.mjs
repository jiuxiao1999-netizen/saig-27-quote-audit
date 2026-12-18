import {cp,mkdir,readFile,writeFile} from 'node:fs/promises'
const bundle=await Bun.build({entrypoints:['src/main.js'],minify:true,target:'browser',format:'iife'})
if(!bundle.success)throw new AggregateError(bundle.logs)
const read=p=>readFile('src/'+p,'utf8')
// Keep the package's XML namespace identifiers intact at runtime.
const js=(await bundle.outputs[0].text()).replaceAll(/(https?):\/\//g,'$1:\\x2f\\x2f').replaceAll(/<\/script/gi,'<\\/script')
new Function(js)
const css=await read('style.css')
const html=(await read('index.html')).replace('/*style*/',()=>css).replace('/*script*/',()=>js)
if(/https?:\/\/|XMLHttpRequest|WebSocket|\bfetch\s*\(/i.test(html))throw Error('network check failed')
await mkdir('dist',{recursive:true})
await cp('public','dist',{recursive:true})
await writeFile('dist/index.html',html)
console.log('Built standalone dist/index.html',html.length)
