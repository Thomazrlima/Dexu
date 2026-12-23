import type {AuditDataset} from './domain/dataset'
import {analyzeTeam,abilityOptions,moveOptions,type Team} from './domain/team'
import {gameRules,games,campaignLabel} from './domain/games'
import {uiGames,spriteUrl,generationNumber,type UiGame} from './ui-games'
import logoUrl from '../assets/visuals/dexu-logo-cutout-to-dark.png'
import './team-print.css'

const typeNames:Record<string,string>={normal:'Normal',fighting:'Lutador',flying:'Voador',poison:'Venenoso',ground:'Terrestre',rock:'Pedra',bug:'Inseto',ghost:'Fantasma',steel:'Aço',fire:'Fogo',water:'Água',grass:'Planta',electric:'Elétrico',psychic:'Psíquico',ice:'Gelo',dragon:'Dragão',dark:'Sombrio',fairy:'Fada'}

function PrintPortrait({game,id,name}:{game:UiGame;id?:number;name:string}){
 return <div className="pdf-portrait" data-icon={game.spriteFolder.endsWith('/icons')} data-pixel={generationNumber(game.generation)<=5} data-classic={generationNumber(game.generation)===1}>
  <span className="pdf-portrait-fallback" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
  {id&&<img src={spriteUrl(game,id)} alt={name} loading="eager" decoding="sync" hidden referrerPolicy="no-referrer" onLoad={e=>{e.currentTarget.hidden=false}} onError={e=>{e.currentTarget.hidden=true}}/>}
 </div>
}
export function TeamPrint({team,dataset}:{team:Team;dataset:AuditDataset}){
 const game=games[team.gameVersion],visual=uiGames.find(g=>g.id===team.gameVersion)!
 const analysis=analyzeTeam(team,dataset),rules=gameRules(game.id)
 return <article className="print-team dexu-trainer-sheet" aria-label="Ficha para PDF">
  <header className="pdf-header"><div className="pdf-heading"><span className="pdf-brand"><img src={logoUrl} alt="Dexu" loading="eager" decoding="sync"/><small>FICHA DE TREINADOR</small></span><h1>{team.name}</h1><p>{game.name} · {game.region} · Geração {game.generation}</p><p>{campaignLabel(game.id)}</p></div><div className="pdf-count"><b>{team.members.length}<small>/6</small></b><span>POKÉMON</span></div></header>
  <h2>Formação <span>Equipe de campanha</span></h2>
  <div className="print-team-grid">{Array.from({length:6},(_,i)=>{const m=team.members[i];const variant=m&&dataset.variants.find(v=>v.id===m.variantId);return <section key={i} className={'pdf-member'+(!variant?' pdf-empty':'')}>
   <div className="pdf-member-identity">{variant&&m?<><PrintPortrait game={visual} id={variant.pokemonId??variant.speciesId} name={variant.name}/><div><div className="pdf-number">Nº {String(variant.speciesId).padStart(3,'0')} <span>· SLOT {String(i+1).padStart(2,'0')}</span></div><h3>{variant.name}</h3><div className="pdf-types">{variant.types.map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]??t}</span>)}</div></div></>:<><div className="pdf-portrait pdf-empty-portrait">+</div><div><div className="pdf-number">SLOT {String(i+1).padStart(2,'0')}</div><h3>Posição livre</h3><p>Sem Pokémon</p></div></>}</div>
   {variant&&m&&<div className="pdf-member-data">{rules.hasAbilities&&<p className="pdf-ability"><b>Habilidade:</b> {abilityOptions(dataset,m.variantId).find(o=>o.ability.id===m.abilityId)?.ability.name??'Não escolhida'}</p>}<ol>{Array.from({length:4},(_,j)=><li key={j}><span>{String(j+1).padStart(2,'0')}</span>{moveOptions(dataset,m.variantId).find(o=>o.move.id===m.moveIds[j])?.move.name??'—'}</li>)}</ol></div>}
  </section>})}</div>
  <section className="pdf-coverage"><h2>{rules.fieldMoves.length>0?'Cobertura e campo':'Cobertura'} <span>{analysis.offense.filter(row=>row.members.length).length}/{analysis.defense.length} tipos no ataque</span></h2>
  <p>{analysis.partial?'Análise parcial: escolhas não concluídas. ':''}Defesa da equipe: fracos / resistentes / imunes{analysis.defense.some(row=>row.members.some(m=>m.combined===null))?' / desconhecidos (?):':':'}</p>
  <div className="print-summary">{analysis.defense.map(row=><div key={row.type}><b>{typeNames[row.type]}</b><span><i>{row.combinedWeak}</i> / {row.combinedResistant} / {row.combinedImmune}{row.members.some(member=>member.combined===null)&&' / '+row.members.filter(member=>member.combined===null).length+' ?'}</span></div>)}</div>
  {rules.fieldMoves.length>0&&<p><b>Utilidade de campo:</b> {analysis.field.present.map(v=>v.moveName+' ('+v.variantName+')').join(', ')||'Nenhuma selecionada'}</p>}</section>
  <footer>{analysis.campaignWarnings?.length?analysis.campaignWarnings.join(' · ')+' · ':''}Catálogo: {dataset.manifest.datasetVersion} · {dataset.manifest.sample}</footer>
 </article>
}
