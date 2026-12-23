# Gen V: integração da interface em preparação

Não ativar Black, White, Black 2 ou White 2 até aprovar snapshots, provas de aquisição/método, índices, assets e regras. O ambiente V2 permanece inalterado.

- Quatro versões, mesma identidade e edição de time creme/marinho; grupos de geração calculados, URLs com hífen/dígito e trailing slash normalizado.
- Meus times global, banco por jogo, editar no contexto original. Sem migração cruzada.
- Pokédex Nacional até 649, índice lazily selected pela geração efetivamente ativa, tipos históricos e ausência de tipo Fada até V. O filtro de versão consulta manifesto leve de elenco (em V, Nacional pós-campanha), nunca presume elenco para versões com exclusões. “Só obtíveis na campanha” continua separado e exige dataset validado.
- Catálogos regionais Unova BW/B2W2 diferentes; regional não é sinônimo de disponibilidade. B2W2 rotas reais, nunca usar dados BW quando divergem.
- As quatro capas de jogo usam PNG e GIF nativos auditados quando presentes. Sprites de forma devem usar ID Pokémon de forma, não ID de espécie National; ausência de arquivo não justifica outra geração. Reduced motion usa PNG correspondente.
- Os quatro tiles mantêm alto contraste e decorações próprias inspiradas nas respectivas edições, não afirmadas como mapas oficiais.
- HMs só aparecem em jogo com capacidade aplicável. Campo independente de mecânica pós-VI; nature, habilidades e PDF respeitam regras da versão.
- Black/White antes do final da história (N/Ghetsis, não Alder pós-jogo), B2/W2 antes de Iris. Campos e labels devem refletir esse marco.

## Gate de revisão
1. Dados: National 649; Pokédex regional 156 versus 301; formas, rota, temporada, versão exclusiva, métodos provados, catálogo de campanha sem entradas de pós-game; verificação de proveniência offline.
2. Interface: home, quatro tiles, rotas com hífen, /black-2/times/<id>, fallback erro de dataset, criação, seleção, habilidades e golpes, HMs, cobertura, persistência isolada, biblioteca global, filtro Dex nacional/campanha, descrição versionada, PDF A4 e mobile.
3. Assets: sprites nativos por forma e edição, GIF versus estático, reduced-motion, dark/light, 320/393/1280 px, foco, escopo sem imagens fictícias.
4. CI completo com regressões de 16 jogos anteriores, auditoria npm, build e Playwright. Só publicar após CI remoto e autorização de merge.
