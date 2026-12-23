# Interface multijogo e acervo global

- Home reúne as 16 versões internacionais das gerações I–IV. Jogos só são liberados pelo manifesto emitido a partir do registry auditado em build.
- Pokédex nacional (493 espécies): índice histórico da geração IV, filtro por geração de estreia, nome/número/tipo e candidatos comprovados por versão (neste filtro, tipos históricos das variantes elegíveis).
- Meus times agrega IndexedDB separado pelo jogo. URLs de SoulSilver continuam válidas e não há conversão automática de times entre versões.
- Exportação é impressão nativa do navegador (Imprimir / Salvar PDF), em A4 com folha própria, não a interface. Gerações sem habilidades não exibem esse campo.
- Cobertura usa o conjunto histórico de tipos, com resumo por tipo e matriz detalhada expandível. HMs/uso de campo são apresentados por jogo e não implicam progresso da campanha.
- Fontes dos sprites: [PokeAPI/sprites, revisão d7b009d](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions). Marcas e artes dos Pokémon pertencem a seus titulares. Os mascotes animados preservam os bytes originais; os estáticos têm margens transparentes recortadas quando necessário, preservando exatamente os pixels visíveis. O escalonamento é pixelizado. O sprite de uma versão jamais usa arte de outra geração como fallback, exceto versões cujo grupo original é compartilhado (Red/Blue, Ruby/Sapphire, FireRed/LeafGreen, Diamond/Pearl, HGSS).
- Animações genuínas: GIF Crystal, APNG Emerald, Diamond/Pearl, Platinum, HeartGold/SoulSilver. As demais versões usam arquivos estáticos originais. Em reduced-motion o navegador escolhe a imagem estática da mesma versão. Sem redesenho dos sprites.
- Fundos dos cartões são composições CSS próprias inspiradas nas paletas dos cartuchos, elementos e mascotes; não são mapas oficiais.
- A disponibilidade do catálogo é conservadora: compatibilidade não prova acesso. Recursos mutuamente exclusivos, versões e marco da campanha são tratados conforme dados e provas; não promete todas as escolhas de uma única partida simultaneamente.
