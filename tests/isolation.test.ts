import {it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
it('rechaza referencias y contenidos heredados',()=>{
 const bad=RegExp(['efjpjpon'+'blmdjlhmmiet','car'+'mo[_-]','cardio'+'vascular','hipo'+'lipem','\\bLD'+'L\\b','estati'+'nas','\\bRC'+'V\\b','\\bPR'+'M\\b','\\bS4'+'8\\b'].join('|'),'i')
 for(const dir of ['src','supabase','scripts','.github','tests','.']){
 for(const p of readdirSync(dir,{recursive:dir!=='.',withFileTypes:true}))
 if(p.isFile()&&!p.name.endsWith('tsbuildinfo')&&!p.name.startsWith('.env')){
 const file=p.parentPath+'/'+p.name
 expect(file+' '+readFileSync(file,'utf8'),file).not.toMatch(bad)
 }}
})
