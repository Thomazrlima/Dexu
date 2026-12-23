import {auditDataset,type AuditDataset,type Evidence,type MoveMethod,type PokemonType} from './dataset'
import {damageCategory,gameRules,requireGameId,typesForGame,type DamageCategory,type GameId} from './games'
import {historicalTypeChartFor} from './historical-types'
type Row=[number,string,string,PokemonType[],[string,string,string,number?],number[],[number,number,number][]]
type CompactMove=[number,string,PokemonType|null,DamageCategory,number]
type ObjectRecord=Record<string,unknown>
export interface MachineAccess { verifiedNumbers:number[]; source:string; scope:string }
export interface CompactCatalog {
 source:string; catalogReviewRevision?:string; gameVersion:GameId; versionId:number; versionGroupId:number; versionGroup:string; generation:number; cutoff:string
 entries:Row[]; moves:CompactMove[]; abilities:[number,string][]; hmLoc:Record<string,string>
 rules:{excludedMachineNumbers?:number[]}; sources:Record<string,string|null>; machineAccess?:MachineAccess; breedingProofs?: Record<string,{nativeParent:number;nativeDitto?:number;nativeFather?:number;sourceRow:string;incense:string|null}>; eligibleMoveRelations?:Record<string,[number,number,number][]>; methodEvidence?:Record<string,{status?:string;source?:string;conditions?:string}>; tutorAccess?:{scope:string;source:string|null;verifiedMoveIds:number[];evidence:Record<string,{status:string;map:string;conditions:string;source:string}>}; eggAccess?:{scope:string;source:string;status:string;evidence:Record<string,{targetSpeciesId:number;moveId:number;motherSpeciesId:number;fatherSpeciesId:number;sharedEggGroups:string[];conditions:string;source:string}>}
}
export interface CompactAdapterOptions {
 /** Only after author/catalogue review. A raw compatibility snapshot is not an active game. */
 auditSnapshot?:boolean
 reviewedAt?:string
 formSpeciesIds?:Record<number,number>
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
 const rules=object(raw.rules,'Regras')
 if(rules.excludedMachineNumbers!==undefined&&(!Array.isArray(rules.excludedMachineNumbers)||rules.excludedMachineNumbers.some(v=>!positive(v))))throw new Error('Exclusão de máquina inválida.')
 if(raw.machineAccess!==undefined){const a=object(raw.machineAccess,'Acesso a máquinas');if(!Array.isArray(a.verifiedNumbers)||a.verifiedNumbers.some(v=>!positive(v))||!validUrl(a.source)||a.scope!==game.cutoff)throw new Error('Prova de acesso a máquinas inválida.')}
 return raw as unknown as CompactCatalog
}
const title=(s:string)=>s.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ')
const methodNames=new Map<number,MoveMethod>([[1,'level-up'],[2,'egg'],[3,'tutor'],[4,'tm']])
const explicitLevel=(s:string)=>{const m=s.match(/\b(?:n[ií]vel(?:es)?|level)\s*(\d{1,3})\b/i);if(!m)return null;const n=Number(m[1]);return n>=1&&n<=100?n:null}
export function compactToAuditDataset(input:unknown,expectedGame:GameId,options:CompactAdapterOptions={}):AuditDataset{
 const s=parseCompactCatalog(input,expectedGame),game=gameRules(expectedGame),audited=options.auditSnapshot===true
 if(audited&&!nonempty(options.reviewedAt))throw new Error('Catálogo exige data de revisão antes da ativação.')
 const checkedAt=options.reviewedAt??'não revisado; snapshot de compatibilidade'
 const data:AuditDataset={manifest:{datasetVersion:expectedGame+'-'+s.source+'-conservative-v1'+(s.catalogReviewRevision?'-'+s.catalogReviewRevision:''),schemaVersion:1,gameVersion:expectedGame,versionGroup:s.versionGroup,generation:game.generation,cutoff:game.cutoff,auditedAt:checkedAt,sample:audited?'Catálogo de campanha com opções individuais e golpes de acesso conservador. Métodos e combinações não comprovados continuam pendentes.':'Snapshot de compatibilidade ainda não autorizado; nenhum time habilitado.',exclusions:['origem externa à versão','transferência externa','eventos','conteúdo depois do marco da campanha','recursos simultâneos não comprovados']},
 evidence:[],species:[],variants:[],acquisitions:[],variantDecisions:[],abilities:[],abilityDecisions:[],abilityEffects:[],moves:[],learnset:[],moveDecisions:[],typeChart:historicalTypeChartFor(game.generation)}
 const evMap=new Map<string,Evidence>()
 function evidence(id:string,reference:string,locator:string,conclusion:string,conditions:string,origin='PokéAPI / fonte de catálogo'){
  const item={id,reference,locator,conclusion,conditions,origin,checkedAt}
  if(!evMap.has(id)){evMap.set(id,item);data.evidence.push(item)}
  return id
 }
 const root=s.sources.pokeapi!
 const rowById=new Map(s.entries.map(r=>[r[0],r]))
 const moveById=new Map(s.moves.map(m=>[m[0],m]))
 const abById=new Map(s.abilities)
 const maxSpecies=[0,151,251,386,493][game.generation]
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
  const base=id<=maxSpecies?id:options.formSpeciesIds?.[id]??namedFormBases[slug]??s.entries.filter(x=>x[0]<=maxSpecies&&slug.startsWith(x[1]+'-')).sort((a,b)=>b[1].length-a[1].length)[0]?.[0]
  if(!base||base>maxSpecies)throw new Error('Forma sem espécie histórica comprovada: '+slug)
  if(!data.species.some(x=>x.id===base))data.species.push({id:base,name:id===base?name:rowById.get(base)?.[2]??title(slug.split('-')[0])})
  data.variants.push({id:slug,speciesId:base,name,types})
  const evidenceId=evidence('native-'+slug,sourceForPath(r),path[2]+'; versão '+s.versionId,path[0],path[1])
  const acquisitionId='path-'+slug
  const acquisitionEvidence=[evidenceId]
  const breeding=/reprodu|breed/i.test(path[0]),proof=s.breedingProofs?.[String(id)]
  const breedingVerified=!!(proof&&validUrl(s.sources.breeding)&&proof.nativeParent===path[3]&&rowById.has(proof.nativeParent)&&((proof.nativeDitto===132&&rowById.has(132))||(positive(proof.nativeFather)&&rowById.has(proof.nativeFather)))&&proof.sourceRow===path[2]&&(!proof.incense||validUrl(s.sources.incense)))
  if(breedingVerified&&proof){
    acquisitionEvidence.push(evidence('breeding-'+slug,s.sources.breeding!,proof.sourceRow,'Reprodução com progenitores nativos registrados.',path[1]))
    if(proof.incense)acquisitionEvidence.push(evidence('incense-'+slug,s.sources.incense!,'Objeto necessário à reprodução',proof.incense,'Acesso anterior ao marco.'))
  }
  data.acquisitions.push({id:acquisitionId,variantId:slug,method:path[0],conditions:path[1],gameVersion:expectedGame,cutoff:game.cutoff,evidenceIds:acquisitionEvidence})
  const pathReviewed=audited&&nonempty(path[2])&&(!breeding||breedingVerified)
  if(pathReviewed)variantEligible.add(slug)
  data.variantDecisions.push({variantId:slug,status:pathReviewed?'eligible':'unverified',acquisitionIds:[acquisitionId],evidenceIds:acquisitionEvidence,reason:pathReviewed?path[1]:'Origem compacta ainda não aprovada editorialmente ou sem localizador verificável.'})
 }
 if(game.hasAbilities){
  const proof=evidence('historical-abilities',root,'pokemon_abilities.csv e pokemon_abilities_past.csv; geração '+game.generation,'Slots normais históricos sem habilidades ocultas.','Não inferir efeito defensivo.')
  data.abilities=s.abilities.map(([,slug])=>({id:slug,name:title(slug)}))
  data.abilityEffects=data.abilities.map(a=>({abilityId:a.id,kind:'unknown',conditions:'Efeito por tipo ainda não auditado; defesa combinada indeterminada.',evidenceIds:[]}))
  for(const r of s.entries)for(const no of r[5])data.abilityDecisions.push({variantId:r[1],abilityId:abById.get(no)!,status:variantEligible.has(r[1])?'eligible':'unverified',conditions:'Slot normal histórico, não habilidade oculta.',evidenceIds:[proof]})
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
   let effectiveMethod=method,condition='Compatibilidade registrada; acesso à técnica não comprovado.',access:string[]=[]
   if(method==='level-up'&&minimum!==null&&level>minimum){
    condition='Treinar exemplar nativo obtível a partir do nível '+minimum+' até o nível '+level+'.'
    access=[evidence('level-'+slug+'-'+level,root,'pokemon_moves.csv e caminho de '+slug,'Nível posterior ao nível mínimo plausível comprovado.',condition)]
   }else if(method==='tm'&&!excluded.has(machine)){
    const hm=game.fieldMoves.find(f=>f.machine.startsWith('HM')&&Number(f.machine.slice(2))+100===machine&&f.moveId===moveSlug)
    const hmLocation=hm?s.hmLoc[String(machine)]:undefined
    if(hm&&nonempty(hmLocation)&&(validUrl(s.sources.machines)||verifiedMachines.has(machine))){
     effectiveMethod='hm';condition=hm.machine+' · '+hmLocation+'; uso no campo depende da insígnia e progresso.'
     access=[evidence('machine-'+machine,s.machineAccess?.source??s.sources.machines!,hm.machine,condition,'Fonte interna da versão antes do marco.')]
    }else if(machine>0&&machine<=game.tmCount&&verifiedMachines.has(machine)&&s.machineAccess){
     condition='TM'+String(machine).padStart(2,'0')+' de acesso comprovado; consumível, quantidade simultânea não auditada.'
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
   const eligible=audited&&variantEligible.has(slug)&&access.length>0
   const rel:AuditDataset['learnset'][number]={id:relId,variantId:slug,moveId:moveSlug,method:effectiveMethod,conditions:condition,versionGroup:s.versionGroup,availableBeforeCutoff:eligible,evidenceIds:[common],methodEvidenceIds:eligible?access:[]}
   data.learnset.push(rel);const group=decisions.get(key)??[];group.push(rel);decisions.set(key,group)
  }
 }
 for(const group of decisions.values()){
  const eligible=group.filter(x=>x.availableBeforeCutoff===true),proof=eligible.length?eligible:group,first=proof[0]
  data.moveDecisions.push({variantId:first.variantId,moveId:first.moveId,status:eligible.length?'eligible':'unverified',learnsetIds:proof.map(x=>x.id),evidenceIds:[...new Set(proof.flatMap(x=>[...x.evidenceIds,...x.methodEvidenceIds]))],conditions:proof.map(x=>x.conditions).join(' ')})
 }
 return auditDataset(data,expectedGame)
}
