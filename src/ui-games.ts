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
].map(([id,name,generation,platform,region,cutoff,spriteId,spriteFolder,background,accent])=>({
  id:String(id) as GameId,name:String(name),generation:String(generation),platform:String(platform),region:String(region),cutoff:String(cutoff),spriteId:Number(spriteId),spriteFolder:String(spriteFolder),background:String(background),accent:String(accent)
}))
export type UiGame = typeof uiGames[number]
export const routeGame = (path=window.location.pathname):UiGame|undefined => uiGames.find(game=>path.split('/')[1]===game.id)
export const activeGame = routeGame() ?? uiGames.find(game=>game.id==='soulsilver')!
export const gamePath = (path='')=>'/'+activeGame.id+path
const spriteBase='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/'
const animatedIds = new Set(['crystal','emerald','diamond','pearl','platinum','heartgold','soulsilver'])
export const hasAnimatedSprite = (game:UiGame)=>animatedIds.has(game.id)
export function spriteUrl(game:UiGame,id:number,animated=false){
  animated=animated&&hasAnimatedSprite(game)
  if(id===game.spriteId)return '/sprites/versions/'+game.id+(animated?(game.id==='crystal'?'.gif':'.animated.png'):'.png')
  const folder=animated?(game.id==='crystal'?'generation-ii/crystal/animated':game.spriteFolder+'/animated'):game.spriteFolder
  return spriteBase+folder+'/'+id+(animated&&game.id==='crystal'?'.gif':'.png')
}
export function fallbackSprite(image:HTMLImageElement){
 const source=image.parentElement?.querySelector('source')
 if(source){source.remove();return}
 image.hidden=true
}
