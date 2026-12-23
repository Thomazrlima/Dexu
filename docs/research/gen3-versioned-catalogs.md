# Catálogo auditado — Geração III (GBA)

Recorte: origem verificável no próprio cartucho, até antes do primeiro Campeão/Liga. São **alternativas individuais**, não garantia de que iniciais, fósseis ou tutores únicos possam coexistir no mesmo save. Troca e devolução do exemplar nativo para evolução é admitida; importação de Pokémon de outra versão, eventos, e-Reader, Bonus Disc, Pokémon Channel e outros jogos não são admitidos. O pós-game é registrado separadamente e nunca misturado com campanha.

| Jogo | Campanha | Exclusivas do pós-game | Relações compatíveis | Relações verificadas |
|---|---:|---:|---:|---:|
| Ruby | 187 | 5 | 6.646 | 6.517 |
| Sapphire | 187 | 5 | 6.637 | 6.496 |
| Emerald | 186 | 40 | 9.146 | 7.570 |
| FireRed | 136 | 66 | 5.637 | 4.956 |
| LeafGreen | 136 | 67 | 5.674 | 4.998 |

## Como ler

Cada snapshot de jogo inclui `entries` (campanha), `postgameEntries`, `moves` (354 movimentos principais, sem shadow moves dos jogos paralelos), `speciesStats` (stats e EV yields originais), `machineAccess`, `tutorAccess`, `eggAccess`, `eligibleMoveRelations` e `exclusiveChoiceGroups`. `learnsetsAreCompatibilityOnly:true` significa que a relação de compatibilidade sozinha não basta. O mapa `eligibleMoveRelations` contém só relações individuais com prova de obtenção do Pokémon e do método. Pre-evoluções exclusivas não são transferidas implicitamente. TMs e tutores consumíveis/únicos não garantem o uso conjunto.

- R/S/E: 57 das 58 máquinas comprovadas antes da Liga; TM49 (S.S. Tidal) pós-game. FR/LG: 54 de 58 (TM36, TM42, HM07 pós; HM08 Dive não obtenível).
- Level-up: treino ou Move Reminder acessível no cartucho (Fallarbor com Heart Scale; Two Island com Tiny/Big Mushrooms). Nos jogos Gen III há natures, IVs, EVs, habilidades normais e categorias físicas/especiais por **tipo**. Hidden Power e Weather Ball são variáveis. Não usar split individual Gen IV, Fairy, habilidades ocultas, nem a habilidade Sturdy moderna.
- Tutor: Emerald tem dez tutores de campanha; FR/LG treze únicos mais os três do Cape Brink (starter final à frente, amizade 255). Body Slam e Swords Dance FR/LG e Battle Frontier Emerald são pós-game.
- Egg moves: cadeias diretas comprovadas com pai e mãe nativos e egg group em comum, 338 Ruby, 323 Sapphire, 323 Emerald; outras cadeias permanecem pendentes. FR/LG só admite reprodução em Four Island, depois da Liga.
- R/S Rayquaza e Beldum são pós-Liga, Emerald Rayquaza é anterior e Groudon/Kyogre posteriores; Safari Emerald ampliada é posterior. Iniciais de Johto de Emerald excluídos pois completar Hoenn Dex exige outras versões. FR/LG National Dex e espécies pós-Kanto ficam após a Liga; Espeon/Umbreon não são nativos devido à ausência de relógio.
- Todos os encontros selvagens foram cruzados por **conjunto de espécies** com as tabelas de cartucho. Não há reivindicação de auditoria individual de todos os gatilhos, flags e rodadas de história; caminhos sem evidência suficiente permanecem pendentes.

## Fontes congeladas

- [PokéAPI CSV](https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv): encontros, condições, versões, learnsets, máquinas, espécies, movimentos. O número de linha/ID no caminho é o localizador no CSV.
- [pret/pokeruby](https://github.com/pret/pokeruby/tree/5784633ce4ef7ade1a7f2d2d0c288e3d5e6cdd7f), [pret/pokeemerald](https://github.com/pret/pokeemerald/tree/6794a61d4d2d1efdc5a8002bd0fd05ac2a06f516), [pret/pokefirered](https://github.com/pret/pokefirered/tree/ce6406d8c2eaf46d543c8a2606de0c3cb1951982): tabelas de encontros, tipos, habilidades, evolução, stats, EVs, mapas, scripts de itens e tutores. Não incluímos os arquivos dos jogos no catálogo.
- [PokéAPI sprites](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-iii): artes originais por família de versões, static front/shiny e hashes Git. Emerald tem APNG original em `animated/{id}.png` e variante shiny (seis amostras confirmadas com 15–52 frames e hash igual à árvore); R/S e FR/LG não possuem esses diretórios. Respeitar reduced-motion com sprite estático do mesmo jogo. Não gerar ou espelhar animações, não substituir por sprites de outra geração.

## Reproduzir

Use Python 3.12, Pillow, três checkouts das revisões indicadas com `src/data`, `data/maps`, `data/scripts`, e CSVs PokéAPI da revisão acima. Defina `DEXU_GEN3_ROOT` para diretório isolado contendo os três checkouts com nomes pokeruby, pokeemerald e pokefirered e pasta `sprites` com a listagem JSON da API de conteúdos na revisão fixada (ex. `emerald-.json`, `emerald-shiny.json`, `emerald-animated.json`, `emerald-animated-shiny.json`; faça equivalente às outras famílias e mantenha retornos 404 das animações ausentes). A auditoria também lê seis APNGs de amostra ("emerald-1.png", "emerald-shiny-1.png", "emerald-25.png", "emerald-shiny-25.png", "emerald-384.png", "emerald-shiny-384.png"). Defina `DEXU_CSV_ROOT` para os CSVs já extraídos.

Execute `python scripts/gen3/build_gen3.py && python scripts/gen3/augment_methods.py && python scripts/gen3/audit_gen3.py`. Os resultados são escritos em `DEXU_GEN3_ROOT/output`; `gen3-qa.json` registra contagens e hashes SHA-256. A execução do conjunto original de testes passou nos cinco cartuchos: etapas, exclusividades, 354 movimentos, referências, categorias de dano, stats/EVs, habilidades, hashes e políticas de sprite. Não altera o jogo nem faz deploy.
