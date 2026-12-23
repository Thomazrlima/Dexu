import scarlet from './pending/scarlet.json' with {type:'json'}
import violet from './pending/violet.json' with {type:'json'}
import legendsZa from './pending/legends-za.json' with {type:'json'}
import sword from './pending/sword.json' with {type:'json'}
import shield from './pending/shield.json' with {type:'json'}
import brilliantDiamond from './pending/brilliant-diamond.json' with {type:'json'}
import shiningPearl from './pending/shining-pearl.json' with {type:'json'}
import legendsArceus from './pending/legends-arceus.json' with {type:'json'}
import sun from './pending/sun.json' with {type:'json'}
import moon from './pending/moon.json' with {type:'json'}
import ultraSun from './pending/ultra-sun.json' with {type:'json'}
import ultraMoon from './pending/ultra-moon.json' with {type:'json'}
import letsGoPikachu from './pending/lets-go-pikachu.json' with {type:'json'}
import letsGoEevee from './pending/lets-go-eevee.json' with {type:'json'}
import x from './pending/x.json' with {type:'json'}
import y from './pending/y.json' with {type:'json'}
import omegaRuby from './pending/omega-ruby.json' with {type:'json'}
import alphaSapphire from './pending/alpha-sapphire.json' with {type:'json'}
import black from './pending/black.json' with {type:'json'}
import white from './pending/white.json' with {type:'json'}
import black2 from './pending/black-2.json' with {type:'json'}
import white2 from './pending/white-2.json' with {type:'json'}
import diamond from './pending/diamond.json' with {type:'json'}
import pearl from './pending/pearl.json' with {type:'json'}
import platinum from './pending/platinum.json' with {type:'json'}
import ruby from './pending/ruby.json' with {type:'json'}
import sapphire from './pending/sapphire.json' with {type:'json'}
import emerald from './pending/emerald.json' with {type:'json'}
import firered from './pending/firered.json' with {type:'json'}
import leafgreen from './pending/leafgreen.json' with {type:'json'}
import { auditDataset,type AuditDataset } from '../domain/dataset'
import { gameIds,requireGameId,type GameId } from '../domain/games'
import {compactToAuditDataset} from '../domain/compact-catalog'
import red from './pending/red.json' with {type:'json'}
import blue from './pending/blue.json' with {type:'json'}
import yellow from './pending/yellow.json' with {type:'json'}
import gold from './pending/gold.json' with {type:'json'}
import silver from './pending/silver.json' with {type:'json'}
import crystal from './pending/crystal.json' with {type:'json'}
import heartgold from './pending/heartgold.json' with {type:'json'}
import { soulSilverDataset } from './soulsilver'
/** Explicit allowlist. Never scan pending or compatibility-only snapshots at runtime.
 * Register new audited datasets here only after the game-specific review passes.
 */
const registered:Partial<Record<GameId,()=>AuditDataset>>={'scarlet':()=>compactToAuditDataset(scarlet,'scarlet',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'violet':()=>compactToAuditDataset(violet,'violet',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'legends-za':()=>compactToAuditDataset(legendsZa,'legends-za',{auditSnapshot:true,reviewedAt:'2026-12-23',specialAdapterApproved:true}),'sword':()=>compactToAuditDataset(sword,'sword',{auditSnapshot:true,reviewedAt:'2026-12-23',includeVerifiedStats:true}),'shield':()=>compactToAuditDataset(shield,'shield',{auditSnapshot:true,reviewedAt:'2026-12-23',includeVerifiedStats:true}),'brilliant-diamond':()=>compactToAuditDataset(brilliantDiamond,'brilliant-diamond',{auditSnapshot:true,reviewedAt:'2026-12-23',includeVerifiedStats:true}),'shining-pearl':()=>compactToAuditDataset(shiningPearl,'shining-pearl',{auditSnapshot:true,reviewedAt:'2026-12-23',includeVerifiedStats:true}),'legends-arceus':()=>compactToAuditDataset(legendsArceus,'legends-arceus',{auditSnapshot:true,reviewedAt:'2026-12-23',includeVerifiedStats:true,specialAdapterApproved:true}),'sun':()=>compactToAuditDataset(sun,'sun',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'moon':()=>compactToAuditDataset(moon,'moon',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'ultra-sun':()=>compactToAuditDataset(ultraSun,'ultra-sun',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'ultra-moon':()=>compactToAuditDataset(ultraMoon,'ultra-moon',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'lets-go-pikachu':()=>compactToAuditDataset(letsGoPikachu,'lets-go-pikachu',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'lets-go-eevee':()=>compactToAuditDataset(letsGoEevee,'lets-go-eevee',{auditSnapshot:true,reviewedAt:'2026-12-23'}),x:()=>compactToAuditDataset(x,'x',{auditSnapshot:true,reviewedAt:'2026-12-23'}),y:()=>compactToAuditDataset(y,'y',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'omega-ruby':()=>compactToAuditDataset(omegaRuby,'omega-ruby',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'alpha-sapphire':()=>compactToAuditDataset(alphaSapphire,'alpha-sapphire',{auditSnapshot:true,reviewedAt:'2026-12-23'}),black:()=>compactToAuditDataset(black,'black',{auditSnapshot:true,reviewedAt:'2026-12-23'}),white:()=>compactToAuditDataset(white,'white',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'black-2':()=>compactToAuditDataset(black2,'black-2',{auditSnapshot:true,reviewedAt:'2026-12-23'}),'white-2':()=>compactToAuditDataset(white2,'white-2',{auditSnapshot:true,reviewedAt:'2026-12-23'}),diamond:()=>compactToAuditDataset(diamond,'diamond',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
pearl:()=>compactToAuditDataset(pearl,'pearl',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
platinum:()=>compactToAuditDataset(platinum,'platinum',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
ruby:()=>compactToAuditDataset(ruby,'ruby',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
sapphire:()=>compactToAuditDataset(sapphire,'sapphire',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
emerald:()=>compactToAuditDataset(emerald,'emerald',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
firered:()=>compactToAuditDataset(firered,'firered',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
leafgreen:()=>compactToAuditDataset(leafgreen,'leafgreen',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
soulsilver:()=>auditDataset(soulSilverDataset,'soulsilver'),
red:()=>compactToAuditDataset(red,'red',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
blue:()=>compactToAuditDataset(blue,'blue',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
yellow:()=>compactToAuditDataset(yellow,'yellow',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
gold:()=>compactToAuditDataset(gold,'gold',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
silver:()=>compactToAuditDataset(silver,'silver',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
crystal:()=>compactToAuditDataset(crystal,'crystal',{auditSnapshot:true,reviewedAt:'2026-12-23'}),
heartgold:()=>compactToAuditDataset(heartgold,'heartgold',{auditSnapshot:true,reviewedAt:'2026-12-23'})}
export const availableGameIds:readonly GameId[]=Object.freeze(gameIds.filter(id=>registered[id]!==undefined))
// Expand one audited catalog at a time; avoid retaining evidence objects for 16 versions.
let cached:{id:GameId;dataset:AuditDataset}|undefined
export function datasetForGame(id:GameId):AuditDataset|undefined {
 id=requireGameId(id)
 if(cached?.id===id)return cached.dataset
 const generate=registered[id]
 if(!generate)return undefined
 cached=undefined
 const dataset=generate()
 cached={id,dataset}
 return dataset
}
export function datasetPath(id:GameId):string{return '/datasets/'+requireGameId(id)+'-sample.json'}
