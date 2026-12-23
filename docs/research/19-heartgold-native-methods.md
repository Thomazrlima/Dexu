# HeartGold: revisão de métodos nativos (v2)

A revisão conserva as 390 variantes de campanha e amplia os pares de Pokémon/golpe elegíveis de 15.085 para 20.713 (+5.628), sem retirar pares anteriormente válidos. Não importa a obtenção de espécies de SoulSilver: exige variante nativa em HeartGold, relação exata do CSV do grupo 10 e prova de acesso ao método para HGSS. O catálogo compactado mantém as relações brutas distintas dos métodos verificados.

- 15.588 relações de base, mais 3.018 registros de nível/reminder, 3.725 tutores e um registro de ovo com rota comprovada; 22.332 relações elegíveis no total (um par pode ter vários métodos). 55 IDs de tutor comprovados.
- Hoothoot Wing Attack: mãe Hoothoot e pai Pidgey nativos da Route 29, pai aprende o golpe no nível 33, Day Care Route 34. Nenhuma das demais relações de ovo sem prova é promovida.
- TM01–92 usam a lista de máquinas verificadas; HM01–08 usam localização própria e fonte HGSS. Teste offline exige o slug exato de cada HM e sua localização antes de Red.
- Ilex Forest, Blackthorn City e Frontier Front têm provas de tutores. As condições de amizade, Battle Points e insígnias continuam registradas.
- Marco antes do primeiro confronto com Red. Não promete combinação simultânea dos recursos ou herança sem prova. Nenhuma alteração em UI, saves, SoulSilver ou outros jogos.

Origem base SHA256 `929e0ce8b5889055995018b200e7335e1e6a45ddc6f139fb361b90362d414eb8`; JSON final `17509e44247b53897944dd1a18a72e106aa63876aa7f0840df2353de4ae1ad6f`. O campo `reviewProvenance` registra o hash de base, a fonte e cada relação adicional. O adaptador apenas acrescenta o metadado opcional `catalogReviewRevision` ao dataset; o nome usado em save e o identificador de jogo não mudam.

Reprodução: `scripts/build-heartgold-method-review.mjs` recebe os caminhos da cópia JSON anterior, registry e adaptador compilados em CommonJS e saída. Teste de todas as versões: `npm run test:data`; regressão específica `npm test -- tests/heartgold-methods.spec.ts` e comparação runtime `scripts/qa-real-catalogs.mjs <registry.cjs> --all`.
