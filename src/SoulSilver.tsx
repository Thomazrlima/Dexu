import {fetchCatalogFile} from './data/catalog-fetch'
import {PokemonDescription} from './PokemonDescription'
import {FilterMenu,GameEmblem} from './Filters'
import {TeamPrint} from './TeamPrint'
import {gameRules,hasConventionalTypeCoverage,campaignLabel} from './domain/games'
import { activeGame, gamePath, spriteUrl, hasAnimatedSprite, fallbackSprite, markSpriteLoaded, spriteLabel, generationNumber } from './ui-games'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { auditDataset, type AuditDataset, type PokemonType } from './domain/dataset'
import { abilityOptions, analyzeTeam, changeTeam, createTeam, moveOptions, variantOptions, type Team, type TeamIntent } from './domain/team'
import { getTeam, listTeams, saveTeam, TeamConflictError } from './storage/teams'

const typeNames: Record<PokemonType, string> = {
  normal: 'Normal', fighting: 'Lutador', flying: 'Voador', poison: 'Venenoso', ground: 'Terrestre',
  rock: 'Pedra', bug: 'Inseto', ghost: 'Fantasma', steel: 'Aço', fire: 'Fogo', water: 'Água',
  grass: 'Planta', electric: 'Elétrico', psychic: 'Psíquico', ice: 'Gelo', dragon: 'Dragão', dark: 'Sombrio', fairy: 'Fada',
}

function TypeBadge({ type }: { type: PokemonType }) {
  return <span className={`type-badge type-badge--${type}`}>{typeNames[type]}</span>
}

function BaseStats({dataset,variant}:{dataset:AuditDataset;variant:AuditDataset['variants'][number]}) {
 const stats=variant.stats
 if(!stats)return null
 const labels=['PV','Ataque','Defesa','Atq. Esp.','Def. Esp.','Velocidade']
 const evidence=dataset.evidence.find(item=>stats.evidenceIds.includes(item.id)&&item.reference.startsWith('https://'))
 return <section className="base-stats" aria-label="Atributos base"><header><h3>Atributos base</h3><b>{stats.baseStats.reduce((sum,n)=>sum+n,0)} total</b></header><dl>{stats.baseStats.map((n,i)=><div key={i}><dt>{labels[i]}</dt><dd><span aria-hidden="true" className="stat-meter"><i style={{width:Math.min(100,n/255*100)+'%'}}/></span><b>{n}</b></dd></div>)}</dl><small>Valores base da variante nesta edição, não atributos calculados de batalha. {evidence&&<a href={evidence.reference} target="_blank" rel="noreferrer">Fonte auditada ↗</a>}</small></section>
}

function useAuditDataset() {
  const [result, setResult] = useState<{ dataset: AuditDataset | null; error: string | null }>({ dataset: null, error: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const controller=new AbortController()
    fetchCatalogFile(`/datasets/${activeGame.id}-sample.json`, { cache: 'no-store',signal:controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error(`carregamento HTTP ${response.status}`)
      const raw=await response.json()
      if(controller.signal.aborted)throw new DOMException('Carga cancelada','AbortError')
      return auditDataset(raw,activeGame.id)
    }).then((dataset) => { if (active) setResult({ dataset, error: null }) }).catch((error: unknown) => {
      if (active) setResult({ dataset: null, error: error instanceof Error ? error.message : 'Falha ao validar dados.' })
    })
    return () => { active = false;controller.abort() }
  }, [attempt])
  return { ...result, retry: () => { setResult({ dataset: null, error: null }); setAttempt((value) => value + 1) } }
}

function DataNotice({ error, retry }: { error: string; retry: () => void }) {
  return <div className="data-error" role="alert">
    <h2>Dados da campanha indisponíveis</h2>
    <p>O conjunto auditado não passou na validação: {error}. Seus Times locais continuam visíveis, mas novas escolhas e análises estão bloqueadas.</p>
    <button type="button" onClick={retry}>Tentar carregar novamente</button>
  </div>
}

function useCreateTeam(dataset: AuditDataset | null) {
  const [creating,setCreating]=useState(false)
  const [message,setMessage]=useState('')
  async function startTeam() {
    if(!dataset || creating) return
    setCreating(true)
    try {const saved=await saveTeam(createTeam('Meu time',dataset));window.location.href=gamePath(`/times/${saved.id}`)}
    catch(cause){setMessage(cause instanceof Error?cause.message:'Não foi possível criar o Time.');setCreating(false)}
  }
  return {creating,message,startTeam}
}
export function SoulSilverArea() {
  const {dataset,error,retry}=useAuditDataset()
  const {creating,message,startTeam}=useCreateTeam(dataset)
  return <>
    <section className="game-landing" aria-labelledby="game-title">
      <div className="game-landing__hero" style={{'--game-bg':activeGame.background,'--game-accent':activeGame.accent} as React.CSSProperties}>
        <div className="game-landing__copy"><span className="builder-context">Geração {activeGame.generation} <span aria-hidden="true">·</span> {activeGame.platform}</span><span className="landing-brand">Pokémon</span><h1 id="game-title">{activeGame.name}</h1><p>{activeGame.region}</p><button type="button" className="game-feature__cta" onClick={startTeam} disabled={!dataset||creating}>Criar time <span aria-hidden="true">→</span></button></div>
        <div className="game-landing__art"><span className="landing-decor" aria-hidden="true"><GameEmblem game={activeGame}/></span>{generationNumber(activeGame.generation)>=7?<picture className="landing-modern" aria-hidden="true">{hasAnimatedSprite(activeGame,activeGame.spriteId)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(activeGame,activeGame.spriteId,true)}/>}<img src={'/sprites/versions/'+activeGame.id+'.card.png'} alt="" onError={e=>fallbackSprite(e.currentTarget)}/></picture>:<Sprite name={activeGame.name} id={activeGame.spriteId} animate/>}</div>
        <dl className="game-landing__facts"><div><dt>Regiões</dt><dd>{activeGame.region}</dd></div><div><dt>Marco da campanha</dt><dd>{activeGame.id==="soulsilver"?"Antes do primeiro confronto com Red":activeGame.cutoff}</dd></div><div><dt>Catálogo verificado</dt><dd>{dataset?variantOptions(dataset).length:'—'} candidatos</dd></div>{generationNumber(activeGame.generation)>=7&&<div><dt>Exploração</dt><dd>{{ride:'Poké Ride','secret-techniques':'Técnicas Secretas','rotom-bike':'Rotom Bike',poketch:'Pokétch','ride-pokemon':'Pokémon de montaria','ride-paths':'Montaria e progressão','city-traversal':'Exploração urbana',hm:'HMs',none:'Sem HMs no moveset'}[gameRules(activeGame.id).fieldSystem]??'Sem HMs no moveset'}</dd></div>}</dl>
      </div>
      {error&&<DataNotice error={error} retry={retry}/>}
      {!dataset&&!error&&<p role="status">Carregando catálogo auditado…</p>}
      {message&&<p role="alert">{message}</p>}
      <div className="game-landing__actions">
        <a href={gamePath("/times")}><span className="landing-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-6a5 5 0 0 1 5 5v1"/></svg></span><div><h2>Times salvos</h2><p>Retome os planos guardados neste navegador.</p></div><span aria-hidden="true">↗</span><span className="sr-only">Ver times salvos</span></a>
        <a href={gamePath("/pokedex")}><span className="landing-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55"><rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/></svg></span><div><h2>Pokédex</h2><p>Explore os candidatos comprovados para a campanha.</p></div><span aria-hidden="true">↗</span><span className="sr-only">Explorar catálogo</span></a>
      </div>
      <details className="campaign-scope"><summary>Sobre este catálogo</summary><p>{dataset?.manifest.sample} Times e escolhas ficam neste navegador.</p></details>
    </section>
  </>
}

