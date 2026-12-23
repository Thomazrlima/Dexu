import type { AuditDataset, Evidence, MoveMethod, PokemonType } from '../domain/dataset'
import snapshot from './soulsilver-catalog.json' with { type: 'json' }

type Entry = [number, string, string, PokemonType[], [string, string, string, number?], number[], number[][]]
type Move = [number, string, PokemonType | null, 'physical' | 'special' | 'status', number]
const title = (id: string) => id.split('-').map((part) => part[0]?.toUpperCase()+part.slice(1)).join(' ')
const root = 'https://github.com/PokeAPI/pokeapi/blob/'+snapshot.source+'/data/v2/csv/'
const checkedAt = '2026-12-23'
const evidence = (id: string, reference: string, locator: string, conclusion: string, conditions: string, origin = 'PokéAPI'): Evidence =>
  ({ id, reference, locator, conclusion, conditions, origin, checkedAt })

const tutorMoves = new Set('bounce gastro-acid gunk-shot low-kick mud-slap rollout ancient-power aqua-tail earth-power iron-defense iron-head seed-bomb signal-beam super-fang twister heat-wave outrage superpower endeavor pain-split sky-attack bug-bite fury-cutter dive knock-off sucker-punch air-cutter icy-wind ominous-wind trick vacuum-wave fire-punch ice-punch thunder-punch zen-headbutt block gravity magic-coat snore string-shot worry-seed helping-hand magnet-rise spite swift synthesis heal-bell last-resort role-play tailwind uproar'.split(' '))
const moveMethods = new Map<number, MoveMethod>([[1,'level-up'],[2,'egg'],[3,'tutor'],[4,'tm']])
const uncertain = 'Efeito defensivo não auditado. Não é calculado como neutro.'
const knownImmune: Record<string, PokemonType> = { 'levitate': 'ground', 'water-absorb': 'water', 'volt-absorb': 'electric', 'motor-drive': 'electric' }

