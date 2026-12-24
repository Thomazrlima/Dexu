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
  <header className="pdf-header"><div className="pdf-heading"><span className="pdf-brand"><img src={logoUrl} alt="Dexu" loading="eager" decoding="sync"/><small>FICHA DE TREINADOR</small></span><h1>{team.name}</h1><p>{game.name} · {game.region} · Geração {visual.generation}</p><p>{campaignLabel(game.id)}</p></div><div className="pdf-count"><b>{team.members.length}<small>/6</small></b><span>POKÉMON</span></div></header>
  <h2>Formação <span>Equipe de campanha</span></h2>
  <div className="print-team-grid">{Array.from({length:6},(_,i)=>{const m=team.members[i];const variant=m&&dataset.variants.find(v=>v.id===m.variantId);return <section key={i} className={'pdf-member'+(!variant?' pdf-empty':'')}>
   <div className="pdf-member-identity">{variant&&m?<><PrintPortrait game={visual} id={variant.pokemonId??variant.speciesId} name={variant.name}/><div><div className="pdf-number">Nº {String(variant.speciesId).padStart(3,'0')} <span>· SLOT {String(i+1).padStart(2,'0')}</span></div><h3>{variant.name}</h3><div className="pdf-types">{variant.types.map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]??t}</span>)}</div></div></>:<><div className="pdf-portrait pdf-empty-portrait">+</div><div><div className="pdf-number">SLOT {String(i+1).padStart(2,'0')}</div><h3>Posição livre</h3><p>Sem Pokémon</p></div></>}</div>
   {variant&&m&&<div className="pdf-member-data">{rules.hasAbilities&&<p className="pdf-ability"><b>Habilidade:</b> {abilityOptions(dataset,m.variantId).find(o=>o.ability.id===m.abilityId)?.ability.name??'Não escolhida'}</p>}<ol>{Array.from({length:4},(_,j)=><li key={j}><span>{String(j+1).padStart(2,'0')}</span>{moveOptions(dataset,m.variantId).find(o=>o.move.id===m.moveIds[j])?.move.name??'—'}</li>)}</ol></div>}
  </section>})}</div>
  <section className="pdf-coverage"><h2>{rules.fieldMoves.length>0?'Cobertura e campo':'Cobertura'} <span>{analysis.offense.filter(row=>row.members.length).length}<small>/{analysis.defense.length}</small> tipos no ataque</span></h2>
  <div className="pdf-coverage-key"><span className="pdf-key-attack">Atq.</span> cobre <span className="pdf-key-weak">2×</span> fracos <span className="pdf-key-severe">4×</span> muito fracos <span className="pdf-key-resist">Res.</span> resistentes <span className="pdf-key-immune">Im.</span> imunes{analysis.partial&&<span className="pdf-coverage-partial">Análise parcial</span>}</div>
  <div className="pdf-coverage-grid">{analysis.defense.map(row=>{const covered=analysis.offense.find(o=>o.type===row.type)?.members.length??0,unknown=row.members.filter(m=>m.combined===null).length,weak2=row.members.filter(m=>m.combined!=null&&m.combined>1&&m.combined<4).length,weak4=row.members.filter(m=>m.combined!=null&&m.combined>=4).length;return <div key={row.type} className="pdf-type-tile"><span className={'type-badge type-badge--'+row.type}>{typeNames[row.type]}</span><div className="pdf-type-score" aria-label={typeNames[row.type]+': '+covered+' cobrem no ataque, '+weak2+' fracos 2×, '+weak4+' fracos 4×, '+row.combinedResistant+' resistentes, '+row.combinedImmune+' imunes'+(unknown?', '+unknown+' desconhecidos':'')}><span data-empty={covered===0} className="pdf-key-attack">{covered}</span><span data-empty={weak2===0} className="pdf-key-weak">{weak2}</span><span data-empty={weak4===0} className="pdf-key-severe">{weak4}</span><span data-empty={row.combinedResistant===0} className="pdf-key-resist">{row.combinedResistant}</span><span data-empty={row.combinedImmune===0} className="pdf-key-immune">{row.combinedImmune}</span>{unknown>0&&<small>{unknown}?</small>}</div></div>})}</div>
  {rules.fieldMoves.length>0&&<p className="pdf-field"><b>Utilidade de campo:</b> {analysis.field.present.map(v=>v.moveName+' ('+v.variantName+')').join(', ')||'Nenhuma selecionada'}</p>}</section>
  <footer><div className="pdf-note"><b>Sobre a ficha</b> {analysis.campaignWarnings?.length?analysis.campaignWarnings.join(' · '):dataset.manifest.sample}</div><div className="pdf-catalog-note">Catálogo: {dataset.manifest.datasetVersion} · {dataset.manifest.sample}</div></footer>
 </article>
}
