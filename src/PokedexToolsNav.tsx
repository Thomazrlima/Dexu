import './pokedex-tools.css'
export type PokedexTool='pokedex'|'collection'|'boxes'|'breeding'
/** Links keep direct, reloadable routes and normal browser history. */
export function PokedexToolsNav({active,boxes=false,breeding=false}:{active:PokedexTool;boxes?:boolean;breeding?:boolean}){
 const items:Array<{id:PokedexTool;href:string;name:string}>=[{id:'pokedex',href:'/pokedex',name:'Pokédex'},{id:'collection',href:'/pokedex?view=collection',name:'Completude'}]
 if(boxes||active==='boxes')items.push({id:'boxes',href:'/boxes',name:'Boxes'})
 if(breeding||active==='breeding')items.push({id:'breeding',href:'/breeding',name:'Breeding'})
 return <nav className="pokedex-tools-nav" aria-label="Ferramentas da Pokédex">{items.map(item=><a key={item.id} href={item.href} aria-current={item.id===active?'page':undefined}>{item.name}</a>)}</nav>
}
