import { type AuditDataset, type PokemonType } from './dataset'
import {validateContentScope,type ContentScope} from './version-scope'
import {specialMechanicNotes} from './special-mechanics'
import { gameRules, games, typesForGame, hasConventionalTypeCoverage, validateMemberMechanics, type GameId, type MemberMechanics } from './games'

export interface TeamMember extends MemberMechanics {
  id: string
  variantId: string
  abilityId: string | null
  moveIds: string[]
}

export interface Team {
  id: string
  name: string
  gameVersion: GameId
  contentScope?:ContentScope
  createdAt: string
  updatedAt: string
  revision: number
  datasetVersion: string
  members: TeamMember[]
}

export type TeamIntent =
  | { type: 'rename'; name: string }
  | { type: 'add-member'; variantId: string }
  | { type: 'remove-member'; memberId: string }
  | { type: 'change-variant'; memberId: string; variantId: string }
  | { type: 'choose-ability'; memberId: string; abilityId: string | null }
  | { type: 'toggle-move'; memberId: string; moveId: string }
  | { type: 'replace-move'; memberId: string; currentMoveId: string; moveId: string }

export interface AnalyzedMember {
  id: string
  variantId: string
  variantName: string
  variantValid: boolean
  variantReason: string
  ability: { id: string | null; status: 'valid' | 'invalid' | 'missing' | 'not-applicable'; reason: string; effect: string }
  moves: { id: string; name: string; status: 'valid' | 'invalid'; reason: string }[]
  mechanicsErrors?: string[]
  natural: Record<PokemonType, number> | null
}

export interface OffenseRow {
  type: PokemonType
  members: { memberId: string; variantName: string; moves: string[]; assumedTypes?: PokemonType[] }[]
}

export interface DefenseRow {
  type: PokemonType
  naturalWeak: number
  naturalResistant: number
  naturalImmune: number
  combinedWeak: number
  combinedResistant: number
  combinedImmune: number
  abilityImmune: number
  partial: boolean
  members: { memberId: string; variantName: string; natural: number; effect: string; combined: number | null; immunityOrigin: 'natural' | 'ability' | null }[]
}

export interface TeamAnalysis {
  members: AnalyzedMember[]
  offense: OffenseRow[]
  defense: DefenseRow[]
  field: { present: { capability: string; moveName: string; variantName: string }[]; absent: string[] }
  partial: boolean
  campaignWarnings?:string[]
}

export function createTeam(name: string, dataset: AuditDataset): Team {
  if(name.trim().length>60)throw new Error('Nome do Time deve ter até 60 caracteres.')
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(), name: name.trim() || 'Meu time', gameVersion: dataset.manifest.gameVersion, ...(dataset.manifest.contentScope?{contentScope:validateContentScope(dataset.manifest.contentScope,dataset.manifest.gameVersion)}:{}),
    createdAt: now, updatedAt: now, revision: 0,
    datasetVersion: dataset.manifest.datasetVersion, members: [],
  }
}

// The resolved data is immutable in the reader. Cache reference lookups per dataset
// so the expanded catalogue does not scan the full learnset for every coverage cell.
const indexByDataset = new WeakMap<AuditDataset, {
  variants: Map<string, AuditDataset['variants'][number]>
  paths: Map<string, AuditDataset['acquisitions'][number]>
  moves: Map<string, AuditDataset['moves'][number]>
  learnset: Map<string, AuditDataset['learnset'][number]>
  abilities: Map<string, AuditDataset['abilities'][number]>
  moveOptions: Map<string, {decision: AuditDataset['moveDecisions'][number]; move: AuditDataset['moves'][number]; relations: AuditDataset['learnset']}[]>
}>()
function indexFor(dataset: AuditDataset) {
  let cache = indexByDataset.get(dataset)
  if (!cache) {
    cache = {
      variants: new Map(dataset.variants.map(v=>[v.id,v])),
      paths: new Map(dataset.acquisitions.map(v=>[v.id,v])),
      moves: new Map(dataset.moves.map(v=>[v.id,v])),
      learnset: new Map(dataset.learnset.map(v=>[v.id,v])),
      abilities: new Map(dataset.abilities.map(v=>[v.id,v])),
      moveOptions: new Map(),
    }
    for (const decision of dataset.moveDecisions) {
      if(decision.status!=='eligible')continue
      const list=cache.moveOptions.get(decision.variantId)??[]
      list.push({decision,move:cache.moves.get(decision.moveId)!,relations:decision.learnsetIds.map(id=>cache!.learnset.get(id)!)})
      cache.moveOptions.set(decision.variantId,list)
    }
    indexByDataset.set(dataset,cache)
  }
  return cache
}

