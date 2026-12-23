/** Generation/version contract. Metadata alone NEVER makes a game playable.
 * Historical battle tables: pret/pokered data/types/type_matchups.asm,
 * pret/pokecrystal data/types/type_matchups.asm, pret/pokeemerald constants,
 * pret/pokeplatinum/docs/datafiles/moves.md. See docs/research/domain-multijogo.md.
 */
export const allTypes = ['normal','fighting','flying','poison','ground','rock','bug','ghost','steel','fire','water','grass','electric','psychic','ice','dragon','dark'] as const
export type PokemonType = typeof allTypes[number]
export type Generation = 1|2|3|4
export type CampaignCutoff = 'before-first-champion'|'before-first-red'
export type DamageCategory = 'physical'|'special'|'status'|'variable'
export type GameId = 'red'|'blue'|'yellow'|'gold'|'silver'|'crystal'|'ruby'|'sapphire'|'emerald'|'firered'|'leafgreen'|'diamond'|'pearl'|'platinum'|'heartgold'|'soulsilver'
export interface FieldMove { moveId:string; capability:string; machine:string }
export interface GameDescriptor {
  id:GameId; versionId:number; versionGroupId:number; versionGroup:string; generation:Generation;
  cutoff:CampaignCutoff; region:string; platform:'game-boy'|'game-boy-color'|'game-boy-advance'|'nintendo-ds';
  name:string; fieldMoves:readonly FieldMove[]; tmCount:number; hasMoveReminder:boolean
}
type FieldSlug = 'cut'|'fly'|'surf'|'strength'|'flash'|'whirlpool'|'waterfall'|'rock-smash'|'dive'|'defog'|'rock-climb'
const labels:Record<FieldSlug,string>={cut:'Cortar',fly:'Voar',surf:'Surfar',strength:'Força',flash:'Iluminar',whirlpool:'Redemoinho',waterfall:'Subir cachoeiras','rock-smash':'Quebrar pedras',dive:'Mergulhar',defog:'Dissipar neblina','rock-climb':'Escalar rochas'}
const hms=(moves:readonly FieldSlug[]):FieldMove[]=>moves.map((id,index)=>({moveId:id,capability:labels[id],machine:'HM'+String(index+1).padStart(2,'0')}))
const kantoI=hms(['cut','fly','surf','strength','flash'])
const johtoII=[...hms(['cut','fly','surf','strength','flash','whirlpool','waterfall']),{moveId:'rock-smash',capability:labels['rock-smash'],machine:'TM08'}]
const hoenn=hms(['cut','fly','surf','strength','flash','rock-smash','waterfall','dive'])
const kantoIII=hms(['cut','fly','surf','strength','flash','rock-smash','waterfall'])
const sinnoh=hms(['cut','fly','surf','strength','defog','rock-smash','waterfall','rock-climb'])
const johtoIV=hms(['cut','fly','surf','strength','whirlpool','rock-smash','waterfall','rock-climb'])
function game(id:GameId,name:string,versionId:number,versionGroupId:number,versionGroup:string,generation:Generation,region:string,platform:GameDescriptor['platform'],fieldMoves:readonly FieldMove[]):GameDescriptor {
  return {id,name,versionId,versionGroupId,versionGroup,generation,region,platform,fieldMoves,
    cutoff:region==='Johto e Kanto'?'before-first-red':'before-first-champion',
    tmCount:generation===4?92:50,hasMoveReminder:generation>=3}
}
export const games:Readonly<Record<GameId,GameDescriptor>>=Object.freeze({
 red:game('red','Red',1,1,'red-blue',1,'Kanto','game-boy',kantoI),
 blue:game('blue','Blue',2,1,'red-blue',1,'Kanto','game-boy',kantoI),
 yellow:game('yellow','Yellow',3,2,'yellow',1,'Kanto','game-boy',kantoI),
 gold:game('gold','Gold',4,3,'gold-silver',2,'Johto e Kanto','game-boy-color',johtoII),
 silver:game('silver','Silver',5,3,'gold-silver',2,'Johto e Kanto','game-boy-color',johtoII),
 crystal:game('crystal','Crystal',6,4,'crystal',2,'Johto e Kanto','game-boy-color',johtoII),
 ruby:game('ruby','Ruby',7,5,'ruby-sapphire',3,'Hoenn','game-boy-advance',hoenn),
 sapphire:game('sapphire','Sapphire',8,5,'ruby-sapphire',3,'Hoenn','game-boy-advance',hoenn),
 emerald:game('emerald','Emerald',9,6,'emerald',3,'Hoenn','game-boy-advance',hoenn),
 firered:game('firered','FireRed',10,7,'firered-leafgreen',3,'Kanto','game-boy-advance',kantoIII),
 leafgreen:game('leafgreen','LeafGreen',11,7,'firered-leafgreen',3,'Kanto','game-boy-advance',kantoIII),
 diamond:game('diamond','Diamond',12,8,'diamond-pearl',4,'Sinnoh','nintendo-ds',sinnoh),
 pearl:game('pearl','Pearl',13,8,'diamond-pearl',4,'Sinnoh','nintendo-ds',sinnoh),
 platinum:game('platinum','Platinum',14,9,'platinum',4,'Sinnoh','nintendo-ds',sinnoh),
 heartgold:game('heartgold','HeartGold',15,10,'heartgold-soulsilver',4,'Johto e Kanto','nintendo-ds',johtoIV),
 soulsilver:game('soulsilver','SoulSilver',16,10,'heartgold-soulsilver',4,'Johto e Kanto','nintendo-ds',johtoIV),
})
export const gameIds=Object.keys(games) as GameId[]
export function isGameId(value:unknown):value is GameId {return typeof value==='string'&&Object.prototype.hasOwnProperty.call(games,value)}
export function requireGameId(value:unknown):GameId { if(!isGameId(value))throw new Error('Jogo desconhecido ou não suportado.');return value }
export const typesForGeneration=(generation:Generation):readonly PokemonType[]=>generation===1?allTypes.filter(t=>t!=='steel'&&t!=='dark'):allTypes
export const typesForGame=(id:GameId)=>typesForGeneration(games[id].generation)
export function gameRules(id:GameId) {
 const d=games[id],g=d.generation
 return {...d,hasAbilities:g>=3,hasGender:g>=2,hasHeldItems:g>=2,hasNatures:g>=3,hasBreeding:g>=2,hasMoveReminder:g>=3,
  statSystem:g<=2?'dv-stat-exp' as const:'iv-ev' as const,damageCategory:g<4?'type' as const:'move' as const,
  statKeys:g===1?['hp','attack','defense','special','speed']:['hp','attack','defense','special-attack','special-defense','speed'],
  tmReusable:false as const,types:typesForGeneration(g)}
}
const specialTypes=new Set<PokemonType>(['fire','water','grass','electric','psychic','ice','dragon','dark'])
export function damageCategory(gameId:GameId,type:PokemonType|null,category:DamageCategory):DamageCategory {
 const g=games[gameId].generation
 if(type!==null&&!typesForGame(gameId).includes(type))throw new Error('Tipo fora desta geração.')
 if(category==='status')return category
 if(g===4)return category // Gen IV also has variable effective type, but the move's category may be fixed.
 if(type===null||category==='variable')return 'variable'
 return specialTypes.has(type)?'special':'physical'
}
/** Fixed/variable damage attacks cannot be credited as ordinary super-effective type coverage.
 * This is a static team planner, not an emulation of contingent battle mechanics.
 */
