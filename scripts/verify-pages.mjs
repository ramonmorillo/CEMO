import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('dist/index.html','utf8')
assert.doesNotMatch(html,/\/src\/|\.tsx|CEMO_Demo/)
const assets=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1])
for(const ext of ['.js','.css'])assert.ok(assets.some(x=>x.endsWith(ext)))
for(const file of assets){
 assert.match(file,/^\.\/assets\/[\w.-]+\.(js|css)$/)
 assert.ok(statSync('dist/'+file).size>0)
 if(file.endsWith('.js')){
  const js=readFileSync('dist/'+file,'utf8')
  assert.ok(js.includes('hnytylarjtcoakboomws.supabase.co'))
  assert.ok(!js.includes('Reiniciar demo'))
 }
}