export function variantOptions(dataset: AuditDataset) {
  const cache=indexFor(dataset)
  return dataset.variantDecisions.filter((decision) => decision.status === 'eligible').map((decision) => ({
    variant: cache.variants.get(decision.variantId)!,
    paths: decision.acquisitionIds.map(id=>cache.paths.get(id)!),
    reason: decision.reason,
  }))
}

export function abilityOptions(dataset: AuditDataset, variantId: string) {
  if(!gameRules(dataset.manifest.gameVersion).hasAbilities)return []
  const cache=indexFor(dataset)
  return dataset.abilityDecisions.filter((decision) => decision.variantId === variantId && decision.status === 'eligible').map((decision) => ({
    decision, ability: cache.abilities.get(decision.abilityId)!,
  }))
}

export function moveOptions(dataset: AuditDataset, variantId: string) {
  return indexFor(dataset).moveOptions.get(variantId)??[]
}

function assertSameGame(team:Team,dataset:AuditDataset):void {
 if(team.gameVersion!==dataset.manifest.gameVersion)throw new Error('Time e catálogo pertencem a jogos diferentes.')
 const a=validateContentScope(team.contentScope,team.gameVersion).includedDlc,b=validateContentScope(dataset.manifest.contentScope,team.gameVersion).includedDlc;if([...a].sort().join(',')!==[...b].sort().join(','))throw new Error('Time e catálogo pertencem a escopos de conteúdo diferentes.')
}
export function changeTeam(team: Team, dataset: AuditDataset, intent: TeamIntent): Team {
  assertSameGame(team,dataset)

  const members = team.members.map((member) => ({ ...member, moveIds: [...member.moveIds] }))
  let name = team.name
  if (intent.type === 'rename') {
    name = intent.name.trim()
    if (!name || name.length > 60) throw new Error('Nome do Time deve ter entre 1 e 60 caracteres.')
  } else if (intent.type === 'add-member') {
    const eligible = variantOptions(dataset).some(({ variant }) => variant.id === intent.variantId)
    if (!eligible) throw new Error('Variante não elegível ou fora da amostra auditada.')
    if (members.length >= 6) throw new Error('O Time aceita no máximo seis Membros.')
    const abilities = abilityOptions(dataset, intent.variantId)
    members.push({ id: crypto.randomUUID(), variantId: intent.variantId, abilityId: abilities.length === 1 ? abilities[0].ability.id : null, moveIds: [] })
  } else {
    const index = members.findIndex((member) => member.id === intent.memberId)
    if (index < 0) throw new Error('Membro não encontrado no Time.')
    const member = members[index]
    if (intent.type === 'remove-member') {
      members.splice(index, 1)
    } else if (intent.type === 'change-variant') {
      if (!variantOptions(dataset).some(({ variant }) => variant.id === intent.variantId)) throw new Error('Variante não elegível ou fora da amostra auditada.')
      member.variantId = intent.variantId
    } else if (intent.type === 'choose-ability') {
      if(!gameRules(team.gameVersion).hasAbilities&&intent.abilityId!==null)throw new Error('Este jogo não tem habilidades.')
      if (intent.abilityId !== null && !abilityOptions(dataset, member.variantId).some(({ ability }) => ability.id === intent.abilityId)) {
        throw new Error('Habilidade não comprovada para esta variante na campanha.')
      }
      member.abilityId = intent.abilityId
    } else if (intent.type === 'replace-move') {
      const slot = member.moveIds.indexOf(intent.currentMoveId)
      if (slot < 0) throw new Error('Golpe antigo não encontrado no membro.')
      if (!moveOptions(dataset, member.variantId).some(({ move }) => move.id === intent.moveId)) throw new Error('Golpe indisponível para esta variante.')
      if (member.moveIds.some((id,index) => index !== slot && id === intent.moveId)) throw new Error('Golpe já está no moveset.')
      member.moveIds[slot] = intent.moveId
    } else if (intent.type === 'toggle-move') {
      const existing = member.moveIds.indexOf(intent.moveId)
      if (existing >= 0) member.moveIds.splice(existing, 1)
      else {
        if (!moveOptions(dataset, member.variantId).some(({ move }) => move.id === intent.moveId)) throw new Error('Golpe sem prova de aprendizado e acesso para esta variante.')
        if (member.moveIds.length >= 4) throw new Error('Cada Membro aceita no máximo quatro golpes distintos.')
        member.moveIds.push(intent.moveId)
      }
    }
  }
  return { ...team, name, members, updatedAt: new Date().toISOString(), datasetVersion: dataset.manifest.datasetVersion }
}