const irregularDamage=new Set(['sonic-boom','dragon-rage','seismic-toss','night-shade','psywave','super-fang','bide','counter','mirror-coat','metal-burst','endeavor','guillotine','horn-drill','fissure','sheer-cold','struggle','hidden-power','beat-up','weather-ball','natural-gift','judgment','metronome','mirror-move','copycat','assist','me-first','sleep-talk','present','trump-card'])
export function hasConventionalTypeCoverage(gameId:GameId,move:{id:string;type:PokemonType|null;category:DamageCategory}):boolean {
 return move.type!==null&&move.category!=='status'&&move.category!=='variable'&&!irregularDamage.has(move.id)&&!(['future-sight','doom-desire'].includes(move.id)&&games[gameId].generation<=4)
}
export const mechanicalNatures=['hardy','lonely','brave','adamant','naughty','bold','docile','relaxed','impish','lax','timid','hasty','serious','jolly','naive','modest','mild','quiet','bashful','rash','calm','gentle','sassy','careful','quirky'] as const
export type DVStat='attack'|'defense'|'speed'|'special'
export type LegacyExpStat=DVStat|'hp'
export type ModernStat='hp'|'attack'|'defense'|'special-attack'|'special-defense'|'speed'
export interface MemberMechanics {
 abilityId?:string|null;gender?:'male'|'female'|'genderless'|null;heldItemId?:string|null;nature?:typeof mechanicalNatures[number]|null;
 dvs?:Partial<Record<DVStat,number>>;statExperience?:Partial<Record<LegacyExpStat,number>>;
 ivs?:Partial<Record<ModernStat,number>>;evs?:Partial<Record<ModernStat,number>>
}
const dvKeys=['attack','defense','speed','special'] as const
const expKeys=['hp',...dvKeys] as const
const modernKeys=['hp','attack','defense','special-attack','special-defense','speed'] as const
function checkStats(value:unknown, keys:readonly string[],max:number,label:string) {
 if(value===undefined)return
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(label+' inválido.')
 for(const [key,n] of Object.entries(value))if(!keys.includes(key)||!Number.isInteger(n)||Number(n)<0||Number(n)>max)throw new Error(label+' fora do limite: '+key)
}
export function validateMemberMechanics(id:GameId,member:MemberMechanics):void {
 const rules=gameRules(id)
 if(!rules.hasAbilities&&member.abilityId!=null)throw new Error('Este jogo não tem habilidades.')
 if(!rules.hasGender&&member.gender!=null)throw new Error('Este jogo não tem gênero dos Pokémon.')
 if(member.gender!=null&&!['male','female','genderless'].includes(member.gender))throw new Error('Gênero inválido.')
 if(!rules.hasHeldItems&&member.heldItemId!=null)throw new Error('Este jogo não tem itens equipados.')
 if(!rules.hasNatures&&member.nature!=null)throw new Error('Este jogo não tem naturezas.')
 if(member.nature!=null&&!mechanicalNatures.includes(member.nature))throw new Error('Natureza inválida.')
 if(rules.statSystem==='dv-stat-exp'){
  if(member.ivs!==undefined||member.evs!==undefined)throw new Error('Este jogo utiliza DV e Stat Experience, não IV/EV.')
  checkStats(member.dvs,dvKeys,15,'DV');checkStats(member.statExperience,expKeys,65535,'Stat Experience')
 }else{
  if(member.dvs!==undefined||member.statExperience!==undefined)throw new Error('Este jogo utiliza IV/EV, não DV e Stat Experience.')
  checkStats(member.ivs,modernKeys,31,'IV');checkStats(member.evs,modernKeys,255,'EV')
  if(Object.values(member.evs??{}).reduce((n,v)=>n+(v??0),0)>510)throw new Error('EVs acima do total 510.')
 }
}
export function deriveHpDV(dvs:Record<DVStat,number>):number {
 checkStats(dvs,dvKeys,15,'DV')
 if(dvKeys.some(k=>dvs[k]===undefined))throw new Error('Quatro DVs obrigatórios.')
 return ((dvs.attack&1)<<3)|((dvs.defense&1)<<2)|((dvs.speed&1)<<1)|(dvs.special&1)
}
