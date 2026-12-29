const ref='hnytylarjtcoakboomws'
export function prepare(project,sql){
 if(project?.ref!==ref||project.id!==ref||project.name!=='multiCMO'||project.database?.postgres_engine!=='17'||project.database?.host!=='db.'+ref+'.supabase.co') throw Error('Proyecto no verificado')
 return {project_id:ref,query:"set local cemo.target='"+ref+"';\n"+sql}
}