function CatalogInfo({dataset}:{dataset:AuditDataset}){
  return <details className="catalog-scope"><summary aria-label="Sobre o catálogo" title="Sobre o catálogo">i</summary><div><strong>Escopo do catálogo</strong><p>{dataset.manifest.sample}</p></div></details>
}

export function CampaignPokedexPage() {
  const {dataset,error,retry}=useAuditDataset()
  const [query,setQuery]=useState('')
  const [typeFilter,setTypeFilter]=useState<PokemonType|''>('')
  const [selectedId,setSelectedId]=useState('')
  if(error)return <DataNotice error={error} retry={retry}/>
  if(!dataset)return <p role="status">Carregando Pokédex…</p>
  const candidates=variantOptions(dataset).sort((left,right)=>left.variant.speciesId-right.variant.speciesId)
  const availableTypes=Object.keys(typeNames).filter(type=>candidates.some(({variant})=>variant.types.includes(type as PokemonType))) as PokemonType[]
  const options=candidates.filter(({variant})=>!typeFilter||variant.types.includes(typeFilter)).filter(({variant})=>variant.name.toLowerCase().includes(query.trim().toLowerCase())||String(variant.speciesId).padStart(3,'0').includes(query.replace(/^#/,'').trim()))
  const selected=options.find(({variant})=>variant.id===selectedId)??options[0]
  return <section className="campaign-pokedex" aria-labelledby="campaign-pokedex-title">
    <div className="catalog-title"><h1 id="campaign-pokedex-title">Pokédex</h1><div><span className="catalog-count" aria-live="polite">{options.length===candidates.length?`${candidates.length} opções`:`${options.length}/${candidates.length}`}</span><CatalogInfo dataset={dataset}/></div></div>
    <div className="collection-workspace">
      <div id="catalogo" className="collection-box"><header className="collection-toolbar"><label className="search-control"><Icon name="search"/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nome ou número" aria-label="Buscar Pokémon no catálogo"/></label><FilterMenu label="Tipo" value={typeFilter} onChange={v=>setTypeFilter(v as PokemonType|'')} options={[{value:'',label:'Todos os tipos'},...availableTypes.map(type=>({value:type,label:typeNames[type],icon:<i className={'filter-dot type-badge--'+type}/> }))]}/></header>
      <div className="collection-grid" role="region" aria-label="Coleção de Pokémon">{options.map(({variant})=><button type="button" aria-pressed={selected?.variant.id===variant.id} key={variant.id} onClick={()=>{setSelectedId(variant.id);if(window.matchMedia("(max-width:760px)").matches)requestAnimationFrame(()=>document.getElementById("detalhe-pokemon")?.scrollIntoView({block:"start"}))}} aria-label={variant.name}><span className="dex-number">#{String(variant.speciesId).padStart(3,'0')}</span><Sprite name={variant.name} id={variant.pokemonId??variant.speciesId} lazy/><strong>{variant.name}</strong></button>)}</div>
      {options.length===0&&<p className="empty-result">Nenhum candidato encontrado.</p>}</div>
      {selected&&<article id="detalhe-pokemon" className="collection-detail" aria-label={selected.variant.name}><div className="collection-detail__hero"><a className="collection-back" href="#catalogo">← Voltar à coleção</a><small>Nº {String(selected.variant.speciesId).padStart(3,'0')}</small><div className="catalog-portrait"><span/><Sprite name={selected.variant.name} id={selected.variant.pokemonId??selected.variant.speciesId} animate/></div><h2>{selected.variant.name}</h2><div className="type-tags">{selected.variant.types.map(type=><TypeBadge key={type} type={type}/>)}</div></div><div className="collection-detail__content"><PokemonDescription id={selected.variant.speciesId} game={activeGame}/><BaseStats dataset={dataset} variant={selected.variant}/><h3>Obtenção</h3><AcquisitionSummary dataset={dataset} variantId={selected.variant.id}/>{gameRules(activeGame.id).hasAbilities&&<><h3>Habilidades disponíveis</h3>{abilityOptions(dataset,selected.variant.id).length?abilityOptions(dataset,selected.variant.id).map(({ability})=><p key={ability.id}>{ability.name}</p>):<p>Não verificadas neste catálogo.</p>}</>}</div></article>}
    </div>
  </section>
}

export function SavedTeamsPage() {
  const {dataset,error:datasetError,retry}=useAuditDataset()
  const {creating,message,startTeam}=useCreateTeam(dataset)
  const [teams,setTeams]=useState<Team[]|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{listTeams(activeGame.id).then(setTeams).catch((cause:unknown)=>setError(cause instanceof Error?cause.message:'Falha ao abrir Times.'))},[])
  return <section className="workspace saved-workspace" aria-labelledby="saved-title">
    <div className="saved-heading"><div className="workspace__heading"><span className="builder-context"><i aria-hidden="true"/> {activeGame.name} / Seus planos</span><h1 id="saved-title">Times salvos</h1><p>Os times ficam armazenados neste navegador.</p></div><button className="new-team-button" type="button" onClick={startTeam} disabled={!dataset||creating}><Icon name="plus"/> Novo time</button></div>
    {datasetError&&<DataNotice error={datasetError} retry={retry}/>}
    {error&&<p role="alert">{error}</p>}{message&&<p role="alert">{message}</p>}
    {teams===null&&!error&&<p role="status">Carregando Times…</p>}
    {teams?.length===0&&<div className="saved-empty"><h2>Nenhum time salvo</h2><p>Crie um plano e comece a organizar sua jornada.</p></div>}
    {teams&&teams.length>0&&<ul className="saved-list">{teams.map(team=><li key={team.id}><a href={gamePath(`/times/${team.id}`)}><div className="saved-list__title"><span className="navigation-index">{activeGame.name.slice(0,2)}</span><div><strong>{team.name}</strong><small>{team.members.length} de 6 membros · {new Date(team.updatedAt).toLocaleDateString('pt-BR')}</small></div></div><div className="saved-sprites">{team.members.slice(0,6).map(member=>{const variant=dataset?.variants.find(item=>item.id===member.variantId);return <Sprite name={variant?.name??member.variantId} id={variant?.pokemonId??variant?.speciesId} key={member.id}/>})}</div><span className="saved-open">Abrir <b aria-hidden="true">↗</b></span></a></li>)}</ul>}
  </section>
}

function AcquisitionSummary({ dataset, variantId }: { dataset: AuditDataset; variantId: string }) {
  const option = variantOptions(dataset).find(({ variant }) => variant.id === variantId)
  return option && <div className="acquisition"><strong>{option.paths[0]?.method}.</strong> {option.paths.map((path) => path.conditions).join(' ')} <a href={dataset.evidence.find((item) => item.id === option.paths[0]?.evidenceIds[0])?.reference} target="_blank" rel="noreferrer">Ver fonte</a></div>
}

type IconName = 'edit' | 'swap' | 'trash' | 'close' | 'plus' | 'check' | 'search'
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    edit: <><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/></>,
    swap: <><path d="M4 7h15l-4-4M20 17H5l4 4M19 7l-4 4M5 17l4-4"/></>,
    trash: <><path d="M3 6h18M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6M14 10v6"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Sprite({ name, id, label, lazy=false, animate=false }: { name: string; id?: number; label?: string; lazy?:boolean; animate?:boolean }) {
  const imageId = id===413 && name.includes('Sandy')?10004:id===413 && name.includes('Trash')?10005:id
  return <span className="sprite-frame" data-game={activeGame.id} title={spriteLabel(activeGame)}>
    <span className="sprite-fallback" aria-hidden="true">{name[0]?.toUpperCase()}</span>
    {id && <picture>{!lazy&&(generationNumber(activeGame.generation)<=6||animate)&&hasAnimatedSprite(activeGame,imageId)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(activeGame,imageId!,true)}/>}<img key={imageId} src={spriteUrl(activeGame,imageId!)} alt={label ?? ''} loading={lazy?'lazy':'eager'} decoding="async" referrerPolicy="no-referrer" crossOrigin="anonymous" onLoad={e=>markSpriteLoaded(e.currentTarget)} onError={(event) => { fallbackSprite(event.currentTarget) }} /></picture>}
  </span>
}

function TeamStrip({ team, dataset, selectedSlot, onSelect }: { team: Team; dataset: AuditDataset | null; selectedSlot: number; onSelect: (index: number) => void }) {
  return <section className="team-strip" aria-label="Seu time">
    <div className="team-strip__heading"><h2>Time</h2><div className="team-capacity" aria-label={`${team.members.length} de 6 membros`}>{Array.from({length:6},(_,index)=><span key={index} className={index<team.members.length?'filled':''} />)}<strong className="team-strip__count">{team.members.length}/6</strong></div></div>
    <ul className="team-strip__slots">
      {Array.from({ length: 6 }, (_, index) => {
        const member = team.members[index]
        const active = selectedSlot === index
        const variant = dataset?.variants.find((item) => item.id === member?.variantId)
        const name = variant?.name ?? member?.variantId ?? ''
        const nextEmpty = index === team.members.length
        return <li className={`team-slot${member ? '' : ' team-slot--empty'}${active ? ' team-slot--active' : ''}`} data-type={variant?.types[0]} key={index}>
          <button type="button" className="team-slot__button" aria-pressed={active} disabled={!dataset || (!member && !nextEmpty)} onClick={() => onSelect(index)} aria-label={member ? `Editar ${name}, posição ${index + 1}` : `Selecionar slot vazio ${index + 1}`}>
            <span className="team-slot__number">{String(index + 1).padStart(2, '0')}</span>
            {member ? <>
              <Sprite name={name} id={variant?.pokemonId??variant?.speciesId} label={`Sprite de ${name}`} />
              <strong>{name}</strong>
              <span className="team-slot__types">{variant?.types.map((type) => <TypeBadge key={type} type={type} />) ?? 'Em revisão'}</span>
            </> : <>
              <span className="team-slot__empty-icon"><Icon name="plus" size={25}/></span><strong>{nextEmpty ? 'Adicionar' : 'Slot vazio'}</strong><small>{nextEmpty ? 'Posição livre' : 'Aguardando posição'}</small>
            </>}
          </button>
        </li>
      })}
    </ul><div className="team-strip__footer">{activeGame.region} <span>·</span> {campaignLabel(activeGame.id)}<br/><small title={dataset?.manifest.sample}>{dataset ? variantOptions(dataset).length+' candidatos no catálogo' : 'Catálogo indisponível'}</small></div>
  </section>
}

function Modal({ label, onClose, children, className = '' }: { label: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  // Capture before React commits/autofocus or native dialog focus can move the viewport.
  const origin = useRef({left:window.scrollX,top:window.scrollY})
  const previous = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input[type=search]')?.focus({preventScroll:true})
    return () => {
      dialog.close()
      if (previous.current?.isConnected) previous.current.focus({preventScroll:true})
      // Closing a long native dialog must not scroll its underlying team sheet.
      window.scrollTo({...origin.current,behavior:'instant'})
      requestAnimationFrame(() => window.scrollTo({...origin.current,behavior:'instant'}))
    }
  }, [])
  return <dialog className={`dexu-dialog ${className}`} ref={ref} aria-label={label}
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onKeyDown={(event) => { if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();onClose()} }}
    onClick={(event) => { if (event.currentTarget === event.target) onClose() }}>
    <div className="dexu-dialog__content">{children}</div>
  </dialog>
}

function PokedexDialog({ dataset, slot, onChoose, onClose }: { dataset: AuditDataset; slot: number; onChoose: (variantId: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [typeFilter,setTypeFilter]=useState<PokemonType|''>('')
  const options = variantOptions(dataset).sort((left, right) => left.variant.speciesId - right.variant.speciesId)
  const availableTypes=Object.keys(typeNames).filter(type=>options.some(({variant})=>variant.types.includes(type as PokemonType))) as PokemonType[]
  const filtered = options.filter(({variant})=>!typeFilter||variant.types.includes(typeFilter)).filter(({ variant }) => variant.name.toLowerCase().includes(query.trim().toLowerCase()) || String(variant.speciesId).padStart(3, '0').includes(query.replace(/^#/, '').trim()))
  return <Modal label="Escolha um Pokémon" onClose={onClose} className="pokedex-dialog">
    <header className="dialog-heading pokemon-picker-heading"><h2>Pokédex</h2><span className="sr-only">Posição {slot+1}</span><div className="pokemon-picker-tools"><span className="catalog-count" aria-live="polite">{filtered.length}/{options.length}</span><CatalogInfo dataset={dataset}/><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar Pokédex"><Icon name="close" /></button></div></header>
    <div className="picker-filters"><label className="search-control"><Icon name="search" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nome ou número" aria-label="Buscar Pokémon" /></label><FilterMenu label="Tipo" value={typeFilter} onChange={v=>setTypeFilter(v as PokemonType|'')} options={[{value:'',label:'Todos os tipos'},...availableTypes.map(type=>({value:type,label:typeNames[type],icon:<i className={'filter-dot type-badge--'+type}/> }))]}/></div>
    <div className="pokedex-dialog__grid collection-picker">{filtered.map(({ variant }) => <button type="button" key={variant.id} onClick={() => onChoose(variant.id)} aria-label={`Escolher #${String(variant.speciesId).padStart(3, '0')} ${variant.name}`}>
      <span className="pokedex-card__number">#{String(variant.speciesId).padStart(3, '0')}</span><Sprite name={variant.name} id={variant.pokemonId??variant.speciesId} lazy/><strong>{variant.name}</strong><span className="type-tags">{variant.types.map((type) => <TypeBadge key={type} type={type} />)}</span>
    </button>)}</div>
    {filtered.length === 0 && <p className="empty-result">Nenhum candidato encontrado. Tente outro nome ou número.</p>}
  </Modal>
}

const categoryName = (value: string) => ({ status: 'Status', physical: 'Físico', special: 'Especial', variable:'Variável' }[value] ?? value)
function CategoryIcon({category}:{category:string}){
  return <svg className={`category-icon category-icon--${category}`} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{category==='physical'?<path d="m12 2 2.5 6.5L22 7l-4.5 5L22 17l-7.5-1.5L12 22l-2.5-6.5L2 17l4.5-5L2 7l7.5 1.5Z"/>:category==='special'?<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>:<><path d="M4 12h16M12 4v16"/><circle cx="12" cy="12" r="9"/></>}</svg>
}
const methodName=(value:string)=>({'level-up':'Nível','tm':'TM','tr':'TR','hm':'HM','tutor':'Tutor','egg':'Ovo','reminder':'Lembrador'}[value]??value)
function MoveSlots({ member, dataset, onEdit }: { member: Team['members'][number]; dataset: AuditDataset; onEdit: (intent: TeamIntent) => void }) {
  const [openSlot, setOpenSlot] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [typeFilter,setTypeFilter]=useState<PokemonType|''>('')
  const [categoryFilter,setCategoryFilter]=useState<''|'physical'|'special'|'status'|'variable'>('')
  const [order,setOrder]=useState<'name'|'evidence'>('name')
  const options = moveOptions(dataset, member.variantId)
  const slots = Array.from({ length: 4 }, (_, index) => member.moveIds[index] ?? null)
  const choose = (slot: number, moveId: string) => {
    const current = member.moveIds[slot]
    if (current && current !== moveId) onEdit({ type: 'replace-move', memberId: member.id, currentMoveId: current, moveId })
    else if (!current) onEdit({ type: 'toggle-move', memberId: member.id, moveId })
    setOpenSlot(null)
  }
  const filtered = openSlot === null ? [] : options.filter(({ move }) => !member.moveIds.includes(move.id) || move.id === slots[openSlot]).filter(({ move }) => (!typeFilter||move.type===typeFilter)&&(!categoryFilter||move.category===categoryFilter)&&move.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>(order==='evidence'?Number(b.decision.evidenceIds.length>0)-Number(a.decision.evidenceIds.length>0):0)||a.move.name.localeCompare(b.move.name))
  const availableTypes=Object.keys(typeNames).filter(type=>options.some(({move})=>move.type===type)) as PokemonType[]
  const pokemonName=dataset.variants.find(variant=>variant.id===member.variantId)?.name??member.variantId
  return <section className="moveset" aria-labelledby={`moveset-${member.id}`}>
    <div className="moveset__heading"><h4 id={`moveset-${member.id}`}>Golpes</h4><span>{member.moveIds.length}/4</span></div>
    <div className="moveset__grid">{slots.map((moveId, slot) => {
      const option = options.find((item) => item.move.id === moveId)
      return <div className="move-slot" key={slot}>
        <button type="button" className={`move-slot__trigger${moveId ? ' is-filled' : ''}${moveId && !option ? ' is-invalid' : ''}`} onClick={() => {setOpenSlot(slot); setQuery('');setTypeFilter('');setCategoryFilter('');setOrder('name')}} aria-haspopup="dialog" aria-label={moveId ? `Trocar golpe ${option?.move.name ?? moveId}` : `Escolher golpe ${slot + 1}`}>

          {option ? <><span className="move-slot__marker"/><span className="move-slot__name"><strong>{option.move.name}</strong><small>{categoryName(option.move.category)} · {option.relations[0]?.conditions}</small></span><span className="move-slot__meta">{option.move.type ? <TypeBadge type={option.move.type} /> : 'Tipo variável'}</span></> : moveId ? <><strong>{moveId}</strong><small>Inválido após revalidação; troque ou remova.</small></> : <span className="move-slot__empty"><Icon name="plus" size={16} /> Escolher golpe</span>}
        </button>
        {moveId && <button type="button" className="move-slot__remove" aria-label={`Remover golpe ${option?.move.name ?? moveId}`} title="Remover golpe" onClick={() => onEdit({ type: 'toggle-move', memberId: member.id, moveId })}><Icon name="close" size={16}/></button>}
      </div>
    })}</div>
    <p className="moveset__note">Somente golpes com acesso comprovado. Métodos que ainda precisam de revisão não aparecem nas opções.</p>
    {openSlot !== null && <Modal label={`Escolher golpe ${openSlot + 1}`} className="move-picker" onClose={() => setOpenSlot(null)}>
      <header className="dialog-heading"><div><span className="eyebrow">{pokemonName} · Golpe {openSlot+1}</span><h2>Escolher golpe</h2><p>{options.length} opções do catálogo atual</p></div><button type="button" className="icon-button" onClick={() => setOpenSlot(null)} aria-label="Fechar seletor de golpes"><Icon name="close" /></button></header>
      <div className="move-filterbar"><label className="search-control"><Icon name="search" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar golpe" aria-label="Buscar golpe" /></label><div className="move-filters"><FilterMenu label="Tipo" value={typeFilter} onChange={v=>setTypeFilter(v as PokemonType|'')} options={[{value:'',label:'Todos os tipos'},...availableTypes.map(type=>({value:type,label:typeNames[type],icon:<i className={'filter-dot type-badge--'+type}/> }))]}/><FilterMenu label="Categoria" value={categoryFilter} onChange={v=>setCategoryFilter(v as typeof categoryFilter)} options={[{value:'',label:'Todas'},{value:'physical',label:'Físico'},{value:'special',label:'Especial'},{value:'status',label:'Status'},...(options.some(({move})=>move.category==='variable')?[{value:'variable',label:'Variável'}]:[])]}/><FilterMenu label="Ordenar" value={order} onChange={v=>setOrder(v as typeof order)} options={[{value:'name',label:'Nome A–Z'},{value:'evidence',label:'Auditados'}]}/></div></div>
      <div className="move-picker-table"><div className="move-picker-table__head" aria-hidden="true"><span>Golpe</span><span>Tipo</span><span>Categoria</span><span>Pot. / Prec. / PP</span><span>Obtenção</span><span/></div>
      <div className="move-picker__results">{filtered.map(({ move, relations, decision }) => {
        const selected=move.id===slots[openSlot]
        const audited=decision.evidenceIds.length>0
        return <button type="button" key={move.id} aria-label={`${move.name} · ${move.type?typeNames[move.type]:'Tipo variável'} · ${categoryName(move.category)} · ${selected?'Selecionado':audited?'Auditado':'Protótipo'}`} className={selected?'move-choice-selected':''} onClick={() => choose(openSlot, move.id)}>
          <span className="move-choice-name"><strong>{move.name}</strong><small>{selected?'Selecionado':audited?'Auditado':'Protótipo'}</small></span>
          <span className="move-choice-type">{move.type?<TypeBadge type={move.type}/>:<small>Variável</small>}</span>
          <span className="move-choice-category"><CategoryIcon category={move.category}/><small>{categoryName(move.category)}</small></span>
          <span className="move-choice-metrics" title="Potência, precisão e PP não auditados">— / — / —</span>
          <span className="move-choice-method"><small>{audited?methodName(relations[0]?.method??'—'):'Sem prova individual'}</small><span>{audited?relations[0]?.conditions:'Moveset de protótipo'}</span></span>
          <span className="move-choice-action">{selected?<Icon name="check" size={17}/>:<Icon name="plus" size={17}/>}</span>
        </button>
      })}</div>{filtered.length===0&&<p className="empty-result">Nenhum golpe encontrado.</p>}</div>
      <p className="move-picker-note">{filtered.length} resultado(s) · — indica informação não auditada neste catálogo.</p>
    </Modal>}
  </section>
}

function MemberCard({ member, index, dataset, onEdit, onChange, onRemove }: { member: Team['members'][number]; index: number; dataset: AuditDataset; onEdit: (intent: TeamIntent) => void; onChange:()=>void;onRemove:()=>void }) {
  const analysis = analyzeTeam({ id: '', name: '', gameVersion: activeGame.id, createdAt: '', updatedAt: '', revision: 0, datasetVersion: '', members: [member] }, dataset).members[0]
  const availableAbilities = abilityOptions(dataset, member.variantId)
  const variant = dataset.variants.find((item) => item.id === member.variantId)
  const siblings = variantOptions(dataset).filter(({ variant: item }) => item.speciesId === variant?.speciesId)
  const chooseAbility = (abilityId: string | null) => onEdit({ type: 'choose-ability', memberId: member.id, abilityId })
  return <article className="member-card" aria-label={`Editar ${analysis.variantName}, slot ${index + 1}`}>
    <div className="member-portrait"><a className="mobile-return" href="#formacao" onClick={event=>{event.preventDefault();const el=document.getElementById('formacao');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'})}}>← Voltar à formação</a><span className="portrait-number">Nº {String(variant?.speciesId??0).padStart(3,'0')}</span><div className="member-portrait__stage"><span className="portrait-orbit"/><Sprite name={analysis.variantName} id={variant?.pokemonId??variant?.speciesId} animate/></div><h3>{analysis.variantName}<small>{String(index+1).padStart(2,'0')}</small></h3><div className="portrait-types">{variant?.types.map(type=><TypeBadge type={type} key={type}/>)}</div><div className="portrait-tools"><button type="button" onClick={onChange} aria-label={`Trocar ${analysis.variantName}`}><Icon name="swap"/>Trocar</button><button type="button" onClick={onRemove} aria-label={`Remover ${analysis.variantName}`}><Icon name="trash"/>Remover</button></div></div><div className="member-data">
    {!analysis.variantValid && <p role="alert" className="validation-note">Variante inválida após revalidação: {analysis.variantReason}</p>}
    {siblings.length > 1 && <section className="variant-editor"><h4>Variante</h4><div className="ability-choices" role="group" aria-label="Variante">{siblings.map(({ variant: option }) => <button type="button" key={option.id} aria-pressed={member.variantId === option.id} onClick={() => onEdit({type: 'change-variant', memberId: member.id, variantId: option.id})}>{option.name}</button>)}</div></section>}
    {gameRules(activeGame.id).hasAbilities&&<section className="ability-editor" aria-labelledby={`ability-${member.id}`}>
      <h4 id={`ability-${member.id}`}>Habilidade</h4>
      {availableAbilities.length === 1 && analysis.ability.status === 'valid' ? <span className="ability-readonly"><Icon name="check" size={15}/>{availableAbilities[0].ability.name}</span> : <div className="ability-choices" role="group" aria-label="Habilidade">
        {availableAbilities.map(({ ability }) => <button type="button" key={ability.id} aria-pressed={member.abilityId === ability.id} onClick={() => chooseAbility(ability.id)}>{ability.name}</button>)}
        {analysis.ability.status === 'invalid' && <button type="button" onClick={() => chooseAbility(null)}>Remover habilidade antiga</button>}
      </div>}
      {availableAbilities.length === 0 && <p className="field-help">Nenhuma habilidade auditada para esta variante.</p>}
      {analysis.ability.status === 'invalid' && <p className="validation-note" role="alert">{analysis.ability.reason}</p>}
      {analysis.ability.status === 'missing' && availableAbilities.length > 0 && <p className="field-help">Escolha a habilidade para completar esta análise.</p>}
      {analysis.ability.status === 'valid' && <p className="ability-explanation"><strong>{analysis.ability.reason}</strong> {analysis.ability.effect}</p>}
    </section>}
    <MoveSlots member={member} dataset={dataset} onEdit={onEdit} key={member.id + member.variantId} />
    <details className="acquisition-details"><summary>Obtenção e elegibilidade</summary><AcquisitionSummary dataset={dataset} variantId={member.variantId}/></details></div>
  </article>
}

function MatrixScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ value: 0, max: 0 })
  const update = () => {
    const element = ref.current
    if (element) setPosition({ value: element.scrollLeft, max: Math.max(0, element.scrollWidth - element.clientWidth) })
  }
  useEffect(() => {
    const observer = new ResizeObserver(update)
    const element = ref.current
    if (element) {
      observer.observe(element)
      if (element.firstElementChild) observer.observe(element.firstElementChild)
    }
    update()
    return () => observer.disconnect()
  }, [])
  return <div className="matrix-frame">
    {position.max > 1 && <label className="matrix-navigator"><span>Deslize para ver os membros</span><input type="range" min={0} max={position.max} value={position.value} onChange={(event) => { if (ref.current) ref.current.scrollLeft = Number(event.target.value) }} aria-label="Rolar cobertura horizontalmente" /></label>}
    <div className="matrix-scroll" role="region" aria-label="Tabela de cobertura rolável" tabIndex={0} ref={ref} onScroll={update}>{children}</div>
  </div>
}

function AnalysisPanel({ team, dataset }: { team: Team; dataset: AuditDataset }) {
  const analysis = analyzeTeam(team, dataset)
  const covered = analysis.offense.filter((row) => row.members.length > 0).length
  const [tab, setTab] = useState<'defense' | 'offense'>('defense')
  const [showMatrix,setShowMatrix]=useState(false)
  const [summaryType,setSummaryType]=useState<PokemonType|null>(null)
  const [detail, setDetail] = useState<{ type: PokemonType; memberId: string } | null>(null)
  const slots = Array.from({ length: 6 }, (_, index) => team.members[index] ?? null)
  const bestMove = (member: Team['members'][number] | null, target: PokemonType) => {
    if (!member || !analysis.members.find((entry) => entry.id === member.id)?.variantValid) return null
    const options = moveOptions(dataset, member.variantId)
    return member.moveIds.flatMap((id) => {
      const move = options.find((item) => item.move.id === id)?.move
      return move && hasConventionalTypeCoverage(activeGame.id,move) && move.type ? [{ move, value: dataset.typeChart[move.type][target] }] : []
    }).sort((left, right) => right.value - left.value)[0] ?? null
  }
  const selected = detail && team.members.find((member) => member.id === detail.memberId)
  const defenseDetail = selected && detail && analysis.defense.find((row) => row.type === detail.type)?.members.find((entry) => entry.memberId === selected.id)
  const offenseDetail = selected && detail && bestMove(selected, detail.type)
  const switchTab = (value: 'defense' | 'offense') => { setTab(value); setDetail(null);setSummaryType(null) }
  const memberName = (member: Team['members'][number]) => dataset.variants.find((item) => item.id === member.variantId)?.name ?? member.variantId
  return <section className="coverage-matrix" aria-labelledby="analysis-title">
    <header className="coverage-matrix__header"><div><span className="eyebrow">Análise do time · Gen {activeGame.generation}</span><h2 id="analysis-title">Cobertura</h2><p>{analysis.partial ? 'Análise parcial — depende das escolhas atuais.' : 'Análise das escolhas atuais.'}</p></div><span className="coverage-count"><strong>{covered}<small>/{analysis.defense.length}</small></strong><span>tipos cobertos ofensivamente</span></span></header>
    {analysis.campaignWarnings?.length?<details className="coverage-scope"><summary>Limites da análise</summary><ul>{analysis.campaignWarnings.map((warning,i)=><li key={i}>{warning}</li>)}</ul></details>:null}
    <div className="coverage-controls"><div className="coverage-tabs" role="tablist" aria-label="Modo da cobertura"><button id="defense-tab" aria-controls="coverage-table-panel" type="button" role="tab" aria-selected={tab === 'defense'} tabIndex={tab === 'defense' ? 0 : -1} onKeyDown={(event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {event.preventDefault();switchTab('offense');document.getElementById('offense-tab')?.focus()} }} onClick={() => switchTab('defense')}>Defensiva</button><button id="offense-tab" aria-controls="coverage-table-panel" type="button" role="tab" aria-selected={tab === 'offense'} tabIndex={tab === 'offense' ? 0 : -1} onKeyDown={(event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {event.preventDefault();switchTab('defense');document.getElementById('defense-tab')?.focus()} }} onClick={() => switchTab('offense')}>Ofensiva</button></div>
      <div className="coverage-legend">{tab === 'defense' ? <><span className="matrix-cell--weak">2× / 4× Fraco</span><span className="matrix-cell--resist">½× Resiste</span><span className="matrix-cell--immune">0× Imune</span></> : <><span className="matrix-cell--offense-good">2× Forte</span><span className="matrix-cell--offense-neutral">1× Neutro</span><span className="matrix-cell--offense-poor">½× Fraco</span><span className="matrix-cell--offense-blocked">0× Sem efeito</span></>}</div>
    </div>
    <div id="coverage-table-panel" role="tabpanel" aria-labelledby={tab === 'defense' ? 'defense-tab' : 'offense-tab'}>
      <p className="coverage-help">{tab === 'defense' ? 'Resultado em condição normal, com efeitos de habilidade quando conhecidos. Expanda um tipo ou uma célula para ver a defesa natural separadamente. ? indica efeito não determinado.' : 'Melhor multiplicador dos golpes de dano selecionados contra um tipo isolado. Não é uma previsão de dano.'}</p>
      <div className="coverage-overview"><div className="coverage-summary-list" aria-label="Resumo por tipo">{analysis.defense.map(row=>{const offense=slots.map(member=>bestMove(member,row.type));const expanded=summaryType===row.type;return <div key={row.type} className="coverage-summary-row"><button type="button" aria-expanded={expanded} onClick={()=>setSummaryType(expanded?null:row.type)}><TypeBadge type={row.type}/><span>{tab==='defense'?<>{row.combinedWeak} fracos · {row.combinedResistant} resistem · {row.combinedImmune} imunes{row.members.some(member=>member.combined===null)&&` · ${row.members.filter(member=>member.combined===null).length} ?`}</>:<>{offense.filter(item=>item&&item.value>1).length} cobrem</>}</span><b aria-hidden="true">{expanded?'−':'+'}</b></button>{expanded&&<div className="coverage-summary-detail">{team.members.length?team.members.map(member=>{const defense=row.members.find(entry=>entry.memberId===member.id);const attack=bestMove(member,row.type);const value=tab==='defense'?defense?.combined:attack?.value;return <div key={member.id}><Sprite name={memberName(member)} id={dataset.variants.find(v=>v.id===member.variantId)?.pokemonId??dataset.variants.find(v=>v.id===member.variantId)?.speciesId}/><span>{memberName(member)}<small>{tab==='defense'?(defense?.effect||'Defesa natural'):(attack?.move.name||'Sem golpe')}</small></span><strong>{value==null?'—':value+'×'}</strong></div>}):<p>Adicione membros para analisar a cobertura.</p>}</div>}</div>})}</div><button type="button" className="matrix-link" aria-expanded={showMatrix} onClick={()=>setShowMatrix(!showMatrix)}>{showMatrix?'Ocultar matriz detalhada':'Ver matriz detalhada'} <span aria-hidden="true">{showMatrix?'−':'+'}</span></button></div>
      {showMatrix&&<div><MatrixScroll><table className={`coverage-table coverage-table--${tab}`}><thead><tr><th scope="col">{tab === 'defense' ? 'Tipo atacante' : 'Tipo defensor'}</th>{slots.map((member, index) => <th scope="col" key={index}><div className="coverage-member">{member && <Sprite name={memberName(member)} id={dataset.variants.find(item=>item.id===member.variantId)?.pokemonId??dataset.variants.find(item=>item.id===member.variantId)?.speciesId}/>}<div><span>{String(index + 1).padStart(2, '0')}</span>{member ? memberName(member) : '—'}</div></div></th>)}<th scope="col">{tab === 'defense' ? 'Fracos' : 'Cobrem'}</th>{tab === 'defense' && <th scope="col">Resist. / im.</th>}</tr></thead><tbody>{analysis.defense.map((row) => {
        const offense = slots.map((member) => bestMove(member, row.type))
        const defense = slots.map((member) => member ? row.members.find((entry) => entry.memberId === member.id) : undefined)
        return <tr key={row.type}><th scope="row"><TypeBadge type={row.type}/></th>{slots.map((member,index) => {
          const entry = defense[index]
          const attack = offense[index]
          const value = tab === 'defense' ? entry?.combined : attack?.value
          const status = tab === 'defense' ? value === 0 ? 'immune' : value != null && value > 1 ? 'weak' : value != null && value < 1 ? 'resist' : 'neutral' : value === 0 ? 'offense-blocked' : value != null && value > 1 ? 'offense-good' : value != null && value < 1 ? 'offense-poor' : 'offense-neutral'
          const selectedCell = detail?.type === row.type && detail.memberId === member?.id
          return <td key={index}>{member && (tab === 'defense' ? entry : attack) ? <button type="button" className={`matrix-cell matrix-cell--${status}`} aria-pressed={selectedCell} aria-label={`${memberName(member)} · ${typeNames[row.type]}: ${value == null ? 'Não determinado' : value + '×'}`} onClick={() => setDetail({type:row.type,memberId:member.id})}>{value == null ? '—' : `${value}×`}</button> : <span className="matrix-empty" title={member ? 'Sem golpe válido ou análise disponível' : 'Slot vazio'}>—</span>}</td>
        })}<td><span data-zero={(tab === 'defense' ? row.combinedWeak : offense.filter((entry) => entry && entry.value > 1).length) === 0} className={`matrix-summary ${tab === 'defense' ? 'matrix-summary--weak' : 'matrix-summary--covered'}`}>{tab === 'defense' ? row.combinedWeak : offense.filter((entry) => entry && entry.value > 1).length}</span></td>{tab === 'defense' && <td><span data-zero={row.combinedResistant + row.combinedImmune === 0} className="matrix-summary matrix-summary--resist">{row.combinedResistant + row.combinedImmune}</span></td>}</tr>
      })}</tbody></table></MatrixScroll></div>}
      {selected && detail && <aside className="matrix-detail" aria-live="polite"><strong>{memberName(selected)} · <TypeBadge type={detail.type}/></strong>{tab === 'defense' && defenseDetail ? <p>Natural: {defenseDetail.natural}× · Habilidade: {defenseDetail.effect} · Resultado: {defenseDetail.combined == null ? 'Não determinado' : `${defenseDetail.combined}×`}{defenseDetail.immunityOrigin && ` · Imunidade ${defenseDetail.immunityOrigin === 'natural' ? 'natural' : 'por habilidade'}`}.</p> : tab === 'offense' && offenseDetail ? <p>{offenseDetail.move.name} · {offenseDetail.value}×</p> : <p>Sem contribuição disponível.</p>}</aside>}
    </div>
  </section>
}

function FieldCapabilities({ team, dataset }: { team: Team; dataset: AuditDataset }) {
  const field = analyzeTeam(team, dataset).field
  return <section className='field-capabilities' aria-labelledby='field-title'><div><span className='eyebrow'>Utilidade de campo</span><h2 id='field-title'>HMs no moveset</h2></div><div className="field-capability-grid">{field.present.map(item=><div key={item.capability} className="field-available"><span aria-hidden="true">✓</span><div><strong>{item.moveName}</strong><small>{item.variantName}</small></div></div>)}{field.absent.map(capability=><div key={capability}><span aria-hidden="true">—</span><div><strong>{capability}</strong><small>Ausente</small></div></div>)}</div><p className="field-scope">{field.present.length?field.present.map(item=>`${item.capability}: ${item.moveName} em ${item.variantName}`).join(' · '):'Nenhuma capacidade de campo presente.'} Isso não prevê o progresso da campanha.</p></section>
}

export function TeamBuilderPage({ id }: { id: string }) {
  const { dataset, error: datasetError, retry } = useAuditDataset()
  const [team, setTeam] = useState<Team | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [storageError, setStorageError] = useState('')
  const [saveStatus, setSaveStatus] = useState('')
  const [isRenaming, setIsRenaming] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(0)
  const [pokemonPickerOpen, setPokemonPickerOpen] = useState(false)
  const [removeMemberId,setRemoveMemberId]=useState<string|null>(null)
  const teamRef = useRef<Team | null>(null)
  const savedRevision = useRef(0)
  const pending = useRef<Promise<void>>(Promise.resolve())
  const changeNumber = useRef(0)
  const dirty = useRef(false)
  const conflictRef = useRef(false)
  const navigationPending = useRef(false)
  const renameDraftRef = useRef(false)
  const [conflict,setConflict]=useState(false)
  const [navigationError,setNavigationError]=useState('')
  const [recovering,setRecovering]=useState(false)
  const [navigating,setNavigating]=useState(false)
  function installSaved(loaded: Team) {
    teamRef.current=loaded;savedRevision.current=loaded.revision;dirty.current=false;conflictRef.current=false;renameDraftRef.current=false
    setTeam(loaded);setNameDraft(loaded.name);setIsRenaming(false);setSelectedSlot(slot=>Math.min(slot,loaded.members.length));setStorageError('');setConflict(false);setNavigationError('')
  }
  useEffect(() => { let active=true;getTeam(id,activeGame.id).then((loaded) => { if(!active)return;if (loaded) installSaved(loaded);else setStorageError('Time não encontrado neste navegador.') }).catch((cause: unknown) => {if(active)setStorageError(cause instanceof Error ? cause.message : 'Falha ao abrir Time.')});return()=>{active=false} }, [id])
  useEffect(()=>{renameDraftRef.current=Boolean(isRenaming&&nameDraft.trim()!==teamRef.current?.name)},[nameDraft,isRenaming])
  useEffect(()=>{
    function beforeUnload(event:BeforeUnloadEvent) {
      if(dirty.current||renameDraftRef.current){event.preventDefault();event.returnValue=''}
    }
    async function followLink(url:string) {
      if(navigationPending.current)return
      if(renameDraftRef.current){setNavigationError('Salve ou cancele a edição do nome antes de sair.');return}
      navigationPending.current=true;setNavigating(true)
      // Always observe the latest queued write, even if another edit was queued while waiting.
      let queue:Promise<void>
      do {queue=pending.current;await queue} while(queue!==pending.current)
      if(dirty.current||renameDraftRef.current){navigationPending.current=false;setNavigating(false);setNavigationError('Há alterações locais não salvas. Resolva a gravação ou salve uma cópia antes de sair.');return}
      window.location.assign(url)
    }
    function intercept(event:MouseEvent) {
      const anchor=(event.target as Element|null)?.closest('a[href]') as HTMLAnchorElement|null
      if(!anchor||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||anchor.target==='_blank'||anchor.hasAttribute('download'))return
      const url=new URL(anchor.href,window.location.href)
      if(url.origin!==window.location.origin||url.pathname===window.location.pathname&&url.search===window.location.search)return
      if(!dirty.current&&!renameDraftRef.current&&!navigationPending.current)return
      event.preventDefault();void followLink(url.href)
    }
    window.addEventListener('beforeunload',beforeUnload);document.addEventListener('click',intercept,true)
    return()=>{window.removeEventListener('beforeunload',beforeUnload);document.removeEventListener('click',intercept,true)}
  },[])
  function queueSave(next:Team){
    dirty.current=true
    const currentChange=++changeNumber.current
    if(conflictRef.current){setSaveStatus('Não salvo');return}
    setStorageError('');setNavigationError('');setSaveStatus('Salvando…')
    pending.current=pending.current.catch(()=>undefined).then(async()=>{
      if(conflictRef.current)return
      try{
        const saved=await saveTeam({...next,revision:savedRevision.current})
        savedRevision.current=saved.revision
        if(changeNumber.current===currentChange){dirty.current=false;teamRef.current=saved;setTeam(saved);setSaveStatus('Salvo neste navegador');setStorageError('');setNavigationError('')}
      }catch(cause:unknown){
        if(cause instanceof TeamConflictError){conflictRef.current=true;setConflict(true);setSaveStatus('Não salvo');setStorageError(cause.message)}
        else if(changeNumber.current===currentChange){setSaveStatus('Não salvo');setStorageError(cause instanceof Error?cause.message:'Falha ao salvar.')}
      }
    })
  }
  function edit(intent: TeamIntent) {
    if (!dataset || !teamRef.current || recovering || navigationPending.current) return false
    try {
      const next = changeTeam(teamRef.current, dataset, intent)
      teamRef.current = next
      setTeam(next)
      if (intent.type === 'add-member') setSelectedSlot(next.members.length - 1)
      if (intent.type === 'remove-member') setSelectedSlot((slot) => Math.min(slot, next.members.length))
      queueSave(next);return true
    } catch (cause) { setStorageError(cause instanceof Error ? cause.message : 'Escolha inválida.');return false }
  }
  async function recover(reload:boolean){
    if(recovering||!teamRef.current)return
    if(!reload&&renameDraftRef.current){setNavigationError('Salve ou cancele a edição do nome antes de criar uma cópia.');return}
    setRecovering(true)
    await pending.current
    try{
      if(reload){
        const latest=await getTeam(id,activeGame.id);if(!latest)throw new Error('O time original não está mais disponível.')
        installSaved(latest);setSaveStatus('Versão salva recarregada')
      }else{
        // Fork local work into a new ID; do not touch the original record.
        const original=teamRef.current
        const now=new Date().toISOString()
        const copy=await saveTeam({...original,id:crypto.randomUUID(),name:original.name.slice(0,51)+' (cópia)',createdAt:now,updatedAt:now,revision:0})
        dirty.current=false;renameDraftRef.current=false;window.location.assign(gamePath(`/times/${copy.id}`))
      }
    }catch(cause){setStorageError(cause instanceof Error?cause.message:'Falha na recuperação.')}
    finally{setRecovering(false)}
  }
  function toSection(section:string,mobileOnly=false){
    if(mobileOnly&&!window.matchMedia('(max-width:800px)').matches)return
    // Native dialog cleanup restores the previous focus/scroll first.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const target=document.getElementById(section)
      target?.focus({preventScroll:true})
      target?.scrollIntoView({block:'start',behavior:'instant'})
    }))
  }
  if (storageError && !team) return <p role="alert">{storageError} <a href={gamePath("/times")}>Voltar aos Times salvos</a></p>
  if (!team) return <p role="status">Abrindo Time…</p>
  function commitName() {
    if (nameDraft.trim() && nameDraft.trim() !== teamRef.current?.name) { if(!edit({ type: 'rename', name: nameDraft }))return }
    else setNameDraft(teamRef.current?.name ?? '')
    renameDraftRef.current=false;setNavigationError('');setIsRenaming(false)
  }
  const selected = team.members[selectedSlot]
  return <div className="workspace builder-workspace">
    <div className="builder-heading">
      <div>
        {isRenaming ? <form className="team-name-form" onSubmit={(event) => { event.preventDefault(); commitName() }} onKeyDown={(event) => { if (event.key === 'Escape') {event.preventDefault(); setNameDraft(team.name);renameDraftRef.current=false;setNavigationError('');setIsRenaming(false)} }}>
          <input autoFocus aria-label="Nome do time" maxLength={60} value={nameDraft} onChange={(event) => {setNameDraft(event.target.value);renameDraftRef.current=event.target.value.trim()!==teamRef.current?.name}}/><button type="submit" className="icon-button" aria-label="Salvar nome"><Icon name="check" /></button><button type="button" className="icon-button" aria-label="Cancelar edição do nome" onClick={() => {setNameDraft(team.name);renameDraftRef.current=false;setNavigationError('');setIsRenaming(false)}}><Icon name="close" /></button>
        </form> : <div className="team-name-line"><h1>{team.name}</h1><button type="button" className="icon-button" aria-label="Editar nome do time" disabled={!dataset} onClick={() => {setNameDraft(team.name); setIsRenaming(true)}}><Icon name="edit"/></button></div>}

      </div>
      <div className="builder-status">{dataset&&<button type="button" className="export-team" onClick={async()=>{const images=Array.from(document.querySelectorAll<HTMLImageElement>(".print-team img"));await Promise.race([Promise.allSettled(images.map(image=>image.decode())),new Promise<void>(resolve=>window.setTimeout(resolve,1800))]);const title=document.title;document.title="Dexu - "+team.name+" - "+activeGame.name;try{window.print()}finally{document.title=title}}}>Imprimir / salvar PDF</button>}<span role="status" aria-live="polite" data-save-state={conflict||saveStatus==='Não salvo'?'error':navigating||saveStatus==='Salvando…'?'pending':'saved'}>{navigating?'Salvando antes de sair…':saveStatus || 'Pronto para editar'}</span></div>
    </div>
    {datasetError && <DataNotice error={datasetError} retry={retry}/>}
    {navigationError&&<p role="alert" className="navigation-note">{navigationError}</p>}
    {storageError && <div role="alert" className="save-recovery"><div><strong>{conflict?'Conflito de edição':'Gravação ou edição pendente'}</strong><p>{storageError}</p>{conflict&&<p>Escolha como continuar. A versão salva em outra aba não será sobrescrita.</p>}</div><div className="save-recovery__actions">{conflict?<><button type="button" disabled={recovering} onClick={()=>void recover(true)}>Descartar edição local e recarregar</button><button type="button" disabled={recovering} onClick={()=>void recover(false)}>Salvar como cópia</button></>:<><button type="button" disabled={recovering} onClick={()=>{if(dirty.current&&teamRef.current)queueSave(teamRef.current);else setStorageError('')}}>{dirty.current?'Tentar salvar novamente':'Dispensar aviso'}</button>{dirty.current&&<button type="button" disabled={recovering} onClick={()=>void recover(false)}>Salvar como cópia</button>}</>}</div></div>}
    <div className="builder-sheet"><div id="formacao" tabIndex={-1}><TeamStrip team={team} dataset={dataset} selectedSlot={selectedSlot} onSelect={(slot) => {setSelectedSlot(slot); if (!team.members[slot]) setPokemonPickerOpen(true);else toSection('ficha',true)}}/></div>
    {dataset && pokemonPickerOpen && <PokedexDialog dataset={dataset} slot={selectedSlot} onClose={() => setPokemonPickerOpen(false)} onChoose={(variantId) => {const member = team.members[selectedSlot];if(edit(member ? {type:'change-variant',memberId:member.id,variantId} : {type:'add-member',variantId})){setPokemonPickerOpen(false);toSection('ficha',true)}}}/>}
    {dataset ? <>
      <div id="ficha" tabIndex={-1} aria-label="Ficha do Pokémon">{selected ? <MemberCard key={selected.id} member={selected} index={selectedSlot} dataset={dataset} onEdit={edit} onChange={()=>setPokemonPickerOpen(true)} onRemove={()=>setRemoveMemberId(selected.id)}/> : <div className="builder-empty"><span className="team-slot__empty-icon"><Icon name="plus" size={24}/></span><div><h2>{team.members.length ? "Adicionar próximo membro" : "Monte seu primeiro membro"}</h2><p>{team.members.length ? "Escolha um Pokémon para preencher o slot livre." : "Comece pelo slot livre. Os golpes e a cobertura vão aparecer aqui."}</p></div><button className="action-button" type="button" onClick={() => {setSelectedSlot(team.members.length);setPokemonPickerOpen(true)}}>Adicionar Pokémon</button></div>}</div>
    </> : <div className="empty-state"><p>Novas escolhas indisponíveis enquanto o dataset não for validado.</p><ul>{team.members.map((member,index) => <li key={member.id}>Posição {index + 1}: variante {member.variantId}; habilidade {member.abilityId ?? 'não escolhida'}; golpes {member.moveIds.join(', ') || 'nenhum'}.</li>)}</ul></div>}</div>
    {dataset && <><nav className="builder-next" aria-label="Atalhos do editor"><span><b>Próximo:</b> veja os tipos que seu time cobre.</span><div>{gameRules(activeGame.id).fieldMoves.length>0&&<a href="#campo" className="builder-field-link" onClick={event=>{event.preventDefault();toSection('campo')}}>HMs</a>}<a className="builder-coverage-link" href="#cobertura" onClick={event=>{event.preventDefault();toSection('cobertura')}}>Cobertura do time <span aria-hidden="true">→</span></a></div></nav><div id="cobertura" tabIndex={-1}><div className="section-return"><a href="#formacao" onClick={event=>{event.preventDefault();toSection('formacao')}}>← Voltar à formação</a></div><AnalysisPanel team={team} dataset={dataset}/></div>{gameRules(activeGame.id).fieldMoves.length>0&&<div id="campo" tabIndex={-1}><div className="section-return"><a href="#formacao" onClick={event=>{event.preventDefault();toSection('formacao')}}>← Voltar à formação</a></div><FieldCapabilities team={team} dataset={dataset}/></div>}</>}
    {dataset&&<TeamPrint team={team} dataset={dataset}/>}
    {removeMemberId && <Modal label="Remover Pokémon" className="remove-dialog" onClose={()=>setRemoveMemberId(null)}><header className="dialog-heading"><div><h2>Remover {dataset?.variants.find(item=>item.id===team.members.find(member=>member.id===removeMemberId)?.variantId)?.name ?? 'Pokémon'}?</h2><p>A posição será liberada, e as escolhas deste membro serão removidas.</p></div><button className="icon-button" onClick={()=>setRemoveMemberId(null)} aria-label="Fechar confirmação"><Icon name="close"/></button></header><div className="confirm-actions"><button type="button" onClick={()=>setRemoveMemberId(null)}>Cancelar</button><button type="button" onClick={()=>{edit({type:'remove-member',memberId:removeMemberId});setRemoveMemberId(null)}}>Confirmar remoção</button></div></Modal>}
  </div>
}
