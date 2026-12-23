/** Generation/version contract. Metadata alone NEVER makes a game playable.
 * Historical battle tables: pret/pokered data/types/type_matchups.asm,
 * pret/pokecrystal data/types/type_matchups.asm, pret/pokeemerald constants,
 * pret/pokeplatinum/docs/datafiles/moves.md. See docs/research/domain-multijogo.md.
 */
export const allTypes = ['normal','fighting','flying','poison','ground','rock','bug','ghost','steel','fire','water','grass','electric','psychic','ice','dragon','dark','fairy'] as const
export type PokemonType = typeof allTypes[number]
export type Generation = 1|2|3|4|5|6|7|8|9
export type CampaignCutoff = 'before-first-champion'|'before-first-red'|'before-first-story-finale'
export type DamageCategory = 'physical'|'special'|'status'|'variable'
export type GameId = 'red'|'blue'|'yellow'|'gold'|'silver'|'crystal'|'ruby'|'sapphire'|'emerald'|'firered'|'leafgreen'|'diamond'|'pearl'|'platinum'|'heartgold'|'soulsilver'|'black'|'white'|'black-2'|'white-2'|'x'|'y'|'omega-ruby'|'alpha-sapphire'|'sun'|'moon'|'ultra-sun'|'ultra-moon'|'lets-go-pikachu'|'lets-go-eevee'|'sword'|'shield'|'brilliant-diamond'|'shining-pearl'|'legends-arceus'|'scarlet'|'violet'|'legends-za'
export interface FieldMove { moveId:string; capability:string; machine:string }
export interface GameDescriptor {
  id:GameId; versionId:number; versionGroupId:number; versionGroup:string; generation:Generation;
  cutoff:CampaignCutoff; region:string; platform:'game-boy'|'game-boy-color'|'game-boy-advance'|'nintendo-ds'|'nintendo-3ds'|'nintendo-switch';
  name:string; fieldMoves:readonly FieldMove[]; tmCount:number; hasMoveReminder:boolean
  /** Game mechanism metadata never proves a particular campaign acquisition. */
  maxSpecies?:number; battleSystem?:BattleSystem; statModel?:StatModel; moveSystem?:MoveSystem; hiddenAbilities?:boolean; abilities?:boolean; heldItems?:boolean; breeding?:boolean; natures?:boolean;
  specialMechanics?:readonly BattleMechanic[]; machinePolicy?:MachinePolicy; fieldSystem?:FieldSystem; regionalDexRequired?:boolean; dlc?:readonly DlcId[]; specialAdapterRequired?:boolean
}
export type BattleSystem='turn-based'|'action-order'|'real-time'
export type StatModel='dv-stat-exp'|'iv-ev'|'iv-av'|'effort-levels'|'special-unverified'
export type MoveSystem='classic'|'styles'|'realtime'
export type FieldSystem='hm'|'ride'|'secret-techniques'|'rotom-bike'|'poketch'|'ride-pokemon'|'ride-paths'|'city-traversal'
export type BattleMechanic='mega'|'primal'|'z-move'|'dynamax'|'gigantamax'|'tera'|'agile-style'|'strong-style'
export type MachinePolicy='single-use'|'reusable'|'tm-and-tr'|'crafted'|'none'|'unverified'
export type DlcId='isle-of-armor'|'crown-tundra'|'teal-mask'|'indigo-disk'|'mega-dimension'
export const speciesCeiling:Readonly<Record<Generation,number>>=Object.freeze({1:151,2:251,3:386,4:493,5:649,6:721,7:809,8:905,9:1025})
type FieldSlug = 'cut'|'fly'|'surf'|'strength'|'flash'|'whirlpool'|'waterfall'|'rock-smash'|'dive'|'defog'|'rock-climb'
const labels:Record<FieldSlug,string>={cut:'Cortar',fly:'Voar',surf:'Surfar',strength:'Força',flash:'Iluminar',whirlpool:'Redemoinho',waterfall:'Subir cachoeiras','rock-smash':'Quebrar pedras',dive:'Mergulhar',defog:'Dissipar neblina','rock-climb':'Escalar rochas'}
const hms=(moves:readonly FieldSlug[]):FieldMove[]=>moves.map((id,index)=>({moveId:id,capability:labels[id],machine:'HM'+String(index+1).padStart(2,'0')}))
const kantoI=hms(['cut','fly','surf','strength','flash'])
const johtoII=[...hms(['cut','fly','surf','strength','flash','whirlpool','waterfall']),{moveId:'rock-smash',capability:labels['rock-smash'],machine:'TM08'}]
const hoenn=hms(['cut','fly','surf','strength','flash','rock-smash','waterfall','dive'])
const kantoIII=hms(['cut','fly','surf','strength','flash','rock-smash','waterfall'])
const sinnoh=hms(['cut','fly','surf','strength','defog','rock-smash','waterfall','rock-climb'])
const johtoIV=hms(['cut','fly','surf','strength','whirlpool','rock-smash','waterfall','rock-climb'])
const unova=hms(['cut','fly','surf','strength','waterfall','dive'])
const kalos=hms(['cut','fly','surf','strength','waterfall'])
const hoennVI=hms(['cut','fly','surf','strength','waterfall','rock-smash','dive'])
const modern=(id:GameId,name:string,versionId:number,versionGroupId:number,versionGroup:string,generation:Generation,region:string,platform:GameDescriptor['platform'],details:Partial<GameDescriptor>):GameDescriptor=>({...game(id,name,versionId,versionGroupId,versionGroup,generation,region,platform,[]),regionalDexRequired:true,hiddenAbilities:true,tmCount:100,machinePolicy:'reusable',...details})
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
 black:modern('black','Black',17,11,'black-white',5,'Unova','nintendo-ds',{cutoff:'before-first-story-finale',fieldMoves:unova,tmCount:95}),
 white:modern('white','White',18,11,'black-white',5,'Unova','nintendo-ds',{cutoff:'before-first-story-finale',fieldMoves:unova,tmCount:95}),
 'black-2':modern('black-2','Black 2',21,14,'black-2-white-2',5,'Unova','nintendo-ds',{fieldMoves:unova,tmCount:95}),
 'white-2':modern('white-2','White 2',22,14,'black-2-white-2',5,'Unova','nintendo-ds',{fieldMoves:unova,tmCount:95}),
 x:modern('x','X',23,15,'x-y',6,'Kalos','nintendo-3ds',{fieldMoves:kalos,specialMechanics:['mega']}),
 y:modern('y','Y',24,15,'x-y',6,'Kalos','nintendo-3ds',{fieldMoves:kalos,specialMechanics:['mega']}),
 'omega-ruby':modern('omega-ruby','Omega Ruby',25,16,'omega-ruby-alpha-sapphire',6,'Hoenn','nintendo-3ds',{fieldMoves:hoennVI,specialMechanics:['mega','primal']}),
 'alpha-sapphire':modern('alpha-sapphire','Alpha Sapphire',26,16,'omega-ruby-alpha-sapphire',6,'Hoenn','nintendo-3ds',{fieldMoves:hoennVI,specialMechanics:['mega','primal']}),
 sun:modern('sun','Sun',27,17,'sun-moon',7,'Alola','nintendo-3ds',{maxSpecies:802,fieldSystem:'ride',specialMechanics:['z-move','mega']}),
 moon:modern('moon','Moon',28,17,'sun-moon',7,'Alola','nintendo-3ds',{maxSpecies:802,fieldSystem:'ride',specialMechanics:['z-move','mega']}),
 'ultra-sun':modern('ultra-sun','Ultra Sun',29,18,'ultra-sun-ultra-moon',7,'Alola','nintendo-3ds',{maxSpecies:807,fieldSystem:'ride',specialMechanics:['z-move','mega']}),
 'ultra-moon':modern('ultra-moon','Ultra Moon',30,18,'ultra-sun-ultra-moon',7,'Alola','nintendo-3ds',{maxSpecies:807,fieldSystem:'ride',specialMechanics:['z-move','mega']}),
 'lets-go-pikachu':modern('lets-go-pikachu',"Let's Go, Pikachu!",31,19,'lets-go-pikachu-lets-go-eevee',7,'Kanto','nintendo-switch',{abilities:false,hiddenAbilities:false,heldItems:false,breeding:false,statModel:'iv-av',fieldSystem:'secret-techniques',specialMechanics:['mega'],tmCount:60}),
 'lets-go-eevee':modern('lets-go-eevee',"Let's Go, Eevee!",32,19,'lets-go-pikachu-lets-go-eevee',7,'Kanto','nintendo-switch',{abilities:false,hiddenAbilities:false,heldItems:false,breeding:false,statModel:'iv-av',fieldSystem:'secret-techniques',specialMechanics:['mega'],tmCount:60}),
 sword:modern('sword','Sword',33,20,'sword-shield',8,'Galar','nintendo-switch',{maxSpecies:898,fieldSystem:'rotom-bike',specialMechanics:['dynamax','gigantamax'],machinePolicy:'tm-and-tr',dlc:['isle-of-armor','crown-tundra']}),
 shield:modern('shield','Shield',34,20,'sword-shield',8,'Galar','nintendo-switch',{maxSpecies:898,fieldSystem:'rotom-bike',specialMechanics:['dynamax','gigantamax'],machinePolicy:'tm-and-tr',dlc:['isle-of-armor','crown-tundra']}),
 'brilliant-diamond':modern('brilliant-diamond','Brilliant Diamond',37,23,'brilliant-diamond-shining-pearl',8,'Sinnoh','nintendo-switch',{maxSpecies:493,fieldSystem:'poketch',machinePolicy:'single-use'}),
 'shining-pearl':modern('shining-pearl','Shining Pearl',38,23,'brilliant-diamond-shining-pearl',8,'Sinnoh','nintendo-switch',{maxSpecies:493,fieldSystem:'poketch',machinePolicy:'single-use'}),
 'legends-arceus':modern('legends-arceus','Legends: Arceus',39,24,'legends-arceus',8,'Hisui','nintendo-switch',{cutoff:'before-first-story-finale',abilities:false,hiddenAbilities:false,heldItems:false,breeding:false,statModel:'effort-levels',battleSystem:'action-order',moveSystem:'styles',specialMechanics:['agile-style','strong-style'],fieldSystem:'ride-pokemon',machinePolicy:'none',tmCount:0,hasMoveReminder:false,specialAdapterRequired:true}),
 scarlet:modern('scarlet','Scarlet',40,25,'scarlet-violet',9,'Paldea','nintendo-switch',{cutoff:'before-first-story-finale',fieldSystem:'ride-paths',specialMechanics:['tera'],machinePolicy:'crafted',tmCount:171,dlc:['teal-mask','indigo-disk']}),
 violet:modern('violet','Violet',41,25,'scarlet-violet',9,'Paldea','nintendo-switch',{cutoff:'before-first-story-finale',fieldSystem:'ride-paths',specialMechanics:['tera'],machinePolicy:'crafted',tmCount:171,dlc:['teal-mask','indigo-disk']}),
 'legends-za':modern('legends-za','Legends: Z-A',47,30,'legends-za',9,'Lumiose City','nintendo-switch',{cutoff:'before-first-story-finale',abilities:false,hiddenAbilities:false,heldItems:true,breeding:false,natures:false,statModel:'special-unverified',battleSystem:'real-time',moveSystem:'realtime',specialMechanics:['mega'],fieldSystem:'city-traversal',machinePolicy:'reusable',tmCount:107,hasMoveReminder:false,dlc:['mega-dimension'],specialAdapterRequired:true}),
})
export const gameIds=Object.keys(games) as GameId[]
export function isGameId(value:unknown):value is GameId {return typeof value==='string'&&Object.prototype.hasOwnProperty.call(games,value)}
export function requireGameId(value:unknown):GameId { if(!isGameId(value))throw new Error('Jogo desconhecido ou não suportado.');return value }
export const typesForGeneration=(generation:Generation):readonly PokemonType[]=>allTypes.filter(t=>(generation>=2||!['steel','dark'].includes(t))&&(generation>=6||t!=='fairy'))
export const maxSpeciesForGame=(id:GameId)=>games[id].maxSpecies??speciesCeiling[games[id].generation]
export function isSpeciesAllowedByGame(id:GameId,speciesId:number):boolean {return Number.isInteger(speciesId)&&speciesId>=1&&speciesId<=maxSpeciesForGame(id)&&(!['lets-go-pikachu','lets-go-eevee'].includes(id)||speciesId<=151||speciesId===808||speciesId===809)}