export function analyzeTeam(team: Team, dataset: AuditDataset): TeamAnalysis {
  assertSameGame(team,dataset)
  const rules=gameRules(team.gameVersion),types=typesForGame(team.gameVersion)

  const members: AnalyzedMember[] = team.members.map((member) => {
    const variant = dataset.variants.find((item) => item.id === member.variantId)
    const decision = dataset.variantDecisions.find((item) => item.variantId === member.variantId)
    const variantValid = Boolean(variant && decision?.status === 'eligible')
    const abilityDecision = dataset.abilityDecisions.find((item) => item.variantId === member.variantId && item.abilityId === member.abilityId)
    const ability = !rules.hasAbilities
      ? member.abilityId==null
        ? {id:null,status:'not-applicable' as const,reason:'Este jogo não possui habilidades.',effect:'Apenas tipagem natural.'}
        : {id:member.abilityId,status:'invalid' as const,reason:'Habilidade inexistente neste jogo; remova a seleção antiga.',effect:'Não calculada.'}
      : member.abilityId === null
      ? { id: null, status: 'missing' as const, reason: 'Habilidade ainda não escolhida.', effect: 'Contribuição da habilidade pendente.' }
      : !variantValid || abilityDecision?.status !== 'eligible'
        ? { id: member.abilityId, status: 'invalid' as const, reason: `Habilidade antiga não comprovada para ${variant?.name ?? 'esta variante'}; escolha outra ou remova.`, effect: 'Não calculada.' }
        : { id: member.abilityId, status: 'valid' as const, reason: abilityDecision.conditions, effect: dataset.abilityEffects.find((item) => item.abilityId === member.abilityId)?.conditions ?? 'Efeito por tipo desconhecido.' }
    const moves = member.moveIds.map((id) => {
      const option = moveOptions(dataset, member.variantId).find((item) => item.move.id === id)
      const valid = variantValid && Boolean(option)
      return { id, name: option?.move.name ?? id, status: valid ? 'valid' as const : 'invalid' as const, reason: option?.decision.conditions ?? 'Golpe indisponível para esta variante; remova ou substitua.' }
    })
    const natural = variantValid && variant ? Object.fromEntries(types.map((attack) => [
      attack, variant.types.reduce((factor, defense) => factor * dataset.typeChart[attack][defense], 1),
    ])) as Record<PokemonType, number> : null
    let mechanicsErrors: string[]=[]
    try { validateMemberMechanics(team.gameVersion, member) } catch (e) { mechanicsErrors=[e instanceof Error?e.message:'Configuração de geração inválida.'] }
    return { mechanicsErrors, id: member.id, variantId: member.variantId, variantName: variant?.name ?? member.variantId, variantValid, variantReason: decision?.reason ?? 'Variante sem prova no dataset atual.', ability, moves, natural }
  })

  const offense: OffenseRow[] = types.map((type) => ({
    type,
    members: members.flatMap((member) => {
      if (!member.variantValid) return []
      const assumedTypes = member.moves.length === 0 ? (dataset.variants.find(v=>v.id===member.variantId)?.types??[]).filter(t=>dataset.typeChart[t][type]>1) : []
      if (assumedTypes.length) return [{memberId:member.id,variantName:member.variantName,moves:[],assumedTypes}]
      const contributing = member.moves.filter((selected) => selected.status === 'valid').flatMap((selected) => {
        const move = moveOptions(dataset, member.variantId).find((item) => item.move.id === selected.id)?.move
        return move && hasConventionalTypeCoverage(team.gameVersion,move) && move.type && dataset.typeChart[move.type][type] > 1 ? [move.name] : []
      })
      return contributing.length ? [{ memberId: member.id, variantName: member.variantName, moves: contributing }] : []
    }),
  }))

  const defense: DefenseRow[] = types.map((type) => {
    const entries = members.flatMap((member) => {
      if (!member.natural) return []
      const natural = member.natural[type]
      const selectedAbility = team.members.find((item) => item.id === member.id)?.abilityId
      const effect = member.ability.status === 'valid' ? dataset.abilityEffects.find((item) => item.abilityId === selectedAbility) : undefined
      let combined: number | null = natural
      let effectText = member.ability.effect
      if(!rules.hasAbilities&&member.ability.status==='not-applicable')combined=natural
      else if (!effect || effect.kind === 'none' || (effect.kind !== 'unknown' && effect.type !== type)) combined = natural
      else if (effect?.kind === 'immune') combined = 0
      else if (effect?.kind === 'reduce' && effect.factor !== undefined) combined = natural * effect.factor

      if (!effect || effect.kind === 'unknown') effectText = member.ability.status === 'valid' ? 'Defesa natural (efeito não determinado)' : 'Defesa natural'
      const immunityOrigin = natural === 0 ? 'natural' as const : combined === 0 ? 'ability' as const : null
      return [{ memberId: member.id, variantName: member.variantName, natural, effect: effectText, combined, immunityOrigin }]
    })
    return {
      type,
      naturalWeak: entries.filter((entry) => entry.natural > 1).length,
      naturalResistant: entries.filter((entry) => entry.natural > 0 && entry.natural < 1).length,
      naturalImmune: entries.filter((entry) => entry.natural === 0).length,
      combinedWeak: entries.filter((entry) => entry.combined !== null && entry.combined > 1).length,
      combinedResistant: entries.filter((entry) => entry.combined !== null && entry.combined > 0 && entry.combined < 1).length,
      combinedImmune: entries.filter((entry) => entry.combined === 0).length,
      abilityImmune: entries.filter((entry) => entry.immunityOrigin === 'ability').length,
      partial: entries.length !== team.members.length || entries.some((entry) => entry.combined === null || entry.effect.includes('não determinado')),
      members: entries,
    }
  })
  const fieldMoves = games[team.gameVersion].fieldMoves
  const present = fieldMoves.flatMap(({ moveId, capability }) => members.flatMap((member) => {
    const selected = team.members.find((item) => item.id === member.id)?.moveIds.includes(moveId)
    const option = moveOptions(dataset, member.variantId).find((item) => item.move.id === moveId)
    return selected && option && member.variantValid ? [{ capability, moveName: option.move.name, variantName: member.variantName }] : []
  }))
  const field = { present, absent: fieldMoves.filter(({ capability }) => !present.some((item) => item.capability === capability)).map(({ capability }) => capability) }
  return {
    members, offense, defense,
    field,
    campaignWarnings: [
      ...(team.members.some(m=>m.moveIds.length>4||new Set(m.moveIds).size!==m.moveIds.length)?['Moveset fora do limite de quatro golpes distintos.']:[]),
      ...members.flatMap(m=>m.mechanicsErrors??[]),
      ...specialMechanicNotes(team.gameVersion),
      ...(new Set(team.members.map(m=>m.id)).size!==team.members.length?['IDs duplicados de membros do time.']:[]),
      ...(team.members.length>6?['Time fora do limite de seis membros.']:[]),
      'Cobertura e elegibilidade individual não garantem que todos os recursos consumíveis, escolhas exclusivas ou etapas coexistam no mesmo save.'
    ],
    partial: team.members.length !== 6 || new Set(team.members.map(m=>m.id)).size!==team.members.length || team.members.some(m=>m.moveIds.length>4||new Set(m.moveIds).size!==m.moveIds.length) || members.some((member) =>
      Boolean(member.mechanicsErrors?.length) || !member.variantValid ||
      (member.ability.status !== 'valid'&&member.ability.status!=='not-applicable') ||
      member.moves.length === 0 ||
      member.moves.some((move) => move.status !== 'valid')) ||
      defense.some((row) => row.partial),
  }
}
