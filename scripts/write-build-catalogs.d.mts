export function writeCatalogOutputs<T extends string>(root:string,outDir:string,ids:readonly T[],load:(id:T)=>unknown):void
