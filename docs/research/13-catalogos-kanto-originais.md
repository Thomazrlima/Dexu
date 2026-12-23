# Red, Blue e Yellow internacionais — catálogo de campanha original

Dados congelados em [PokéAPI acf7a9d](https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv). Escopo: antes da primeira vitória sobre o Campeão, sem eventos, glitches ou importações de outros jogos. Evolução por troca pode devolver o exemplar nativo. Os catálogos são opções individuais, não garantia de todos os Pokémon simultâneos no mesmo save.

| Jogo | ID | Grupo | Espécies candidatas antes do Campeão | Relações de golpes (compatibilidade) |
|---|---:|---:|---:|---:|
| Red | 1 | 1 | 138 | 3750 |
| Blue | 2 | 1 | 138 | 3739 |
| Yellow | 3 | 2 | 135 | 3718 |

Cerulean Cave foi excluída por ser bloqueada antes de vencer a Liga; Mewtwo fica pós-jogo em todos os três e Lickitung também em Yellow. Mew fora por evento/glitch. Em Yellow o Pikachu inicial não evolui; Raichu não vem por evolução de troca. Gen I sem reprodução. Red e Blue compartilham learnsets, não exclusividades de captura. Iniciais R/B, fósseis Helix/Dome, Hitmonlee/Hitmonchan e única Eevee são recursos mutuamente exclusivos. Yellow tem os três iniciais de Kanto como presentes, com condições.

O [disassembly original internacional Red/Blue](https://github.com/pret/pokered/blob/1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7/data/events/trades.asm) e [Yellow](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/events/trades.asm) comprovam os Pokémon entregues na troca NPC. Dugtrio de NPC Yellow exige Lickitung e não é fonte válida antes da League (Dugtrio é encontrável na Diglett's Cave). Fechamento evolutivo por grupo original, sem supor evolução posterior.

## Regras de geração

Sem habilidades, naturezas, shiny ou gêneros visuais; Special único, DVs/Stat Experience. Tipo determina categoria física/especial (Fire, Water, Grass, Electric, Psychic, Ice, Dragon são Special), danos fixos/condicionais marcados variável. PokéAPI move_changelog preserva Karate Chop, Gust, Sand Attack e Bite Normal em Gen I; Magnemite/Magneton exclusivamente Electric. Sem Dark/Steel/Fairy. HMs Cut, Fly, Surf, Strength e Flash. Relações de golpes são compatibilidade, não prova de que um espécime capturado em nível alto saiba golpes antigos; sem Move Reminder. TMs de uso único, HMs reusáveis. Não equipar golpe por inferência silenciosa quando faltar prova.

## Sprites e Pokédex global

[PokeAPI sprites d7b009d](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-i). API GitHub no commit congelado confirmou 151 PNGs transparentes nas duas pastas originais generation-i/red-blue/transparent e generation-i/yellow/transparent. Red/Blue internacionais compartilham sprites; Yellow tem conjunto próprio. Manifesto sprites-gen1-audit.json contém hashes dos objetos Git. Não há GIF frente genuíno, gênero visual ou shiny nesta geração. Nunca substituir por geração posterior.

national-dex.json contém todas 493 espécies até Gen IV, não só elegibilidade, com geração de introdução e tipo histórico Gen IV. Filtro de jogo do planejador usa catálogo versionado, não índice global.

Reproduzir: python scripts/generate-gen1-catalogs.py --csv <diretório CSV congelado> --out src/data/pending. Teste: node scripts/test-gen1-catalogs.mjs. Snapshots permanecem pending até adaptação de domínio e integração.
