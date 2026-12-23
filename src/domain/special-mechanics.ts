import {gameRules,typesForGame,type BattleMechanic,type GameId,type PokemonType,type DlcId} from './games'
import type {AuditDataset} from './dataset'
import {validateContentScope,validateNativeEvidence,isContentAllowed,type ContentScope,type NativeEvidence} from './version-scope'
/** Metadata describes what exists in the game. It never grants campaign access. */
export interface MechanicClaim extends NativeEvidence {
 gameId:GameId; kind:BattleMechanic; pokemonId:number; cutoff:string; requiredDlc?:DlcId;
 itemId?:string; moveId?:string; teraType?:PokemonType|'stellar'; dynamaxLevel?:number;
}
export function validateMechanicClaim(gameId:GameId,scope:ContentScope,claim:MechanicClaim):void {
 const rules=gameRules(gameId),content=validateContentScope(scope,gameId)
 if(!validateNativeEvidence(claim)||claim.gameId!==gameId||claim.cutoff!==rules.cutoff||!Number.isInteger(claim.pokemonId)||claim.pokemonId<1||!rules.specialMechanics.includes(claim.kind)||!isContentAllowed(content,claim.requiredDlc))throw new Error('Mecânica especial sem prova nativa no escopo desta versão.')
 if(claim.kind==='primal'&&(![382,383].includes(claim.pokemonId)||(claim.pokemonId===382?claim.itemId!=='blue-orb':claim.itemId!=='red-orb')))throw new Error('Primal Reversion exige Kyogre/Blue Orb ou Groudon/Red Orb comprovados.')
 const rayquazaMega=claim.kind==='mega'&&claim.pokemonId===384&&['omega-ruby','alpha-sapphire','sun','moon','ultra-sun','ultra-moon'].includes(gameId)
 if(rayquazaMega&&claim.moveId!=='dragon-ascent')throw new Error('Mega Rayquaza exige Dragon Ascent comprovado.')
 if((claim.kind==='z-move'||(claim.kind==='mega'&&!rayquazaMega))&&!claim.itemId)throw new Error('Mecânica exige prova do item específico (equipado ou no inventário, conforme versão).')
 if(['z-move','agile-style','strong-style'].includes(claim.kind)&&!claim.moveId)throw new Error('Mecânica exige golpe específico comprovado.')
 if(claim.kind==='tera'){
  if(!claim.teraType||(claim.teraType==='stellar'?(!content.includedDlc.includes('indigo-disk')||claim.requiredDlc!=='indigo-disk'):!typesForGame(gameId).includes(claim.teraType)))throw new Error('Tipo Tera não comprovado para o escopo.')
 }else if(claim.teraType!==undefined)throw new Error('Tipo Tera fora de Terastalização.')
 if(claim.dynamaxLevel!==undefined&&(!['dynamax','gigantamax'].includes(claim.kind)||!Number.isInteger(claim.dynamaxLevel)||claim.dynamaxLevel<0||claim.dynamaxLevel>10))throw new Error('Nível Dynamax inválido.')
}
export function validateMechanicClaimForDataset(dataset:AuditDataset,variantId:string,claim:MechanicClaim):void{
 validateMechanicClaim(dataset.manifest.gameVersion,validateContentScope(dataset.manifest.contentScope,dataset.manifest.gameVersion),claim)
 const variant=dataset.variants.find(v=>v.id===variantId),decision=dataset.variantDecisions.find(v=>v.variantId===variantId)
 if(!variant||decision?.status!=='eligible'||(variant.pokemonId??variant.speciesId)!==claim.pokemonId)throw new Error('Mecânica requer a própria variante nativa elegível do catálogo.')
 if(claim.moveId&&!dataset.moveDecisions.some(m=>m.variantId===variantId&&m.moveId===claim.moveId&&m.status==='eligible'))throw new Error('Golpe da mecânica sem elegibilidade demonstrada para esta variante.')
}
export function specialMechanicNotes(gameId:GameId):string[]{
 const r=gameRules(gameId),notes:string[]=[]
 if(r.specialMechanics.length)notes.push('A cobertura usa tipagem base; transformações, poderes temporários e seus desbloqueios não são presumidos nem simulados.')
 if(r.battleSystem==='action-order')notes.push('Legends: Arceus possui ordem e velocidade de ações próprias; esta análise é somente tipagem base, não simula turnos nem estilos de golpe.')
 if(r.battleSystem==='real-time')notes.push('Legends: Z-A usa combates em tempo real; esta análise não simula alcance, recarga, posição, tempo de ação nem a transformação Mega.')
 if(r.fieldSystem!=='hm')notes.push('A exploração usa o sistema de campo próprio desta versão; não se infere progresso a partir de golpes no slot.')
 return notes
}