/** Temporary battle-only transformations are not independently obtainable team slots. */
export function isBattleOnlyVariantSlug(slug:string):boolean{return /(?:-(?:mega(?:-[xy])?|primal|gmax|gigantamax|eternamax))$/.test(slug)||new Set(['aegislash-blade','darmanitan-zen','darmanitan-galar-zen','wishiwashi-school','mimikyu-busted','mimikyu-totem-busted','eiscue-noice','morpeko-hangry','palafin-hero','terapagos-terastal','terapagos-stellar']).has(slug)}
export const campaignLabel=(id:GameId)=>games[id].cutoff==='before-first-red'?'Antes do primeiro confronto com Red':games[id].cutoff==='before-first-champion'?'Antes do primeiro título da Liga':'Antes do primeiro desfecho da história principal'
export const typesForGame=(id:GameId)=>typesForGeneration(games[id].generation)
export function gameRules(id:GameId) {
 const d=games[id],g=d.generation
 return {...d,hasAbilities:d.abilities??g>=3,hasHiddenAbilities:d.hiddenAbilities??false,hasGender:g>=2,hasHeldItems:d.heldItems??g>=2,hasNatures:d.natures??g>=3,hasBreeding:d.breeding??g>=2,hasMoveReminder:d.hasMoveReminder,hasHMs:d.fieldMoves.some(m=>m.machine.startsWith('HM')),
  statSystem:(d.statModel??(g<=2?'dv-stat-exp':'iv-ev')) as StatModel,battleSystem:d.battleSystem??'turn-based',moveSystem:d.moveSystem??'classic',fieldSystem:d.fieldSystem??'hm',specialMechanics:d.specialMechanics??[],machinePolicy:d.machinePolicy??'single-use',regionalDexRequired:d.regionalDexRequired??false,dlc:d.dlc??[],maxSpecies:maxSpeciesForGame(id),specialAdapterRequired:d.specialAdapterRequired??false,damageCategory:g<4?'type' as const:'move' as const,
  statKeys:g===1?['hp','attack','defense','special','speed']:['hp','attack','defense','special-attack','special-defense','speed'],
  tmReusable:d.machinePolicy==='reusable'||d.machinePolicy==='tm-and-tr',types:typesForGeneration(g)}
}
const specialTypes=new Set<PokemonType>(['fire','water','grass','electric','psychic','ice','dragon','dark'])
export function damageCategory(gameId:GameId,type:PokemonType|null,category:DamageCategory):DamageCategory {
 const g=games[gameId].generation
 if(type!==null&&!typesForGame(gameId).includes(type))throw new Error('Tipo fora desta geração.')
 if(category==='status')return category
 if(g>=4)return category // Gen IV also has variable effective type, but the move's category may be fixed.
 if(type===null||category==='variable')return 'variable'
 return specialTypes.has(type)?'special':'physical'
}
/** Fixed/variable damage attacks cannot be credited as ordinary super-effective type coverage.
 * This is a static team planner, not an emulation of contingent battle mechanics.
 */
