# Revisão de fluxo e referências — Dexu

## Referências consultadas

- [Pokémon HOME — página oficial](https://home.pokemon.com/en-us/) e [captura oficial Nintendo Switch](https://www.nintendo.com/eu/media/images/06_screenshots/games_5/nintendo_switch_download_software_2/nswitchds_pokemonhome_de/NSwitchDS_PokemonHome_07_DE.jpg): coleção visual em grade, seleção clara e ficha detalhada mantendo a coleção à vista. Em celular, a ficha segue a coleção. Não reproduzir marca, layout exato ou imagens promocionais.
- [Pokémon Showdown — Teambuilder](https://play.pokemonshowdown.com/teambuilder): acesso direto ao time, seleção e edição dos quatro golpes vinculados ao membro. Dexu não necessita EVs, IVs, formatos competitivos ou importação.
- [Marriland — Team Builder em português](https://marriland.com/tools/team-builder/pt/): matriz de cobertura com tipo por linha, membros por coluna e totais por tipo. Preservar distinção entre resistência, imunidade natural ou por habilidade e fraqueza.
- [Pikalytics — Team Builder](https://www.pikalytics.com/team): contexto de edição muda com Pokémon selecionado. Informação competitiva e dados de uso não são o objetivo do Dexu.

## Caminhos redesenhados
1. Selecionar SoulSilver → criar time ou retomar time salvo diretamente.
2. Selecionar um slot → abrir coleção curta pesquisável, com candidatos em ordem nacional → escolher Pokémon → editar habilidade e quatro golpes sem uma segunda tela intermediária.
3. Acessar formação, ficha, cobertura e HMs diretamente pelos atalhos do editor, sem rolar obrigatoriamente por todas as seções.
4. Consultar Pokédex: coleção e detalhes lado a lado, pesquisa por nome ou número; no móvel selecionar o Pokémon rola até a ficha e permite voltar à coleção.
5. Cobertura: manter a matriz de 17 tipos, cores e os multiplicadores históricos, com explicação da célula selecionada. Nenhuma afirmação nova sobre dados quando a amostra não foi validada.

A direção utiliza áreas de trabalho de coleção/ficha, superfícies claras com destaque ciano da identidade Dexu, sprites existentes e hierarquia compacta. Não inclui novas versões de jogo, Pokémon, movimentos, regras de batalha ou dados não auditados. As imagens promocionais das referências não fazem parte do projeto.

## V6 — direção visual B aprovada para o editor

- O editor usa moldura marinho e ficha creme, com sprites grandes, seleção coral, equipe em 2×3 no desktop e 3×2 no celular. A tela principal ganhou navegação explícita por ícones, retorno aos times e acessos diretos à análise e HMs.
- A seleção de golpes usa uma lista pesquisável com filtros por tipo e categoria e ordenação. O status de evidência distingue golpes auditados de opções de protótipo. Potência, precisão e PP não fazem parte do dataset auditado atual; a UI mostra — em vez de inventar valores.
- Remoção de membro exige confirmação; substituição de golpe preserva sua posição. Renomear, cancelar e salvar continuam no mesmo editor.
- A contagem de candidatos vem de variantOptions; o escopo exibido vem de manifest.sample, e os sprites das coleções usam speciesId e carregamento preguiçoso. A UI não depende de exatamente dez espécies. As provas e testes de conteúdo atuais usam a amostra disponível.
