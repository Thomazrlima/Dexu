import {games,type GameId} from './games'
export type SpeciesRow=[string,number,number,number,number[],number]
export interface BreedingData {source:string;hashes:Record<string,string>;species:Record<string,SpeciesRow>;eggMoves:Record<string,Record<string,number[]>>;moves:Record<string,string>}
export type Sex='male'|'female'|'unknown'
export type Item='none'|'everstone'|'destiny-knot'|'incense'
export interface Parent {id:number;sex:Sex;item:Item;values:(number|null)[];moves:number[];nature?:string}
export const groupLabels=['','Monstro','Água 1','Inseto','Voador','Campo','Fada','Planta','Humanoide','Água 3','Mineral','Amorfo','Água 2','Ditto','Dragão','Não reproduz']
export const statLabels=['PV','Ataque','Defesa','At. Esp.','Def. Esp.','Velocidade']
export const dvLabels=['Ataque','Defesa','Especial','Velocidade']
export const unsupported=new Set<GameId>(['red','blue','yellow','lets-go-pikachu','lets-go-eevee','legends-arceus','legends-za'])
export const supportsBreeding=(game:GameId)=>!unsupported.has(game)
const historical:Record<number,number[]>={280:[11],281:[11],282:[11],328:[3],329:[3],330:[3],475:[11],701:[8],712:[1],713:[1],714:[4],715:[4]}
export const eggGroups=(data:BreedingData,id:number,generation:number)=>generation<8&&historical[id]?historical[id]:data.species[id]?.[4]??[]
export const sexes=(row:SpeciesRow):Sex[]=>row[3]===-1?['unknown']:row[3]===0?['male']:row[3]===8?['female']:['female','male']
export const incenseBabies:Record<number,number>={298:183,360:202,406:315,433:358,438:185,439:122,440:113,446:143,458:226}
const specialPairs:Record<number,number[]>={29:[29,32],32:[29,32],313:[313,314],314:[313,314]}
export const baseSpecies=(data:BreedingData,id:number,generation:number):number=>{
 let x=id,seen=new Set<number>()
 while(data.species[x]?.[2]&&data.species[data.species[x][2]]?.[1]<=generation&&!seen.has(x)){seen.add(x);x=data.species[x][2]}
 return x
}
export interface BreedResult {status:'compatible'|'conditional'|'incompatible'|'unsupported';reason:string;children:number[]}
export function compatible(data:BreedingData,game:GameId,a:Parent,b:Parent):BreedResult{
 const g=games[game].generation
 const result=(status:BreedResult['status'],reason:string,children:number[]=[]):BreedResult=>({status,reason,children})
 if(!supportsBreeding(game))return result('unsupported','Esta edição não permite produzir ovos por cruzamento.')
 const sa=data.species[a.id],sb=data.species[b.id]
 if(!sa||!sb||sa[1]>g||sb[1]>g||!sexes(sa).includes(a.sex)||!sexes(sb).includes(b.sex))return result('incompatible','Escolha pais e sexos válidos para a edição.')
 const ga=eggGroups(data,a.id,g),gb=eggGroups(data,b.id,g)
 if(!ga.length||!gb.length)return result('conditional','Grupos de ovo não confirmados.')
 // Manaphy is a special exception: Ditto produces Phione.
 const specialManaphy=(a.id===132&&b.id===490)||(b.id===132&&a.id===490)
 if(!specialManaphy&&(ga.includes(15)||gb.includes(15)))return result('incompatible','Um dos pais pertence ao grupo que não pode reproduzir.')
 if(a.id===132&&b.id===132)return result('incompatible','Dois Ditto não produzem ovos.')
 const ditto=a.id===132||b.id===132
 if(!ditto&&(a.sex==='unknown'||b.sex==='unknown'||a.sex===b.sex||!ga.some(x=>gb.includes(x))))return result('incompatible','Sem Ditto, os pais precisam compartilhar um grupo de ovo e ter sexos opostos.')
 const mother=ditto?(a.id===132?b:a):(a.sex==='female'?a:b)
 let child=specialManaphy?489:baseSpecies(data,mother.id,g)
 // Tauros/Miltank and distinct regional forms are not inferred beyond base species.
 if(g>=3&&g<=8&&incenseBabies[child]&&a.item!=='incense'&&b.item!=='incense')child=incenseBabies[child]
 const children=specialPairs[child]?.filter(id=>data.species[id][1]<=g)??[child]
 const hasOwnIncense=g>=3&&g<=8&&incenseBabies[child]&&(a.item==='incense'||b.item==='incense')
 if(g===2){
   for(const [p,row] of [[a,sa],[b,sb]] as const){const dv=p.values[0];if(row[3]>0&&row[3]<8&&dv!==null&&dv!==undefined&&p.sex!==(dv<2*row[3]?'female':'male'))return result('incompatible','Sexo e DV de Ataque informados não coincidem nesta geração.')}
   const complete=[a.values[1],b.values[1],a.values[2],b.values[2]].every(x=>x!==null&&x!==undefined)
   if(!complete)return result('conditional','Preencha os DVs de Defesa e Especial dos dois pais para descartar a restrição de parentesco da geração II.',children)
   if(a.values[1]===b.values[1]&&Math.abs(a.values[2]!-b.values[2]!)%8===0)return result('incompatible','DVs coincidentes de Defesa e Especial impedem o cruzamento nesta geração.')
 }
 if(specialPairs[child])return result('conditional','Família com descendentes de espécies distintas; opções podem depender do pai e da edição.',children)
 if(hasOwnIncense)return result('conditional','O bebê depende do incenso específico da família; confirme o item correto e sua disponibilidade.',children)
 return result('compatible','Combinação compatível pelos grupos e sexos informados. Não garante acesso aos pais nem forma regional.',children)
}
export function eggMovesFor(data:BreedingData,game:GameId,id:number):number[]{return data.eggMoves[games[game].versionGroupId]?.[id]??[]}
export function inheritedEggMoves(data:BreedingData,game:GameId,child:number,a:Parent,b:Parent):number[]{
 const generation=games[game].generation
 // Gen II–V only father; Ditto combinations deliberately not claiming move inheritance.
 if(generation<=5&&(a.id===132||b.id===132))return []
 const donors=generation>=6?[a,b]:[a,b].filter(p=>p.sex==='male')
 return eggMovesFor(data,game,child).filter(m=>donors.some(p=>p.moves.includes(m)))
}
export const ivInheritanceCount=(game:GameId,knot:boolean):number|null=>supportsBreeding(game)&&(games[game].generation>=5||game==='heartgold'||game==='soulsilver')?(games[game].generation>=6&&knot?5:3):null
/** Exact under uniform distinct inherited stats, parent independently chosen 50/50, random 0–31.
 * Does not model Power items, Hyper Training, shiny odds, RNG seeds or ability/nature. */
