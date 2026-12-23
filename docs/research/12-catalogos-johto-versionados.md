# Catálogos de Johto versionados — preparação para revisão

Estes snapshots estão deliberadamente em `src/data/pending/`: não são importados pelo leitor e não ativam jogos. Atualizar a main só após a revisão geral e os testes de integração. O recorte da campanha é **antes do primeiro confronto com Red**, incluindo Kanto, sem importar Pokémon de outra versão, sem Time Capsule, eventos, Pokéwalker ou conteúdo pós-Red. Evolução por troca com retorno do exemplar originário da versão continua permitida. A escolha inicial é mutuamente exclusiva; os candidatos são opções individuais, não promessa de combinar todos no mesmo save sem outra origem.

| Jogo | Plataforma / lançamento Japão | ID versão | Grupo | Geração | Encontros brutos | Espécies / variantes no recorte |
|---|---|---:|---:|---:|---:|---:|
| Gold | GBC, 21/11/1999 | 4 | 3 (gold-silver) | II | 2.820 | 222 / 222 |
| Silver | GBC, 21/11/1999 | 5 | 3 (gold-silver) | II | 2.820 | 222 / 222 |
| Crystal | GBC original internacional, 14/12/2000 | 6 | 4 (crystal) | II | 3.183 | 222 / 222 |
| HeartGold | Nintendo DS, 12/09/2009 | 15 | 10 (heartgold-soulsilver) | IV | 6.215 | 388 / 390 |
| SoulSilver | Nintendo DS, 12/09/2009 | 16 | 10 (heartgold-soulsilver) | IV | 6.215 | 386 / 388 (main existente) |

