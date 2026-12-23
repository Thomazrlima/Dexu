import type {AuditDataset} from './domain/dataset'
import {analyzeTeam,abilityOptions,moveOptions,type Team} from './domain/team'
import {gameRules,games,campaignLabel} from './domain/games'
import {uiGames,spriteUrl} from './ui-games'

const typeNames:Record<string,string>={normal:'Normal',fighting:'Lutador',flying:'Voador',poison:'Venenoso',ground:'Terrestre',rock:'Pedra',bug:'Inseto',ghost:'Fantasma',steel:'Aço',fire:'Fogo',water:'Água',grass:'Planta',electric:'Elétrico',psychic:'Psíquico',ice:'Gelo',dragon:'Dragão',dark:'Sombrio',fairy:'Fada'}
export function TeamPrint({team,dataset}:{team:Team;dataset:AuditDataset}){
 const game=games[team.gameVersion],visual=uiGames.find(g=>g.id===team.gameVersion)!
 const analysis=analyzeTeam(team,dataset)
 return <article className="print-team" aria-label="Ficha para PDF">
  <header><div><p>DEXU · {game.name}</p><h1>{team.name}</h1><p>{game.region} · Geração {game.generation}</p><p>{campaignLabel(game.id)}</p></div><img src={spriteUrl(visual,visual.spriteId)} alt=""/></header>
  <h2>Formação · {team.members.length}/6</h2>
  <div className="print-team-grid">{Array.from({length:6},(_,i)=>{const m=team.members[i];const variant=m&&dataset.variants.find(v=>v.id===m.variantId);return <section key={i}><h3>{i+1}. {variant?.name??'Vazio'}</h3>{variant&&m&&<><p className="print-types">{variant.types.map(t=>typeNames[t]).join(' · ')}</p>{gameRules(game.id).hasAbilities&&<p><b>Habilidade:</b> {abilityOptions(dataset,m.variantId).find(o=>o.ability.id===m.abilityId)?.ability.name??'Não escolhida'}</p>}<ol>{Array.from({length:4},(_,j)=><li key={j}>{moveOptions(dataset,m.variantId).find(o=>o.move.id===m.moveIds[j])?.move.name??'—'}</li>)}</ol></>}</section>})}</div>
  <h2>{gameRules(game.id).fieldMoves.length>0?'Cobertura e campo':'Cobertura'}</h2><p>{analysis.offense.filter(row=>row.members.length).length} de {analysis.defense.length} tipos com cobertura ofensiva. {analysis.partial?'Análise parcial: escolhas não concluídas.':''}</p><div className="print-summary">{analysis.defense.map(row=><div key={row.type}><b>{typeNames[row.type]}</b><span>{row.combinedWeak} fracos · {row.combinedResistant} resistentes · {row.combinedImmune} imunes{row.members.some(member=>member.combined===null)&&` · ${row.members.filter(member=>member.combined===null).length} ?`}</span></div>)}</div>{gameRules(game.id).fieldMoves.length>0&&<p><b>Utilidade de campo:</b> {analysis.field.present.map(v=>v.moveName+' ('+v.variantName+')').join(', ')||'Nenhuma selecionada'}</p>}
  <footer>{analysis.campaignWarnings?.length?analysis.campaignWarnings.join(' · ')+' · ':''}Catálogo: {dataset.manifest.datasetVersion} · {dataset.manifest.sample}</footer>
 </article>
}
