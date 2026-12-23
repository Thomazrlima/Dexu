import { historicalTypeChart } from '../data/type-chart'
import { type Generation,type PokemonType,typesForGeneration } from './games'
/** Fixed battle matrix: legacy II–V chart, RBY original differences, modern VI+ Fairy and Steel changes. */
export function historicalTypeChartFor(generation:Generation):Record<PokemonType,Record<PokemonType,number>>{
 const types=typesForGeneration(generation),old=historicalTypeChart as Record<string,Record<string,number>>
 const matrix=Object.fromEntries(types.map(a=>[a,Object.fromEntries(types.map(d=>[d,old[a]?.[d]??1]))])) as Record<PokemonType,Record<PokemonType,number>>
 if(generation===1){matrix.ghost.psychic=0;matrix.bug.poison=2;matrix.poison.bug=2;matrix.ice.fire=1}
 if(generation>=6){
  matrix.ghost.steel=1;matrix.dark.steel=1
  for(const t of ['fighting','dragon','dark'] as const)matrix.fairy[t]=2
  for(const t of ['fire','poison','steel'] as const)matrix.fairy[t]=.5
  for(const t of ['fighting','bug','dark'] as const)matrix[t].fairy=.5
  for(const t of ['poison','steel'] as const)matrix[t].fairy=2
  matrix.dragon.fairy=0
 }
 return matrix
}