const irregularDamage=new Set(['sonic-boom','dragon-rage','seismic-toss','night-shade','psywave','super-fang','bide','counter','mirror-coat','metal-burst','endeavor','guillotine','horn-drill','fissure','sheer-cold','struggle','hidden-power','beat-up','weather-ball','natural-gift','judgment','metronome','mirror-move','copycat','assist','me-first','sleep-talk','present','trump-card','multi-attack','revelation-dance','terrain-pulse','tera-blast','terastar-storm','final-gambit','natures-madness','ruination','guardian-of-alola'])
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
 ivs?:Partial<Record<ModernStat,number>>;evs?:Partial<Record<ModernStat,number>>;awakeningValues?:Partial<Record<ModernStat,number>>;effortLevels?:Partial<Record<ModernStat,number>>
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
 if(rules.statSystem!=='iv-av'&&member.awakeningValues!==undefined)throw new Error('Awakening Values não existem neste modelo de atributos.')
 if(rules.statSystem!=='effort-levels'&&member.effortLevels!==undefined)throw new Error('Effort Levels não existem neste modelo de atributos.')
 if(rules.statSystem==='special-unverified'){if(member.dvs!==undefined||member.statExperience!==undefined||member.ivs!==undefined||member.evs!==undefined)throw new Error('Modelo de atributos especial ainda não validado.');return}
 if(rules.statSystem==='effort-levels'){if(member.dvs!==undefined||member.statExperience!==undefined||member.ivs!==undefined||member.evs!==undefined)throw new Error('Este jogo usa Effort Levels, não um editor convencional de IV/EV.');checkStats(member.effortLevels,modernKeys,10,'Effort Level');return}
 if(rules.statSystem==='iv-av'){if(member.dvs!==undefined||member.statExperience!==undefined||member.evs!==undefined)throw new Error('Este jogo usa IV e Awakening Values, não EV.');checkStats(member.ivs,modernKeys,31,'IV');checkStats(member.awakeningValues,modernKeys,200,'Awakening Value');return}
 if(rules.statSystem==='dv-stat-exp'){
  if(member.ivs!==undefined||member.evs!==undefined)throw new Error('Este jogo utiliza DV e Stat Experience, não IV/EV.')
  checkStats(member.dvs,dvKeys,15,'DV');checkStats(member.statExperience,expKeys,65535,'Stat Experience')
 }else{
  if(member.dvs!==undefined||member.statExperience!==undefined)throw new Error('Este jogo utiliza IV/EV, não DV e Stat Experience.')
  checkStats(member.ivs,modernKeys,31,'IV');checkStats(member.evs,modernKeys,rules.generation>=6?252:255,'EV')
  if(Object.values(member.evs??{}).reduce((n,v)=>n+(v??0),0)>510)throw new Error('EVs acima do total 510.')
 }
}
export function deriveHpDV(dvs:Record<DVStat,number>):number {
 checkStats(dvs,dvKeys,15,'DV')
 if(dvKeys.some(k=>dvs[k]===undefined))throw new Error('Quatro DVs obrigatórios.')
 return ((dvs.attack&1)<<3)|((dvs.defense&1)<<2)|((dvs.speed&1)<<1)|(dvs.special&1)
}
