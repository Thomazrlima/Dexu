import spriteCacheIndex from './data/local-sprite-cache.json'
import {games,type GameId} from './domain/games'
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
  ['sun','Sun','VII','3DS','Alola','Liga Pokémon',791,'generation-vii/icons','#854027','#f3a75f'],
  ['moon','Moon','VII','3DS','Alola','Liga Pokémon',792,'generation-vii/icons','#42365c','#aaa1db'],
  ['ultra-sun','Ultra Sun','VII','3DS','Alola','Liga Pokémon',10155,'generation-vii/icons','#7d4528','#f5be56'],
  ['ultra-moon','Ultra Moon','VII','3DS','Alola','Liga Pokémon',10156,'generation-vii/icons','#343753','#9696d6'],
  ['lets-go-pikachu','Let’s Go, Pikachu!','VII','Switch','Kanto','Liga Pokémon',10158,'generation-vii/lets-go-pikachu-lets-go-eevee/icons','#75601d','#e7c44f'],
  ['lets-go-eevee','Let’s Go, Eevee!','VII','Switch','Kanto','Liga Pokémon',10159,'generation-vii/lets-go-pikachu-lets-go-eevee/icons','#6c4b37','#d8b38c'],
  ['sword','Sword','VIII','Switch','Galar','Liga Pokémon',888,'generation-viii/sword-shield/icons','#205473','#78c2ec'],
  ['shield','Shield','VIII','Switch','Galar','Liga Pokémon',889,'generation-viii/sword-shield/icons','#6e3041','#e9849c'],
  ['brilliant-diamond','Brilliant Diamond','VIII','Switch','Sinnoh','Liga Pokémon',483,'generation-viii/brilliant-diamond-shining-pearl/icons','#365779','#a9dce8'],
  ['shining-pearl','Shining Pearl','VIII','Switch','Sinnoh','Liga Pokémon',484,'generation-viii/brilliant-diamond-shining-pearl/icons','#765168','#e2b7df'],
  ['legends-arceus','Legends: Arceus','VIII','Switch','Hisui','Antes da conclusão da história',493,'generation-viii/legends-arceus/icons','#4e624c','#d7cda2'],
  ['scarlet','Scarlet','IX','Switch','Paldea','Antes da conclusão da história',1007,'generation-ix/scarlet-violet/icons','#842d38','#e99c5c'],
  ['violet','Violet','IX','Switch','Paldea','Antes da conclusão da história',1008,'generation-ix/scarlet-violet/icons','#443268','#b59be2'],
  ['legends-za','Legends: Z-A','IX','Switch','Lumiose City','Antes da conclusão da história',10120,'generation-ix/legends-za/icons','#315950','#9ed08e'],
].map(([id,name,generation,platform,region,cutoff,spriteId,spriteFolder,background,accent])=>({
  id:String(id) as GameId,name:games[String(id) as GameId]?.name??String(name),generation:String(generation),platform:String(platform),region:String(region),cutoff:String(cutoff),spriteId:Number(spriteId),spriteFolder:String(spriteFolder),background:String(background),accent:String(accent)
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
const spriteRevision='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
const spriteBase='https://raw.githubusercontent.com/PokeAPI/sprites/'+spriteRevision+'/sprites/pokemon/'
const localSpritePaths=new Set(spriteCacheIndex)
const fastPrefix='/sprites/fast/'+spriteRevision+'/'
const spriteAsset=(key:string)=>import.meta.env.VITE_DEXU_LOCAL_SPRITES==='1'&&localSpritePaths.has(key)?fastPrefix+key:spriteBase+key
const gifIds = new Set(['crystal','black','white','black-2','white-2','ultra-sun','ultra-moon','lets-go-pikachu','lets-go-eevee'])
const webpIds = new Set(['sword','shield','brilliant-diamond','shining-pearl','legends-arceus','scarlet','violet','legends-za'])
const animatedIds = new Set([...gifIds,...webpIds,'emerald','diamond','pearl','platinum','heartgold','soulsilver'])
export const hasAnimatedSprite = (game:UiGame,id?:number)=>animatedIds.has(game.id)&&!((game.id==='ultra-sun'||game.id==='ultra-moon')&&(id===803||id===804))
export const spriteLabel=(game:UiGame)=>game.id==='sun'||game.id==='moon'?'Sprite da Geração VII':game.id==='ultra-sun'||game.id==='ultra-moon'?'Sprite da edição':game.id==='lets-go-pikachu'||game.id==='lets-go-eevee'?'Modelo e ícone do grupo Let’s Go':webpIds.has(game.id)?'Sprite da edição':undefined
export function spriteUrl(game:UiGame,id:number,animated=false){
  animated=animated&&hasAnimatedSprite(game,id)
  if(animated&&game.id==='soulsilver'&&id===game.spriteId)return '/sprites/versions/soulsilver.loop.png'
  if(id===game.spriteId&&(!animated||generationNumber(game.generation)<=6))return '/sprites/versions/'+game.id+(animated?(gifIds.has(game.id)?'.gif':'.animated.png'):'.png')
  const gen7Model=game.id==='ultra-sun'||game.id==='ultra-moon'?'generation-vii/ultra-sun-ultra-moon':game.id==='lets-go-pikachu'||game.id==='lets-go-eevee'?'generation-vii/lets-go-pikachu-lets-go-eevee':null
  const folder=animated?(webpIds.has(game.id)?game.spriteFolder.replace(/\/icons$/,''):gen7Model??(game.id==='crystal'?'generation-ii/crystal/animated':game.spriteFolder+'/animated')):game.spriteFolder
  return spriteAsset('versions/'+folder+'/'+id+(animated?(webpIds.has(game.id)?'.webp':gifIds.has(game.id)?'.gif':'.png'):'.png'))
}
export function fallbackSprite(image:HTMLImageElement){
 const source=image.parentElement?.querySelector('source')
 if(source){source.remove();return}
 const actual=image.currentSrc||image.src;const at=actual.indexOf(fastPrefix);if(at>=0&&!image.dataset.remoteRetry){image.dataset.remoteRetry='true';image.src=spriteBase+actual.slice(at+fastPrefix.length);return}
 image.hidden=true
}

// A full HOME render is an illustration for the cross-edition breeding laboratory,
// not a claim that this artwork is native to the currently selected game.
export const homeRenderUrl=(id:number)=>spriteAsset('other/home/'+id+'.png')
export function markSpriteLoaded(image:HTMLImageElement){
 const source=image.currentSrc||image.src
 image.dataset.artKind=/\/icons\//.test(source)?'icon':/\.(webp|gif)$|animated\.png$|\/animated\//.test(source)?'motion':'static'
 image.style.setProperty('--sprite-native-width',Math.max(1,image.naturalWidth)*2.4+'px')
 image.style.setProperty('--sprite-native-height',Math.max(1,image.naturalHeight)*2.4+'px')
 image.hidden=false
 image.removeAttribute('data-framed')
 // Normalize only the transparent margin of legacy static sprites. Motion frames
 // and model renders retain their complete original canvas.
 if(image.dataset.artKind!=='static'||image.naturalWidth>128||image.naturalHeight>128)return
 try{
  const w=image.naturalWidth,h=image.naturalHeight,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return;ctx.drawImage(image,0,0);const alpha=ctx.getImageData(0,0,w,h).data
  let l=w,r=-1,t=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(alpha[(y*w+x)*4+3]>20){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(r<l||b<t)return
  const max=Math.max(w,h),bw=r-l+1,bh=b-t+1,zoom=Math.max(1,Math.min(2.7,.82*max/Math.max(bw,bh)))
  image.style.setProperty('--sprite-fit-scale',String(zoom));image.style.setProperty('--sprite-fit-x',String((.5-(l+r+1)/(2*w))*w/max*zoom*100)+'%');image.style.setProperty('--sprite-fit-y',String((.5-(t+b+1)/(2*h))*h/max*zoom*100)+'%');image.dataset.framed='true'
 }catch{/* cross-origin source without CORS: show full uncropped canvas */}
}
