/** Production hosting can store the exact audited bytes compressed per title.
 * Ordinary builds and local development continue to use the original JSON. */
export async function fetchCatalogFile(path:string,options?:RequestInit):Promise<Response>{
 if(import.meta.env.VITE_DEXU_GZIP_CATALOGS!=='1'||!/^\/datasets\/[a-z0-9-]+-sample\.json$/.test(path))return fetch(path,options)
 const response=await fetch(path+'.gz',options)
 if(!response.ok)return response
 if(!response.body||typeof DecompressionStream==='undefined')throw Error('Seu navegador não suporta a descompactação dos catálogos. Atualize-o para continuar.')
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip')),{status:response.status,statusText:response.statusText,headers:{'Content-Type':'application/json; charset=utf-8'}})
}
