# Domínio multijogo: gerações I–IV

O registro de jogos usa as IDs de versão e de grupo da PokéAPI, mas separa identidade de jogo, grupo de aprendizado, geração e marco da campanha. Registro não significa ativação. A Pokédex nacional (493 espécies) é uma visão independente de elegibilidade; o editor recebe exclusivamente o dataset auditado do jogo selecionado.

| Regra | I | II | III | IV |
|---|---|---|---|---|
| Tipos | 15 | 17 | 17 | 17 |
| Especial | Um atributo | Atq./Def. separados | Atq./Def. separados | Atq./Def. separados |
| Categoria de dano | Tipo | Tipo | Tipo | Golpe |
| Gênero, itens equipados | Não | Sim | Sim | Sim |
| Habilidade, natureza | Não | Não | Sim | Sim |
| Atributos variáveis | 4 DVs (HP derivado), Stat Experience | 4 DVs (HP derivado), Stat Experience | IV 0–31, EV 0–255 cada / 510 total | IV 0–31, EV 0–255 cada / 510 total |

A matriz da geração I preserva Ghost→Psychic = 0, Bug→Poison e Poison→Bug = 2, Ice→Fire = 1 (comportamento do jogo). Steel e Dark só a partir de II; Fairy não entra. Steel resiste Ghost e Dark até IV. Técnicas de dano fixo, tipo variável ou condicionais não recebem cobertura convencional automática. O editor não é um simulador de combate.

HMs e TMs de campo são específicos por versão. RBY tem 5 HMs; GSC 7 e Rock Smash TM08; RSE 8; FRLG 7; DPPt 8 (Defog); HGSS 8 (Whirlpool substitui Defog). Distingue-se técnica selecionada de uso no campo, condicionado ao progresso e insígnias. Acesso de máquina consome recursos; escolhas simultâneas e disponibilidade repetida não auditadas permanecem explicitamente não garantidas.

## Elegibilidade

Snapshots compactos são primeiro validados estruturalmente, depois convertidos para schema auditável. Sem `auditSnapshot:true` e data de revisão, nenhuma variante/golpe se torna elegível. Compatibilidade não equivale a legalidade: nível acima de mínimo explícito de aquisição, máquinas com evidência antes do marco e HMs validadas pela tabela da versão são promovíveis; movimentos iniciais, retenção de evolução, tutor, egg, reminder e métodos especiais sem prova integrada permanecem pendentes. Reprodução exige prova de progenitor e Ditto nativos, fonte de mecânica e, quando necessário, incenso. Não se presume elegibilidade de trades/eventos/transferências externas, nem disponibilidade após o marco. Efeitos de habilidade ainda não auditados por tipo permanecem desconhecidos, sem imputação. Antes de Red (Johto), versus antes do primeiro Champion (Kanto original, Hoenn, Kanto remakes, Sinnoh), não são marcos intercambiáveis.

## Persistência e regressão

O banco legado `dexu-soulsilver` permanece intocado; cada outro jogo utiliza `dexu-<id>`, com revisões otimistas e agregação global. Um time conserva jogo e versão de dataset, nunca se converte automaticamente. `auditDataset` recusa identidade/version group/marco incompatíveis; `analyzeTeam` e `changeTeam` também recusam catálogo cruzado. O teste de isolamento real usa IndexedDB em browser; o ambiente desta etapa não tinha binário Chromium, portanto a verificação E2E foi delegada à integração UI. Os 20 testes não-browser e o `tsc --noEmit` passaram. O adapter de RBY/GSC/HG foi testado contra os snapshots, não apenas fixtures.

## Fontes verificáveis

- PokéAPI dados versionados, commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc`: https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv
- Grupos de versões: https://pokeapi.co/v2/openapi/operations/version_group_retrieve
- Matrizes de tipos conferidas por reconstruções comunitárias reproduzíveis dos dados do próprio jogo, não documentação Nintendo: https://github.com/pret/pokered/blob/master/data/types/type_matchups.asm ; https://github.com/pret/pokecrystal/blob/master/data/types/type_matchups.asm
- Constantes dos tipos: https://github.com/pret/pokered/blob/master/constants/type_constants.asm ; https://github.com/pret/pokecrystal/blob/master/constants/type_constants.asm
- Constantes de Pokémon em Emerald: https://github.com/pret/pokeemerald/blob/master/include/constants/pokemon.h
- Estrutura dos golpes de Platinum: https://github.com/pret/pokeplatinum/blob/main/docs/datafiles/moves.md
- Cada snapshot carrega fontes/versionamento específicos de aquisição, máquinas, reprodução e localização, incluindo identificadores e linhas quando disponíveis. Fontes externas não são chamadas pelo editor.
