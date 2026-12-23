import {type GameId} from './domain/games'
export const uiGames = [
  ['red','Red','I','GB','Kanto','Liga Pokémon',6,'generation-i/red-blue/transparent','#6b3f40','#ab615b'],
  ['blue','Blue','I','GB','Kanto','Liga Pokémon',9,'generation-i/red-blue/transparent','#355778','#6996bd'],
  ['yellow','Yellow','I','GB','Kanto','Liga Pokémon',25,'generation-i/yellow/transparent','#61532e','#c9b44d'],
  ['gold','Gold','II','GBC','Johto e Kanto','Antes de Red',250,'generation-ii/gold/transparent','#4d4a29','#867b45'],
  ['silver','Silver','II','GBC','Johto e Kanto','Antes de Red',249,'generation-ii/silver/transparent','#3e4c61','#7c8fa8'],
  ['crystal','Crystal','II','GBC','Johto e Kanto','Antes de Red',245,'generation-ii/crystal/transparent','#224759','#407a8f'],
  ['ruby','Ruby','III','GBA','Hoenn','Liga Pokémon',383,'generation-iii/ruby-sapphire','#6b3b40','#b76059'],
  ['sapphire','Sapphire','III','GBA','Hoenn','Liga Pokémon',382,'generation-iii/ruby-sapphire','#29486e','#5988b9'],
  ['emerald','Emerald','III','GBA','Hoenn','Liga Pokémon',384,'generation-iii/emerald','#224d40','#397e5f'],
  ['firered','FireRed','III','GBA','Kanto','Liga Pokémon',6,'generation-iii/firered-leafgreen','#6b3f38','#bc6f49'],
  ['leafgreen','LeafGreen','III','GBA','Kanto','Liga Pokémon',3,'generation-iii/firered-leafgreen','#3c543a','#79a96b'],
  ['diamond','Diamond','IV','DS','Sinnoh','Liga Pokémon',483,'generation-iv/diamond-pearl','#41526c','#7da8c3'],
  ['pearl','Pearl','IV','DS','Sinnoh','Liga Pokémon',484,'generation-iv/diamond-pearl','#624b64','#c094c0'],
  ['platinum','Platinum','IV','DS','Sinnoh','Liga Pokémon',487,'generation-iv/platinum','#493f4d','#958088'],
  ['heartgold','HeartGold','IV','DS','Johto e Kanto','Antes de Red',250,'generation-iv/heartgold-soulsilver','#624a30','#b67c3c'],
  ['soulsilver','SoulSilver','IV','DS','Johto e Kanto','Antes de Red',249,'generation-iv/heartgold-soulsilver','#3d526a','#839cb4'],
  ['black','Black','V','DS','Unova','Antes da conclusão da história',643,'generation-v/black-white','#242832','#bcbdc6'],
  ['white','White','V','DS','Unova','Antes da conclusão da história',644,'generation-v/black-white','#555d64','#eeeeee'],
  ['black-2','Black 2','V','DS','Unova','Liga Pokémon',10022,'generation-v/black-white','#293d55','#72c0df'],
  ['white-2','White 2','V','DS','Unova','Liga Pokémon',10023,'generation-v/black-white','#584045','#eeb17b'],
  ['x','X','VI','3DS','Kalos','Liga Pokémon',716,'generation-vi/x-y','#174867','#66c5d4'],
  ['y','Y','VI','3DS','Kalos','Liga Pokémon',717,'generation-vi/x-y','#732c39','#dd6b65'],
  ['omega-ruby','Omega Ruby','VI','3DS','Hoenn','Liga Pokémon',10078,'generation-vi/omega-ruby-alpha-sapphire','#7e3424','#f4a35a'],
  ['alpha-sapphire','Alpha Sapphire','VI','3DS','Hoenn','Liga Pokémon',10077,'generation-vi/omega-ruby-alpha-sapphire','#245877','#62b9ec'],
].map(([id,name,generation,platform,region,cutoff,spriteId,spriteFolder,background,accent])=>({
  id:String(id) as GameId,name:String(name),generation:String(generation),platform:String(platform),region:String(region),cutoff:String(cutoff),spriteId:Number(spriteId),spriteFolder:String(spriteFolder),background:String(background),accent:String(accent)
}))
export type UiGame = typeof uiGames[number]
export const generationLabels = ['I','II','III','IV','V','VI','VII','VIII','IX'] as const
export const generationNumber=(roman:string)=>generationLabels.findIndex(label=>label===roman)+1
export const orderedGenerations=(games:readonly UiGame[])=>[...new Set(games.map(game=>game.generation))].sort((a,b)=>generationNumber(a)-generationNumber(b))
export const gameRouteSlug='[a-z0-9-]+'
export const teamRoutePattern=new RegExp('^/'+gameRouteSlug+'/times/([a-f0-9-]+)$')
export const pokedexRoutePattern=new RegExp('^/'+gameRouteSlug+'/pokedex$')
export const routeGame = (path=window.location.pathname):UiGame|undefined => uiGames.find(game=>path.split('/')[1]===game.id)
export const activeGame = routeGame() ?? uiGames.find(game=>game.id==='soulsilver')!
export const gamePath = (path='')=>'/'+activeGame.id+path
const spriteBase='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/'
const gifIds = new Set(['crystal','black','white','black-2','white-2'])
const animatedIds = new Set([...gifIds,'emerald','diamond','pearl','platinum','heartgold','soulsilver'])
export const hasAnimatedSprite = (game:UiGame)=>animatedIds.has(game.id)
export function spriteUrl(game:UiGame,id:number,animated=false){
  animated=animated&&hasAnimatedSprite(game)
  if(id===game.spriteId)return '/sprites/versions/'+game.id+(animated?(gifIds.has(game.id)?'.gif':'.animated.png'):'.png')
  const folder=animated?(game.id==='crystal'?'generation-ii/crystal/animated':game.spriteFolder+'/animated'):game.spriteFolder
  return spriteBase+folder+'/'+id+(animated&&gifIds.has(game.id)?'.gif':'.png')
}
export function fallbackSprite(image:HTMLImageElement){
 const source=image.parentElement?.querySelector('source')
 if(source){source.remove();return}
 image.hidden=true
}
