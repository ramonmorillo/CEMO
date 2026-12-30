import type {Row} from '../lib/study'
// EM01–EM13 según protocolo p. 16. Ampliación documentada en references.json. Los códigos son locales.
export const catalogue=['ocrelizumab','ofatumumab','natalizumab','alemtuzumab','cladribina','fingolimod','ozanimod','ponesimod','teriflunomida','baclofeno','tizanidina','amantadina','fampridina','fumarato de dimetilo','fumarato de diroximel','siponimod','ublituximab','interferón beta-1a','interferón beta-1b','peginterferón beta-1a','acetato de glatiramero'].map((name,i)=>({name,id:'EM'+String(i+1).padStart(2,'0'),group:i<9||i>=13?'Modificadores de la enfermedad':'Sintomáticos'}))
export function drugCode(name:string){
 return catalogue.find(x=>x.name===name.trim().toLowerCase())?.id
}
const blocks:Record<string,string>={
 'Estudios y entorno familiar':'SEX EDUCATION OCCUPATION FAMILY_SUPPORT',
 'Tabaco':'SMOKING CIG_DAY SMOKE_YEARS QUIT_YEARS',
 'Diagnóstico e inicio':'DX_YEAR NAIVE',
 'Forma clínica y discapacidad':'WEIGHT HEIGHT MS_TYPE MS_DURATION PROGRESSION EDSS',
 'Fatiga y espasticidad':'FATIGUE SPASTICITY FATIGUE_SCALE FATIGUE_SCORE SPAST_IMPACT',
 'Otros síntomas':'NEURO_PAIN URINARY BOWEL BALANCE COGNITION MOOD GAIT',
 'Autonomía y apoyos':'BASIC_AUTONOMY INSTR_AUTONOMY SOCIAL_SUPPORT CAREGIVER',
 'Acceso y comunicación':'MOBILE_ACCESS INTERNET_ACCESS VIDEO_ACCESS DISTANCE',
 'Barreras':'ECON_BARRIER COG_BARRIER PHYSICAL_BARRIER ORG_BARRIER',
 'Tratamiento y pauta':'DRUG CLASS DOSE UNIT FREQUENCY',
 'Cambios':'DMT_CHANGE REASON',
 'Eventos e infecciones':'DMT_AE INFECTION PML',
 'Controles habituales':'SAFETY_PARAM VALUE MEASURE_UNIT'
}
export function groupsOf<T extends {code:string}>(fields:T[],section:string){
 const groups=new Map<string,T[]>()
 for(const field of fields){
 const key=Object.keys(blocks).find(k=>blocks[k].split(' ').includes(field.code))||section
 groups.set(key,[...(groups.get(key)||[]),field])
 }
 return Array.from(groups)
}
export function coverage(fields:{code:string}[],values:Row){
 return fields.filter(x=>values[x.code]!=null&&String(values[x.code]).trim()!=='').length
}