export function extendCatalog(base: AuditDataset): AuditDataset {
  const data: AuditDataset = structuredClone(base)
  const entries = snapshot.entries as unknown as Entry[]
  const moves = snapshot.moves as unknown as Move[]
  const moveById = new Map(moves.map((m) => [m[0],m]))
  const abilityById = new Map(snapshot.abilities as [number,string][])
  const addEvidence = (item: Evidence) => { if (!data.evidence.some((e)=>e.id===item.id)) data.evidence.push(item) }
  const addShared = (id:string, file:string, locator:string, conclusion:string, conditions:string) => addEvidence(evidence(id,root+file,locator,conclusion,conditions))
  addShared('catalog-abilities','pokemon_abilities_past.csv','slot e geração histórica, junto de pokemon_abilities.csv','Slots normais históricos de Pokémon na geração IV; habilidades ocultas excluídas.','Habilidade normal de exemplares nativos.')
  addShared('catalog-levelup','pokemon_moves.csv','version_group_id=10, method_id=1','Relações de golpes de nível de HeartGold/SoulSilver.','Treinamento antes de Red; nível alto permitido.')
  addShared('catalog-learnset','pokemon_moves.csv','version_group_id=10','Compatibilidade histórica HGSS por método, não por transferência.','Golpes com disponibilidade de método confirmada separadamente.')
  addEvidence(evidence('catalog-machines','https://www.serebii.net/heartgoldsoulsilver/tmhm.shtml','TM01–TM92 e HM01–HM08','Todas as máquinas possuem uma fonte interna alcançável antes do primeiro Red.','TM consumível; algumas obtidas após a Liga ou pelas 16 insígnias.','Serebii'))
  addEvidence(evidence('catalog-tutor','https://www.serebii.net/heartgoldsoulsilver/movetutors.shtml','Ilex Forest, Blackthorn City e Frontier Front','Tutores disponíveis antes de Red.','BP após Liga, ou condições específicas e compatibilidade histórica.','Serebii'))
  addEvidence(evidence('catalog-items','https://www.serebii.net/heartgoldsoulsilver/items.shtml','Evolution Inducing Items','Itens de evolução usados neste fechamento estão disponíveis em Johto/Kanto.','Alguns exigem National Dex, BP ou 16 insígnias.','Serebii'))
  addEvidence(evidence('catalog-breed','https://www.serebii.net/heartgoldsoulsilver/breeding.shtml','Day Care Route 34','Reprodução com Pokémon de origem SoulSilver.','Ditto nativo, espécie compatível e incenso quando necessário.','Serebii'))
  addEvidence(evidence('catalog-ability-immunities','https://github.com/smogon/pokemon-showdown/blob/master/data/mods/gen4/abilities.ts','Modificadores de geração IV e habilidades base','Levitate, Water Absorb, Volt Absorb e Motor Drive imunizam ao tipo indicado.','Habilidade ativa, condições normais, sem Mold Breaker.','Pokémon Showdown'))
  addEvidence(evidence('catalog-shedinja','https://www.serebii.net/pokedex-dp/292.shtml','Evolução de Nincada','Shedinja pode surgir com a evolução de Nincada.','Vaga no time e Poké Ball comum.','Serebii'))
  const variantIds = new Set(data.variants.map((v)=>v.id))
  for (const [dex,id,name,types,path,abilities] of entries) {
    if (!variantIds.has(id)) {
      const [method,conditions,row,parent] = path
      const proofId = 'catalog-obtain-'+id
      const ref = parent ? (row==='special'?'https://www.serebii.net/pokedex-dp/292.shtml':row==='form'?'https://www.serebii.net/pokedex-dp/413.shtml':method==='Reprodução'?'https://www.serebii.net/heartgoldsoulsilver/breeding.shtml':root+'pokemon_evolution.csv') : root+'encounters.csv'
      addEvidence(evidence(proofId,ref,parent?('espécie '+dex+', precursor '+parent+', evolução '+row):('encounter_id='+row+', version_id=16'),conditions,method))
      const evidenceIds = [proofId,...(parent&&method==='Reprodução'?['catalog-breed']:parent&&row==='special'?['catalog-shedinja']:parent?['catalog-items']:[])]
      const acquisitionId = 'catalog-path-'+id
      const speciesId=dex>10000?413:dex
      if(!data.species.some(s=>s.id===speciesId))data.species.push({id:speciesId,name:speciesId===413?'Wormadam':name})
      data.variants.push({id,speciesId,name,types})
      data.acquisitions.push({id:acquisitionId,variantId:id,method,conditions,gameVersion:'soulsilver',cutoff:'before-first-red',evidenceIds})
      data.variantDecisions.push({variantId:id,status:'eligible',acquisitionIds:[acquisitionId],evidenceIds,reason:conditions})
    }
    const origin = data.variantDecisions.find((d)=>d.variantId===id)!.evidenceIds
    for (const a of abilities) {
      const aid = abilityById.get(a)
      if (!aid) continue
      if (!data.abilities.some(x=>x.id===aid)) data.abilities.push({id:aid,name:title(aid)})
      if (!data.abilityEffects.some(x=>x.abilityId===aid)) {
        const type = knownImmune[aid]
        data.abilityEffects.push(type?{abilityId:aid,kind:'immune',type,conditions:'Habilidade ativa; condições normais, sem Mold Breaker.',evidenceIds:['catalog-ability-immunities']}:{abilityId:aid,kind:'unknown',conditions:uncertain,evidenceIds:[]})
      }
      if (!data.abilityDecisions.some(x=>x.variantId===id&&x.abilityId===aid)) data.abilityDecisions.push({variantId:id,abilityId:aid,status:'eligible',conditions:'Habilidade normal da geração IV.',evidenceIds:['catalog-abilities',...origin]})
    }
  }
  const existingMoves = new Set(data.moves.map(x=>x.id))
  const decisions = new Map(data.moveDecisions.map(d=>[d.variantId+':'+d.moveId,d]))
  const pending = new Map<string, AuditDataset['learnset']>()
  for (const [,id,,,,,relations] of entries) {
    const unique = new Set<string>()
    for (const [mid,methodId,level] of relations) {
      const move = moveById.get(mid)
      const method = moveMethods.get(methodId)
      if (!move||!method) continue
      const [,moveId,moveType,category,machine] = move
      const key = id+':'+moveId
      // Original hand-audited paths remain the authority for existing decisions.
      if (decisions.has(key)) continue
      let access: string[] = [], conditions = '', effectiveMethod: MoveMethod = method
      if (method==='level-up') {
        // Level 0 denotes learn-on-evolution in newer releases; HGSS rows use 1+ for level.
        if (level<1) continue
        conditions = 'Nível '+level+'. Treinar ou usar Move Reminder quando aplicável.'
        access=['catalog-levelup']
      } else if (method==='tm' && machine) {
        effectiveMethod = machine>=101?'hm':'tm'
        const label=machine>=101?'HM'+String(machine-100).padStart(2,'0'):'TM'+String(machine).padStart(2,'0')
        conditions = label+(machine>=101?' disponível em Johto/Kanto antes de Red.':' disponível antes de Red; TM consumível. Consultar localização na fonte.')
        access=['catalog-machines']
      } else if (method==='tutor' && (tutorMoves.has(moveId)||['headbutt','frenzy-plant','blast-burn','hydro-cannon'].includes(moveId))) {
        conditions = moveId==='headbutt'?'Tutor de Ilex Forest.':['frenzy-plant','blast-burn','hydro-cannon'].includes(moveId)?'Tutor de Blackthorn City; inicial final e amizade suficiente.':'Tutor de Frontier Front após Liga; requer Battle Points.'
        access=['catalog-tutor']
      } else {
        // Keep compatibility as unverified (never selectable without method proof).
        conditions = method==='egg'?'Compatibilidade egg move; cadeia de reprodução ainda não auditada.':'Compatibilidade histórica; acesso ao método ainda não auditado.'
      }
      const relationKey=key+':'+effectiveMethod+':'+level
      if(unique.has(relationKey))continue
      unique.add(relationKey)
      if(!existingMoves.has(moveId)){data.moves.push({id:moveId,name:title(moveId),type:moveType,category});existingMoves.add(moveId)}
      const relation={id:'catalog-'+relationKey,variantId:id,moveId,method:effectiveMethod,conditions,versionGroup:'heartgold-soulsilver',availableBeforeRed:access.length>0,evidenceIds:['catalog-learnset'],methodEvidenceIds:access}
      data.learnset.push(relation)
      let group=pending.get(key);if(!group){group=[];pending.set(key,group)}group.push(relation)
    }
  }
  for(const [key,relations] of pending) {
    const valid=relations.filter(r=>r.availableBeforeRed)
    const first=relations[0]
    const approved=valid.length>0
    const proofs=approved?valid:relations
    const row:AuditDataset['moveDecisions'][number]={variantId:first.variantId,moveId:first.moveId,status:approved?'eligible':'unverified',learnsetIds:proofs.map(r=>r.id),evidenceIds:[...new Set(proofs.flatMap(r=>[...r.evidenceIds,...r.methodEvidenceIds]))],conditions:proofs.map(r=>r.conditions).join(' ')}
    if(!decisions.has(key)){data.moveDecisions.push(row);decisions.set(key,row)}
  }
  data.manifest={...data.manifest,datasetVersion:'soulsilver-campaign-2026.12.23-1',auditedAt:checkedAt,sample: data.species.length+' espécies e '+data.variants.length+' variantes nativas com caminhos de obtenção antes do primeiro confronto com Red. Golpes e habilidades expandiram; cadeias de egg moves e efeitos de habilidade não comprovados continuam assinalados como pendentes.'}
  return data
}