export function ivTargetProbability(a:(number|null)[],b:(number|null)[],target:boolean[],inherited:number):number|null{
 if(a.length!==6||b.length!==6||target.length!==6||a.some(v=>v===null||!Number.isInteger(v)||v! < 0||v! > 31)||b.some(v=>v===null||!Number.isInteger(v)||v! < 0||v! > 31)||![3,5].includes(inherited))return null
 let sum=0,count=0
 for(let mask=0;mask<64;mask++){
  if(mask.toString(2).replace(/0/g,'').length!==inherited)continue
  let p=1
  for(let i=0;i<6;i++)if(target[i])p*=(mask&(1<<i))?((Number(a[i]===31)+Number(b[i]===31))/2):1/32
  sum+=p;count++
 }
 return sum/count
}

export function natureHint(game:GameId,a:Parent,b:Parent):string{
 const holders=[a,b].filter(p=>p.item==='everstone')
 if(!holders.length)return 'Sem Everstone selecionada.'
 if(games[game].generation>=6||game==='black-2'||game==='white-2'){
  return holders.length===1?(holders[0].nature?'Natureza herdada: '+holders[0].nature+'.':'Informe a natureza original do portador para prever a herança.'):(holders.every(p=>p.nature)?'Natureza de um dos portadores, escolhida ao acaso: '+holders.map(x=>x.nature).join(' / ')+'.':'Ambos seguram Everstone; informe as naturezas originais.')
 }
 if(['ruby','sapphire','firered','leafgreen'].includes(game))return 'Everstone não transmite natureza nesta edição.'
 if(game==='emerald'||['diamond','pearl','platinum'].includes(game))return 'Nesta edição, a fêmea ou Ditto com Everstone pode transmitir natureza; em Diamond, Pearl e Platinum, os pais também precisam ter o mesmo idioma. Não calculamos odds.'
 return 'A Everstone pode transmitir a natureza de qualquer portador; não calculamos odds neste caso.'
}
