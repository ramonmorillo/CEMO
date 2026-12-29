import './preview.mjs'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const html=readFileSync('dist-preview/CEMO_Demo.html','utf8')
const js=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))
const css=html.split('<style>')[1].split('</style>')[0]
if(js.length<200000||!css||/supabase\.co|sb_publishable_|cemo-auth/.test(js))throw Error('Paquete de simulación inválido')
const rev=createHash('sha256').update(js+css).digest('hex').slice(0,12)
mkdirSync('validation',{recursive:true})
for(const [ext,content] of Object.entries({js,css}))writeFileSync('validation/app-'+rev+'.'+ext,content)
copyFileSync('node_modules/xlsx/LICENSE','validation/LICENSE-xlsx.txt')
const source=readFileSync('index.html','utf8')
const tags=`<!-- validation -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="./validation/app-${rev}.css">
<script defer src="./validation/app-${rev}.js"></script>
<!-- /validation -->`
if(!source.includes('<!-- validation -->'))throw Error('Falta marcador de validación')
writeFileSync('index.html',source.replace(/<!-- validation -->[\s\S]*?<!-- \/validation -->/,tags))
