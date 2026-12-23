import { historicalTypeChart } from '../data/type-chart'
import { type Generation,type PokemonType,typesForGeneration } from './games'
/** Fixed battle type matrix from RBY matchups and the common II–IV matrix.
 * For Gen I the original ROM is authoritative, including Ghost→Psychic bug.
 * No Fairy or post-Gen-IV Steel changes are introduced.
 */
export function historicalTypeChartFor(generation:Generation):Record<PokemonType,Record<PokemonType,number>>{
 const types=typesForGeneration(generation)
 const matrix=Object.fromEntries(types.map(a=>[a,Object.fromEntries(types.map(d=>[d,historicalTypeChart[a][d]]))])) as Record<PokemonType,Record<PokemonType,number>>
 if(generation===1){matrix.ghost.psychic=0;matrix.bug.poison=2;matrix.poison.bug=2;matrix.ice.fire=1}
 return matrix
}
