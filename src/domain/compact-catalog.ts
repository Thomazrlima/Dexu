import {auditDataset,validateBaseStatsTuple,validateEvYieldTuple,type SixStats,type AuditDataset,type Evidence,type MoveMethod,type PokemonType} from './dataset'
import {damageCategory,gameRules,requireGameId,typesForGame,isSpeciesAllowedByGame,isBattleOnlyVariantSlug,type DlcId,type DamageCategory,type GameId} from './games'
import {historicalTypeChartFor} from './historical-types'
import {validateVersionDex,validateContentScope,validateNativeEvidence,isContentAllowed,type VersionDex,type ContentScope,type NativeEvidence} from './version-scope'
type Row=[number,string,string,PokemonType[],[string,string,string,number?],number[],[number,number,number][]]
type CompactMove=[number,string,PokemonType|null,DamageCategory,number]
type ObjectRecord=Record<string,unknown>
interface RawSpeciesStats {baseStats:SixStats;evYield?:SixStats}
interface RawStatsEvidence {source:string;sourceRevision?:string;blobSHA?:string;rowCount?:number;statsOrder?:string[];verification?:string;personalTableRowByVariant?:Record<string,number>}
export interface MachineAccess { verifiedNumbers:number[]; source:string; scope:string }
export interface CompactCatalog {
 source:string; catalogReviewRevision?:string; gameVersion:GameId; versionId:number; versionGroupId:number; versionGroup:string; generation:number; cutoff:string
 entries:Row[]; moves:CompactMove[]; abilities:[number,string][]; hmLoc:Record<string,string>
 speciesStats?:Record<string,RawSpeciesStats>;statsEvidence?:RawStatsEvidence;
 versionDex?:VersionDex; contentScope?:ContentScope; formSpeciesIds?:Record<string,number>; acquisitionEvidence?:Record<string,NativeEvidence>; variantContent?:Record<string,DlcId>; moveContent?:Record<string,DlcId>; hiddenAbilitySlots?:[number,number][]; hiddenAbilityProofs?:Record<string,NativeEvidence>; alternateAbilitySlots?:[number,number][]; alternateAbilityProofs?:Record<string,NativeEvidence>; moveMachines?:Record<string,{kind:'tm'|'tr';number:number;acquisition?:NativeEvidence}>; specialAdapterProof?:NativeEvidence;
 rules:{excludedMachineNumbers?:number[];abilitySystem?:'normal-slots-only'|'normal-and-proven-hidden'|'none'}; sources:Record<string,string|null>; machineAccess?:MachineAccess; breedingProofs?: Record<string,{nativeParent:number;nativeDitto?:number;nativeFather?:number;sourceRow:string;incense:string|null}>; eligibleMoveRelations?:Record<string,[number,number,number][]>; methodEvidence?:Record<string,{status?:string;source?:string;conditions?:string}>; tutorAccess?:{scope:string;source:string|null;verifiedMoveIds:number[];evidence:Record<string,{status:string;map:string;conditions:string;source:string}>}; eggAccess?:{scope:string;source:string;status:string;evidence:Record<string,{targetSpeciesId:number;moveId:number;motherSpeciesId:number;fatherSpeciesId:number;sharedEggGroups:string[];conditions:string;source:string}>}
}
export interface CompactAdapterOptions {
 /** Only after author/catalogue review. A raw compatibility snapshot is not an active game. */
 auditSnapshot?:boolean
 reviewedAt?:string
 formSpeciesIds?:Record<number,number>
 /** Special Legends gameplay requires separate review and proof, not a conventional League adapter. */
 specialAdapterApproved?:boolean
 /** Opt-in after per-version stat provenance review; never alter a frozen legacy dataset silently. */
 includeVerifiedStats?:boolean
}
const object=(x:unknown,label:string):ObjectRecord=>{if(x===null||typeof x!=='object'||Array.isArray(x))throw new Error(label+' inválido.');return x as ObjectRecord}
const nonempty=(x:unknown):x is string=>typeof x==='string'&&x.trim().length>0
const positive=(x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>0
const validUrl=(x:unknown):x is string=>typeof x==='string'&&/^https:\/\//.test(x)
export function parseCompactCatalog(input:unknown,expectedGame:GameId):CompactCatalog {
 const raw=object(input,'Catálogo'),game=gameRules(requireGameId(expectedGame)),valid=typesForGame(game.id)
 for(const [key,value] of Object.entries({gameVersion:game.id,versionId:game.versionId,versionGroup:game.versionGroup,versionGroupId:game.versionGroupId,generation:game.generation,cutoff:game.cutoff}))
  if(raw[key]!==value)throw new Error('Catálogo incompatível: '+key)
 if(!nonempty(raw.source)||!Array.isArray(raw.entries)||!Array.isArray(raw.moves)||!Array.isArray(raw.abilities))throw new Error('Catálogo incompleto.')
 if(raw.catalogReviewRevision!==undefined&&(typeof raw.catalogReviewRevision!=='string'||!/^[a-z0-9-]{1,64}$/.test(raw.catalogReviewRevision)))throw new Error('Revisão de catálogo inválida.')
 if(game.regionalDexRequired)validateVersionDex(raw.versionDex,game.id)
 validateContentScope(raw.contentScope,game.id)
 const sources=object(raw.sources,'Fontes')
 if(!validUrl(sources.pokeapi))throw new Error('Fonte histórica ausente.')
 const seenIds=new Set<number>(),seenSlugs=new Set<string>(),moves=new Map<number,CompactMove>(),abilities=new Set<number>()
 for(const m of raw.moves){
  if(!Array.isArray(m)||m.length!==5||!positive(m[0])||seenIds.has(m[0])||!nonempty(m[1])||seenSlugs.has(m[1])||
    (m[2]!==null&&!valid.includes(m[2]))||!['physical','special','status','variable'].includes(m[3])||!Number.isInteger(m[4])||m[4]<0)
    throw new Error('Golpe compacto inválido.')
  seenIds.add(m[0]);seenSlugs.add(m[1]);moves.set(m[0],m as CompactMove)
 }
 for(const ab of raw.abilities){
  if(!game.hasAbilities||!Array.isArray(ab)||ab.length!==2||!positive(ab[0])||abilities.has(ab[0])||!nonempty(ab[1]))throw new Error('Habilidade compacta inválida.')
  abilities.add(ab[0])
 }
 seenIds.clear();seenSlugs.clear()
 for(const row of raw.entries){
  if(!Array.isArray(row)||row.length!==7||!positive(row[0])||seenIds.has(row[0])||!nonempty(row[1])||seenSlugs.has(row[1])||!nonempty(row[2])||
    !Array.isArray(row[3])||row[3].length<1||row[3].length>2||new Set(row[3]).size!==row[3].length||row[3].some(t=>!valid.includes(t))||
    !Array.isArray(row[4])||!row[4].slice(0,2).every(nonempty)||(typeof row[4][2]!=='string')||(!nonempty(row[4][2])&&!(positive(row[4][3])&&/reprodu|breed/i.test(row[4][0])))||row[4].length<3||row[4].length>4||(row[4][3]!==undefined&&!positive(row[4][3]))||
    !Array.isArray(row[5])||row[5].some(a=>!abilities.has(a))||new Set(row[5]).size!==row[5].length||!Array.isArray(row[6]))
    throw new Error('Variante compacta inválida.')
  if(!game.hasAbilities&&row[5].length)throw new Error('Habilidades inexistentes na geração.')
  for(const l of row[6]) if(!Array.isArray(l)||l.length!==3||!moves.has(l[0])||!Number.isInteger(l[1])||!Number.isInteger(l[2])||l[2]<0||l[2]>100)throw new Error('Relação de aprendizado inválida.')
  seenIds.add(row[0]);seenSlugs.add(row[1])
 }
 for(const row of raw.entries)if(row[4][3]!==undefined&&!seenIds.has(row[4][3]))throw new Error('Origem evolutiva órfã.')
 const hmLoc=object(raw.hmLoc,'Locais de HM')
 for(const val of Object.values(hmLoc))if(!nonempty(val))throw new Error('Local de HM inválido.')
 if(raw.speciesStats!==undefined){const table=object(raw.speciesStats,'Atributos base');for(const [k,val] of Object.entries(table)){if(!/^[1-9]\d*$/.test(k))throw new Error('ID de atributos inválido.');const r=object(val,'Atributos base');if(!validateBaseStatsTuple(r.baseStats))throw new Error('Atributos base inválidos.');if(game.id==='legends-arceus'&&Object.hasOwn(r,'evYield'))throw new Error('Legends: Arceus não tem rendimento de EV; omita este campo.');if(r.evYield!==undefined&&!validateEvYieldTuple(r.evYield))throw new Error('Rendimento de EV inválido.')}}
 if(raw.statsEvidence!==undefined){const proof=object(raw.statsEvidence,'Proveniência de atributos');if(!validUrl(proof.source)||(validUrl(sources.stats)&&proof.source!==sources.stats))throw new Error('Fonte de atributos incompatível.');if(proof.sourceRevision!==undefined&&(typeof proof.sourceRevision!=='string'||!/^[a-f0-9]{40}$/i.test(proof.sourceRevision)))throw new Error('Revisão de fonte de atributos inválida.');if(proof.blobSHA!==undefined&&(typeof proof.blobSHA!=='string'||!/^[a-f0-9]{40}$/i.test(proof.blobSHA)))throw new Error('Hash de tabela de atributos inválido.');if(proof.rowCount!==undefined&&(!Number.isInteger(proof.rowCount)||Number(proof.rowCount)<1))throw new Error('Tamanho da tabela de atributos inválido.');if(proof.statsOrder!==undefined&&JSON.stringify(proof.statsOrder)!==JSON.stringify(['hp','attack','defense','special-attack','special-defense','speed']))throw new Error('Ordem de atributos inválida.');if(proof.personalTableRowByVariant!==undefined){const rows=object(proof.personalTableRowByVariant,'Linhas de atributos');for(const [k,n] of Object.entries(rows))if(!seenIds.has(Number(k))||!Number.isInteger(n)||Number(n)<0||(Number.isInteger(proof.rowCount)&&Number(n)>=Number(proof.rowCount)))throw new Error('Linha de atributos inválida.')}}
 const rules=object(raw.rules,'Regras')
 const modern=game.generation>=5
 if(modern){
  if(game.hasAbilities&&!['normal-slots-only','normal-and-proven-hidden'].includes(String(rules.abilitySystem)))throw new Error('Política de slots modernos ausente.')
  if(!game.hasAbilities&&rules.abilitySystem!=='none')throw new Error('Política de habilidade incompatível com o jogo.')
  const hidden=raw.hiddenAbilitySlots??[];if(!Array.isArray(hidden)||hidden.some(h=>!Array.isArray(h)||h.length!==2||!positive(h[0])||!positive(h[1])||!(raw.entries as Row[]).some((r:Row)=>r[0]===h[0]&&r[5].includes(h[1])))||new Set(hidden.map(h=>h.join(':'))).size!==hidden.length)throw new Error('Slot oculto inválido.')
  if(hidden.length&&(!game.hasHiddenAbilities||rules.abilitySystem!=='normal-and-proven-hidden'))throw new Error('Habilidades ocultas não permitidas.')
  const alternate=raw.alternateAbilitySlots??[];if(!Array.isArray(alternate)||alternate.some(h=>!Array.isArray(h)||h.length!==2||!positive(h[0])||!positive(h[1])||!(raw.entries as Row[]).some(r=>r[0]===h[0]&&r[5].includes(h[1]))||hidden.some(s=>s.join(':')===h.join(':')))||new Set(alternate.map(h=>h.join(':'))).size!==alternate.length)throw new Error('Slot de origem alternativa inválido.')
  for(const r of raw.entries as Row[]){const slots=hidden.filter(h=>h[0]===r[0]),alt=alternate.filter(h=>h[0]===r[0]);if(slots.length>1||r[5].length-slots.length-alt.length>2)throw new Error('Quantidade de slots incompatível.') }
  const formMap=raw.formSpeciesIds===undefined?{}:object(raw.formSpeciesIds,'Mapa de formas');for(const r of raw.entries as Row[]){if(!isSpeciesAllowedByGame(game.id,r[0])&&(r[0]<=10000||!positive(formMap[String(r[0])])||!isSpeciesAllowedByGame(game.id,formMap[String(r[0])] as number)))throw new Error('Forma moderna requer espécie explícita: '+r[1])}
 }
 if(raw.hiddenAbilityProofs!==undefined){const proofs=object(raw.hiddenAbilityProofs,'Provas de habilidade oculta');for(const [k,p] of Object.entries(proofs))if(!validateNativeEvidence(p)||!Array.isArray(raw.hiddenAbilitySlots)||!raw.hiddenAbilitySlots.some(h=>h.join(':')===k))throw new Error('Prova de habilidade oculta inválida.')}
 if(raw.alternateAbilityProofs!==undefined){const proofs=object(raw.alternateAbilityProofs,'Provas de habilidade por origem alternativa');for(const [k,p] of Object.entries(proofs))if(!validateNativeEvidence(p)||!Array.isArray(raw.alternateAbilitySlots)||!raw.alternateAbilitySlots.some(h=>h.join(':')===k))throw new Error('Prova de habilidade por origem alternativa inválida.')}
 if(raw.acquisitionEvidence!==undefined)for(const [k,p] of Object.entries(object(raw.acquisitionEvidence,'Provas de obtenção')))if(!seenIds.has(Number(k))||!validateNativeEvidence(p))throw new Error('Prova de obtenção inválida.')
 for(const field of ['variantContent','moveContent'])if(raw[field]!==undefined)for(const [k,v] of Object.entries(object(raw[field],'Conteúdo opcional'))){if(!game.dlc.includes(v as DlcId))throw new Error('DLC de entrada incompatível.');if(field==='variantContent'&&!seenIds.has(Number(k)))throw new Error('Variante DLC órfã.');if(field==='moveContent'&&!/^\d+:\d+:\d+:\d+$/.test(k))throw new Error('Relação DLC inválida.')}
 if(raw.moveMachines!==undefined){if(['none','unverified'].includes(game.machinePolicy))throw new Error('Máquinas tipadas não validadas neste jogo.');for(const [k,value] of Object.entries(object(raw.moveMachines,'Máquinas tipadas'))){const m=object(value,'Máquina tipada'),dual=game.machinePolicy==='tm-and-tr',number=Number(m.number),rawMachine=moves.get(Number(k))?.[4];if(!moves.has(Number(k))||!['tm','tr'].includes(String(m.kind))||(m.kind==='tr'&&!dual)||!Number.isInteger(m.number)||number<(dual?0:1)||number>(dual?99:game.tmCount)||rawMachine!==number+(m.kind==='tr'?100:0)||(m.acquisition!==undefined&&!validateNativeEvidence(m.acquisition)))throw new Error('TM/TR inválido.')}}
 if(rules.excludedMachineNumbers!==undefined&&(!Array.isArray(rules.excludedMachineNumbers)||rules.excludedMachineNumbers.some(v=>!positive(v))))throw new Error('Exclusão de máquina inválida.')
 if(raw.machineAccess!==undefined){const a=object(raw.machineAccess,'Acesso a máquinas');if(!Array.isArray(a.verifiedNumbers)||a.verifiedNumbers.some(v=>!positive(v))||!validUrl(a.source)||a.scope!==game.cutoff)throw new Error('Prova de acesso a máquinas inválida.')}
 return raw as unknown as CompactCatalog
}
const title=(s:string)=>s.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ')
const methodNames=new Map<number,MoveMethod>([[1,'level-up'],[2,'egg'],[3,'tutor'],[4,'tm']])
const explicitLevel=(s:string)=>{const m=s.match(/\b(?:n[ií]vel(?:es)?|level)\s*(\d{1,3})\b/i);if(!m)return null;const n=Number(m[1]);return n>=1&&n<=100?n:null}
export function compactToAuditDataset(input:unknown,expectedGame:GameId,options:CompactAdapterOptions={}):AuditDataset{
 const s=parseCompactCatalog(input,expectedGame),game=gameRules(expectedGame),audited=options.auditSnapshot===true,contentScope=validateContentScope(s.contentScope,expectedGame)
 if(audited&&game.specialAdapterRequired&&(!options.specialAdapterApproved||!validateNativeEvidence(s.specialAdapterProof)))throw new Error('Adaptador Legends requer revisão e prova explícita; não usar regras de Liga.')
 if(audited&&!nonempty(options.reviewedAt))throw new Error('Catálogo exige data de revisão antes da ativação.')
 const checkedAt=options.reviewedAt??'não revisado; snapshot de compatibilidade'
 const data:AuditDataset={manifest:{datasetVersion:expectedGame+'-'+s.source+'-conservative-v1'+(s.catalogReviewRevision?'-'+s.catalogReviewRevision:'')+(contentScope.includedDlc.length?'-dlc-'+[...contentScope.includedDlc].sort().join('-'):''),schemaVersion:1,gameVersion:expectedGame,versionGroup:s.versionGroup,generation:game.generation,cutoff:game.cutoff,...(game.generation>=5?{contentScope,adapterKind:game.specialAdapterRequired?game.id as 'legends-arceus'|'legends-za':'classic' as const}:{}),auditedAt:checkedAt,sample:audited?'Catálogo de campanha com opções individuais e golpes de acesso conservador. Métodos e combinações não comprovados continuam pendentes.':'Snapshot de compatibilidade ainda não autorizado; nenhum time habilitado.',exclusions:['origem externa à versão','transferência externa','eventos','conteúdo depois do marco da campanha','recursos simultâneos não comprovados']},
 ...(s.versionDex?{versionDex:s.versionDex}:{}),evidence:[],species:[],variants:[],acquisitions:[],variantDecisions:[],abilities:[],abilityDecisions:[],abilityEffects:[],moves:[],learnset:[],moveDecisions:[],typeChart:historicalTypeChartFor(game.generation)}
 const evMap=new Map<string,Evidence>()
 function evidence(id:string,reference:string,locator:string,conclusion:string,conditions:string,origin='PokéAPI / fonte de catálogo'){
  const item={id,reference,locator,conclusion,conditions,origin,checkedAt}
  if(!evMap.has(id)){evMap.set(id,item);data.evidence.push(item)}
  return id
 }
 if(audited&&game.specialAdapterRequired&&s.specialAdapterProof){const proof=s.specialAdapterProof;data.manifest.adapterEvidenceIds=[evidence('special-adapter',proof.source,proof.locator,'Adaptador de batalha e campanha específico revisado.',proof.conditions)]}
 const root=s.sources.pokeapi!
 const rowById=new Map(s.entries.map(r=>[r[0],r]))
 const moveById=new Map(s.moves.map(m=>[m[0],m]))
 const abById=new Map(s.abilities)
 const maxSpecies=game.maxSpecies
 const variantEligible=new Set<string>()
 const sourceForPath=(row:Row):string=>{
  const method=row[4][0].toLowerCase(),loc=row[4][2].toLowerCase()
  if(method.includes('npc trade')&&validUrl(s.sources.npcTrades))return s.sources.npcTrades
  if(loc.includes('bug-contest')&&validUrl(s.sources.bugContest))return s.sources.bugContest
  return root
 }
 for(const r of s.entries){
  const [id,slug,name,types,path]=r
  const namedFormBases:Record<string,number>={'wormadam-sandy':413,'wormadam-trash':413,'deoxys-attack':386,'deoxys-defense':386,'deoxys-speed':386,'giratina-origin':487,'shaymin-sky':492,'rotom-heat':479,'rotom-wash':479,'rotom-frost':479,'rotom-fan':479,'rotom-mow':479}
  const base=isSpeciesAllowedByGame(expectedGame,id)?id:s.formSpeciesIds?.[String(id)]??options.formSpeciesIds?.[id]??(game.generation<5?(namedFormBases[slug]??s.entries.filter(x=>x[0]<=maxSpecies&&slug.startsWith(x[1]+'-')).sort((a,b)=>b[1].length-a[1].length)[0]?.[0]):undefined)
  if(!base||!isSpeciesAllowedByGame(expectedGame,base))throw new Error('Forma sem espécie histórica comprovada: '+slug)
  if(!data.species.some(x=>x.id===base))data.species.push({id:base,name:id===base?name:rowById.get(base)?.[2]??title(slug.split('-')[0])})
  const stat=s.speciesStats?.[String(id)],statsSource=s.statsEvidence?.source??s.sources.stats,tableRow=s.statsEvidence?.personalTableRowByVariant?.[String(id)]
  const usableStats=audited&&options.includeVerifiedStats===true&&game.generation>=3&&stat&&validUrl(statsSource)&&(!s.statsEvidence?.rowCount||Number.isInteger(tableRow))
  const stats=usableStats&&stat&&statsSource?{baseStats:stat.baseStats,...(game.statSystem==='iv-ev'&&stat.evYield!==undefined?{evYield:stat.evYield}:{}),evidenceIds:[evidence('stats-'+slug,statsSource,Number.isInteger(tableRow)?'Personal table row '+tableRow+'; Pokémon ID '+id:'Pokémon ID '+id+'; geração '+game.generation,'Atributos base históricos da forma desta versão.',s.statsEvidence?.verification??'Tabela histórica pinada; valores base da espécie/forma, não atributos calculados do exemplar.')] }:undefined
  data.variants.push({id:slug,speciesId:base,...(game.generation>=5?{pokemonId:id}:{}),name,types,...(stats?{stats}:{})})
  const nativeProof=s.acquisitionEvidence?.[String(id)]
  const evidenceId=evidence('native-'+slug,nativeProof?.source??sourceForPath(r),(nativeProof?.locator??path[2])+'; versão '+s.versionId,path[0],nativeProof?.conditions??path[1])
  const acquisitionId='path-'+slug
  const acquisitionEvidence=[evidenceId]
  const breeding=/reprodu|breed/i.test(path[0]),proof=s.breedingProofs?.[String(id)]
  const breedingVerified=!!(proof&&validUrl(s.sources.breeding)&&proof.nativeParent===path[3]&&rowById.has(proof.nativeParent)&&((proof.nativeDitto===132&&rowById.has(132))||(positive(proof.nativeFather)&&rowById.has(proof.nativeFather)))&&proof.sourceRow===path[2]&&(!proof.incense||validUrl(s.sources.incense)))
  if(breedingVerified&&proof){
    acquisitionEvidence.push(evidence('breeding-'+slug,s.sources.breeding!,proof.sourceRow,'Reprodução com progenitores nativos registrados.',path[1]))
    if(proof.incense)acquisitionEvidence.push(evidence('incense-'+slug,s.sources.incense!,'Objeto necessário à reprodução',proof.incense,'Acesso anterior ao marco.'))
  }
  data.acquisitions.push({id:acquisitionId,variantId:slug,method:path[0],conditions:path[1],gameVersion:expectedGame,cutoff:game.cutoff,evidenceIds:acquisitionEvidence,...(s.variantContent?.[String(id)]?{requiredDlc:s.variantContent[String(id)]}:{})})
  const pathReviewed=audited&&nonempty(path[2])&&(!breeding||breedingVerified)&&(game.generation<5||!isBattleOnlyVariantSlug(slug))&&isContentAllowed(contentScope,s.variantContent?.[String(id)])
  if(pathReviewed)variantEligible.add(slug)
  data.variantDecisions.push({variantId:slug,status:pathReviewed?'eligible':'unverified',acquisitionIds:[acquisitionId],evidenceIds:acquisitionEvidence,reason:pathReviewed?path[1]:'Origem compacta ainda não aprovada editorialmente ou sem localizador verificável.'})
 }
 if(game.hasAbilities){
  const proof=evidence('historical-abilities',root,'pokemon_abilities.csv e pokemon_abilities_past.csv; geração '+game.generation,'Slots normais históricos sem habilidades ocultas.','Não inferir efeito defensivo.')
  data.abilities=s.abilities.map(([,slug])=>({id:slug,name:title(slug)}))
  data.abilityEffects=data.abilities.map(a=>({abilityId:a.id,kind:'unknown',conditions:'Efeito por tipo ainda não auditado; defesa combinada indeterminada.',evidenceIds:[]}))
  const hidden=new Set(s.hiddenAbilitySlots?.map(h=>h.join(':'))??[]),alternate=new Set(s.alternateAbilitySlots?.map(h=>h.join(':'))??[])
  for(const r of s.entries)for(const no of r[5]){const key=r[0]+':'+no,isHidden=hidden.has(key),isAlternate=alternate.has(key),special=isHidden||isAlternate,specialProof=isHidden?s.hiddenAbilityProofs?.[key]:s.alternateAbilityProofs?.[key],access=!!(special&&validateNativeEvidence(specialProof));const evs=access&&specialProof?[evidence('ability-access-'+key,specialProof.source,specialProof.locator,isHidden?'Acesso nativo à habilidade oculta demonstrado.':'Origem nativa alternativa comprovada.',specialProof.conditions)]:[];data.abilityDecisions.push({variantId:r[1],abilityId:abById.get(no)!,status:variantEligible.has(r[1])&&(!special||access)?'eligible':'unverified',conditions:special?(specialProof?.conditions??'Origem específica compatível; acesso nativo não comprovado.'):'Slot normal histórico, não habilidade oculta.',evidenceIds:[proof,...evs],...(game.generation>=5?{slot:isHidden?'hidden' as const:isAlternate?'alternate' as const:'normal' as const,...(isHidden?{hiddenAbilityEvidenceIds:evs}:isAlternate?{alternateAbilityEvidenceIds:evs}:{})}:{})})}
 }
 const minCache=new Map<number,number|null>()
 function earliest(id:number,seen=new Set<number>()):number|null{
  if(minCache.has(id))return minCache.get(id)!
  if(seen.has(id))return null
  const r=rowById.get(id);if(!r)return null
  seen.add(id)
  const [method,conditions,,parent]=r[4],level=explicitLevel(conditions)
  let result:number|null=null
  if(parent===undefined&&!/evolu|reprodu|breed|form/i.test(method))result=level
  else if(parent!==undefined&&level!==null&&/evolu/i.test(method)){
   const min=earliest(parent,seen);if(min!==null&&min<100)result=Math.max(level,min+1)
  }
  minCache.set(id,result);return result
 }
 const common=evidence('historical-learnset',root,'pokemon_moves.csv; version_group_id='+game.versionGroupId,'Compatibilidade histórica; não equivale a acesso.','Somente relações cujo método e condição de campanha foram provados são selecionáveis.')
 const excluded=new Set(s.rules.excludedMachineNumbers??[]),verifiedMachines=new Set(s.machineAccess?.verifiedNumbers??[])
 const decisions=new Map<string,AuditDataset['learnset']>(),moveSeen=new Set<string>(),relationSeen=new Set<string>()
 for(const r of s.entries){
  const [,slug,,,,,learns]=r,minimum=earliest(r[0])
  const reviewedRelations=s.eligibleMoveRelations?.[String(r[0])]
  const allowed=new Set(reviewedRelations?.map(x=>x.join(':'))??[])
  for(const [moveNo,methodNo,level] of learns){
   const m=moveById.get(moveNo)!,method=methodNames.get(methodNo)
   if(!method)continue // unknown method never becomes eligible.
   if(method==='egg'&&!game.hasBreeding)continue
   if(method==='tutor'&&['red','blue','yellow','gold','silver'].includes(expectedGame))continue
   const [,moveSlug,type,rawCategory,machine]=m,category=damageCategory(expectedGame,type,rawCategory)
   if(!moveSeen.has(moveSlug)){data.moves.push({id:moveSlug,name:title(moveSlug),type,category});moveSeen.add(moveSlug)}
   let effectiveMethod:MoveMethod=method,condition='Compatibilidade registrada; acesso à técnica não comprovado.',access:string[]=[]
   if(method==='level-up'&&minimum!==null&&level>minimum){
    condition='Treinar exemplar nativo obtível a partir do nível '+minimum+' até o nível '+level+'.'
    access=[evidence('level-'+slug+'-'+level,root,'pokemon_moves.csv e caminho de '+slug,'Nível posterior ao nível mínimo plausível comprovado.',condition)]
   }else if(method==='tm'&&s.moveMachines?.[String(moveNo)]){
    const typed=s.moveMachines[String(moveNo)];effectiveMethod=typed.kind;if(!excluded.has(machine)&&validateNativeEvidence(typed.acquisition)){condition=typed.kind.toUpperCase()+String(typed.number).padStart(2,'0')+' · '+typed.acquisition.conditions;access=[evidence('typed-machine-'+moveNo,typed.acquisition.source,typed.acquisition.locator,'Máquina desta versão comprovada.',condition)]}
   }else if(method==='tm'&&game.machinePolicy!=='tm-and-tr'&&!excluded.has(machine)&&game.machinePolicy!=='none'&&game.machinePolicy!=='unverified'){
    const hm=game.fieldMoves.find(f=>f.machine.startsWith('HM')&&Number(f.machine.slice(2))+100===machine&&f.moveId===moveSlug)
    const hmLocation=hm?s.hmLoc[String(machine)]:undefined
    if(hm&&nonempty(hmLocation)&&(validUrl(s.sources.machines)||verifiedMachines.has(machine))){
     effectiveMethod='hm';condition=hm.machine+' · '+hmLocation+'; uso no campo depende da insígnia e progresso.'
     access=[evidence('machine-'+machine,s.machineAccess?.source??s.sources.machines!,hm.machine,condition,'Fonte interna da versão antes do marco.')]
    }else if(machine>0&&machine<=game.tmCount&&verifiedMachines.has(machine)&&s.machineAccess){
     condition='TM'+String(machine).padStart(2,'0')+' de acesso comprovado; '+(game.tmReusable?'reutilizável.':game.machinePolicy==='crafted'?'criação/consumo conforme receita comprovada; recursos simultâneos não auditados.':'consumível, quantidade simultânea não auditada.')
     access=[evidence('machine-'+machine,s.machineAccess.source,'TM'+machine,condition,'Fonte interna da versão antes do marco.')]
    }
   }
   const relationApproved=allowed.has([moveNo,methodNo,level].join(':'))
   if(s.eligibleMoveRelations){
    if(!relationApproved)access=[]
    else if(method==='level-up'&&game.generation>=3){
     const proof=s.methodEvidence?.['level-up'];if(proof?.status==='campaign'&&validUrl(proof.source)&&nonempty(proof.conditions)){condition=proof.conditions+' · nível '+level+'.';access=[evidence('level-reviewed-'+slug+'-'+moveNo,proof.source,slug+' · nível '+level,'Aprendizado de nível auditado para campanha.',condition)]}
    }else if(method==='tutor'&&game.generation>=3){
     const proof=s.tutorAccess?.evidence?.[String(moveNo)];if(s.tutorAccess?.scope===game.cutoff&&validUrl(s.tutorAccess.source)&&s.tutorAccess.verifiedMoveIds.includes(moveNo)&&proof?.status==='campaign'&&nonempty(proof.conditions)&&nonempty(proof.source)){condition=proof.map+' · '+proof.conditions;access=[evidence('tutor-'+moveNo,s.tutorAccess.source,proof.source,'Tutor acessível antes do marco.',condition)]}
    }else if(method==='egg'&&game.hasBreeding){
     const proof=s.eggAccess?.evidence?.[r[0]+':'+moveNo];if(s.eggAccess?.scope===game.cutoff&&proof?.targetSpeciesId===r[0]&&proof.moveId===moveNo&&rowById.has(proof.motherSpeciesId)&&rowById.has(proof.fatherSpeciesId)&&proof.sharedEggGroups.length>0&&validUrl(proof.source)&&nonempty(proof.conditions)){condition=proof.conditions;access=[evidence('egg-'+r[0]+'-'+moveNo,proof.source,'Pai '+proof.fatherSpeciesId+'; mãe '+proof.motherSpeciesId,'Cadeia nativa demonstrada individualmente.',condition)]}
    }
   }
   const key=slug+':'+moveSlug,relId='compact-'+key+':'+effectiveMethod+':'+level
   if(relationSeen.has(relId))continue
   relationSeen.add(relId)
   const eligible=audited&&variantEligible.has(slug)&&access.length>0&&(game.generation<5||moveNo<10000)&&isContentAllowed(contentScope,s.moveContent?.[r[0]+':'+moveNo+':'+methodNo+':'+level])
   const rel:AuditDataset['learnset'][number]={id:relId,variantId:slug,moveId:moveSlug,method:effectiveMethod,conditions:condition,versionGroup:s.versionGroup,availableBeforeCutoff:eligible,...(s.moveContent?.[r[0]+':'+moveNo+':'+methodNo+':'+level]?{requiredDlc:s.moveContent[r[0]+':'+moveNo+':'+methodNo+':'+level]}:{}),evidenceIds:[common],methodEvidenceIds:eligible?access:[]}
   data.learnset.push(rel);const group=decisions.get(key)??[];group.push(rel);decisions.set(key,group)
  }
 }
 for(const group of decisions.values()){
  const eligible=group.filter(x=>x.availableBeforeCutoff===true),proof=eligible.length?eligible:group,first=proof[0]
  data.moveDecisions.push({variantId:first.variantId,moveId:first.moveId,status:eligible.length?'eligible':'unverified',learnsetIds:proof.map(x=>x.id),evidenceIds:[...new Set(proof.flatMap(x=>[...x.evidenceIds,...x.methodEvidenceIds]))],conditions:proof.map(x=>x.conditions).join(' ')})
 }
 return auditDataset(data,expectedGame)
}
