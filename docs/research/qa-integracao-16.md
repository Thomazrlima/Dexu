# QA independente — Dexu multijogo

## Resultado verificável

O registry da integração em `/tmp/dexu-multigame-ui` foi compilado em um arquivo temporário por esbuild (sem alterar sua árvore), e `scripts/qa-real-catalogs.mjs` verificou os dezesseis datasets efetivamente ativados. `--all` falha se qualquer jogo estiver ausente. Resultado de 23/12/2026: **16/16**. A suíte de domínio e o legado SoulSilver: **21/21**, incluindo o teste do IndexedDB real com dois times de igual ID em bancos de jogos diferentes, agregado globalmente e com conflito de revisão rejeitado. TypeScript sem erros. A validação da experiência visual/fluxo do usuário segue com a integração UI.

| Jogo | Variantes elegíveis | Pares variante/golpe elegíveis |
|---|---:|---:|
| Red | 138 | 3.095 |
| Blue | 138 | 3.093 |
| Yellow | 135 | 3.080 |
| Gold | 222 | 6.187 |
| Silver | 222 | 6.154 |
| Crystal | 222 | 6.214 |
| Ruby | 187 | 6.132 |
| Sapphire | 187 | 6.113 |
| Emerald | 186 | 7.108 |
| FireRed | 136 | 4.716 |
| LeafGreen | 136 | 4.753 |
| Diamond | 143 | 6.372 |
| Pearl | 143 | 6.334 |
| Platinum | 201 | 10.205 |
| HeartGold | 390 | 15.085 |
| SoulSilver | 388 | 20.937 |

Os pares são únicos por variante/golpe; vários métodos podem sustentar o mesmo par. Contagens não significam que todas as relações compatíveis tenham acesso confirmado, nem que sejam todas possíveis simultaneamente no mesmo save. Pokémon obtíveis por ida/volta de exemplar **nativo** estão condicionados à troca; não representam espécies importadas. Marcos: antes de Red para GSC/HGSS, antes da primeira vitória na Liga para as demais versões.

## Checklist de regressão e critérios de aprovação

- [x] 16 identidades de jogo, versão/grupo e marco corretos; identidade de time não se converte ao trocar jogo.
- [x] Pokédex nacional conceitualmente separada do catálogo de campanha; no editor somente candidatos do jogo.
- [x] Cada escolha elegível possui entrada de aquisição e evidências vinculadas; golpe elegível possui relação autorizada por método e fonte. Relações herdadas de pré-evolução só entram se explicitamente registradas (exemplo SS Eevee→Espeon Bite).
- [x] Gen I: 151 espécies máximas/tipagem histórica 15 tipos, sem Dark/Steel/Fairy; Ghost→Psychic 0, Bug↔Poison 2, Ice→Fire 1; Bite Normal físico; sem gênero, itens equipados, habilidades/naturezas; quatro DVs 0–15, HP derivado e Stat Exp 0–65.535; HMs 5.
- [x] Gen II: máximo 251, Dark/Steel, atributo especial dividido, DV/Stat Exp antigos; gênero/itens permitidos, sem habilidades/naturezas; Bite Dark especial, Shadow Ball Ghost físico; 7 HMs + Rock Smash TM08. Matriz Steel resiste Ghost/Dark. Não há Move Reminder nativo de campanha.
- [x] Gen III: máximo 386, habilidades normais e naturezas, IV 0–31 e EV 0–255/510; categoria física/especial por tipo, não por golpe; Hidden Power/Weather Ball têm tipo variável; 8 HMs RSE, 7 FRLG (sem Dive).
- [x] Gen IV: máximo 493, habilidade normal (sem ocultas), categoria por golpe, Bite físico, Shadow Ball especial; Hidden Power/Weather Ball/Judgment especial e Natural Gift físico apesar de tipo variável; 8 HMs, Defog DPPt e Whirlpool HGSS.
- [x] Exclusividades representativas e marcos de campanha: Ekans Red vs Sandshrew Blue; Raichu não elegível Yellow; Groudon Ruby vs Kyogre Sapphire; Rayquaza Emerald; Dialga Diamond vs Palkia Pearl; Giratina Platinum; Mew/Arceus não promovidos. HMs selecionadas reportam capacidade, não insígnia/progresso automático.
- [x] Domínio impede mais de seis membros, quatro golpes, combinação inválida de atributo, catálogo cruzado; análise mantém escolha antiga inválida visível sem creditar cobertura.
- [x] IndexedDB legado SoulSilver mantido; nova versão em banco próprio; biblioteca global retorna ambos, sem conversão; conflito de revisão preserva edição local.
- [ ] Fluxo E2E de UI em cada versão: abrir, criar, adicionar variante e golpe, habilidade apenas quando existe, persistir, navegar biblioteca global, reabrir, imprimir. UX mantém suíte `multigame.spec.ts`.
- [ ] Confirmar filtro global Pokédex 493 espécies, filtro geração, filtro de candidatos por versão e tipo histórico; estilos desktop/mobile e exportação A4 sem elementos de navegação. UX.
- [ ] Revalidar links/sprites em rede, versões de sprite e animação genuínas/`prefers-reduced-motion`; não substituir sprite por geração posterior. Agente de catálogo + UX.