Fontes de datas oficiais: [Gold e Silver](https://www.pokemon.com/uk/pokemon-video-games/pokemon-gold-version-and-pokemon-silver-version/), [Crystal](https://www.pokemon.co.jp/game/other/gbc-crystal/), [HGSS](https://www.pokemon.co.jp/game/ds/hgss/). Identificadores e base de dados: [PokéAPI revisão acf7a9d](https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv), tabelas versions/version_groups, encounters/encounter_slots/encounter_condition_value_map/encounter_condition_values/locations/location_areas, pokemon_species/pokemon_evolution, pokemon_moves/moves/move_changelog/machines, pokemon_types/pokemon_types_past, pokemon_abilities/pokemon_abilities_past.

## Diferenças de disponibilidade

- Gold e Silver compartilham grupo de golpes 3, mas os encontros são independentes. Crystal tem grupo 4 e distribuição própria. Gold inclui Growlithe e Spinarak; Silver Vulpix e Ledyba. Crystal não inclui Mareep, Girafarig ou Remoraid nativos e tem Suicune estático, não roaming geral. O Odd Egg é uma possibilidade randômica única no cartucho internacional. Celebi de Crystal foi removido porque a linha PokéAPI marcada `other-virtual-console` não se refere ao GBC original sem evento.
- A PokeAPI não continha o Bug-Catching Contest dos três cartuchos nos encontros brutos. As tabelas de disassembly de jogo [pret/pokegold](https://github.com/pret/pokegold/blob/c44dc94067075f80e4d890cb06687440c9f34ce0/data/wild/bug_contest_mons.asm) e [pret/pokecrystal](https://github.com/pret/pokecrystal/blob/d3fbbe803e2f899c4edb16090cee2b746ccbf42c/data/wild/bug_contest_mons.asm) comprovam Caterpie, Weedle, Scyther e Pinsir. Scizor resulta de Scyther nativo + Metal Coat e evolução por troca. Com a correção e fechamento de evoluções/reprodução, cada GBC tem 222 espécies, incluindo as 10 evoluções por troca. O resultado sem essas 10 é 212, conferido com [a contagem histórica independente](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_availability#Generation_II). Não considerar 251 candidatos válidos só por existirem na Pokédex.
- HeartGold é um catálogo próprio: Growlithe/Spinarak/Mantine/Gligar e Latias (Kanto), não Vulpix, Ledyba, Latios. Fósseis Helix e Claw são próprios de HG; Dome e Root de SS, Old Amber comum. Excluir Kyogre/Groudon/Rayquaza pós-Red, presentes de iniciais Kanto/Hoenn pós-Red, Sinjoh, Ranger, Pokéwalker e eventos. HGSS pode compartilhar grupo de learnset, mas não a disponibilidade. 388 espécies/390 variantes é o fechamento conservador atual, não prova de que toda cadeia especial ou todo caminho foi revisado.

## Mecânicas e caminhos de golpes

O quadro de 17 tipos da geração II–IV pode ser reutilizado (sem Fairy; Steel resiste Ghost/Dark). Os tipos são históricos por espécie. A geração II **não tem habilidades, naturezas ou Move Reminder**, usa DVs e Stat Experience, e dano físico/especial pelo tipo: Fire/Water/Grass/Electric/Psychic/Ice/Dragon/Dark especiais, os demais físicos. Hidden Power e Beat Up não entram como dano de tipo fixo. Golpes como fixed damage, Future Sight e golpes copiados devem ter tipo efetivo desconhecido quando o multiplicador comum não se aplica. Consulte [constantes de tipo GBC](https://github.com/pret/pokecrystal/blob/d3fbbe803e2f899c4edb16090cee2b746ccbf42c/constants/type_constants.asm) e [Showdown Gen II](https://github.com/smogon/pokemon-showdown/blob/master/data/mods/gen2/README.md). Gen IV usa a categoria por golpe e habilidades normais históricas, excluindo ocultas. Não atribuir Levitate a Gengar de GBC.

| Regra | GBC original | HGSS |
|---|---|---|
| HMs | 7: Cut, Fly, Surf, Strength, Flash, Whirlpool, Waterfall | 8: Cut, Fly, Surf, Strength, Whirlpool, Rock Smash, Waterfall, Rock Climb |
| Rock Smash | TM08, capacidade de campo; HM05 Flash | HM06; Flash vira TM70 |
| TMs | 50, consumíveis. TM09 Psych Up exige Time Capsule, não nativa | 92, consumíveis; fonte interna ~100 máquinas total |
| Tutor | Gold/Silver nenhum; Crystal Ice Beam, Thunderbolt, Flamethrower pós-Liga (quarta/sábado, 4000 fichas) | Ilex, Blackthorn e Frontier com condições/BP |
| Reminder | Inexistente (não presumir recuperar golpe de nível) | Move Reminder em Blackthorn, Heart Scale |

[Máquinas GBC](https://www.serebii.net/gs/tmhm.shtml), [Time Capsule TM09](https://www.serebii.net/gs/timecapsule.shtml), [tutor Crystal](https://www.serebii.net/crystal/movetutor.shtml), [máquinas HGSS](https://www.serebii.net/heartgoldsoulsilver/tmhm.shtml), [tutores HGSS](https://www.serebii.net/heartgoldsoulsilver/movetutors.shtml). Não promover compatibilidade por TM09, egg moves sem cadeia, transferência ou tutor não disponível. Sem Reminder, provar que o nível de aprendizado é alcançável por exemplar nativo (captura, treinamento, evolução ou cadeia de reprodução); não presumir todo golpe de nível 1 ensinável a forma evoluída ou lendário de nível alto. O raw learnset contém 7.947 relações Gold, 7.903 Silver, 8.126 Crystal, 24.224 HeartGold; não são contagens de golpes habilitados.

## Contrato de integração (proposta, não alteração de domínio)

- Registro de jogo discriminado (`gameVersion, generation, versionGroup, cutoff, platform`), com `rules` e `sources`. Dados separados por versão. Team e armazenamento ficam associados ao jogo, nunca reutilizar automaticamente o time de outra versão; migração mantém SoulSilver legado.
- `entries` mesmo formato compacto da amostra expandida: `[id,slug,name,types,[method,conditions,sourceRow,parentId?],abilityIds,[[moveId,methodId,level]]]`. IDs >10000 são formas de Wormadam no HG; espécie 413 e sprite da forma pelo ID próprio. Caminhos diretos têm ID PokéAPI; `bug-contest-*` comprovação disassembly GBC; `gen2-scyther-metalcoat` evolução especial; `special` Shedinja; `form` Wormadam. Pais de reprodução e evolução apontam para candidato da própria versão. Tipos, IDs de habilidades e movimentos são versionados.
- `moves=[id,slug,type|null,category,machineNo]`, categorias physical/special/status/variable. `abilities=[]` para Gen II; nenhuma ausência de habilidade gera estado "incompleto" quando o jogo não tem essa mecânica. Formato de schema no domínio a ser ampliado com tipo discriminado por geração, mantendo validação estrita; UI deve ocultar seletor de habilidade e naturezas Gen II.
- `rules.learnsetsAreCompatibilityOnly=true`; resolver elegibilidade por versão/método/caminho antes de renderizar seleção. Para Gen II, `rules.excludedMachineNumbers=[9]` e tutorPolicy específicos. Ícone de campo usa rules.fieldMoves e distingue máquina TM de HM.
- Próxima etapa: parser/validador que combina snapshot com evidências específicas, move decisions e matriz; testes de seletor/armazenamento/version switch e cobertura por geração. Nenhuma ativação antes disso.

## Sprites originais por jogo

O arquivo `sprites-audit.json` contém hashes Git de arquivos reais em [PokeAPI/sprites, revisão d7b009d](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions). As URLs são fixadas à revisão, não ao master mutável.

- Gold, Silver e Crystal: usar `generation-ii/{game}/transparent/{id}.png`; mesma arte do cartucho com transparência. Shiny `transparent/shiny/{id}.png`. Verificados 222/222 front e 222/222 shiny por jogo e os 666 PNGs não-transparentes de origem. Não existem sprites femininos específicos nesses cartuchos; Nidoran têm números distintos.
- Crystal também tem 222/222 GIFs originais animados e 222/222 GIFs shiny em `animated/{id}.gif` e `animated/shiny/{id}.gif`. Preferir estático quando movimento reduzido ou seleção em grade densa; nunca animar um sprite de outro jogo. Gold/Silver são estáticos. HGSS usa APNG original em generation-iv/heartgold-soulsilver/animated/{id}.png (não GIF). A API congelada confirmou todas as 390 variantes HeartGold e 388 SoulSilver, normal/shiny e variantes femininas da mesma edição. Arquivos APNG com acTL verificado: Pikachu 24 quadros, Lugia 51, Ho-Oh 39, e Lugia shiny 51. Sem recorrer a sprites gen V.
- HGSS: `generation-iv/heartgold-soulsilver/{id}.png`, shiny `shiny/{id}.png`, female `female/{id}.png`, shiny female `shiny/female/{id}.png`. Verificados 390/390 HG e 388/388 SS front e shiny, incluindo Wormadam 10004/10005. Em HGSS, 84 dos 85 IDs com dimensão de gênero moderna tinham sprite feminino; Eevee (#133) não tem a diferença visual de gênero do futuro, portanto usa o sprite padrão HGSS. Não usar sprite gen V como substituto.
- Hashes de Ho-Oh/Lugia diferentes entre Gold, Silver e Crystal; HG/SS compartilham o mesmo arquivo HGSS, porque é um grupo de arte comum original. 
- Fallback honesto: mesma versão (estático se GIF falhar, padrão se variação visual indisponível); se inexistente, marcador com nome/número. Nunca substituir pela arte oficial gen V/IV ou artwork genérico.

Auditoria: 1.444 variantes com PNG front e shiny (2.888 arquivos lógicos), 666 PNGs de origem GBC adicionais, 444 GIFs Crystal e variantes femininas validadas pelo conteúdo e SHA de blob. Nenhuma falta no conjunto front/shiny por jogo.

Executar `node scripts/test-versioned-catalogs.mjs` para auditar invariantes dos snapshots e hashes/versionamento dos sprites. O teste é autônomo, sem rede; não equivale a testes E2E até a integração futura.

## Evidência complementar de máquinas
Gold, Silver e Crystal: 49 TMs nativos, todos menos TM09, com linhas de aquisição no disassembly congelado nos campos machineAccess. HeartGold: 92 TMs conforme fonte HGSS compartilhada previamente auditada em SoulSilver. HMs por localização e recorte do jogo.
