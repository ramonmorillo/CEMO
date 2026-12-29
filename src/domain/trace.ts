// Referencias de la interfaz y del diccionario. La migración histórica no se modifica.
const pages:Record<string,number>={
 NAIVE:7,GAIT:17,FATIGUE_SCALE:17,FATIGUE_SCORE:17,SPAST_IMPACT:17,
 DOSE:17,FREQUENCY:17,DMT_CHANGE:17,COORDINATION:18
}
export function sourcePage(f:{code:string;page:number}){return pages[f.code]??f.page}
export const contextNotes:Record<string,string>={
 DOSE:'No comparar dosis sin medicamento, unidad y frecuencia. El corte excluye esos textos.',
 VALUE:'No comparar valores sin parámetro ni unidad. El corte excluye ambos textos.',
 FATIGUE_SCORE:'No comparar intensidades sin conocer la escala local. El corte excluye su nombre.',
 DISTANCE:'Unidad de distancia pendiente de normalización entre centros.'
}