## Revisão independente de HeartGold (proposta separada)

O catálogo HG conservador de integração deixou de promover vários golpes de nível/reminder e tutores já auditados para o mesmo grupo histórico em SS. O pacote `hg-enrichment/` não altera o original; seu gate exige variante nativa HG e **relação bruta exata** (ID da espécie/variante, golpe, método, nível) e, para ampliação, a prova de acesso ao método shared-group 10 em SS já auditada com fonte de HGSS. A disponibilidade de tutores de Ilex/Blackthorn/Frontier e Move Reminder de Blackthorn é a mesma nos dois jogos, mas nenhum método se torna elegível apenas porque aparece em SS. Não se importa aquisição de espécie SS. Hoothoot Wing Attack tem prova HG nativa separada (Route 29, Hoothoot noite, Pidgey manhã e Wing Attack nível 33, Day Care Route 34).

- **15.085 → 20.713 pares únicos**, mais 5.628, com 390 variantes elegíveis inalteradas; nenhum par já elegível perdido.
- Acrescentados 3.018 registros de nível/reminder, 3.725 de tutor, um de reprodução nativa, com 55 IDs de tutores com prova. São relações, não necessariamente pares únicos.
- Campos originais `entries`, `moves`, `abilities`, `hmLoc`, `machineAccess` e `breedingProofs` comparados e idênticos. Fonte HG, hash de base e todos os IDs de evidência cruzada preservados. Nova revisão de dataset `hg-native-method-v2`, sem mudar save ID ou jogo de times.
- Permanecem fora as relações não auditadas, herança pré-evolutiva adicional, combinações simultâneas de escolhas exclusivas e recursos consumíveis. Sem simulação de combate ou cálculo de atributos individuais exposto como recurso de UI. Efeito defensivo de habilidades ainda desconhecidas deve permanecer parcial, não imputado.
- Arquivos: `hg-enrichment/build.mjs`, `hg-enrichment/heartgold-enriched.json`, `src/domain/compact-catalog.ts` (metadado opcional `catalogReviewRevision`). SHA256 JSON: `a2d33027d8cd49ffd04d4a7a5f1bc8594848ed303fc7279ca8ee4c5c642375e8`.

## README: correção editorial necessária

O README original ainda descrevia apenas SoulSilver e Pokédex regional. Sugestão de substituir a seção por **“De Kanto a Sinnoh, com o contexto certo”**: “O Dexu reúne as 16 versões internacionais clássicas, de Red e Blue a HeartGold e SoulSilver. A Pokédex nacional é uma biblioteca de 493 espécies, com filtros de geração e jogo. Na hora de criar um time, cada versão tem seu próprio catálogo de campanha, métodos de obtenção, golpes, habilidades quando existentes e matriz histórica de tipos. A biblioteca Meus times reúne todos os seus planos sem converter os times entre jogos.” Depois, indicar explicitamente os diferentes marcos, que o catálogo é conservador e que não promete todas as combinações de um mesmo save. Evitar afirmar que naturezas/IVs/EVs são editáveis na UI quando são apenas regras de domínio/preparação. Não prometer sincronização em nuvem; persistência é neste navegador. Ajuda/referência técnica: `docs/research/domain-multijogo.md`, `docs/research/ui-multijogo.md` e notas específicas de catálogo. Preservar identidade visual original do README.
