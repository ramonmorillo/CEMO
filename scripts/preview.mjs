import {build} from 'esbuild'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
const result=await build({entryPoints:['src/main.tsx'],bundle:true,format:'iife',jsx:'automatic',minify:true,write:false,outdir:'dist-preview',
 define:{'import.meta.env.MODE':'"offline"','process.env.NODE_ENV':'"production"'},
 plugins:[{name:'offline',setup(b){b.onResolve({filter:/^\.\/supabase$/},()=>({path:resolve('scripts/preview-client.js')}))}}]})
const output=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
const js=output('.js').replace(/<\/script/gi,'<\\/script')
if(/supabase\.co|sb_publishable_|cemo-auth/.test(js))throw Error('La simulación no puede conectar a la base.')
mkdirSync('dist-preview',{recursive:true})
writeFileSync('dist-preview/CEMO_Demo.html',`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:;connect-src 'none';form-action 'none'"><title>CEMO · Demostración local</title><style>${output('.css')}</style><body><div id="root">Descarga el archivo y ábrelo en Chrome o Edge.</div><script>${js}</script></body></html>`)
